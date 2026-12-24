import { NAVIGATE_TEXTS } from '../../constants/navigateTexts'
import type { ConfirmOptions } from '../../contexts/ConfirmContext'
import type { InstanceInfo } from '../../contexts/InstanceContext'
import type { Language } from '../../contexts/LanguageContext'
import type { WorldInfo } from '../../contexts/WorldContext'
import { TEXTS } from './constants'
import type { PortalInfo, PortalTarget } from './types'

/**
 * パーティクルの初期位置を生成する
 * 渦巻き軌道上にランダムに配置
 */
export const generateParticlePositions = (count: number, radius: number, aspectRatio: number): Float32Array => {
  const positions = new Float32Array(count * 3)

  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2
    const dist = Math.random() * radius
    const x = Math.cos(angle) * dist
    const y = Math.sin(angle) * dist * aspectRatio
    const z = (Math.random() - 0.5) * 0.2

    positions[i * 3] = x
    positions[i * 3 + 1] = y
    positions[i * 3 + 2] = z
  }

  return positions
}

/**
 * パーティクルの初期速度パラメータを生成する
 * 各パーティクルの角速度・半径方向速度の基準値
 */
export const generateParticleVelocities = (count: number): Float32Array => {
  const velocities = new Float32Array(count * 2) // [angularSpeed, radialPhase] per particle

  for (let i = 0; i < count; i++) {
    velocities[i * 2] = 0.5 + Math.random() * 1.5 // 角速度: 0.5〜2.0
    velocities[i * 2 + 1] = Math.random() * Math.PI * 2 // 初期位相
  }

  return velocities
}

/**
 * Props から行き先を決める。instanceId があればそれを優先し、どちらも無ければ null
 */
export const resolvePortalTarget = (props: {
  instanceId?: string
  worldId?: string
}): PortalTarget | null => {
  if (props.instanceId) return { kind: 'instance', id: props.instanceId }
  if (props.worldId) return { kind: 'world', id: props.worldId }
  return null
}

/** インスタンス情報を表示用にそろえる */
export const toPortalInfoFromInstance = (info: InstanceInfo): PortalInfo => ({
  kind: 'instance',
  worldId: info.world.id,
  worldName: info.world.name,
  thumbnailUrl: info.world.thumbnailUrl,
  instanceName: info.name,
  currentUsers: info.currentUsers,
  maxCapacity: info.maxCapacity,
})

/** ワールド情報を表示用にそろえる */
export const toPortalInfoFromWorld = (info: WorldInfo): PortalInfo => ({
  kind: 'world',
  worldId: info.id,
  worldName: info.name,
  thumbnailUrl: info.thumbnailUrl,
})

/**
 * くぐる前の確認モーダルの文面。
 * 部屋行きは部屋名と人数を出す。ワールド行きは入る部屋がその場で決まるので出さない
 */
export const buildPortalConfirmOptions = (info: PortalInfo, language: Language): ConfirmOptions => {
  const texts = NAVIGATE_TEXTS[language]
  return {
    title: info.worldName,
    message:
      info.kind === 'instance'
        ? `${texts.toInstance(info.instanceName)}\n👥 ${info.currentUsers}/${info.maxCapacity}`
        : texts.toWorld,
    confirmLabel: texts.confirm,
    cancelLabel: texts.cancel,
  }
}

/** ポータルにインタラクトしたときの案内。名前が取れるまでは名前を省く */
export const buildPortalDetailText = (info: PortalInfo | null, language: Language): string =>
  info ? TEXTS[language].detail(info.worldName) : TEXTS[language].detailUnnamed

/**
 * インタラクトで詳細を開くワールド。ワールド行きは指定の worldId、
 * 部屋行きは部屋のワールド（情報を取れるまでは分からないので null）
 */
export const resolveDetailWorldId = (
  target: PortalTarget | null,
  info: PortalInfo | null,
): string | null => {
  if (!target) return null
  if (target.kind === 'world') return target.id
  return info?.worldId ?? null
}
