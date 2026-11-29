import { Billboard } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { type PlaceholderLabelLayout, placeholderLabelLayout } from './utils'

interface Props {
  text: string
  color: string
  position: [number, number, number]
  /** 文字の大きさ（m） */
  fontSize: number
}

/** キャンバスに描く文字の大きさ。0.08m の文字を近くで見ても潰れない程度 */
const FONT_PX = 64
const FONT = `600 ${FONT_PX}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`
const BACKGROUND = 'rgba(0, 0, 0, 0.55)'

function createLabelTexture(
  text: string,
  color: string,
  fontSize: number,
): { texture: CanvasTexture; layout: PlaceholderLabelLayout } {
  const canvas = document.createElement('canvas')
  const measure = canvas.getContext('2d')
  if (!measure) throw new Error('2D canvas is not available')
  measure.font = FONT
  const layout = placeholderLabelLayout(measure.measureText(text).width, FONT_PX, fontSize)

  // 大きさを変えると文脈の設定が消えるので、測り終えてから大きさを決めて描き直す
  canvas.width = layout.canvasWidth
  canvas.height = layout.canvasHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('2D canvas is not available')
  const radius = layout.canvasHeight / 2
  ctx.fillStyle = BACKGROUND
  ctx.beginPath()
  ctx.roundRect(0, 0, layout.canvasWidth, layout.canvasHeight, radius)
  ctx.fill()
  ctx.font = FONT
  ctx.fillStyle = color
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, layout.canvasWidth / 2, layout.canvasHeight / 2)

  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  return { texture, layout }
}

/**
 * 仮の箱の名札
 *
 * drei の Text（troika）は onBeforeCompile でシェーダーを差し替えて文字を描くため、
 * WebGPURenderer では文字の板が MeshBasicMaterial の四角としてそのまま描かれてしまう。
 * 文字はキャンバスに描いてテクスチャにし、どちらのレンダラーでもそのまま描ける
 * MeshBasicMaterial の板に貼る。向きはカメラに合わせる（Billboard は JS で回すだけ）
 */
export function PlaceholderLabel({ text, color, position, fontSize }: Props) {
  const { texture, layout } = useMemo(
    () => createLabelTexture(text, color, fontSize),
    [text, color, fontSize],
  )
  useEffect(() => () => texture.dispose(), [texture])

  return (
    <Billboard position={position}>
      <mesh>
        <planeGeometry args={[layout.width, layout.height]} />
        <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
      </mesh>
    </Billboard>
  )
}
