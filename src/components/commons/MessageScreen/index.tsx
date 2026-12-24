import { Text } from '@react-three/drei'
import { memo, Suspense } from 'react'
import { FrontSide } from 'three'
import { PlaceholderScreen } from '../PlaceholderScreen'

interface MessageScreenProps {
  width: number
  screenHeight: number
  message: string
  /** 文字の大きさ（width に対する割合） */
  fontScale?: number
  color?: string
  /** 文の下に小さく添える説明 */
  caption?: string
}

/**
 * 黒い画面の真ん中に文を出す（URL 未設定・再接続中など）。
 * 文字は uikit ではなく drei の Text で描く。uikit 用の日本語フォントにはハングルが入っていない
 */
export const MessageScreen = memo(
  ({ width, screenHeight, message, fontScale = 0.05, color = '#666666', caption }: MessageScreenProps) => (
    <group>
      <PlaceholderScreen width={width} screenHeight={screenHeight} color="#000000" />
      {/* 初めて使うフォントの読み込みを、ワールド全体ではなくここだけで待つ */}
      <Suspense fallback={null}>
        {/* 上に重なる操作パネル（z = 0.01）より奥に置く */}
        <Text
          position={[0, caption ? width * 0.025 : 0, 0.005]}
          fontSize={width * fontScale}
          color={color}
          anchorX="center"
          anchorY="middle"
          textAlign="center"
          maxWidth={width * 0.9}
          material-side={FrontSide}
        >
          {message}
        </Text>
        {caption && (
          <Text
            position={[0, -width * 0.03, 0.005]}
            fontSize={width * 0.035}
            color={color}
            anchorX="center"
            anchorY="middle"
            material-side={FrontSide}
          >
            {caption}
          </Text>
        )}
      </Suspense>
    </group>
  ),
)

MessageScreen.displayName = 'MessageScreen'
