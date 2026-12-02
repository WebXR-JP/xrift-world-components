import { Color, type Camera, type Material, type RenderTarget, Vector4 } from 'three'
import {
  Fn,
  blendOverlay,
  builtin,
  cameraIndex,
  cameraPosition,
  dot,
  float,
  max,
  min,
  mix,
  normalWorld,
  normalize,
  positionWorld,
  pow,
  select,
  texture,
  uint,
  uniform,
  uv,
  vec2,
  vec4,
} from 'three/tsl'
import { MeshBasicNodeMaterial } from 'three/webgpu'

export interface WebGPUMirrorMaterialParams {
  color: number
  getRenderTarget: (eyeIndex: 0 | 1) => RenderTarget
}

export interface WebGPUMirrorMaterialHandle {
  material: Material
  uvRects: [Vector4, Vector4]
  uvDrawns: [Vector4, Vector4]
  dispose: () => void
}

type StereoCameraLike = Camera & {
  isArrayCamera?: boolean
  isMultiViewCamera?: boolean
  cameras?: Camera[]
}

/**
 * WebGPURenderer（WebGPU / WebGL2 バックエンド共通）用の鏡面 NodeMaterial を生成する。
 *
 * `three/webgpu` / `three/tsl` を参照するため、WebGPURenderer 使用時のみ動的 import する。
 */
export function createWebGPUMirrorMaterial({
  color: colorValue,
  getRenderTarget,
}: WebGPUMirrorMaterialParams): WebGPUMirrorMaterialHandle {
  const uvRects: [Vector4, Vector4] = [new Vector4(0, 0, 1, 1), new Vector4(0, 0, 1, 1)]
  const uvDrawns: [Vector4, Vector4] = [new Vector4(1, 1, 1, 1), new Vector4(1, 1, 1, 1)]

  const uvRectUniforms = [uniform(uvRects[0]), uniform(uvRects[1])] as const
  const uvDrawnUniforms = [uniform(uvDrawns[0]), uniform(uvDrawns[1])] as const
  const tintColor = uniform(new Color(colorValue))

  const sampleEye = (eyeIndex: 0 | 1) => {
    const rt = getRenderTarget(eyeIndex)
    const rectUv = uv().sub(uvRectUniforms[eyeIndex].xy).div(uvRectUniforms[eyeIndex].zw)
    // WebGPURenderer は WebGPU / WebGL2 ともに RenderTarget の viewport 原点が左上。
    // TextureNode.setupUV が両バックエンドのサンプリング向きを揃えるため、
    // PlaneGeometry（上端 v=1、下端 v=0）の上下も反転して左上基準に合わせる
    const mirrorUv = vec2(float(1).sub(rectUv.x), float(1).sub(rectUv.y))
    const sampleUv = min(mirrorUv.mul(uvDrawnUniforms[eyeIndex].xy), uvDrawnUniforms[eyeIndex].zw)
    const texNode = texture(rt.texture, sampleUv)
    texNode.updateMatrix = false
    return texNode
  }

  const material = new MeshBasicNodeMaterial({
    name: 'MirrorReflectorNodeMaterial',
  })

  material.colorNode = Fn((builder) => {
    const arrayCam = (builder as unknown as { camera: StereoCameraLike }).camera
    const isStereo = arrayCam.isArrayCamera === true && (arrayCam.cameras?.length ?? 0) > 1

    const base = isStereo
      ? select(
          (arrayCam.isMultiViewCamera
            ? uint(builtin('gl_ViewID_OVR') as unknown as number)
            : cameraIndex
          ).equal(uint(1)),
          sampleEye(1),
          sampleEye(0),
        )
      : sampleEye(0)

    return vec4(blendOverlay(base.rgb, tintColor), 1)
  })()

  return {
    material,
    uvRects,
    uvDrawns,
    dispose: () => {
      material.dispose()
    },
  }
}

/**
 * WebGPURenderer 用の Fresnel 擬似ミラー NodeMaterial を生成する
 */
export function createWebGPUFallbackMaterial(colorValue: number): Material {
  const material = new MeshBasicNodeMaterial({
    name: 'MirrorFallbackNodeMaterial',
  })
  const baseColor = uniform(new Color(colorValue))
  const edgeColor = uniform(new Color(0xffffff))
  const viewDir = normalize(cameraPosition.sub(positionWorld))
  const fresnel = pow(float(1).sub(max(dot(viewDir, normalize(normalWorld)), 0)), float(3))
  material.colorNode = mix(baseColor, edgeColor, fresnel)
  return material
}
