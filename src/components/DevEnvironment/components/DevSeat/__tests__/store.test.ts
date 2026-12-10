import { describe, expect, it } from 'vitest'
import { createDevSeatStore } from '../store'

describe('createDevSeatStore の降りる要求', () => {
  it('座っている間の leaveSeat は一度だけ取り出せる', () => {
    const store = createDevSeatStore()
    store.sit('seat-1')
    store.contextValue.leaveSeat()
    expect(store.consumeLeaveRequest()).toBe(true)
    expect(store.consumeLeaveRequest()).toBe(false)
  })

  it('座っていないときの leaveSeat は無視する（あとで座った瞬間に降りない）', () => {
    const store = createDevSeatStore()
    store.contextValue.leaveSeat()
    store.sit('seat-1')
    expect(store.consumeLeaveRequest()).toBe(false)
  })

  it('立ち上がると残っていた要求は消える', () => {
    const store = createDevSeatStore()
    store.sit('seat-1')
    store.contextValue.leaveSeat()
    store.standUp()
    store.sit('seat-2')
    expect(store.consumeLeaveRequest()).toBe(false)
  })
})
