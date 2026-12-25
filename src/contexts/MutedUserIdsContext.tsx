import { createContext, useContext } from 'react'

/**
 * プラットフォームがミュートの状態を渡さないときの値（誰も入っていない）。
 * その場で new Set() すると参照が毎回変わり、読んでいる部品が再レンダーされるので、1 つを使い回す
 */
export const NO_MUTED_USER_IDS: ReadonlySet<string> = new Set()

/**
 * マイクをミュートしている人の id を提供する Context
 * プラットフォーム側（xrift-frontend）が XRiftProvider の mutedUserIds で注入する。
 * XRiftProvider の外で使われた部品も描けるよう、既定値を持つ
 */
export const MutedUserIdsContext = createContext<ReadonlySet<string>>(NO_MUTED_USER_IDS)

/**
 * マイクをミュートしている人の id の一覧を取得する hook。自分もほかの人も入る。
 * id は `useUsers()` の `User.id` と同じ（自分は `localUser.id`）。
 * 誰かがミュートを切り替えると、この hook を使っている部品だけが再レンダーされ、新しい一覧を受け取れる
 *
 * - 入る人: マイクがオフの人。名札にミュートの印が出ている人と同じ
 * - 入らない人: マイクがオンの人（黙っているだけの人も）、まだ状態がわからない人（音声につながる前など）、
 *   見ている人が声の音量を 0 にしただけの人
 *
 * @example
 * 自分がミュートしているか・ほかの人が全員ミュートしているか
 * ```tsx
 * const MuteSign = () => {
 *   const { localUser, remoteUsers } = useUsers()
 *   const mutedUserIds = useMutedUserIds()
 *
 *   const isMuted = localUser !== null && mutedUserIds.has(localUser.id)
 *   // ほかに誰もいないときも true になる
 *   const isQuiet = remoteUsers.every((user) => mutedUserIds.has(user.id))
 *
 *   return <Text>{isMuted ? 'ミュート中' : isQuiet ? 'みんな静かです' : 'おしゃべり中'}</Text>
 * }
 * ```
 */
export const useMutedUserIds = (): ReadonlySet<string> => useContext(MutedUserIdsContext)
