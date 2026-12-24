import type { Language } from '../../contexts/LanguageContext'
import type { Vector3Tuple } from 'three'

export const PORTAL_DEFAULTS = {
  position: [0, 0, 0] as Vector3Tuple,
  rotation: [0, 0, 0] as Vector3Tuple,
  color: '#9955ff',
  secondaryColor: '#bb88ff',
  intensity: 1.5,
  rotationSpeed: 0.5,
  portalRadius: 0.9,
} as const

interface Texts {
  notFound: string
  /** インタラクトするとワールドの詳細を開くときの案内 */
  detail: (worldName: string) => string
  /** ワールド名が取れるまでの案内 */
  detailUnnamed: string
}

export const TEXTS: Record<Language, Texts> = {
  ja: {
    notFound: '行き先が見つかりません',
    detail: (worldName) => `${worldName}の詳細を表示`,
    detailUnnamed: 'ワールドの詳細を表示',
  },
  en: {
    notFound: 'Destination not found',
    detail: (worldName) => `View details of ${worldName}`,
    detailUnnamed: 'View world details',
  },
  ko: {
    notFound: '이동할 곳을 찾을 수 없습니다',
    detail: (worldName) => `${worldName} 상세 보기`,
    detailUnnamed: '월드 상세 보기',
  },
}
