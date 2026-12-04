import {
  ArrayCamera,
  Camera,
  Group,
  Material,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  PlaneGeometry,
  RenderTarget,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLCoordinateSystem,
  WebGLRenderer,
  WebGPUCoordinateSystem,
} from 'three'
import { describe, expect, it, vi } from 'vitest'
import { LAYERS } from '../../../constants/layers'
import { MirrorReflector } from '../reflector'
import { createWebGPUFallbackMaterial, createWebGPUMirrorMaterial } from '../webgpu'

function createCamera(position: [number, number, number], viewport?: Vector4): PerspectiveCamera {
  const camera = new PerspectiveCamera(60, 16 / 9, 0.1, 1000)
  camera.position.set(...position)
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  if (viewport) {
    ;(camera as PerspectiveCamera & { viewport?: Vector4 }).viewport = viewport
  }
  return camera
}

function createMockWebGPURenderer(coordinateSystem = WebGPUCoordinateSystem) {
  const initialRt = new RenderTarget(1, 1)
  const initialMrt = { name: 'initial-mrt' }
  let activeRt: RenderTarget | null = initialRt
  let activeMrt: unknown = initialMrt
  const renderCalls: Array<{
    renderTarget: RenderTarget | null
    mrt: unknown
    xrEnabled: boolean
    autoClear: boolean
    camera: Camera
    coordinateSystem: number
    mirrorNearNdcZ: number
    inFrontNdcZ: number
    viewport?: Vector4
    scissor?: Vector4
    thirdPersonEnabled: boolean
    firstPersonEnabled: boolean
  }> = []

  const renderer = {
    isWebGPURenderer: true,
    coordinateSystem,
    reversedDepthBuffer: false,
    autoClear: false,
    xr: { enabled: true },
    getRenderTarget: vi.fn(() => activeRt),
    setRenderTarget: vi.fn((rt: RenderTarget | null) => {
      activeRt = rt
    }),
    getMRT: vi.fn(() => activeMrt),
    setMRT: vi.fn((mrt: unknown) => {
      activeMrt = mrt
    }),
    getDrawingBufferSize: vi.fn((target: Vector2) => target.set(1280, 720)),
    render: vi.fn((_scene: Scene, cam: Camera) => {
      renderCalls.push({
        renderTarget: activeRt,
        mrt: activeMrt,
        xrEnabled: renderer.xr.enabled,
        autoClear: renderer.autoClear,
        camera: cam,
        coordinateSystem: cam.coordinateSystem,
        mirrorNearNdcZ: new Vector3(0, 0, 0).project(cam).z,
        inFrontNdcZ: new Vector3(0, 0, 0.1).project(cam).z,
        viewport: activeRt?.viewport.clone(),
        scissor: activeRt?.scissor.clone(),
        thirdPersonEnabled: cam.layers.isEnabled(LAYERS.THIRD_PERSON_ONLY),
        firstPersonEnabled: cam.layers.isEnabled(LAYERS.FIRST_PERSON_ONLY),
      })
    }),
  }

  return {
    renderer,
    initialRt,
    initialMrt,
    renderCalls,
    getActiveRt: () => activeRt,
    getActiveMrt: () => activeMrt,
  }
}

function createMockWebGLRenderer() {
  const initialRt = null
  let activeRt: RenderTarget | null = initialRt
  const setMask = vi.fn()
  const setViewportState = vi.fn()
  const clear = vi.fn()
  const renderCalls: Array<{
    renderTarget: RenderTarget | null
    xrEnabled: boolean
    shadowAutoUpdate: boolean
  }> = []

  const renderer = {
    autoClear: false,
    xr: { enabled: true },
    shadowMap: { autoUpdate: true },
    state: {
      buffers: { depth: { setMask } },
      viewport: setViewportState,
    },
    getCurrentViewport: vi.fn((target: Vector4) => target.set(0, 0, 1280, 720)),
    getRenderTarget: vi.fn(() => activeRt),
    setRenderTarget: vi.fn((rt: RenderTarget | null) => {
      activeRt = rt
    }),
    clear,
    render: vi.fn(() => {
      renderCalls.push({
        renderTarget: activeRt,
        xrEnabled: renderer.xr.enabled,
        shadowAutoUpdate: renderer.shadowMap.autoUpdate,
      })
    }),
  }

  return { renderer, renderCalls, setMask, setViewportState, clear, getActiveRt: () => activeRt }
}

describe('MirrorReflector (WebGPU)', () => {
  it('単眼描画で renderer.state / getCurrentViewport を使わず、MRT・RT・XR・可視性を復元する', () => {
    const geometry = new PlaneGeometry(4, 2)
    const reflector = new MirrorReflector(geometry, {
      width: 4,
      height: 2,
      textureWidth: 512,
      textureHeight: 256,
      color: 0xcccccc,
      createWebGPUMaterial: createWebGPUMirrorMaterial,
    })

    const scene = new Scene()
    scene.add(reflector)
    reflector.updateMatrixWorld(true)

    const camera = createCamera([0, 0, 3])
    camera.coordinateSystem = WebGPUCoordinateSystem
    camera.layers.enable(LAYERS.FIRST_PERSON_ONLY)
    camera.layers.disable(LAYERS.THIRD_PERSON_ONLY)

    const mock = createMockWebGPURenderer()
    reflector.onBeforeRender(
      mock.renderer as unknown as WebGLRenderer,
      scene,
      camera,
      geometry,
      reflector.material,
      new Group(),
    )

    expect(mock.renderCalls).toHaveLength(1)
    const call = mock.renderCalls[0]
    expect(call.mrt).toBeNull()
    expect(call.xrEnabled).toBe(false)
    expect(call.autoClear).toBe(true)
    expect(call.renderTarget).toBeInstanceOf(RenderTarget)
    expect(call.viewport?.z).toBeGreaterThan(0)
    expect(call.viewport?.w).toBeGreaterThan(0)
    expect(call.scissor?.equals(call.viewport!)).toBe(true)
    expect(call.firstPersonEnabled).toBe(false)
    expect(call.thirdPersonEnabled).toBe(true)

    // 描画後の状態復元
    expect(mock.getActiveRt()).toBe(mock.initialRt)
    expect(mock.getActiveMrt()).toBe(mock.initialMrt)
    expect(mock.renderer.xr.enabled).toBe(true)
    expect(mock.renderer.autoClear).toBe(false)
    expect(reflector.visible).toBe(true)

    geometry.dispose()
    reflector.dispose()
  })

  it('鏡の裏側からは反射を描かない', () => {
    const geometry = new PlaneGeometry(4, 2)
    const reflector = new MirrorReflector(geometry, {
      width: 4,
      height: 2,
      textureWidth: 256,
      textureHeight: 128,
      color: 0xcccccc,
      createWebGPUMaterial: createWebGPUMirrorMaterial,
    })

    const scene = new Scene()
    scene.add(reflector)
    reflector.updateMatrixWorld(true)

    const camera = createCamera([0, 0, -2])
    const mock = createMockWebGPURenderer()
    reflector.onBeforeRender(
      mock.renderer as unknown as WebGLRenderer,
      scene,
      camera,
      geometry,
      reflector.material,
      new Group(),
    )

    expect(mock.renderCalls).toHaveLength(0)
    expect(mock.renderer.setRenderTarget).not.toHaveBeenCalled()
    expect(reflector.visible).toBe(true)

    geometry.dispose()
    reflector.dispose()
  })

  it('scene.overrideMaterial があるときは反射を描かない', () => {
    const geometry = new PlaneGeometry(4, 2)
    const reflector = new MirrorReflector(geometry, {
      width: 4,
      height: 2,
      textureWidth: 256,
      textureHeight: 128,
      color: 0xcccccc,
      createWebGPUMaterial: createWebGPUMirrorMaterial,
    })

    const scene = new Scene()
    scene.overrideMaterial = new MeshBasicMaterial()
    scene.add(reflector)
    reflector.updateMatrixWorld(true)

    const mock = createMockWebGPURenderer()
    reflector.onBeforeRender(
      mock.renderer as unknown as WebGLRenderer,
      scene,
      createCamera([0, 0, 2]),
      geometry,
      reflector.material,
      new Group(),
    )

    expect(mock.renderCalls).toHaveLength(0)

    scene.overrideMaterial.dispose()
    geometry.dispose()
    reflector.dispose()
  })

  it('他の鏡の nestedFallback を切り替え、例外発生時も状態と可視性を復元する', () => {
    const geomA = new PlaneGeometry(4, 2)
    const geomB = new PlaneGeometry(4, 2)
    let capturedUvRects: [Vector4, Vector4] | null = null

    const reflectorA = new MirrorReflector(geomA, {
      width: 4,
      height: 2,
      textureWidth: 256,
      textureHeight: 128,
      color: 0xcccccc,
      createWebGPUMaterial: (params) => {
        const handle = createWebGPUMirrorMaterial(params)
        capturedUvRects = handle.uvRects
        return handle
      },
    })
    const reflectorB = new MirrorReflector(geomB, {
      width: 4,
      height: 2,
      textureWidth: 256,
      textureHeight: 128,
      color: 0xcccccc,
      createWebGPUMaterial: createWebGPUMirrorMaterial,
    })
    const fallbackB = new Mesh(geomB, new MeshBasicMaterial())
    fallbackB.visible = false
    reflectorB.nestedFallback = fallbackB

    const scene = new Scene()
    scene.add(reflectorA, reflectorB, fallbackB)
    scene.updateMatrixWorld(true)

    const mock = createMockWebGPURenderer()
    let duringRenderAVisible: boolean | null = null
    let duringRenderBVisible: boolean | null = null
    let duringRenderFallbackBVisible: boolean | null = null

    mock.renderer.render.mockImplementation(() => {
      duringRenderAVisible = reflectorA.visible
      duringRenderBVisible = reflectorB.visible
      duringRenderFallbackBVisible = fallbackB.visible
      // 再入ガードの確認（ネストされた鏡を描こうとしても増えない）
      reflectorB.onBeforeRender(
        mock.renderer as unknown as WebGLRenderer,
        scene,
        createCamera([0, 0, 2]),
        geomB,
        reflectorB.material,
        new Group(),
      )
      throw new Error('simulated render error')
    })

    expect(() =>
      reflectorA.onBeforeRender(
        mock.renderer as unknown as WebGLRenderer,
        scene,
        createCamera([0, 0, 2]),
        geomA,
        reflectorA.material,
        new Group(),
      ),
    ).toThrow('simulated render error')

    expect(duringRenderAVisible).toBe(false)
    expect(duringRenderBVisible).toBe(false)
    expect(duringRenderFallbackBVisible).toBe(true)
    expect(mock.renderer.render).toHaveBeenCalledTimes(1)
    expect(capturedUvRects).not.toBeNull()

    // 例外後もすべて元に戻る
    expect(reflectorA.visible).toBe(true)
    expect(reflectorB.visible).toBe(true)
    expect(fallbackB.visible).toBe(false)
    expect(mock.getActiveRt()).toBe(mock.initialRt)
    expect(mock.getActiveMrt()).toBe(mock.initialMrt)
    expect(mock.renderer.xr.enabled).toBe(true)

    geomA.dispose()
    geomB.dispose()
    ;(fallbackB.material as Material).dispose()
    reflectorA.dispose()
    reflectorB.dispose()
  })

  it('VR ステレオ ArrayCamera では左右の目それぞれを別の RenderTarget と uvRect/uvDrawn に描く', () => {
    const geometry = new PlaneGeometry(4, 2)
    let capturedHandle: ReturnType<typeof createWebGPUMirrorMaterial> | null = null

    const reflector = new MirrorReflector(geometry, {
      width: 4,
      height: 2,
      textureWidth: 512,
      textureHeight: 256,
      color: 0xcccccc,
      createWebGPUMaterial: (params) => {
        const handle = createWebGPUMirrorMaterial(params)
        capturedHandle = handle
        return handle
      },
    })

    const scene = new Scene()
    scene.add(reflector)
    reflector.updateMatrixWorld(true)

    const leftEye = createCamera([-0.3, 0, 0.5], new Vector4(0, 0, 800, 600))
    const rightEye = createCamera([0.8, 0, 1.5], new Vector4(800, 0, 400, 300))
    const arrayCamera = new ArrayCamera([leftEye, rightEye])

    const mock = createMockWebGPURenderer()
    reflector.onBeforeRender(
      mock.renderer as unknown as WebGLRenderer,
      scene,
      arrayCamera,
      geometry,
      reflector.material,
      new Group(),
    )

    expect(mock.renderCalls).toHaveLength(2)
    const target0 = mock.renderCalls[0].renderTarget!
    const target1 = mock.renderCalls[1].renderTarget!
    expect(target0).toBeInstanceOf(RenderTarget)
    expect(target1).toBeInstanceOf(RenderTarget)
    expect(target0).not.toBe(target1)

    // 目ごとに uvRect と uvDrawn が独立に更新される
    expect(capturedHandle!.uvRects[0].equals(capturedHandle!.uvRects[1])).toBe(false)
    expect(capturedHandle!.uvDrawns[0].equals(capturedHandle!.uvDrawns[1])).toBe(false)

    const disposeSpy0 = vi.spyOn(target0, 'dispose')
    const disposeSpy1 = vi.spyOn(target1, 'dispose')
    geometry.dispose()
    reflector.dispose()
    expect(disposeSpy0).toHaveBeenCalledTimes(1)
    expect(disposeSpy1).toHaveBeenCalledTimes(1)
  })

  it('WebGPU VR で XR のサブカメラが WebGLCoordinateSystem のままでも反射カメラを WebGPUCoordinateSystem に揃えて手前がクリップされないようにする', () => {
    const geometry = new PlaneGeometry(4, 2)
    const reflector = new MirrorReflector(geometry, {
      width: 4,
      height: 2,
      textureWidth: 512,
      textureHeight: 256,
      color: 0xcccccc,
      createWebGPUMaterial: createWebGPUMirrorMaterial,
    })

    const scene = new Scene()
    scene.add(reflector)
    reflector.updateMatrixWorld(true)

    // XRManager は subCamera.coordinateSystem を WebGLCoordinateSystem (2000) のままにする
    const leftEye = createCamera([-0.03, 0, 2], new Vector4(0, 0, 1000, 1000))
    const rightEye = createCamera([0.03, 0, 2], new Vector4(1000, 0, 1000, 1000))
    expect(leftEye.coordinateSystem).toBe(WebGLCoordinateSystem)
    expect(rightEye.coordinateSystem).toBe(WebGLCoordinateSystem)
    const arrayCamera = new ArrayCamera([leftEye, rightEye])

    const mock = createMockWebGPURenderer(WebGPUCoordinateSystem)
    reflector.onBeforeRender(
      mock.renderer as unknown as WebGLRenderer,
      scene,
      arrayCamera,
      geometry,
      reflector.material,
      new Group(),
    )

    expect(mock.renderCalls).toHaveLength(2)
    for (const call of mock.renderCalls) {
      expect(call.coordinateSystem).toBe(WebGPUCoordinateSystem)
      // 鏡面 (z=0) が WebGPU の near (ndc.z = 0) に乗り、鏡の 0.1m 手前 (z=0.1) がクリップされない
      expect(call.mirrorNearNdcZ).toBeCloseTo(0)
      expect(call.inFrontNdcZ).toBeGreaterThan(0)
    }

    geometry.dispose()
    reflector.dispose()
  })
})

describe('WebGPU NodeMaterials', () => {
  it('createWebGPUMirrorMaterial と createWebGPUFallbackMaterial が NodeMaterial を返す', () => {
    const rt = new RenderTarget(64, 64)
    const mirrorHandle = createWebGPUMirrorMaterial({
      color: 0xcccccc,
      getRenderTarget: () => rt,
    })
    const fallbackMaterial = createWebGPUFallbackMaterial(0xcccccc)

    expect((mirrorHandle.material as Material & { isNodeMaterial?: boolean }).isNodeMaterial).toBe(
      true,
    )
    expect((mirrorHandle.material as Material & { colorNode?: unknown }).colorNode).toBeTruthy()
    expect((fallbackMaterial as Material & { isNodeMaterial?: boolean }).isNodeMaterial).toBe(true)
    expect((fallbackMaterial as Material & { colorNode?: unknown }).colorNode).toBeTruthy()

    mirrorHandle.dispose()
    fallbackMaterial.dispose()
    rt.dispose()
  })
})

describe('MirrorReflector (WebGL)', () => {
  it('createWebGPUMaterial 未指定時は ShaderMaterial を使い、従来の描画経路で動く', () => {
    const geometry = new PlaneGeometry(4, 2)
    const reflector = new MirrorReflector(geometry, {
      width: 4,
      height: 2,
      textureWidth: 512,
      textureHeight: 256,
      color: 0xcccccc,
    })
    expect(reflector.material).toBeInstanceOf(ShaderMaterial)

    const scene = new Scene()
    scene.add(reflector)
    reflector.updateMatrixWorld(true)

    const cameraViewport = new Vector4(0, 0, 640, 480)
    const camera = createCamera([0, 0, 3], cameraViewport)
    const mock = createMockWebGLRenderer()

    reflector.onBeforeRender(
      mock.renderer as unknown as WebGLRenderer,
      scene,
      camera,
      geometry,
      reflector.material,
      new Group(),
    )

    expect(mock.renderCalls).toHaveLength(1)
    expect(mock.renderCalls[0].xrEnabled).toBe(false)
    expect(mock.renderCalls[0].shadowAutoUpdate).toBe(false)
    expect(mock.setMask).toHaveBeenCalledWith(true)
    expect(mock.clear).toHaveBeenCalledTimes(1)
    expect(mock.setViewportState).toHaveBeenCalledWith(cameraViewport)
    expect(mock.renderer.xr.enabled).toBe(true)
    expect(mock.renderer.shadowMap.autoUpdate).toBe(true)
    expect(mock.getActiveRt()).toBeNull()

    geometry.dispose()
    reflector.dispose()
  })
})
