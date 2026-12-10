import { useCallback, useRef, useState } from "react"
import { useFrame } from "@react-three/fiber"
import { CuboidCollider, RigidBody } from "@react-three/rapier"
import type { IntersectionEnterPayload } from "@react-three/rapier"
import type { Mesh } from "three"
import { Grabbable } from "../components/Grabbable"
import type { GrabbableTransform } from "../contexts/GrabbableContext"
import { Mirror } from "../components/Mirror"
import { ScreenShareDisplay } from "../components/ScreenShareDisplay"
import { Seat } from "../components/Seat"
import { Vehicle } from "../components/Vehicle"

const GRABBABLE_BALL_INITIAL: GrabbableTransform = {
  position: { x: 2, y: 0.5, z: -2 },
  rotation: { x: 0, y: 0, z: 0 },
}

/**
 * Grabbable の動作確認用ボール（G で掴む → G で置く）
 * 離した位置はプラットフォームが持つので、state も onMove も要らない
 */
function GrabbableBall() {
  return (
    <Grabbable id="test-ball" transform={GRABBABLE_BALL_INITIAL}>
      <mesh>
        <sphereGeometry args={[0.3, 32, 16]} />
        <meshStandardMaterial color="gold" metalness={0.5} roughness={0.3} />
      </mesh>
    </Grabbable>
  )
}

const GRABBABLE_GUN_INITIAL: GrabbableTransform = {
  position: { x: 3, y: 0.5, z: -2 },
  rotation: { x: 0, y: 0, z: 0 },
}

/**
 * 「使う」（onUseStart / onUseEnd）の動作確認用の棒。
 * 掴んでクリックを押している間だけ赤く光る（押す・離すの両方が届くか）
 */
function UsableStick() {
  const [isUsing, setIsUsing] = useState(false)
  const handleUseStart = useCallback(() => setIsUsing(true), [])
  const handleUseEnd = useCallback(() => setIsUsing(false), [])
  return (
    <Grabbable
      id="test-usable-stick"
      transform={GRABBABLE_GUN_INITIAL}
      onUseStart={handleUseStart}
      onUseEnd={handleUseEnd}
    >
      <mesh>
        <boxGeometry args={[0.08, 0.08, 0.5]} />
        <meshStandardMaterial
          color={isUsing ? "#ff3b30" : "#8e8e93"}
          emissive={isUsing ? "#ff3b30" : "#000000"}
          emissiveIntensity={isUsing ? 0.8 : 0}
        />
      </mesh>
    </Grabbable>
  )
}

const GRABBABLE_CRATE_INITIAL: GrabbableTransform = {
  position: { x: 4, y: 0.25, z: -2 },
  rotation: { x: 0, y: 0, z: 0 },
}

/**
 * 当たり判定のある箱（onGrab / onRelease の動作確認用）。
 * 持っている間は本体が手元へ動くので、当たり判定は持ち上げたら外し、置いたら戻す。
 * 見た目（mesh）は外さないので、持ち上げても作り直されない
 */
function GrabbableCrate() {
  const [isHeld, setIsHeld] = useState(false)
  const handleGrab = useCallback(() => setIsHeld(true), [])
  const handleRelease = useCallback(() => setIsHeld(false), [])
  return (
    <Grabbable
      id="test-crate"
      transform={GRABBABLE_CRATE_INITIAL}
      onGrab={handleGrab}
      onRelease={handleRelease}
    >
      <mesh>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#a2845e" />
      </mesh>
      {!isHeld && (
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[0.25, 0.25, 0.25]} />
        </RigidBody>
      )}
    </Grabbable>
  )
}

const CART_SPEED = 3
const CART_TURN_RATE = 1.8

/**
 * 乗り物の動作確認用カート（運転席に座る → WASD で操縦 → Esc の長押しで降車）
 * ドキュメントの Vehicle の例と同じ作り
 */
function Cart() {
  return (
    <Vehicle
      id="dev-cart"
      position={[3, 0, 1]}
      onDrive={(input, delta, vehicle) => {
        vehicle.translateZ(-input.forward * CART_SPEED * delta)
        vehicle.rotateY(-input.right * CART_TURN_RATE * delta)
      }}
    >
      {/* 車体 */}
      <mesh position={[0, 0.25, 0]}>
        <boxGeometry args={[1.2, 0.3, 2]} />
        <meshStandardMaterial color="tomato" />
      </mesh>
      {/* 車輪 */}
      {(
        [
          [-0.65, 0.2, -0.7],
          [0.65, 0.2, -0.7],
          [-0.65, 0.2, 0.7],
          [0.65, 0.2, 0.7],
        ] as [number, number, number][]
      ).map((position, i) => (
        <mesh key={i} position={position} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.2, 0.2, 0.15, 16]} />
          <meshStandardMaterial color="#333333" />
        </mesh>
      ))}
      {/* 運転席 */}
      <Seat id="dev-cart-driver" driver position={[0, 0.45, -0.35]} exitOffset={{ forward: 0, right: -1.2 }}>
        <mesh>
          <boxGeometry args={[0.5, 0.1, 0.5]} />
          <meshStandardMaterial color="steelblue" />
        </mesh>
      </Seat>
      {/* 同乗席 */}
      <Seat id="dev-cart-back" position={[0, 0.45, 0.55]} exitOffset={{ forward: 0, right: 1.2 }}>
        <mesh>
          <boxGeometry args={[0.5, 0.1, 0.5]} />
          <meshStandardMaterial color="seagreen" />
        </mesh>
      </Seat>
    </Vehicle>
  )
}

const STOOL_HEIGHT = 0.45

/** 普通の椅子の動作確認用スツール（座る → Esc の長押しで降りる） */
function Stool() {
  return (
    <Seat id="dev-stool" position={[-2, STOOL_HEIGHT, 1]}>
      <mesh position={[0, -STOOL_HEIGHT / 2, 0]}>
        <boxGeometry args={[0.5, STOOL_HEIGHT, 0.5]} />
        <meshStandardMaterial color="saddlebrown" />
      </mesh>
    </Seat>
  )
}

const WARP_POINTS = [
  { position: [-5, 0, -5] as [number, number, number], destination: [5, 1, 5] as [number, number, number], color: "#4488ff" },
  { position: [5, 0, -5] as [number, number, number], destination: [-5, 1, -5] as [number, number, number], color: "#ff4488" },
] as const

function WarpPad({ position, destination, color }: { position: [number, number, number]; destination: [number, number, number]; color: string }) {
  const meshRef = useRef<Mesh>(null)

  useFrame((_state, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 2
    }
  })

  const handleIntersection = (payload: IntersectionEnterPayload) => {
    const rb = payload.other.rigidBody
    if (!rb) return
    rb.setTranslation({ x: destination[0], y: destination[1], z: destination[2] }, true)
    rb.setLinvel({ x: 0, y: 0, z: 0 }, true)
  }

  return (
    <group position={position}>
      {/* 見た目 */}
      <mesh ref={meshRef} position={[0, 0.5, 0]}>
        <torusGeometry args={[0.6, 0.1, 8, 24]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.5} />
      </mesh>
      {/* 当たり判定（センサー） */}
      <RigidBody type="fixed" position={[0, 0.5, 0]}>
        <CuboidCollider
          args={[0.8, 1, 0.8]}
          sensor
          onIntersectionEnter={handleIntersection}
        />
      </RigidBody>
    </group>
  )
}

/**
 * Mirror のテストシーン
 */
export function TestScene() {
  return (
    <>
      <ambientLight intensity={0.5} />
      <directionalLight position={[5, 5, 5]} intensity={1} />

      {/* ミラー（奥） */}
      <Mirror position={[0, 1.5, -3]} size={[3, 2]} />

      {/* 画面共有スクリーン（プレースホルダー画像の動作確認用） */}
      {/* assets.xrift.net は app.xrift.net 以外に CORS を許可していないため、
          dev では vite のプロキシ（/xrift-assets → assets.xrift.net）経由で取得 */}
      <ScreenShareDisplay
        id="test-screen"
        position={[4, 1.5, -3]}
        width={3}
        placeholderImageUrl="/xrift-assets/users/fb47fabb-5db8-41bb-9e1e-ed65c3fdbabc/worlds/41100e01-be41-4ee4-81eb-11a30c4f927c/610e10ef479d/thumbnail.jpg"
      />

      {/* 反射確認用のボックス */}
      <mesh position={[0, 0.5, 0]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="tomato" />
      </mesh>

      {/* 掴めるボール */}
      <GrabbableBall />
      <UsableStick />
      <GrabbableCrate />

      {/* 椅子（座る → Esc の長押しで降りる） */}
      <Stool />

      {/* 乗り物カート（運転席で WASD 操縦 → Esc の長押しで降車） */}
      <Cart />

      {/* ワープポイント */}
      {WARP_POINTS.map((wp, i) => (
        <WarpPad key={i} position={wp.position} destination={wp.destination} color={wp.color} />
      ))}

      {/* 床 */}
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#888" />
      </mesh>
    </>
  )
}
