import { useEffect } from 'react'
import { useThree } from '@react-three/fiber'
import type { DevDebugStore } from './store'
import { calculateGeometryMemoryMB, calculateTextureMemoryMB } from './utils'

interface Props {
  store: DevDebugStore
}

/** 本番と同じく 2 秒ごとに数える（シーン全体をたどるので、毎フレームはやらない） */
const COLLECT_INTERVAL_MS = 2000

/** Canvas の中で描画の統計を集める。デバッグウィンドウを出している間だけ置く */
export function RenderStatsCollector({ store }: Props) {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const collect = () => {
      store.setStats({
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
        textureMemoryMB: calculateTextureMemoryMB(scene),
        geometryMemoryMB: calculateGeometryMemoryMB(scene),
      })
    }
    collect()
    const interval = setInterval(collect, COLLECT_INTERVAL_MS)
    return () => clearInterval(interval)
  }, [gl, scene, store])

  return null
}
