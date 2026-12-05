import { Euler, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { CONTROLLER_POINTING_ANGLE } from '../constants'
import { computeHandSnapPose } from '../handSnap'

const CONTROLLER_FORWARD = new Vector3(0, 0, -1).applyEuler(new Euler(CONTROLLER_POINTING_ANGLE, 0, 0))

describe('computeHandSnapPose', () => {
  it('物の原点を手に合わせ、物の前（-Z）を手の指す向きへ向ける', () => {
    const hand = new Vector3(1, 1.2, -0.5)
    const handQuaternion = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7)
    const position = new Vector3()
    const quaternion = new Quaternion()
    computeHandSnapPose(hand, handQuaternion, position, quaternion)

    expect(position.distanceTo(hand)).toBeCloseTo(0)
    const objectForward = new Vector3(0, 0, -1).applyQuaternion(quaternion)
    const pointing = CONTROLLER_FORWARD.clone().applyQuaternion(handQuaternion)
    expect(objectForward.distanceTo(pointing)).toBeCloseTo(0)
  })
})
