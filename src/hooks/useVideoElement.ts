import { useEffect, useRef, useCallback } from "react";
import { useVideoTexture } from "@react-three/drei";
import type * as THREE from "three";
import { useWebAudioVolume } from "./useWebAudioVolume";

// 動画が停止したと判断するまでの時間（ms）
const STALL_DETECTION_DELAY = 3000;
// 停止判定のチェック間隔（ms）
const STALL_CHECK_INTERVAL = 500;

export interface UseVideoElementOptions {
  /** 動画URL */
  url: string;
  /** キャッシュバスター用キー */
  cacheKey?: number;
  /** 再生中かどうか */
  playing: boolean;
  /** 音量 0〜1 */
  volume: number;
  /** ループ再生するか */
  loop?: boolean;
  /** エラー発生時のコールバック */
  onError?: (error: Error) => void;
  /** バッファリング状態変更時のコールバック */
  onBufferingChange?: (buffering: boolean) => void;
  /** 動画の長さ取得時のコールバック */
  onDurationChange?: (duration: number) => void;
}

export interface UseVideoElementReturn {
  /** 動画テクスチャ */
  texture: THREE.VideoTexture;
  /** 動画要素への参照 */
  videoRef: React.MutableRefObject<HTMLVideoElement>;
}

/**
 * 動画要素の再生制御・音量・イベント管理を行うフック
 */
export function useVideoElement({
  url,
  cacheKey = 0,
  playing,
  volume,
  loop = false,
  onError,
  onBufferingChange,
  onDurationChange,
}: UseVideoElementOptions): UseVideoElementReturn {
  // エラー報告済みフラグ（同じマウント中に複数回エラーを報告しない）
  const errorReportedRef = useRef(false);
  // 自動再生制限でミュート再生に切り替えたかどうか
  const autoplayMutedRef = useRef(false);
  // ミュート再生に切り替えたときに、最初のユーザー操作で音を戻すためのリスナー
  const unlockAudioRef = useRef<(() => void) | null>(null);
  // 停止検出用
  const lastTimeRef = useRef(0);
  const stallCheckIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stallStartTimeRef = useRef<number | null>(null);

  const removeUnlockAudioListener = useCallback(() => {
    const unlock = unlockAudioRef.current;
    if (!unlock) return;
    document.removeEventListener("pointerdown", unlock, true);
    document.removeEventListener("keydown", unlock, true);
    unlockAudioRef.current = null;
  }, []);

  // suspend-reactのキャッシュを無効化するためにURLにcacheKeyを付与
  const urlWithCacheKey = `${url}${url.includes("?") ? "&" : "?"}_ck=${cacheKey}`;
  // start: false にして、再生は下の再生制御 effect に任せる
  // （自動再生がブロックされたときのフォールバックと二重に play() しないため）
  const texture = useVideoTexture(urlWithCacheKey, {
    muted: false,
    loop,
    start: false,
  });

  const videoRef = useRef<HTMLVideoElement>(texture.image as HTMLVideoElement);

  // テクスチャが変わったらvideoRefを更新
  useEffect(() => {
    const video = texture.image as HTMLVideoElement;
    videoRef.current = video;
    // suspend-react のキャッシュで同じ video 要素が再利用された場合に備え、
    // 前のマウントで付いたミュートを戻す（必要なら再生時にまたミュートへ切り替える）
    video.muted = false;
    errorReportedRef.current = false; // 新しいテクスチャではエラーフラグをリセット
    autoplayMutedRef.current = false;
  }, [texture]);

  // Triplex デバッグパネルへの出力
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const debugInterval = setInterval(() => {
      const v = videoRef.current;
      if (!v) return;
      window.triplex?.debug("VideoElement", {
        paused: v.paused,
        muted: v.muted,
        volume: v.volume,
        readyState: v.readyState,
        networkState: v.networkState,
        currentTime: Math.round(v.currentTime * 100) / 100,
        duration: Math.round((v.duration || 0) * 100) / 100,
        error: v.error ? `${v.error.code}: ${v.error.message}` : null,
        src: v.src.slice(0, 60),
      });
    }, 500);

    return () => clearInterval(debugInterval);
  }, [texture]);

  // 再生/停止制御
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    let cancelled = false;

    const reportError = (err: unknown) => {
      if (cancelled || errorReportedRef.current) return;
      errorReportedRef.current = true;
      console.error("Video play error:", err);
      onError?.(err instanceof Error ? err : new Error(String(err)));
    };

    // 自動再生がブロックされたときは、音を消して映像だけ再生する。
    // 最初のユーザー操作でミュートを解除する（click 等のイベントはユーザー操作として扱われる）
    const unlockAudio = () => {
      removeUnlockAudioListener();
      autoplayMutedRef.current = false;
      video.muted = false;
    };

    const registerUnlockAudio = () => {
      removeUnlockAudioListener();
      unlockAudioRef.current = unlockAudio;
      document.addEventListener("pointerdown", unlockAudio, true);
      document.addEventListener("keydown", unlockAudio, true);
    };

    const startPlayback = async () => {
      try {
        await video.play();
        if (cancelled) return;
        // ミュートへの切り替えが既に済んでいても、リスナー登録前に effect が
        // キャンセルされていた場合はここで登録する
        if (autoplayMutedRef.current && !unlockAudioRef.current) registerUnlockAudio();
      } catch (err) {
        if (cancelled) return;

        const isAutoplayBlocked =
          err instanceof DOMException && err.name === "NotAllowedError";
        if (isAutoplayBlocked && !video.muted) {
          video.muted = true;
          autoplayMutedRef.current = true;
          try {
            await video.play();
            if (cancelled) return;
            registerUnlockAudio();
          } catch (retryErr) {
            reportError(retryErr);
          }
          return;
        }

        reportError(err);
      }
    };

    if (playing) {
      if (autoplayMutedRef.current) video.muted = true;
      void startPlayback();
    } else {
      video.pause();
    }

    return () => {
      cancelled = true;
    };
  }, [playing, onError, texture, removeUnlockAudioListener]);

  // Web Audio API を使用した音量制御（iOS対応）
  useWebAudioVolume(videoRef.current, volume);

  // 停止検出を開始
  const startStallDetection = useCallback(
    (errorMessage: string) => {
      if (stallCheckIntervalRef.current) return; // 既に監視中

      const video = videoRef.current;
      if (!video) return;

      lastTimeRef.current = video.currentTime;
      stallStartTimeRef.current = Date.now();

      stallCheckIntervalRef.current = setInterval(() => {
        const currentVideo = videoRef.current;
        if (!currentVideo) return;

        const now = Date.now();
        const currentTime = currentVideo.currentTime;

        // 再生が進んでいる場合は停止検出をリセット
        if (currentTime > lastTimeRef.current) {
          lastTimeRef.current = currentTime;
          stallStartTimeRef.current = now;
          return;
        }

        // 一定時間再生が進まない場合はエラーを報告
        if (
          stallStartTimeRef.current &&
          now - stallStartTimeRef.current > STALL_DETECTION_DELAY
        ) {
          if (!errorReportedRef.current) {
            errorReportedRef.current = true;
            console.error("Video stalled:", errorMessage);
            onError?.(new Error(errorMessage));
          }
          // 停止検出を終了
          if (stallCheckIntervalRef.current) {
            clearInterval(stallCheckIntervalRef.current);
            stallCheckIntervalRef.current = null;
          }
        }
      }, STALL_CHECK_INTERVAL);
    },
    [onError]
  );

  // 停止検出をクリア
  const clearStallDetection = useCallback(() => {
    if (stallCheckIntervalRef.current) {
      clearInterval(stallCheckIntervalRef.current);
      stallCheckIntervalRef.current = null;
    }
    stallStartTimeRef.current = null;
  }, []);

  // イベントリスナーの設定
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleWaiting = () => onBufferingChange?.(true);
    const handlePlaying = () => {
      onBufferingChange?.(false);
      clearStallDetection(); // 再生が再開したら停止検出をクリア
    };
    const handleCanPlay = () => {
      onBufferingChange?.(false);
      clearStallDetection();
    };
    const handleTimeUpdate = () => {
      // 再生が進んでいれば停止検出をリセット
      lastTimeRef.current = video.currentTime;
      if (stallStartTimeRef.current) {
        stallStartTimeRef.current = Date.now();
      }
    };
    const handleError = (e: Event) => {
      if (errorReportedRef.current) return;
      const error = (e.target as HTMLVideoElement).error;
      if (error) {
        // MEDIA_ERR_DECODE (code 3) は一時的なエラーの可能性があるため、
        // 即座にエラーを報告せず、動画が本当に停止しているか監視する
        if (error.code === MediaError.MEDIA_ERR_DECODE) {
          console.warn("Video decode error (monitoring for stall):", error.message);
          startStallDetection(error.message);
        } else {
          // その他のエラーは即座に報告
          errorReportedRef.current = true;
          console.error("Video error:", error.message);
          onError?.(new Error(error.message));
        }
      }
    };
    const handleLoadedMetadata = () => {
      onDurationChange?.(video.duration || 0);
    };

    // 既にメタデータが読み込まれている場合
    if (video.duration) {
      onDurationChange?.(video.duration);
    }

    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("playing", handlePlaying);
    video.addEventListener("canplay", handleCanPlay);
    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("error", handleError);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);

    return () => {
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("playing", handlePlaying);
      video.removeEventListener("canplay", handleCanPlay);
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("error", handleError);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      clearStallDetection();
    };
  }, [texture, onError, onBufferingChange, onDurationChange, startStallDetection, clearStallDetection]);

  // クリーンアップ
  // suspend-react がビデオ要素とテクスチャのライフサイクルを管理するため、
  // ソースのクリアやテクスチャの破棄はしない（Strict Mode での再マウントで壊れるため）
  useEffect(() => {
    const video = texture.image as HTMLVideoElement;
    return () => {
      removeUnlockAudioListener();
      if (stallCheckIntervalRef.current) {
        clearInterval(stallCheckIntervalRef.current);
        stallCheckIntervalRef.current = null;
      }
      video.pause();
    };
  }, [texture, removeUnlockAudioListener]);

  return { texture, videoRef };
}
