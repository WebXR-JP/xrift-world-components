import type {
  BufferGeometry,
  Camera,
  CoordinateSystem,
  Material,
  Object3D,
  Scene,
  WebGLRenderer,
} from 'three'
import {
  Color,
  HalfFloatType,
  Mesh,
  PerspectiveCamera,
  RenderTarget,
  ShaderMaterial,
  Vector2,
  Vector4,
  WebGLRenderTarget,
} from 'three'
import { MIN_REFLECTION_TEXTURE_SIZE, REFLECTION_TEXTURE_SIZE_STEP } from './constants'
import {
  applyThirdPersonLayers,
  computeMirrorUvDrawn,
  computeMirrorUvRect,
  fitReflectionCamera,
  getMirrorScreenSize,
  getReflectionTextureSize,
  getVisibleMirrorRect,
  type MirrorRect,
  type ScreenSize,
} from './utils'
import type { WebGPUMirrorMaterialHandle, WebGPUMirrorMaterialParams } from './webgpu'

export interface MirrorReflectorOptions {
  /** 鏡面の幅（ローカル座標） */
  width: number
  /** 鏡面の高さ（ローカル座標） */
  height: number
  textureWidth: number
  textureHeight: number
  color: number
  /**
   * WebGPURenderer 用のマテリアル生成関数（指定時は RenderTarget + NodeMaterial で描く）。
   * 省略時は WebGLRenderer 用の WebGLRenderTarget + ShaderMaterial を使う
   */
  createWebGPUMaterial?: (params: WebGPUMirrorMaterialParams) => WebGPUMirrorMaterialHandle
}

interface WebGPURendererLike {
  coordinateSystem?: CoordinateSystem
  reversedDepthBuffer?: boolean
  getRenderTarget: () => RenderTarget | null
  setRenderTarget: (renderTarget: RenderTarget | null) => void
  getMRT: () => unknown
  setMRT: (mrt: unknown) => void
  autoClear: boolean
  xr: { enabled: boolean }
  getDrawingBufferSize: (target: Vector2) => Vector2
  render: (scene: Scene, camera: Camera) => void
}

type CameraWithViewport = Camera & {
  viewport?: Vector4
  isArrayCamera?: boolean
  cameras?: (Camera & { viewport?: Vector4 })[]
}

/**
 * 反射を描くカメラ。投影行列は fitReflectionCamera が毎回じかに書き込むので、
 * レンダラーなどが updateProjectionMatrix() を呼んでも fov から作り直させない
 */
class ReflectionCamera extends PerspectiveCamera {
  override updateProjectionMatrix(): void {}
}

/**
 * いずれかの鏡が反射を描いている最中か。
 * 反射の中に映る他の鏡は反射を描かない（鏡どうしが互いを映して、描く回数が枚数以上に
 * 増えるのを防ぐ）
 */
let isRenderingReflection = false

/** いま存在する鏡面。反射を描く間、他の鏡を代わりの見た目に切り替えるために持つ */
const liveReflectors = new Set<MirrorReflector>()
const _swapped: MirrorReflector[] = []

const _rect: MirrorRect = { minX: 0, maxX: 0, minY: 0, maxY: 0 }
const _screenSize: ScreenSize = { width: 0, height: 0 }
const _viewport = new Vector4()
const _bufferSize = new Vector2()

const vertexShader = /* glsl */ `
  // 絵が写している範囲（鏡面の UV での左下 xy と大きさ zw）
  uniform vec4 uvRect;
  varying vec2 vUv;

  #include <common>
  #include <logdepthbuf_pars_vertex>

  void main() {
    // 反射カメラは鏡を裏から見るので、絵は左右が逆になっている
    vec2 rectUv = (uv - uvRect.xy) / uvRect.zw;
    vUv = vec2(1.0 - rectUv.x, rectUv.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);

    #include <logdepthbuf_vertex>
  }
`

// 色の乗せ方は three の Reflector と同じ（overlay 合成）
const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform sampler2D tDiffuse;
  // テクスチャのうち絵を描いた範囲（左下から。xy: 大きさ、zw: 読んでよい上限）
  uniform vec4 uvDrawn;
  varying vec2 vUv;

  #include <logdepthbuf_pars_fragment>

  float blendOverlay(float base, float blend) {
    return (base < 0.5 ? (2.0 * base * blend) : (1.0 - 2.0 * (1.0 - base) * (1.0 - blend)));
  }

  vec3 blendOverlay(vec3 base, vec3 blend) {
    return vec3(blendOverlay(base.r, blend.r), blendOverlay(base.g, blend.g), blendOverlay(base.b, blend.b));
  }

  void main() {
    #include <logdepthbuf_fragment>

    // 上限で止めて、描いた範囲の外（前に描いた絵が残っている）をにじませない
    vec4 base = texture2D(tDiffuse, min(vUv * uvDrawn.xy, uvDrawn.zw));
    gl_FragColor = vec4(blendOverlay(base.rgb, color), 1.0);

    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

/**
 * 鏡面。three の Reflector と違い、反射カメラの視錐台を鏡の枠に合わせる。
 *
 * Reflector は見ているカメラの画角まるごとを反射として描き、鏡に映る部分だけを使う。
 * こちらは鏡の枠のうち画面に見えている範囲だけを描くので、その外の物はカリングされ、
 * テクスチャの画素もすべて画面に見えている鏡面に使われる。
 *
 * 鏡面は PlaneGeometry（ローカルの XY 平面・+Z が表）であること。
 */
export class MirrorReflector extends Mesh<BufferGeometry, Material> {
  private readonly webglRenderTarget: WebGLRenderTarget | null = null
  private readonly webgpuRenderTargets: [RenderTarget | null, RenderTarget | null] = [null, null]
  private readonly webgpuHandle: WebGPUMirrorMaterialHandle | null = null
  private readonly reflectionCamera = new ReflectionCamera()

  /**
   * 他の鏡の反射の中に映るとき、この鏡面の代わりに見せるもの（同じ位置に置いた擬似ミラー）。
   * 反射は描かないので、鏡面のままだと前に描いた絵（画面に入ったことが無ければ何も無い絵）が
   * 出てしまう
   */
  nestedFallback: Object3D | null = null

  constructor(geometry: BufferGeometry, options: MirrorReflectorOptions) {
    const { width, height, textureWidth, textureHeight } = options

    let webglRenderTarget: WebGLRenderTarget | null = null
    let webglMaterial: ShaderMaterial | null = null
    let webgpuHandle: WebGPUMirrorMaterialHandle | null = null
    const webgpuTargets: [RenderTarget | null, RenderTarget | null] = [null, null]
    const getWebGPUTarget = (eyeIndex: 0 | 1): RenderTarget => {
      let rt = webgpuTargets[eyeIndex]
      if (!rt) {
        rt = new RenderTarget(textureWidth, textureHeight, {
          samples: 0,
          type: HalfFloatType,
        })
        rt.scissorTest = true
        webgpuTargets[eyeIndex] = rt
      }
      return rt
    }

    let initialMaterial: Material
    if (options.createWebGPUMaterial) {
      webgpuHandle = options.createWebGPUMaterial({
        color: options.color,
        getRenderTarget: getWebGPUTarget,
      })
      initialMaterial = webgpuHandle.material
    } else {
      webglRenderTarget = new WebGLRenderTarget(textureWidth, textureHeight, {
        samples: 0, // Meta Quest (Android Chrome) でのレンダリング不具合回避のため MSAA は無効
        type: HalfFloatType,
      })
      // 絵はテクスチャの左下の一部にだけ描く（大きさは毎回変わる）
      webglRenderTarget.scissorTest = true
      webglMaterial = new ShaderMaterial({
        name: 'MirrorReflectorShader',
        uniforms: {
          color: { value: new Color(options.color) },
          tDiffuse: { value: webglRenderTarget.texture },
          uvRect: { value: new Vector4(0, 0, 1, 1) },
          uvDrawn: { value: new Vector4(1, 1, 1, 1) },
        },
        vertexShader,
        fragmentShader,
      })
      initialMaterial = webglMaterial
    }

    super(geometry, initialMaterial)
    this.webglRenderTarget = webglRenderTarget
    this.webgpuRenderTargets = webgpuTargets
    this.webgpuHandle = webgpuHandle
    liveReflectors.add(this)

    if (webgpuHandle) {
      const handle = webgpuHandle
      this.onBeforeRender = (renderer, scene, camera) => {
        this.renderWebGPUReflection(
          renderer as unknown as WebGPURendererLike,
          scene,
          camera,
          width,
          height,
          textureWidth,
          textureHeight,
          getWebGPUTarget,
          handle,
        )
      }
    } else if (webglRenderTarget && webglMaterial) {
      const renderTarget = webglRenderTarget
      const material = webglMaterial
      this.onBeforeRender = (renderer: WebGLRenderer, scene: Scene, camera: Camera) => {
        this.renderWebGLReflection(
          renderer,
          scene,
          camera,
          width,
          height,
          textureWidth,
          textureHeight,
          renderTarget,
          material,
        )
      }
    }
  }

  private swapOtherReflectors(): void {
    for (const other of liveReflectors) {
      if (other === this || !other.visible || !other.nestedFallback) continue
      other.visible = false
      other.nestedFallback.visible = true
      _swapped.push(other)
    }
  }

  private restoreOtherReflectors(): void {
    for (const other of _swapped) {
      other.visible = true
      if (other.nestedFallback) other.nestedFallback.visible = false
    }
    _swapped.length = 0
  }

  private updateDrawRegion(
    viewer: Camera,
    width: number,
    height: number,
    textureWidth: number,
    textureHeight: number,
    viewportWidth: number,
    viewportHeight: number,
    coordinateSystem: CoordinateSystem,
    reversedDepth: boolean,
    renderTarget: RenderTarget,
    uvRectOut: Vector4,
    uvDrawnOut: Vector4,
  ): boolean {
    // 鏡のうち画面に見えている範囲だけを描く（近づいて一部しか見えないときに粗くしない）
    getVisibleMirrorRect(_rect, viewer, this.matrixWorld, width, height)
    // 裏から見ているときは描かない
    if (
      !fitReflectionCamera(
        this.reflectionCamera,
        viewer,
        this.matrixWorld,
        _rect,
        coordinateSystem,
        reversedDepth,
      )
    ) {
      return false
    }

    computeMirrorUvRect(uvRectOut, _rect, width, height)

    // 鏡が画面上で小さく見えているときは、その大きさまで絵を小さくする。
    // テクスチャは作り直さず、一部の領域にだけ描く
    const screenSize = getMirrorScreenSize(
      _screenSize,
      viewer,
      this.matrixWorld,
      _rect,
      viewportWidth,
      viewportHeight,
    )
    // 測れないとき（矩形の隅がカメラの後ろ）は、すぐ近くにいるので上限で描く
    const drawWidth = getReflectionTextureSize(
      screenSize ? screenSize.width : Number.POSITIVE_INFINITY,
      textureWidth,
      Math.min(MIN_REFLECTION_TEXTURE_SIZE, textureWidth),
      REFLECTION_TEXTURE_SIZE_STEP,
    )
    const drawHeight = getReflectionTextureSize(
      screenSize ? screenSize.height : Number.POSITIVE_INFINITY,
      textureHeight,
      Math.min(MIN_REFLECTION_TEXTURE_SIZE, textureHeight),
      REFLECTION_TEXTURE_SIZE_STEP,
    )
    renderTarget.viewport.set(0, 0, drawWidth, drawHeight)
    renderTarget.scissor.set(0, 0, drawWidth, drawHeight)
    computeMirrorUvDrawn(uvDrawnOut, drawWidth, drawHeight, textureWidth, textureHeight)

    // 見ているカメラのレイヤーを引き継ぎ、三人称視点の構成にする（理由は utils.ts）。
    // VR では左右の目のサブカメラが渡ってくるので、目ごとに設定される
    this.reflectionCamera.layers.mask = viewer.layers.mask
    applyThirdPersonLayers(this.reflectionCamera.layers)
    return true
  }

  private renderWebGLReflection(
    renderer: WebGLRenderer,
    scene: Scene,
    camera: Camera,
    width: number,
    height: number,
    textureWidth: number,
    textureHeight: number,
    renderTarget: WebGLRenderTarget,
    material: ShaderMaterial,
  ): void {
    if (isRenderingReflection) return
    if (scene.overrideMaterial !== null) return

    renderer.getCurrentViewport(_viewport)
    if (
      !this.updateDrawRegion(
        camera,
        width,
        height,
        textureWidth,
        textureHeight,
        _viewport.z,
        _viewport.w,
        camera.coordinateSystem,
        camera.reversedDepth === true,
        renderTarget,
        material.uniforms.uvRect.value as Vector4,
        material.uniforms.uvDrawn.value as Vector4,
      )
    ) {
      return
    }
    material.uniformsNeedUpdate = true

    this.visible = false
    isRenderingReflection = true
    this.swapOtherReflectors()

    const currentRenderTarget = renderer.getRenderTarget()
    const currentXrEnabled = renderer.xr.enabled
    const currentShadowAutoUpdate = renderer.shadowMap.autoUpdate

    try {
      renderer.xr.enabled = false // XR のカメラに差し替えられないようにする
      renderer.shadowMap.autoUpdate = false // 影を描き直さない

      renderer.setRenderTarget(renderTarget)
      // 深度バッファを確実に消せるよう、書き込みを有効にしておく（three #18897）
      renderer.state.buffers.depth.setMask(true)
      if (renderer.autoClear === false) renderer.clear()
      renderer.render(scene, this.reflectionCamera)
    } finally {
      renderer.xr.enabled = currentXrEnabled
      renderer.shadowMap.autoUpdate = currentShadowAutoUpdate
      renderer.setRenderTarget(currentRenderTarget)

      // VR のサブカメラは自分のビューポートを持つので戻す
      const viewport = (camera as CameraWithViewport).viewport
      if (viewport !== undefined) renderer.state.viewport(viewport)

      this.restoreOtherReflectors()
      isRenderingReflection = false
      this.visible = true
    }
  }

  private renderWebGPUReflection(
    renderer: WebGPURendererLike,
    scene: Scene,
    camera: Camera,
    width: number,
    height: number,
    textureWidth: number,
    textureHeight: number,
    getRenderTarget: (eyeIndex: 0 | 1) => RenderTarget,
    handle: WebGPUMirrorMaterialHandle,
  ): void {
    if (isRenderingReflection) return
    if (scene.overrideMaterial !== null) return

    const cam = camera as CameraWithViewport
    const stereoCameras =
      cam.isArrayCamera === true && cam.cameras && cam.cameras.length > 0 ? cam.cameras : null
    // WebXR の左右カメラは XRManager が WebGLCoordinateSystem のまま作るため、
    // レンダラーの座標系・reversedDepth を正本にする
    const coordinateSystem = renderer.coordinateSystem ?? camera.coordinateSystem
    const reversedDepth = renderer.reversedDepthBuffer === true

    renderer.getDrawingBufferSize(_bufferSize)

    if (!stereoCameras) {
      const rt = getRenderTarget(0)
      if (
        !this.updateDrawRegion(
          camera,
          width,
          height,
          textureWidth,
          textureHeight,
          _bufferSize.x,
          _bufferSize.y,
          coordinateSystem,
          reversedDepth,
          rt,
          handle.uvRects[0],
          handle.uvDrawns[0],
        )
      ) {
        return
      }
    }

    this.visible = false
    isRenderingReflection = true
    this.swapOtherReflectors()

    const currentRenderTarget = renderer.getRenderTarget()
    const currentMRT = renderer.getMRT()
    const currentAutoClear = renderer.autoClear
    const currentXrEnabled = renderer.xr.enabled

    try {
      renderer.xr.enabled = false
      renderer.setMRT(null)
      renderer.autoClear = true

      if (!stereoCameras) {
        renderer.setRenderTarget(getRenderTarget(0))
        renderer.render(scene, this.reflectionCamera)
      } else {
        const eyeCount = Math.min(stereoCameras.length, 2)
        for (let i = 0; i < eyeCount; i++) {
          const eyeIndex = i as 0 | 1
          const subCamera = stereoCameras[eyeIndex]
          const rt = getRenderTarget(eyeIndex)
          const vpWidth = subCamera.viewport ? subCamera.viewport.z : _bufferSize.x
          const vpHeight = subCamera.viewport ? subCamera.viewport.w : _bufferSize.y
          if (
            !this.updateDrawRegion(
              subCamera,
              width,
              height,
              textureWidth,
              textureHeight,
              vpWidth,
              vpHeight,
              coordinateSystem,
              reversedDepth,
              rt,
              handle.uvRects[eyeIndex],
              handle.uvDrawns[eyeIndex],
            )
          ) {
            continue
          }
          renderer.setRenderTarget(rt)
          renderer.render(scene, this.reflectionCamera)
        }
      }
    } finally {
      renderer.setMRT(currentMRT)
      renderer.setRenderTarget(currentRenderTarget)
      renderer.autoClear = currentAutoClear
      renderer.xr.enabled = currentXrEnabled
      this.restoreOtherReflectors()
      isRenderingReflection = false
      this.visible = true
    }
  }

  dispose(): void {
    liveReflectors.delete(this)
    this.webglRenderTarget?.dispose()
    for (const rt of this.webgpuRenderTargets) {
      rt?.dispose()
    }
    if (this.webgpuHandle) {
      this.webgpuHandle.dispose()
    } else {
      this.material.dispose()
    }
  }
}
