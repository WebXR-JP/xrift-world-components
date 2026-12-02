import { describe, expect, it } from 'vitest'
import {
  BufferAttribute,
  BufferGeometry,
  CompressedTexture,
  Group,
  Mesh,
  MeshStandardMaterial,
  Texture,
} from 'three'
import { calculateGeometryMemoryMB, calculateTextureMemoryMB } from '../utils'

const MB = 1024 * 1024

function textureOfSize(width: number, height: number): Texture {
  const texture = new Texture()
  texture.image = { width, height }
  return texture
}

describe('calculateTextureMemoryMB', () => {
  it('RGBA として幅×高さ×4バイトで数える', () => {
    const scene = new Group()
    scene.add(new Mesh(new BufferGeometry(), new MeshStandardMaterial({ map: textureOfSize(1024, 1024) })))
    expect(calculateTextureMemoryMB(scene)).toBeCloseTo(4)
  })

  it('同じテクスチャを使う物が複数あっても 1 回だけ数える', () => {
    const shared = textureOfSize(512, 512)
    const scene = new Group()
    scene.add(new Mesh(new BufferGeometry(), new MeshStandardMaterial({ map: shared })))
    scene.add(new Mesh(new BufferGeometry(), new MeshStandardMaterial({ map: shared, normalMap: shared })))
    expect(calculateTextureMemoryMB(scene)).toBeCloseTo(1)
  })

  it('マテリアルの配列と、map 以外のテクスチャも数える', () => {
    const scene = new Group()
    scene.add(
      new Mesh(new BufferGeometry(), [
        new MeshStandardMaterial({ normalMap: textureOfSize(512, 512) }),
        new MeshStandardMaterial({ roughnessMap: textureOfSize(512, 512) }),
      ]),
    )
    expect(calculateTextureMemoryMB(scene)).toBeCloseTo(2)
  })

  it('圧縮テクスチャは mipmap の実データの大きさを足す', () => {
    const texture = new CompressedTexture(
      [
        { data: new Uint8Array(MB), width: 1024, height: 1024 },
        { data: new Uint8Array(MB / 4), width: 512, height: 512 },
      ],
      1024,
      1024,
    )
    const scene = new Group()
    scene.add(new Mesh(new BufferGeometry(), new MeshStandardMaterial({ map: texture })))
    expect(calculateTextureMemoryMB(scene)).toBeCloseTo(1.25)
  })

  it('画像の読み込み前（大きさが無い）は 0 にする', () => {
    const scene = new Group()
    scene.add(new Mesh(new BufferGeometry(), new MeshStandardMaterial({ map: new Texture() })))
    expect(calculateTextureMemoryMB(scene)).toBe(0)
  })
})

describe('calculateGeometryMemoryMB', () => {
  it('頂点属性・インデックス・モーフを足し、同じジオメトリは 1 回だけ数える', () => {
    const geometry = new BufferGeometry()
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(MB / 4), 3)) // 1MB
    geometry.setIndex(new BufferAttribute(new Uint32Array(MB / 8), 1)) // 0.5MB
    geometry.morphAttributes.position = [new BufferAttribute(new Float32Array(MB / 16), 3)] // 0.25MB
    const scene = new Group()
    scene.add(new Mesh(geometry))
    scene.add(new Mesh(geometry))
    expect(calculateGeometryMemoryMB(scene)).toBeCloseTo(1.75)
  })
})
