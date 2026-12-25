import { DEV_LOCAL_USER_ID } from '../../constants'

/** ミュートのオン・オフを残す localStorage のキー */
export const DEV_MUTED_KEY = 'xrift-dev-muted'

/** ミュート中に useMutedUserIds() が返す一覧。開発環境にいるのは自分だけなので、中身は変わらない */
export const DEV_MUTED_USER_IDS: ReadonlySet<string> = new Set([DEV_LOCAL_USER_ID])
