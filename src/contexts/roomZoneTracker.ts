import type { Position3D } from '../types/movement'
import type { RoomZoneContextValue, RoomZoneDefinition, RoomZoneInfo } from './RoomZoneContext'

/** 部屋の id に使える文字。サーバーも同じ決まりで見ている */
const ROOM_ZONE_ID_PATTERN = /^[A-Za-z0-9_-]{1,32}$/

/** 同じ部屋（またはロビー）に続けてこれだけ居たら切り替える。ドアの前で行き来しても、ばたつかない */
const SWITCH_DELAY_MS = 300

/**
 * いまの部屋の登録が消えてから、ロビーにするまで待つ長さ。
 * ワールドの更新では登録がいったん消える。待たないと、会議中の全員が一瞬ロビーに出て、会話が外に漏れる
 */
const UNREGISTERED_GRACE_MS = 5000

/**
 * 部屋の出入りの判定。`XRiftProvider` の `roomZoneImplementation` にそのまま渡せる。
 * 本体（xrift-frontend）と DevEnvironment で同じものを使う（React に依存しない）
 */
export interface RoomZoneTracker extends RoomZoneContextValue {
  /**
   * 登録されている部屋を、登録した順に返す。同じ id の登録は 1 つにまとめる。
   * 中身が変わるまで同じ参照を返す
   */
  getZones: () => readonly RoomZoneInfo[]
  /**
   * 自分の位置から、いまいる部屋を決める。0.1 秒ごとにタイマーから呼ぶ（useFrame は別のタブを見ている間止まる）。
   * 別のタブを見ている間にブラウザが 1 秒ごとに間引いても、正しく切り替わる
   * @param position 自分の足元の位置（ワールド座標）
   * @param nowMs いまの時刻。巻き戻らない `performance.now()` を渡す
   */
  update: (position: Position3D, nowMs: number) => void
}

interface Registration {
  name: string
  contains: RoomZoneDefinition['contains']
  /** contains の例外をログに出したか。0.1 秒ごとに呼ぶので、出すのは 1 回だけにする */
  hasLoggedError: boolean
}

function isInside(id: string, registration: Registration, position: Position3D): boolean {
  try {
    return registration.contains(position)
  } catch (error) {
    if (!registration.hasLoggedError) {
      registration.hasLoggedError = true
      console.error(
        `[RoomZone] 部屋の contains で例外が発生したので、部屋の外として扱います（id: ${id}）`,
        error,
      )
    }
    return false
  }
}

export function createRoomZoneTracker(): RoomZoneTracker {
  // id ごとの登録。Map は入れた順に並ぶので、部屋の順番は、その id を最初に登録した順になる。
  // 登録が空になった id も、次の update までは残す。名前を変えたときの登録し直しで、順番が後ろに回らないようにするため
  const registrationsById = new Map<string, Registration[]>()
  const listeners = new Set<() => void>()
  let zones: readonly RoomZoneInfo[] = []
  let currentZone: RoomZoneInfo | null = null
  /** 次に移りそうな部屋（id が null ならロビー）と、そこに居ると分かった時刻 */
  let candidate: { id: string | null; since: number } | null = null
  /** いまの部屋の登録が消えていると分かった時刻 */
  let unregisteredSince: number | null = null

  const notify = () => {
    for (const listener of listeners) listener()
  }

  /** 登録が変わったあとに、部屋の一覧と、いまの部屋の名前を合わせる */
  const syncZones = () => {
    const nextZones = [...registrationsById]
      .filter(([, registrations]) => registrations.length > 0)
      .map(([id, registrations]) => ({ id, name: registrations[0].name }))
    const isSame =
      nextZones.length === zones.length &&
      nextZones.every(({ id, name }, index) => id === zones[index].id && name === zones[index].name)
    if (isSame) return
    zones = nextZones
    // 登録が消えただけなら、いまの部屋はそのまま残す（ロビーにするかは update で決める）
    const registered = zones.find(({ id }) => id === currentZone?.id)
    if (registered && registered.name !== currentZone?.name) currentZone = registered
    notify()
  }

  const findZoneId = (position: Position3D): string | null => {
    for (const [id, registrations] of registrationsById) {
      if (registrations.some((registration) => isInside(id, registration, position))) return id
    }
    return null
  }

  const switchTo = (nextId: string | null) => {
    candidate = null
    unregisteredSince = null
    currentZone = zones.find(({ id }) => id === nextId) ?? null
    notify()
  }

  return {
    registerZone: ({ id, name, contains }) => {
      if (!ROOM_ZONE_ID_PATTERN.test(id)) {
        console.error(
          `[RoomZone] 部屋の id に使えるのは英数字と - _ の 32 文字までです。この部屋は登録しません（id: ${id}）`,
        )
        return () => {}
      }
      const registration: Registration = { name, contains, hasLoggedError: false }
      registrationsById.set(id, [...(registrationsById.get(id) ?? []), registration])
      syncZones()

      return () => {
        const registrations = registrationsById.get(id) ?? []
        registrationsById.set(id, registrations.filter((other) => other !== registration))
        syncZones()
      }
    },
    getCurrentZone: () => currentZone,
    getZones: () => zones,
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    update: (position, nowMs) => {
      for (const [id, registrations] of registrationsById) {
        if (registrations.length === 0) registrationsById.delete(id)
      }
      const currentId = currentZone?.id ?? null
      const nextId = findZoneId(position)

      if (currentId === null || registrationsById.has(currentId)) unregisteredSince = null
      else unregisteredSince ??= nowMs

      if (nextId === currentId) {
        candidate = null
        return
      }

      // 歩いて出たのではなく、いまの部屋の登録が消えただけ。戻ってくるのを待つ
      if (nextId === null && unregisteredSince !== null) {
        candidate = null
        if (nowMs - unregisteredSince >= UNREGISTERED_GRACE_MS) switchTo(null)
        return
      }

      if (!candidate || candidate.id !== nextId) candidate = { id: nextId, since: nowMs }
      if (nowMs - candidate.since >= SWITCH_DELAY_MS) switchTo(nextId)
    },
  }
}
