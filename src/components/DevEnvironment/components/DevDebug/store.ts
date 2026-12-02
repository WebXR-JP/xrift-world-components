/** Canvas の中で集めて、外のデバッグウィンドウに出す描画の統計 */
export interface DevRenderStats {
  geometries: number
  textures: number
  textureMemoryMB: number
  geometryMemoryMB: number
}

/**
 * DevEnvironment 用のデバッグ表示のストア（React 非依存）。
 * 統計は Canvas の中（RenderStatsCollector）でしか取れず、ウィンドウは Canvas の外の DOM なので、ここで受け渡す。
 * 表示のオン・オフは本番のデバッグウィンドウと同じく localStorage に残す
 */
export interface DevDebugStore {
  subscribe: (listener: () => void) => () => void
  isVisible: () => boolean
  toggleVisible: () => void
  getStats: () => DevRenderStats
  setStats: (stats: DevRenderStats) => void
}

export const DEV_DEBUG_VISIBLE_KEY = 'xrift-dev-debug-window'

const EMPTY_STATS: DevRenderStats = {
  geometries: 0,
  textures: 0,
  textureMemoryMB: 0,
  geometryMemoryMB: 0,
}

function readVisible(): boolean {
  try {
    return window.localStorage.getItem(DEV_DEBUG_VISIBLE_KEY) === 'true'
  } catch {
    return false
  }
}

function writeVisible(visible: boolean): void {
  try {
    window.localStorage.setItem(DEV_DEBUG_VISIBLE_KEY, String(visible))
  } catch {
    // 保存できなくても、開いている間は切り替えられればよい
  }
}

export function createDevDebugStore(): DevDebugStore {
  let visible = readVisible()
  let stats = EMPTY_STATS
  const listeners = new Set<() => void>()
  const notify = () => {
    for (const listener of listeners) listener()
  }

  return {
    subscribe: (listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    isVisible: () => visible,
    toggleVisible: () => {
      visible = !visible
      writeVisible(visible)
      notify()
    },
    getStats: () => stats,
    setStats: (next) => {
      stats = next
      notify()
    },
  }
}
