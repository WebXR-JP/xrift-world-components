import { CompressedTexture, Mesh, Texture, type Material, type Object3D } from 'three'

const BYTES_PER_MB = 1024 * 1024

/** 数えるテクスチャのプロパティ（本番 xrift-frontend の VRAM 表示と同じ） */
const TEXTURE_PROPS = [
  'map',
  'normalMap',
  'emissiveMap',
  'aoMap',
  'roughnessMap',
  'metalnessMap',
] as const

function toMaterials(material: Material | Material[]): Material[] {
  return Array.isArray(material) ? material : [material]
}

function hasSize(image: unknown): image is { width: number; height: number } {
  if (typeof image !== 'object' || image === null) return false
  const { width, height } = image as { width?: unknown; height?: unknown }
  return typeof width === 'number' && typeof height === 'number'
}

function textureBytes(texture: Texture): number {
  // KTX2 などの圧縮テクスチャは、mipmap の実データの大きさを足す
  if (texture instanceof CompressedTexture && texture.mipmaps && texture.mipmaps.length > 0) {
    let bytes = 0
    for (const mipmap of texture.mipmaps) {
      if (mipmap.data) bytes += mipmap.data.byteLength
    }
    return bytes
  }
  if (!hasSize(texture.image)) return 0
  return texture.image.width * texture.image.height * 4 // RGBA
}

/**
 * シーンのテクスチャが使う VRAM の概算（MB）。同じテクスチャは 1 回だけ数える。
 * 本番（xrift-frontend）のデバッグウィンドウと同じ数え方にして、数値を見比べられるようにする
 */
export function calculateTextureMemoryMB(scene: Object3D): number {
  let bytes = 0
  const counted = new Set<Texture>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || !object.material) return
    for (const material of toMaterials(object.material)) {
      const record = material as unknown as Record<string, unknown>
      for (const prop of TEXTURE_PROPS) {
        const texture = record[prop]
        if (!(texture instanceof Texture) || counted.has(texture)) continue
        counted.add(texture)
        bytes += textureBytes(texture)
      }
    }
  })
  return bytes / BYTES_PER_MB
}

/** InterleavedBufferAttribute なども含め、配列を持つ属性だけその大きさを返す */
function arrayBytes(attribute: unknown): number {
  if (typeof attribute !== 'object' || attribute === null || !('array' in attribute)) return 0
  const { array } = attribute as { array: { byteLength?: unknown } }
  return typeof array.byteLength === 'number' ? array.byteLength : 0
}

/** シーンのジオメトリ（頂点属性・インデックス・モーフ）が使う VRAM の概算（MB）。同じジオメトリは 1 回だけ数える */
export function calculateGeometryMemoryMB(scene: Object3D): number {
  let bytes = 0
  const counted = new Set<unknown>()
  scene.traverse((object) => {
    if (!(object instanceof Mesh) || !object.geometry) return
    const geometry = object.geometry
    if (counted.has(geometry)) return
    counted.add(geometry)
    for (const name of Object.keys(geometry.attributes)) {
      bytes += arrayBytes(geometry.getAttribute(name))
    }
    bytes += arrayBytes(geometry.index)
    for (const name of Object.keys(geometry.morphAttributes)) {
      for (const target of geometry.morphAttributes[name] ?? []) bytes += arrayBytes(target)
    }
  })
  return bytes / BYTES_PER_MB
}
