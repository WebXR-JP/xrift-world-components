import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RoomZoneDefinition } from '../RoomZoneContext'
import { createRoomZoneTracker, type RoomZoneTracker } from '../roomZoneTracker'

/** x の範囲だけで決まる部屋（min 以上 max 未満） */
const room = (id: string, min: number, max: number, name = id): RoomZoneDefinition => ({
  id,
  name,
  contains: ({ x }) => x >= min && x < max,
})

const LOBBY = -100

describe('createRoomZoneTracker', () => {
  let tracker: RoomZoneTracker

  /** 足元が x にある状態で、その時刻に判定する */
  const updateAt = (x: number, ...times: number[]) => {
    for (const nowMs of times) tracker.update({ x, y: 0, z: 0 }, nowMs)
  }
  const currentId = () => tracker.getCurrentZone()?.id ?? null
  /** 時刻 0 から x に居続けて、そこの部屋に入った状態にする */
  const enterAt = (x: number) => updateAt(x, 0, 300)

  beforeEach(() => {
    tracker = createRoomZoneTracker()
  })

  describe('出入り', () => {
    it('はじめはロビー', () => {
      tracker.registerZone(room('a', 0, 10))
      expect(tracker.getCurrentZone()).toBeNull()
    })

    it('0.3 秒続けて中にいたら入る', () => {
      tracker.registerZone(room('a', 0, 10, '01 Meeting'))
      updateAt(5, 1000, 1100, 1200, 1299)
      expect(tracker.getCurrentZone()).toBeNull()

      updateAt(5, 1300)
      expect(tracker.getCurrentZone()).toEqual({ id: 'a', name: '01 Meeting' })
    })

    it('歩いて出たら、5 秒待たずに 0.3 秒でロビーになる', () => {
      tracker.registerZone(room('a', 0, 10))
      enterAt(5)

      updateAt(LOBBY, 1000, 1299)
      expect(currentId()).toBe('a')
      updateAt(LOBBY, 1300)
      expect(currentId()).toBeNull()
    })

    it('ドアの前で行き来している間は切り替わらない', () => {
      tracker.registerZone(room('a', 0, 10))
      const listener = vi.fn()
      tracker.subscribe(listener)

      for (let time = 0; time < 3000; time += 400) {
        updateAt(5, time, time + 100, time + 200)
        updateAt(LOBBY, time + 300)
      }
      expect(currentId()).toBeNull()
      expect(listener).not.toHaveBeenCalled()
    })

    it('部屋の中にいるとき、一瞬だけ外れてもそのまま', () => {
      tracker.registerZone(room('a', 0, 10))
      enterAt(5)

      updateAt(LOBBY, 400, 500, 600)
      updateAt(5, 700)
      // 数え直すので、最初に外れてから 0.3 秒たっていても出ない
      updateAt(LOBBY, 800, 900, 1000)
      expect(currentId()).toBe('a')
    })

    it('隣の部屋へ直接移ると、間にロビーを挟まない', () => {
      tracker.registerZone(room('a', 0, 10))
      tracker.registerZone(room('b', 10, 20))
      enterAt(5)
      const history: (string | null)[] = []
      tracker.subscribe(() => history.push(currentId()))

      updateAt(15, 1000, 1100, 1200, 1300, 1400)
      expect(history).toEqual(['b'])
    })

    it('0.3 秒たつ前に行き先が変わったら、数え直す', () => {
      tracker.registerZone(room('a', 0, 10))
      tracker.registerZone(room('b', 10, 20))
      updateAt(5, 0, 200)
      updateAt(15, 250, 549)
      expect(currentId()).toBeNull()
      updateAt(15, 550)
      expect(currentId()).toBe('b')
    })

    it('別のタブを見ていて 1 秒おきにしか呼ばれなくても、切り替わる', () => {
      tracker.registerZone(room('a', 0, 10))
      updateAt(5, 0)
      expect(currentId()).toBeNull()
      updateAt(5, 1000)
      expect(currentId()).toBe('a')

      updateAt(LOBBY, 2000)
      expect(currentId()).toBe('a')
      updateAt(LOBBY, 3000)
      expect(currentId()).toBeNull()
    })
  })

  describe('重なりと、同じ id の部屋', () => {
    it('重なっているところは、先に登録した部屋になる', () => {
      tracker.registerZone(room('first', 0, 10))
      tracker.registerZone(room('second', 5, 20))
      enterAt(7)
      expect(currentId()).toBe('first')

      updateAt(15, 1000, 1300)
      expect(currentId()).toBe('second')
      // あとから登録した部屋にいても、重なりに入れば先に登録した部屋へ移る
      updateAt(7, 2000, 2300)
      expect(currentId()).toBe('first')
    })

    it('同じ id を複数登録すると、合わせて 1 つの部屋になる', () => {
      tracker.registerZone(room('l-shape', 0, 10))
      tracker.registerZone(room('l-shape', 10, 20))
      enterAt(5)
      const listener = vi.fn()
      tracker.subscribe(listener)

      updateAt(15, 1000, 1300, 1600)
      expect(currentId()).toBe('l-shape')
      expect(listener).not.toHaveBeenCalled()
      expect(tracker.getZones()).toEqual([{ id: 'l-shape', name: 'l-shape' }])
    })

    it('同じ id の順番は、最初に登録した位置で決まる', () => {
      tracker.registerZone(room('a', 0, 10))
      tracker.registerZone(room('b', 20, 40))
      tracker.registerZone(room('a', 20, 30))
      enterAt(25)
      expect(currentId()).toBe('a')
    })

    it('同じ id の片方だけが消えたら、残りの形で判定する（5 秒待たない）', () => {
      tracker.registerZone(room('l-shape', 0, 10))
      const unregister = tracker.registerZone(room('l-shape', 10, 20))
      enterAt(15)

      unregister()
      updateAt(15, 1000, 1299)
      expect(currentId()).toBe('l-shape')
      updateAt(15, 1300)
      expect(currentId()).toBeNull()
    })
  })

  describe('いまの部屋の登録が消えたとき（ワールドの更新）', () => {
    it('5 秒待ってからロビーになる', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      enterAt(5)

      unregister()
      updateAt(5, 1000, 3000, 5999)
      expect(currentId()).toBe('a')
      updateAt(5, 6000)
      expect(currentId()).toBeNull()
    })

    it('1 秒おきにしか呼ばれなくても、5 秒より早くロビーにならない', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      enterAt(5)

      unregister()
      updateAt(5, 1000, 2000, 3000, 4000, 5000)
      expect(currentId()).toBe('a')
      updateAt(5, 6000)
      expect(currentId()).toBeNull()
    })

    it('5 秒以内に登録が戻れば、部屋から出ない', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      enterAt(5)
      const zone = tracker.getCurrentZone()

      unregister()
      updateAt(5, 1000, 5900)
      tracker.registerZone(room('a', 0, 10))
      updateAt(5, 5950, 6000, 6300, 12000)
      expect(tracker.getCurrentZone()).toBe(zone)
    })

    it('登録が戻ったら普通の判定に戻る。外にいれば 0.3 秒でロビーになる', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      enterAt(5)

      unregister()
      updateAt(LOBBY, 1000, 2000)
      tracker.registerZone(room('a', 0, 10))
      // 登録が消えていた間は「外」に数えない
      updateAt(LOBBY, 2100, 2399)
      expect(currentId()).toBe('a')
      updateAt(LOBBY, 2400)
      expect(currentId()).toBeNull()
    })

    it('登録が消えている間に別の部屋に入っていたら、5 秒待たずに移る', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      enterAt(5)

      unregister()
      tracker.registerZone(room('b', 0, 10))
      updateAt(5, 1000, 1299)
      expect(currentId()).toBe('a')
      updateAt(5, 1300)
      expect(currentId()).toBe('b')
    })

    it('続けて行き先の登録も消えたら、そこから 5 秒待つ', () => {
      const unregisterA = tracker.registerZone(room('a', 0, 10))
      const unregisterB = tracker.registerZone(room('b', 10, 20))
      enterAt(5)

      unregisterA()
      updateAt(5, 1000, 4000)
      updateAt(15, 4100, 4400)
      expect(currentId()).toBe('b')
      unregisterB()
      updateAt(15, 4500, 6000, 9499)
      expect(currentId()).toBe('b')
      updateAt(15, 9500)
      expect(currentId()).toBeNull()
    })

    it('消えた部屋は、一覧からはすぐに消える', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      enterAt(5)
      unregister()
      expect(tracker.getZones()).toEqual([])
      expect(currentId()).toBe('a')
    })

    it('外す関数を 2 回呼んでも、あとから登録したものは消えない', () => {
      const unregister = tracker.registerZone(room('a', 0, 10))
      unregister()
      tracker.registerZone(room('a', 0, 10))
      unregister()
      expect(tracker.getZones()).toEqual([{ id: 'a', name: 'a' }])
    })
  })

  describe('名前の変更（外して登録し直す）', () => {
    it('いまの部屋の情報も新しくなり、部屋からは出ない', () => {
      const unregister = tracker.registerZone(room('a', 0, 10, '01 Meeting'))
      enterAt(5)
      const history: (string | null)[] = []
      tracker.subscribe(() => history.push(currentId()))

      unregister()
      tracker.registerZone(room('a', 0, 10, '01 会議中'))
      expect(tracker.getCurrentZone()).toEqual({ id: 'a', name: '01 会議中' })
      updateAt(5, 1000, 7000)
      expect(tracker.getCurrentZone()).toEqual({ id: 'a', name: '01 会議中' })
      expect(history).not.toContain(null)
    })

    it('重なったときの順番は変わらない', () => {
      const unregister = tracker.registerZone(room('first', 0, 10))
      tracker.registerZone(room('second', 0, 10))
      enterAt(5)

      unregister()
      tracker.registerZone(room('first', 0, 10, '新しい名前'))
      updateAt(5, 1000, 1300, 1600)
      expect(currentId()).toBe('first')
      expect(tracker.getZones().map(({ id }) => id)).toEqual(['first', 'second'])
    })

    it('いまいない部屋の名前が変わっても、いまの部屋の参照は変わらない', () => {
      tracker.registerZone(room('a', 0, 10))
      const unregister = tracker.registerZone(room('b', 10, 20))
      enterAt(5)
      const zone = tracker.getCurrentZone()

      unregister()
      tracker.registerZone(room('b', 10, 20, '新しい名前'))
      expect(tracker.getCurrentZone()).toBe(zone)
    })
  })

  describe('作者の間違い', () => {
    beforeEach(() => {
      vi.spyOn(console, 'error').mockImplementation(() => {})
    })
    afterEach(() => {
      vi.restoreAllMocks()
    })

    it('contains が例外を投げたら外とみなし、ログは登録ごとに 1 回だけ出す', () => {
      const broken = (id: string): RoomZoneDefinition => ({
        id,
        name: id,
        contains: () => {
          throw new Error('壊れている')
        },
      })
      tracker.registerZone(broken('a'))
      tracker.registerZone(broken('a'))
      tracker.registerZone(room('b', 0, 10))
      updateAt(5, 0, 100, 200, 300)

      // 壊れた部屋があっても、ほかの部屋の判定は続ける
      expect(currentId()).toBe('b')
      expect(console.error).toHaveBeenCalledTimes(2)
    })

    it('部屋の中にいるときに例外が続いたら、外に出たのと同じ扱いになる', () => {
      let isBroken = false
      tracker.registerZone({
        id: 'a',
        name: 'a',
        contains: () => {
          if (isBroken) throw new Error('壊れている')
          return true
        },
      })
      enterAt(5)
      expect(currentId()).toBe('a')

      isBroken = true
      updateAt(5, 1000, 1300)
      expect(currentId()).toBeNull()
    })

    it.each(['', 'meeting 01', '会議室', 'a/b', 'a\n', 'a'.repeat(33)])(
      '使えない id は、エラーを出して登録しない（%j）',
      (id) => {
        const unregister = tracker.registerZone(room(id, 0, 10))
        expect(console.error).toHaveBeenCalledTimes(1)
        expect(tracker.getZones()).toEqual([])

        enterAt(5)
        expect(currentId()).toBeNull()
        expect(unregister).not.toThrow()
      },
    )

    it.each(['a', 'Meeting_01-A', 'a'.repeat(32)])('使える id は登録する（%s）', (id) => {
      tracker.registerZone(room(id, 0, 10))
      enterAt(5)
      expect(currentId()).toBe(id)
      expect(console.error).not.toHaveBeenCalled()
    })
  })

  describe('参照と購読（useSyncExternalStore で読むため）', () => {
    it('中身が変わるまで、同じ参照を返す', () => {
      tracker.registerZone(room('a', 0, 10))
      enterAt(5)
      const zone = tracker.getCurrentZone()
      const zones = tracker.getZones()

      updateAt(6, 400, 500, 900)
      // 同じ id・同じ名前を足しても、一覧の中身は変わらない
      tracker.registerZone(room('a', 10, 20))
      updateAt(15, 1000, 1300)
      expect(tracker.getCurrentZone()).toBe(zone)
      expect(tracker.getZones()).toBe(zones)
    })

    it('一覧は登録した順に並ぶ', () => {
      tracker.registerZone(room('b', 0, 10, 'B'))
      tracker.registerZone(room('a', 10, 20, 'A'))
      expect(tracker.getZones()).toEqual([
        { id: 'b', name: 'B' },
        { id: 'a', name: 'A' },
      ])
    })

    it('いまの部屋・一覧のどちらかが変わったときだけ知らせる', () => {
      const listener = vi.fn()
      tracker.subscribe(listener)

      const unregister = tracker.registerZone(room('a', 0, 10))
      expect(listener).toHaveBeenCalledTimes(1)

      updateAt(5, 0, 100, 200)
      expect(listener).toHaveBeenCalledTimes(1)
      updateAt(5, 300)
      expect(listener).toHaveBeenCalledTimes(2)
      updateAt(5, 400, 500)
      expect(listener).toHaveBeenCalledTimes(2)

      unregister()
      expect(listener).toHaveBeenCalledTimes(3)
    })

    it('購読をやめると呼ばれない', () => {
      const listener = vi.fn()
      const unsubscribe = tracker.subscribe(listener)
      unsubscribe()
      tracker.registerZone(room('a', 0, 10))
      expect(listener).not.toHaveBeenCalled()
    })
  })
})
