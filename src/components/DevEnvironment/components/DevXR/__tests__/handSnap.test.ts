import { BoxGeometry, Group, Mesh, MeshBasicMaterial, Quaternion, Vector3 } from 'three'
import { describe, expect, it } from 'vitest'
import { Euler } from 'three'
import { LAYERS } from '../../../../../constants/layers'
import { GRABBABLE_USER_DATA_KEY } from '../../../../Grabbable/constants'
import { CONTROLLER_POINTING_ANGLE } from '../constants'

const CONTROLLER_FORWARD = new Vector3(0, 0, -1).applyEuler(new Euler(CONTROLLER_POINTING_ANGLE, 0, 0))
import { computeHandSnapPose, findGrabbableRoot, getBoundsCenterOffset } from '../handSnap'

/** 1辺 size[m] の箱を、掴める物として position に置く */
function grabbableBox(id: string, position: Vector3, size = 0.2): Group {
  const group = new Group()
  group.userData[GRABBABLE_USER_DATA_KEY] = id
  group.position.copy(position)
  const mesh = new Mesh(new BoxGeometry(size, size, size), new MeshBasicMaterial())
  mesh.layers.enable(LAYERS.GRABBABLE)
  group.add(mesh)
  return group
}

describe('findGrabbableRoot', () => {
  it('ID を持つ group を返す', () => {
    const scene = new Group()
    const box = grabbableBox('cup', new Vector3(1, 0, 0))
    scene.add(box)
    expect(findGrabbableRoot(scene, 'cup')).toBe(box)
  })

  it('無ければ null', () => {
    const scene = new Group()
    scene.add(grabbableBox('cup', new Vector3()))
    expect(findGrabbableRoot(scene, 'ball')).toBeNull()
  })
})

describe('getBoundsCenterOffset', () => {
  it('原点から外形の中心へのずれを、物の向きで見た値で返す', () => {
    const group = new Group()
    // 左右非対称（L 字）: 縦の棒と、右へ伸びる横の棒
    const vertical = new Mesh(new BoxGeometry(0.1, 1, 0.1), new MeshBasicMaterial())
    vertical.position.set(0, 0.5, 0)
    const horizontal = new Mesh(new BoxGeometry(1, 0.1, 0.1), new MeshBasicMaterial())
    horizontal.position.set(0.5, 0, 0)
    for (const mesh of [vertical, horizontal]) {
      mesh.layers.enable(LAYERS.GRABBABLE)
      group.add(mesh)
    }
    group.position.set(3, 1, 2)
    group.scale.setScalar(2)
    // Z 軸まわりに 45° 回して置いても、物から見たずれは変わらない（長さはワールドのスケール込み）
    group.quaternion.setFromAxisAngle(new Vector3(0, 0, 1), Math.PI / 4)
    const out = getBoundsCenterOffset(group, new Vector3())
    expect(out.x).toBeCloseTo(0.475 * 2)
    expect(out.y).toBeCloseTo(0.475 * 2)
    expect(out.z).toBeCloseTo(0)
  })

  it('掴める面（GRABBABLE レイヤー）でないメッシュは数えない', () => {
    const group = grabbableBox('cup', new Vector3())
    const helper = new Mesh(new BoxGeometry(10, 10, 10), new MeshBasicMaterial())
    helper.position.set(5, 0, 0)
    group.add(helper)
    expect(getBoundsCenterOffset(group, new Vector3()).length()).toBeCloseTo(0)
  })

  it('外形が無ければ 0', () => {
    expect(getBoundsCenterOffset(new Group(), new Vector3(1, 1, 1)).length()).toBe(0)
  })
})

describe('computeHandSnapPose', () => {
  it('外形の中心を手に合わせ、物の前（-Z）を手の指す向きへ向ける', () => {
    const hand = new Vector3(1, 1.2, -0.5)
    const handQuaternion = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), 0.7)
    const centerOffset = new Vector3(0, 0.3, 0)
    const position = new Vector3()
    const quaternion = new Quaternion()
    computeHandSnapPose(hand, handQuaternion, centerOffset, position, quaternion)

    const center = centerOffset.clone().applyQuaternion(quaternion).add(position)
    expect(center.distanceTo(hand)).toBeCloseTo(0)
    const objectForward = new Vector3(0, 0, -1).applyQuaternion(quaternion)
    const pointing = CONTROLLER_FORWARD.clone().applyQuaternion(handQuaternion)
    expect(objectForward.distanceTo(pointing)).toBeCloseTo(0)
  })
})
