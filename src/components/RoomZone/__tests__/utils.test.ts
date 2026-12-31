import { Euler, Matrix4, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { isInsideBox } from '../utils'

/** 幅 4m・高さ 3m・奥行き 6m */
const SIZE: [number, number, number] = [4, 3, 6]

const matrix = ({
  position = [0, 0, 0],
  yaw = 0,
  scale = 1,
}: {
  position?: [number, number, number]
  yaw?: number
  scale?: number
} = {}) =>
  new Matrix4().compose(
    new Vector3(...position),
    new Quaternion().setFromEuler(new Euler(0, yaw, 0)),
    new Vector3(scale, scale, scale),
  )

const isInside = (matrixWorld: Matrix4, [x, y, z]: [number, number, number]) =>
  isInsideBox(matrixWorld, SIZE, { x, y, z })

describe('isInsideBox', () => {
  it('幅・高さ・奥行きの内側だけを中とみなす', () => {
    const box = matrix()
    expect(isInside(box, [0, 0, 0])).toBe(true)

    expect(isInside(box, [1.9, 0, 0])).toBe(true)
    expect(isInside(box, [2.1, 0, 0])).toBe(false)
    expect(isInside(box, [-2.1, 0, 0])).toBe(false)

    expect(isInside(box, [0, 0, 2.9])).toBe(true)
    expect(isInside(box, [0, 0, 3.1])).toBe(false)
    expect(isInside(box, [0, 0, -3.1])).toBe(false)

    expect(isInside(box, [0, 1.4, 0])).toBe(true)
    expect(isInside(box, [0, 1.6, 0])).toBe(false)
  })

  it('下だけ 1m の余裕がある（座ると足元が床より下がるため）', () => {
    // 床が y = 0 になる置き方
    const box = matrix({ position: [0, 1.5, 0] })
    expect(isInside(box, [0, 0, 0])).toBe(true)
    expect(isInside(box, [0, -0.99, 0])).toBe(true)
    expect(isInside(box, [0, -1.01, 0])).toBe(false)
  })

  it('位置と回転に合わせて判定する', () => {
    // 90° 回すと、奥行き 6m が x 方向になる
    const box = matrix({ position: [10, 0, 5], yaw: Math.PI / 2 })
    expect(isInside(box, [12.9, 0, 5])).toBe(true)
    expect(isInside(box, [13.1, 0, 5])).toBe(false)
    expect(isInside(box, [10, 0, 6.9])).toBe(true)
    expect(isInside(box, [10, 0, 7.1])).toBe(false)
    expect(isInside(box, [0, 0, 0])).toBe(false)
  })

  it.each([2, 0.5])('%s 倍にすると大きさは変わるが、下の余裕は 1m のまま', (scale) => {
    const box = matrix({ scale })
    expect(isInside(box, [2 * scale - 0.01, 0, 0])).toBe(true)
    expect(isInside(box, [2 * scale + 0.01, 0, 0])).toBe(false)
    expect(isInside(box, [0, -1.5 * scale - 0.99, 0])).toBe(true)
    expect(isInside(box, [0, -1.5 * scale - 1.01, 0])).toBe(false)
  })

  it('大きさが 0 に潰れている間は、どこも外になる', () => {
    expect(isInside(matrix({ scale: 0 }), [0, 0, 0])).toBe(false)
  })
})
