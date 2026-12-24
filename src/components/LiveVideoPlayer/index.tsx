import { memo, Suspense, useState, useCallback, useRef, useEffect } from "react";
import { ControlPanel } from "./components/ControlPanel";
import { LiveVideoTexture } from "./components/LiveVideoTexture";
import { ErrorBoundary } from "../commons/ErrorBoundary";
import { MessageScreen } from "../commons/MessageScreen";
import { PlaceholderScreen } from "../commons/PlaceholderScreen";
import { useLiveVideoPlayer } from "./hooks/useLiveVideoPlayer";
import { useLanguage } from "../../contexts/LanguageContext";
import { TEXTS } from "./constants";

interface Props {
  /** スクリーンの一意なID（必須） */
  id: string
  /** スクリーンの位置 */
  position?: [number, number, number]
  /** スクリーンの回転 */
  rotation?: [number, number, number]
  /** スクリーンの幅（高さは16:9で自動計算、デフォルト: 4） */
  width?: number
  /** ライブストリームのURL（HLS .m3u8 形式） */
  url?: string
  /** 初期再生状態（デフォルト: false） */
  playing?: boolean
  /** 初期音量 0〜1（デフォルト: 1） */
  volume?: number
  /** 同期モード（デフォルト: 'global'） */
  sync?: 'global' | 'local'
}

/** UI操作後に自動非表示するまでの時間（ms） */
const AUTO_HIDE_DELAY = 3000

const DEFAULT_POSITION: [number, number, number] = [0, 2, -5];
const DEFAULT_ROTATION: [number, number, number] = [0, 0, 0];
const DEFAULT_WIDTH = 4;

export const LiveVideoPlayer = memo(
  ({
    id,
    position = DEFAULT_POSITION,
    rotation = DEFAULT_ROTATION,
    width = DEFAULT_WIDTH,
    url: initialUrl,
    playing: initialPlaying = false,
    volume: initialVolume = 1,
    sync = "global",
  }: Props) => {
    const {
      videoState,
      volume,
      isBuffering,
      isRetrying,
      handlers,
    } = useLiveVideoPlayer({
      id,
      initialUrl,
      initialPlaying,
      initialVolume,
      sync,
    });

    const [controlsVisible, setControlsVisible] = useState(false)
    const autoHideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

    const texts = TEXTS[useLanguage()];
    const screenHeight = width * (9 / 16);

    const resetAutoHideTimer = useCallback(() => {
      if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current)
      autoHideTimerRef.current = setTimeout(() => {
        setControlsVisible(false)
      }, AUTO_HIDE_DELAY)
    }, [])

    // 再生中にUIを表示したらタイマー開始、停止中はタイマー解除
    useEffect(() => {
      if (videoState.playing && controlsVisible) {
        resetAutoHideTimer()
      } else if (autoHideTimerRef.current) {
        clearTimeout(autoHideTimerRef.current)
        autoHideTimerRef.current = null
      }
      return () => {
        if (autoHideTimerRef.current) clearTimeout(autoHideTimerRef.current)
      }
    }, [videoState.playing, controlsVisible, resetAutoHideTimer])

    const handleToggleControls = useCallback(() => {
      setControlsVisible((prev) => !prev)
    }, [])

    const handleVolumeChange = useCallback((newVolume: number) => {
      handlers.onVolumeChange(newVolume)
      resetAutoHideTimer()
    }, [handlers, resetAutoHideTimer])

    return (
      <group position={position} rotation={rotation}>
        {/* 画面本体 */}
        {isRetrying ? (
          <MessageScreen
            width={width}
            screenHeight={screenHeight}
            message={texts.retrying}
            fontScale={0.04}
            color="#ffcc00"
          />
        ) : !videoState.url ? (
          <MessageScreen
            width={width}
            screenHeight={screenHeight}
            message={texts.enterUrl}
            caption="HLS .m3u8"
          />
        ) : (
          <ErrorBoundary
            key={`error-boundary-${videoState.url}-${videoState.reloadKey}`}
            fallback={
              <PlaceholderScreen
                width={width}
                screenHeight={screenHeight}
                color="#000000"
              />
            }
            onError={handlers.onError}
          >
            <Suspense
              fallback={
                <PlaceholderScreen
                  width={width}
                  screenHeight={screenHeight}
                  color="#333333"
                />
              }
            >
              <LiveVideoTexture
                url={videoState.url}
                cacheKey={videoState.reloadKey}
                width={width}
                height={screenHeight}
                playing={videoState.playing}
                volume={volume}
                onError={handlers.onError}
                onBufferingChange={handlers.onBufferingChange}
              />
            </Suspense>
          </ErrorBoundary>
        )}

        {/* コントロールパネル（スクリーン内オーバーレイ） */}
        <group position={[0, 0, 0.01]}>
          <ControlPanel
            id={id}
            width={width}
            screenHeight={screenHeight}
            playing={videoState.playing}
            volume={volume}
            isBuffering={isBuffering}
            url={videoState.url || ""}
            visible={!videoState.playing || controlsVisible}
            onPlayPause={handlers.onPlayPause}
            onStop={handlers.onStop}
            onVolumeChange={handleVolumeChange}
            onUrlChange={handlers.onUrlChange}
            onToggleVisible={handleToggleControls}
          />
        </group>
      </group>
    );
  },
);

LiveVideoPlayer.displayName = "LiveVideoPlayer";
