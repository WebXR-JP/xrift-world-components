import { Text } from '@react-three/drei'
import { memo, useCallback, useMemo } from 'react'
import * as THREE from 'three'
import { useLanguage } from '../../contexts/LanguageContext'
import { useScreenShareContext } from '../../contexts/ScreenShareContext'
import { useCurrentRoomZone } from '../../hooks/useCurrentRoomZone'
import { Interactable } from '../Interactable'
import { TEXTS } from './constants'
import { usePlaceholderTexture, useVideoTexture } from './hooks'
import type { Props } from './types'

export type { Props as ScreenShareDisplayProps } from './types'

// デフォルト値
const DEFAULT_WIDTH = 4
const DEFAULT_POSITION: [number, number, number] = [0, 0, 0]
const DEFAULT_ROTATION: [number, number, number] = [0, 0, 0]

/**
 * 映像を3D空間内にスクリーンとして表示するコンポーネント
 * 画面共有やカメラ映像などの表示に使用可能
 */
export const ScreenShareDisplay = memo(({
  id,
  position = DEFAULT_POSITION,
  rotation = DEFAULT_ROTATION,
  width = DEFAULT_WIDTH,
  targetFps,
  placeholderImageUrl,
  roomZoneId,
}: Props) => {
  const { videoElement, isSharing, startScreenShare, stopScreenShare, isRoomConnected } = useScreenShareContext()
  const texts = TEXTS[useLanguage()]
  const interactionText = isSharing ? texts.stop : texts.start
  const screenSize = useMemo<[number, number]>(() => [width, width * (9 / 16)], [width])
  const currentZone = useCurrentRoomZone()
  const isAvailable = roomZoneId === undefined || currentZone?.id === roomZoneId
  const { texture, hasVideo, videoSize } = useVideoTexture(
    isAvailable ? videoElement : null,
    screenSize,
    targetFps,
  )
  const { placeholderTexture, placeholderSize } = usePlaceholderTexture(placeholderImageUrl, screenSize)
  const showPlaceholderImage = !hasVideo && placeholderTexture !== null

  const handleInteract = useCallback(() => {
    // DevEnvironment は Interactable の enabled を見ずに呼ぶので、ここでも止める
    if (!isAvailable) return
    if (isSharing) {
      stopScreenShare()
    } else {
      startScreenShare()
    }
  }, [isAvailable, isSharing, startScreenShare, stopScreenShare])

  return (
    <group position={position} rotation={rotation}>
      <Interactable
        id={id}
        onInteract={handleInteract}
        interactionText={interactionText}
        enabled={isAvailable}
      >
        {/* 背景（映像がない時のみ表示） */}
        {/* polygonOffset で深度を奥に押し下げ、同一平面のプレースホルダー画像との z-fighting を防ぐ */}
        <mesh visible={!hasVideo}>
          <planeGeometry args={[screenSize[0], screenSize[1]]} />
          <meshBasicMaterial
            side={THREE.FrontSide}
            toneMapped={false}
            color="#1a1a2a"
            polygonOffset
            polygonOffsetFactor={1}
            polygonOffsetUnits={1}
          />
        </mesh>
        {/* プレースホルダー画像（未共有時かつ画像読み込み済みのみ表示） */}
        <mesh visible={showPlaceholderImage}>
          <planeGeometry args={[placeholderSize[0], placeholderSize[1]]} />
          <meshBasicMaterial
            map={placeholderTexture}
            side={THREE.FrontSide}
            toneMapped={false}
          />
        </mesh>
        {/* 映像 */}
        <mesh visible={hasVideo}>
          <planeGeometry args={[videoSize[0], videoSize[1]]} />
          <meshBasicMaterial
            map={texture}
            side={THREE.FrontSide}
            toneMapped={false}
          />
        </mesh>
      </Interactable>

      {/* ガイドテキスト（プレースホルダー画像表示中は非表示） */}
      {/*
        部屋の外にいる間は、外さずに visible で隠す。Text は初めて出すときにフォントを読み込んで
        suspend するので、部屋に入ってから出すと、読み込みが終わるまでワールド全体が消える
      */}
      {!hasVideo && !showPlaceholderImage && (
        <Text
          visible={isAvailable}
          position={[0, 0, 0.01]}
          fontSize={width * 0.05}
          color="#666666"
          anchorX="center"
          anchorY="middle"
          textAlign="center"
          material-side={THREE.FrontSide}
        >
          {isRoomConnected ? texts.guide : texts.disconnected}
        </Text>
      )}
    </group>
  )
})
