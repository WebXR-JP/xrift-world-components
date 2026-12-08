import { type FC, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { DoubleSide, Euler, Group, Quaternion, Vector3 } from 'three'
import { float, uv } from 'three/tsl'
import { MeshBasicNodeMaterial } from 'three/webgpu'
import { useSpawnPointContext } from '../../contexts/SpawnPointContext'

// ワールド座標取得用の一時変数（毎フレーム生成を避けるため）
const _worldPos = new Vector3()
const _worldQuat = new Quaternion()
const _euler = new Euler()

export interface SpawnPointProps {
  /** スポーン位置 [x, y, z] */
  position?: [number, number, number]
  /** スポーン時の向き（度数法 0-360） */
  yaw?: number
}

/**
 * ワールド内のリスポーン地点を指定するコンポーネント
 * ワールド作成者がこのコンポーネントを配置することで、
 * プラットフォーム側がプレイヤーのスポーン位置を取得できる
 *
 * @example
 * // ワールド側での使用例
 * <SpawnPoint position={[0, 0, 5]} yaw={180} />
 *
 * @note
 * - 開発時（import.meta.env.DEV === true）のみヘルパー表示が有効になります
 * - 本番ビルドにはヘルパーのコードが含まれません
 * - 1つのワールドに複数のSpawnPointがある場合、最後に設定されたものが有効になります
 */
export const SpawnPoint: FC<SpawnPointProps> = ({
  position = [0, 0, 0],
  yaw = 0,
}) => {
  const { setSpawnPoint } = useSpawnPointContext()
  const groupRef = useRef<Group>(null)
  const yawRad = (yaw * Math.PI) / 180

  // 初回のみワールド座標を取得するためのフラグ
  const initializedRef = useRef(false)

  useFrame(() => {
    if (initializedRef.current || !groupRef.current) return
    initializedRef.current = true

    // ワールド座標を取得
    groupRef.current.getWorldPosition(_worldPos)
    groupRef.current.getWorldQuaternion(_worldQuat)

    // クォータニオンからyaw（Y軸回転）を抽出
    _euler.setFromQuaternion(_worldQuat, 'YXZ')
    const worldYawRad = _euler.y
    const worldYawDeg = (worldYawRad * 180) / Math.PI

    // ワールド座標（度数法に変換、0-360に正規化）
    const normalizedYaw = ((worldYawDeg % 360) + 360) % 360
    const worldPosition: [number, number, number] = [
      _worldPos.x,
      _worldPos.y,
      _worldPos.z,
    ]

    setSpawnPoint({ position: worldPosition, yaw: normalizedYaw })
  })

  // Vite以外の環境では import.meta.env が存在しない可能性があるため安全にアクセス
  const isDev = typeof import.meta !== 'undefined' && import.meta.env?.DEV

  const gradientMaterial = useMemo(() => {
    if (!isDev) return null
    const material = new MeshBasicNodeMaterial({
      color: '#00ff87',
      transparent: true,
      side: DoubleSide,
      depthWrite: false,
    })
    material.opacityNode = float(0.5).mul(float(1).sub(uv().y))
    return material
  }, [isDev])

  useEffect(() => {
    return () => {
      gradientMaterial?.dispose()
    }
  }, [gradientMaterial])

  return (
    <group ref={groupRef} position={position} rotation={[0, yawRad, 0]}>
      {isDev && gradientMaterial && (
        <>
          {/* 半透明の円柱（下から上にかけて透明度が増す） */}
          <mesh position={[0, 0.375, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 0.75, 32, 1, true]} />
            <primitive object={gradientMaterial} attach="material" />
          </mesh>

          {/* 矢印（向きを示す） */}
          <group rotation={[0, Math.PI, 0]}>
            {/* 矢印の軸 */}
            <mesh position={[0, 0.3, -0.05]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.03, 0.03, 0.4, 15]} />
              <meshBasicMaterial color="#00ff88" />
            </mesh>
            {/* 矢印の先端 */}
            <mesh position={[0, 0.3, 0.22]} rotation={[Math.PI / 2, 0, 0]}>
              <coneGeometry args={[0.08, 0.15, 8]} />
              <meshBasicMaterial color="#00ff88" />
            </mesh>
          </group>
        </>
      )}
    </group>
  )
}
