import React, { createContext, type ReactNode, useCallback, useContext, useMemo, useState } from 'react'
import type { Object3D } from 'three'
import { InstanceStateProvider, type InstanceStateContextValue } from './InstanceStateContext'
import { DEFAULT_LANGUAGE, type Language, LanguageContext } from './LanguageContext'
import { MutedUserIdsContext, NO_MUTED_USER_IDS } from './MutedUserIdsContext'
import { ScreenShareProvider, type ScreenShareContextValue } from './ScreenShareContext'
import { SpawnPointProvider, type SpawnPointContextValue } from './SpawnPointContext'
import {
  ConfirmProvider,
  createDefaultConfirmImplementation,
  type ConfirmContextValue,
} from './ConfirmContext'
import {
  InstanceProvider,
  createDefaultInstanceImplementation,
  type InstanceContextValue,
} from './InstanceContext'
import {
  WorldProvider,
  createDefaultWorldImplementation,
  type WorldContextValue,
} from './WorldContext'
import {
  TeleportProvider,
  createDefaultTeleportImplementation,
  type TeleportContextValue,
} from './TeleportContext'
import {
  TextInputProvider,
  createDefaultTextInputImplementation,
  type TextInputContextValue,
} from './TextInputContext'
import {
  FileInputProvider,
  createDefaultFileInputImplementation,
  type FileInputContextValue,
} from './FileInputContext'
import { UsersProvider, type UsersContextValue } from './UsersContext'
import { GrabbableProvider, type GrabbableContextValue } from './GrabbableContext'
import { SeatProvider, type SeatContextValue } from './SeatContext'
import {
  InstanceEventProvider,
  createDefaultInstanceEventImplementation,
  type InstanceEventContextValue,
} from './InstanceEventContext'
import {
  ChatProvider,
  createDefaultChatImplementation,
  type ChatContextValue,
} from './ChatContext'
import { PlacementStateProvider, type PlacementMode } from './PlacementStateContext'
import {
  AudioVolumeProvider,
  createDefaultAudioVolumeImplementation,
  type AudioVolumeContextValue,
} from './AudioVolumeContext'
import {
  SharedFileProvider,
  createDefaultSharedFileImplementation,
  type SharedFileContextValue,
} from './SharedFileContext'
import {
  WorldStorageProvider,
  createDefaultWorldStorageImplementation,
  type WorldStorageContextValue,
} from './WorldStorageContext'
import {
  ServerClockProvider,
  createDefaultServerClockImplementation,
  type ServerClockContextValue,
} from './ServerClockContext'
import {
  ViewpointProvider,
  createDefaultViewpointImplementation,
  type ViewpointContextValue,
} from './ViewpointContext'
import {
  createDefaultItemLoaderImplementation,
  type ItemLoaderContextValue,
  ItemLoaderProvider,
} from './ItemLoaderContext'
import {
  createDefaultWorldAudioImplementation,
  type WorldAudioContextValue,
  WorldAudioProvider,
} from './WorldAudioContext'
import { NO_ROOM_ZONES, RoomZoneProvider, type RoomZoneContextValue } from './RoomZoneContext'

// デフォルトの画面共有実装（開発環境用）
const createDefaultScreenShareImplementation = (): ScreenShareContextValue => ({
  videoElement: null,
  isSharing: false,
  startScreenShare: () => console.log('[ScreenShare] startScreenShare called'),
  stopScreenShare: () => console.log('[ScreenShare] stopScreenShare called'),
  isRoomConnected: false,
})

export interface XRiftContextValue {
  /**
   * ワールドのベースURL（CDNのディレクトリパス）
   * 例: 'https://assets.xrift.net/users/xxx/worlds/yyy/hash123/'
   */
  baseUrl: string
  /**
   * インタラクト可能なオブジェクトのセット
   * レイキャストのパフォーマンス最適化のために使用
   */
  interactableObjects: Set<Object3D>
  /**
   * インタラクト可能なオブジェクトを登録
   */
  registerInteractable: (object: Object3D) => void
  /**
   * インタラクト可能なオブジェクトの登録を解除
   */
  unregisterInteractable: (object: Object3D) => void
  // 将来的に追加可能な値
  // worldId?: string
  // instanceId?: string
  // config?: WorldConfig
}

/**
 * XRift ワールドの情報を提供するContext
 * ワールド側でこのContextを直接参照して情報を取得できる
 */
export const XRiftContext = createContext<XRiftContextValue | null>(null)

interface Props {
  baseUrl: string
  /**
   * インスタンス状態管理の実装（オプション）
   * 指定しない場合はデフォルト実装（ローカルstate）が使用される
   */
  instanceStateImplementation?: InstanceStateContextValue
  /**
   * 画面共有の実装（オプション）
   * 指定しない場合はデフォルト実装（no-op）が使用される
   */
  screenShareImplementation?: ScreenShareContextValue
  /**
   * スポーン地点管理の実装（オプション）
   * 指定しない場合はデフォルト実装（ローカルstate）が使用される
   */
  spawnPointImplementation?: SpawnPointContextValue
  /**
   * 確認モーダルの実装（オプション）
   * 指定しない場合はデフォルト実装（window.confirm）が使用される
   */
  confirmImplementation?: ConfirmContextValue
  /**
   * インスタンス情報取得・遷移の実装（オプション）
   * 指定しない場合はデフォルト実装（console.log）が使用される
   */
  instanceImplementation?: InstanceContextValue
  /**
   * テレポート機能の実装（オプション）
   * 指定しない場合はデフォルト実装（console.log）が使用される
   */
  teleportImplementation?: TeleportContextValue
  /**
   * テキスト入力の実装（オプション）
   * 指定しない場合はデフォルト実装（ブラウザのprompt）が使用される
   */
  textInputImplementation?: TextInputContextValue
  /**
   * ユーザー情報の実装（オプション）
   * 指定しない場合はデフォルト実装（空の状態）が使用される
   */
  usersImplementation?: UsersContextValue
  /**
   * ワールド情報取得の実装（オプション）
   * 指定しない場合はデフォルト実装（console.log）が使用される
   */
  worldImplementation?: WorldContextValue
  /**
   * インスタンスイベントの実装（オプション）
   * 指定しない場合はデフォルト実装（ローカル EventEmitter）が使用される
   */
  instanceEventImplementation?: InstanceEventContextValue
  /**
   * チャット欄にメッセージを流す実装（オプション）
   * 指定しない場合はデフォルト実装（console.log）が使用される
   */
  chatImplementation?: ChatContextValue
  /**
   * 音量オーバーライドの実装（オプション）
   * 指定しない場合はデフォルト実装（no-op）が使用される
   */
  audioVolumeImplementation?: AudioVolumeContextValue
  /**
   * ファイル入力の実装（オプション）
   * 指定しない場合はデフォルト実装（ブラウザのファイル選択）が使用される
   */
  fileInputImplementation?: FileInputContextValue
  /**
   * 共有ファイルの実装（オプション）
   * 指定しない場合はデフォルト実装（console.log）が使用される
   */
  sharedFileImplementation?: SharedFileContextValue
  /**
   * 掴める対象管理の実装（オプション）
   * 指定しない場合はデフォルト実装（登録のみ・掴めない）が使用される
   */
  grabbableImplementation?: GrabbableContextValue
  /**
   * 座席（<Seat>）の実装（オプション）
   * 指定しない場合はデフォルト実装（登録のみ・座れない）が使用される
   */
  seatImplementation?: SeatContextValue
  /**
   * World Storage（ワールド単位のKV永続化）の実装（オプション）
   * 指定しない場合はデフォルト実装（インメモリ・リロードで消える）が使用される
   */
  worldStorageImplementation?: WorldStorageContextValue
  /**
   * インスタンス共有時計（サーバ時刻）の実装（オプション）
   * 指定しない場合はデフォルト実装（端末のローカル時計・synced=false）が使用される
   */
  serverClockImplementation?: ServerClockContextValue
  /**
   * 視点（一人称・三人称）の実装（オプション）
   * 指定しない場合はデフォルト実装（常に一人称）が使用される
   */
  viewpointImplementation?: ViewpointContextValue
  /**
   * ワールドに最初から置くアイテム（`<Item itemId>`）の読み込みの実装（オプション）
   * 指定しない場合はデフォルト実装（読めない＝仮の箱を出す）が使用される
   */
  itemLoaderImplementation?: ItemLoaderContextValue
  /**
   * ワールドの音の出口（AudioContext とつなぎ先）の実装（オプション）
   * 指定しない場合はデフォルト実装（AudioContext を1つ作り、音量を変えずに出す）が使用される
   */
  worldAudioImplementation?: WorldAudioContextValue
  /**
   * 部屋（`<RoomZone>` / `useRoomZone`）の実装（オプション）。`createRoomZoneTracker()` で作ったものを渡せる
   * 指定しない場合は「部屋なし」（登録しても何も起きず、いまの部屋はいつも null）になる
   */
  roomZoneImplementation?: RoomZoneContextValue
  /**
   * アイテムの配置状態（オプション）
   * 'preview': プレビュー中、'placed': 設置済み
   * 指定しない場合は Provider をスキップ（フォールバックで 'placed' が返る）
   */
  placementMode?: PlacementMode
  /**
   * 画面の言語（オプション）
   * このパッケージの部品が自分で持つ文を、この言語で出す。指定しない場合は日本語
   */
  language?: Language
  /**
   * マイクをミュートしている人の id（オプション）。自分も含め、`useUsers()` の `User.id` と同じ id を入れる
   *
   * 注入側への契約: 中身が変わったら新しい Set に差し替える。同じ Set を書き換えても、
   * `useMutedUserIds()` を使う部品は再レンダーされない。逆に、中身が同じ間は同じ Set を渡し続ける
   * （差し替えるたびに再レンダーされる）。指定しない場合は誰も入っていない
   */
  mutedUserIds?: ReadonlySet<string>
  children: ReactNode
}

/**
 * Provider の配列を合成して単一のラッパーを返す
 * 波動拳ネストを平坦なリストに変換する
 */
const composeProviders = (
  providers: Array<[React.ComponentType<any>, Record<string, unknown>]>,
  children: ReactNode,
): ReactNode =>
  providers.reduceRight<ReactNode>(
    (acc, [Provider, props]) => <Provider {...props}>{acc}</Provider>,
    children,
  )

/**
 * XRift ワールドの情報を提供するContextProvider
 * Module Federationで動的にロードされたワールドコンポーネントに
 * 必要な情報を注入するために使用
 */
export const XRiftProvider = ({
  baseUrl,
  confirmImplementation,
  instanceStateImplementation,
  instanceImplementation,
  screenShareImplementation,
  spawnPointImplementation,
  teleportImplementation,
  textInputImplementation,
  usersImplementation,
  worldImplementation,
  instanceEventImplementation,
  chatImplementation,
  audioVolumeImplementation,
  fileInputImplementation,
  sharedFileImplementation,
  grabbableImplementation,
  seatImplementation,
  worldStorageImplementation,
  serverClockImplementation,
  viewpointImplementation,
  itemLoaderImplementation,
  worldAudioImplementation,
  roomZoneImplementation = NO_ROOM_ZONES,
  placementMode,
  language = DEFAULT_LANGUAGE,
  mutedUserIds = NO_MUTED_USER_IDS,
  children,
}: Props) => {
  // インタラクト可能なオブジェクトの管理
  const [interactableObjects] = useState(() => new Set<Object3D>())

  // 画面共有の実装（指定がない場合はデフォルト実装を使用）
  const screenShareImpl = useMemo(
    () => screenShareImplementation ?? createDefaultScreenShareImplementation(),
    [screenShareImplementation],
  )

  // テキスト入力の実装（指定がない場合はデフォルト実装を使用）
  const textInputImpl = useMemo(
    () => textInputImplementation ?? createDefaultTextInputImplementation(),
    [textInputImplementation],
  )

  // 確認モーダルの実装（指定がない場合はデフォルト実装を使用）
  const confirmImpl = useMemo(
    () => confirmImplementation ?? createDefaultConfirmImplementation(),
    [confirmImplementation],
  )

  // インスタンス情報の実装（指定がない場合はデフォルト実装を使用）
  const instanceImpl = useMemo(
    () => instanceImplementation ?? createDefaultInstanceImplementation(),
    [instanceImplementation],
  )

  // ワールド情報の実装（指定がない場合はデフォルト実装を使用）
  const worldImpl = useMemo(
    () => worldImplementation ?? createDefaultWorldImplementation(),
    [worldImplementation],
  )

  // テレポートの実装（指定がない場合はデフォルト実装を使用）
  const teleportImpl = useMemo(
    () => teleportImplementation ?? createDefaultTeleportImplementation(),
    [teleportImplementation],
  )

  // チャット欄にメッセージを流す実装（指定がない場合はデフォルト実装を使用）
  const chatImpl = useMemo(
    () => chatImplementation ?? createDefaultChatImplementation(),
    [chatImplementation],
  )

  // インスタンスイベントの実装（指定がない場合はデフォルト実装を使用）
  const instanceEventImpl = useMemo(
    () => instanceEventImplementation ?? createDefaultInstanceEventImplementation(),
    [instanceEventImplementation],
  )

  // 音量オーバーライドの実装（指定がない場合はデフォルト実装を使用）
  const audioVolumeImpl = useMemo(
    () => audioVolumeImplementation ?? createDefaultAudioVolumeImplementation(),
    [audioVolumeImplementation],
  )

  // ファイル入力の実装（指定がない場合はデフォルト実装を使用）
  const fileInputImpl = useMemo(
    () => fileInputImplementation ?? createDefaultFileInputImplementation(),
    [fileInputImplementation],
  )

  // 共有ファイルの実装（指定がない場合はデフォルト実装を使用）
  const sharedFileImpl = useMemo(
    () => sharedFileImplementation ?? createDefaultSharedFileImplementation(),
    [sharedFileImplementation],
  )

  // World Storage の実装（指定がない場合はデフォルト実装を使用）
  const worldStorageImpl = useMemo(
    () => worldStorageImplementation ?? createDefaultWorldStorageImplementation(),
    [worldStorageImplementation],
  )

  // 共有時計の実装（指定がない場合はデフォルト実装 = 端末のローカル時計を使用）
  const serverClockImpl = useMemo(
    () => serverClockImplementation ?? createDefaultServerClockImplementation(),
    [serverClockImplementation],
  )

  // 視点の実装（指定がない場合はデフォルト実装 = 常に一人称）
  const viewpointImpl = useMemo(
    () => viewpointImplementation ?? createDefaultViewpointImplementation(),
    [viewpointImplementation],
  )

  // アイテム読み込みの実装（指定がない場合はデフォルト実装 = 読めない）
  const itemLoaderImpl = useMemo(
    () => itemLoaderImplementation ?? createDefaultItemLoaderImplementation(),
    [itemLoaderImplementation],
  )

  // ワールドの音の出口の実装（指定がない場合はデフォルト実装 = 自前の AudioContext 1つ）
  const worldAudioImpl = useMemo(
    () => worldAudioImplementation ?? createDefaultWorldAudioImplementation(),
    [worldAudioImplementation],
  )

  // オブジェクトの登録
  const registerInteractable = useCallback((object: Object3D) => {
    interactableObjects.add(object)
  }, [interactableObjects])

  // オブジェクトの登録解除
  const unregisterInteractable = useCallback((object: Object3D) => {
    interactableObjects.delete(object)
  }, [interactableObjects])

  const xriftContextValue = useMemo<XRiftContextValue>(() => ({
    baseUrl,
    interactableObjects,
    registerInteractable,
    unregisterInteractable,
  }), [baseUrl, interactableObjects, registerInteractable, unregisterInteractable])

  const providers: Array<[React.ComponentType<any>, Record<string, unknown>]> = [
    [LanguageContext.Provider, { value: language }],
    [MutedUserIdsContext.Provider, { value: mutedUserIds }],
    [ScreenShareProvider, { value: screenShareImpl }],
    [TextInputProvider, { value: textInputImpl }],
    [FileInputProvider, { value: fileInputImpl }],
    [SharedFileProvider, { value: sharedFileImpl }],
    [InstanceStateProvider, { implementation: instanceStateImplementation }],
    [SpawnPointProvider, { implementation: spawnPointImplementation }],
    [UsersProvider, { implementation: usersImplementation }],
    [GrabbableProvider, { implementation: grabbableImplementation }],
    [SeatProvider, { implementation: seatImplementation }],
    [InstanceEventProvider, { value: instanceEventImpl }],
    [ChatProvider, { value: chatImpl }],
    [TeleportProvider, { value: teleportImpl }],
    [ConfirmProvider, { value: confirmImpl }],
    [WorldProvider, { value: worldImpl }],
    [InstanceProvider, { value: instanceImpl }],
    [AudioVolumeProvider, { value: audioVolumeImpl }],
    [WorldStorageProvider, { value: worldStorageImpl }],
    [ServerClockProvider, { value: serverClockImpl }],
    [ViewpointProvider, { value: viewpointImpl }],
    [ItemLoaderProvider, { value: itemLoaderImpl }],
    [WorldAudioProvider, { value: worldAudioImpl }],
    [RoomZoneProvider, { value: roomZoneImplementation }],
  ]

  if (placementMode) {
    providers.push([PlacementStateProvider, { mode: placementMode }])
  }

  return (
    <XRiftContext.Provider value={xriftContextValue}>
      {composeProviders(providers, children)}
    </XRiftContext.Provider>
  )
}

/**
 * XRift ワールドの情報を取得するhook
 * ワールドプロジェクト側でアセットの相対パスを絶対パスに変換する際に使用
 *
 * @example
 * const { baseUrl } = useXRift()
 * const gltf = useGLTF(baseUrl + 'assets/model.glb')
 *
 * @throws {Error} XRiftProvider の外で呼び出された場合
 */
export const useXRift = (): XRiftContextValue => {
  const context = useContext(XRiftContext)

  if (!context) {
    throw new Error('useXRift must be used within XRiftProvider')
  }

  return context
}
