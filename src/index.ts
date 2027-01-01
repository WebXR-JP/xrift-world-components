// Contexts
export {
  XRiftContext,
  XRiftProvider,
  useXRift,
  type XRiftContextValue,
} from './contexts/XRiftContext'

export {
  InstanceStateContext,
  useInstanceStateContext,
  type InstanceStateContextValue,
} from './contexts/InstanceStateContext'

export {
  ScreenShareContext,
  ScreenShareProvider,
  useScreenShareContext,
  type ScreenShareContextValue,
} from './contexts/ScreenShareContext'

export {
  SpawnPointContext,
  SpawnPointProvider,
  useSpawnPointContext,
  type SpawnPoint as SpawnPointData,
  type SpawnPointContextValue,
} from './contexts/SpawnPointContext'

export {
  UsersContext,
  UsersProvider,
  useUsers,
  type User,
  type UsersContextValue,
} from './contexts/UsersContext'

export {
  TextInputContext,
  TextInputProvider,
  useTextInputContext,
  createDefaultTextInputImplementation,
  type TextInputContextValue,
  type TextInputRequest,
} from './contexts/TextInputContext'

export {
  FileInputContext,
  FileInputProvider,
  useFileInputContext,
  createDefaultFileInputImplementation,
  type FileInputContextValue,
  type FileInputRequest,
  type FileInputError,
  type FileInputErrorType,
} from './contexts/FileInputContext'

export {
  ConfirmContext,
  ConfirmProvider,
  useConfirmContext,
  createDefaultConfirmImplementation,
  type ConfirmContextValue,
  type ConfirmOptions,
} from './contexts/ConfirmContext'

export {
  InstanceContext,
  InstanceProvider,
  useInstanceContext,
  createDefaultInstanceImplementation,
  type InstanceContextValue,
  type InstanceInfo,
} from './contexts/InstanceContext'

export {
  WorldContext,
  WorldProvider,
  useWorldContext,
  createDefaultWorldImplementation,
  type WorldContextValue,
  type WorldInfo,
} from './contexts/WorldContext'

export {
  TeleportContext,
  TeleportProvider,
  useTeleportContext,
  createDefaultTeleportImplementation,
  type TeleportContextValue,
  type TeleportDestination,
} from './contexts/TeleportContext'
export {
  ChatContext,
  ChatProvider,
  useChatContext,
  createDefaultChatImplementation,
  CHAT_MESSAGE_MAX_LENGTH,
  type ChatContextValue,
} from './contexts/ChatContext'

export {
  InstanceEventContext,
  InstanceEventProvider,
  useInstanceEventContext,
  createDefaultInstanceEventImplementation,
  type InstanceEventContextValue,
} from './contexts/InstanceEventContext'

export {
  PlacementStateProvider,
  usePlacementState,
  type PlacementMode,
  type PlacementStateContextValue,
} from './contexts/PlacementStateContext'

export {
  ItemProvider,
  useItem,
  type ItemContextValue,
  type ItemPlacer,
} from './contexts/ItemContext'

export {
  SharedFileContext,
  SharedFileProvider,
  useSharedFileContext,
  createDefaultSharedFileImplementation,
  type SharedFileContextValue,
  type SharedFileInfo,
  type UploadSharedFileOptions,
  type UpdateSharedFileParams,
} from './contexts/SharedFileContext'

export {
  WorldStorageContext,
  WorldStorageProvider,
  useWorldStorageContext,
  createDefaultWorldStorageImplementation,
  WorldStorageError,
  WORLD_STORAGE_KEY_PATTERN,
  WORLD_STORAGE_LIMITS,
  isValidWorldStorageKey,
  getWorldStorageEntrySize,
  incrementWorldStorageValue,
  type WorldStorageContextValue,
  type WorldStorageErrorCode,
  type WorldStorageEntry,
  type SharedWorldStorage,
  type PlayerWorldStorage,
} from './contexts/WorldStorageContext'
export {
  ServerClockContext,
  ServerClockProvider,
  useServerClockContext,
  createDefaultServerClockImplementation,
  isServerClockAccurateEnough,
  SERVER_CLOCK_ACCURACY_THRESHOLD,
  type ServerClockContextValue,
  type ServerClockAccuracy,
} from './contexts/ServerClockContext'
export {
  ViewpointContext,
  ViewpointProvider,
  useViewpointContext,
  createDefaultViewpointImplementation,
  type ViewpointContextValue,
  type Viewpoint,
} from './contexts/ViewpointContext'

export {
  GrabbableContext,
  GrabbableProvider,
  useGrabbableContext,
  createDefaultGrabbableImplementation,
  type GrabbableContextValue,
  type GrabbableEntry,
  type GrabbableTransform,
  type GrabResultTransform,
  type GrabHand,
  type GrabUseEvent,
  type GrabHoldEvent,
  type GrabQuaternion,
} from './contexts/GrabbableContext'
export {
  SeatContext,
  SeatProvider,
  useSeatContext,
  createDefaultSeatImplementation,
  type SeatContextValue,
  type SeatEntry,
  type SeatSurface,
  type SeatControlInput,
  type SeatControlButtons,
  type SeatOccupant,
  type VehicleEntry,
  type VehiclePose,
  type Quaternion3D,
} from './contexts/SeatContext'

export {
  VoiceVolumeOverrideContext,
  VoiceVolumeOverrideProvider,
  useVoiceVolumeOverrideContext,
  createDefaultVoiceVolumeOverrideImplementation,
  type VoiceVolumeOverrideContextValue,
  // Deprecated aliases
  AudioVolumeContext,
  AudioVolumeProvider,
  useAudioVolumeContext,
  createDefaultAudioVolumeImplementation,
  type AudioVolumeContextValue,
} from './contexts/AudioVolumeContext'

export {
  WorldAudioContext,
  WorldAudioProvider,
  useWorldAudioContext,
  createDefaultWorldAudioImplementation,
  type WorldAudioContextValue,
} from './contexts/WorldAudioContext'

export {
  RoomZoneContext,
  RoomZoneProvider,
  type RoomZoneContextValue,
  type RoomZoneDefinition,
  type RoomZoneInfo,
} from './contexts/RoomZoneContext'
// 部屋の出入りの判定。プラットフォーム（xrift-frontend）が XRiftProvider に渡すもので、ワールドからは使わない
export { createRoomZoneTracker, type RoomZoneTracker } from './contexts/roomZoneTracker'

// Components
export {
  Interactable,
  type InteractableProps,
} from './components/Interactable'

export {
  Grabbable,
  type GrabbableProps,
} from './components/Grabbable'

export { GRABBABLE_USER_DATA_KEY } from './components/Grabbable/constants'
export { Seat, type SeatProps, type SeatExitOffset } from './components/Seat'
export { Vehicle, type VehicleProps } from './components/Vehicle'

export { Mirror, type MirrorProps } from './components/Mirror'

export { Skybox, type SkyboxProps } from './components/Skybox'

export {
  VideoScreen,
  type VideoScreenProps,
  type VideoState,
} from './components/VideoScreen'

export { VideoPlayer, type VideoPlayerProps } from './components/VideoPlayer'

export { LiveVideoPlayer } from './components/LiveVideoPlayer'

export {
  ScreenShareDisplay,
  type ScreenShareDisplayProps,
} from './components/ScreenShareDisplay'

export {
  SpawnPoint,
  type SpawnPointProps,
} from './components/SpawnPoint'

export {
  TextInput,
  type TextInputProps,
} from './components/TextInput'

export {
  TagBoard,
  type TagBoardProps,
  type Tag,
} from './components/TagBoard'

export {
  Video180Sphere,
  type Video180SphereProps,
} from './components/Video180Sphere'

export {
  EntryLogBoard,
  type EntryLogBoardProps,
} from './components/EntryLogBoard'

export { Portal, type PortalProps } from './components/Portal'

export { RoomZone, type RoomZoneProps } from './components/RoomZone'

export { Item, type ItemProps } from './components/Item'

export { FEDERATION_SHARED_VERSIONS, type FederationSharedName } from './federationShared'

export {
  ItemLoaderContext,
  ItemLoaderProvider,
  useItemLoaderContext,
  createDefaultItemLoaderImplementation,
  ItemLoadError,
  toItemLoadError,
  type ItemLoaderContextValue,
  type ItemLoadErrorCode,
  type LoadedItem,
  type ItemComponentProps,
} from './contexts/ItemLoaderContext'

export {
  BillboardY,
  useBillboardY,
  getBillboardYRotation,
} from './components/BillboardY'

// DevEnvironment・createDevItemLoader は `@xrift/world-components/dev` から読む（src/dev.ts）。
// 本体に入れると、ワールドの本番ビルドに VR のエミュレーターのチャンクが出力されてしまう
// 型は実行時のコードを持たないので、dev.tsx の書き換えを減らすため本体にも残す
export {
  type PhysicsConfig,
  type CameraConfig,
} from './components/DevEnvironment/types'

// Hooks
export { useInstanceState } from './hooks/useInstanceState'
export { useSpawnPoint } from './hooks/useSpawnPoint'
export { useConfirm } from './hooks/useConfirm'
export { useFileInput } from './hooks/useFileInput'
export { useTeleport } from './hooks/useTeleport'
export { useChat } from './hooks/useChat'
export { useLeaveSeat } from './hooks/useLeaveSeat'
export { useInstance } from './hooks/useInstance'
export { useWorld } from './hooks/useWorld'
export {
  useInstanceEvent,
  type InstanceEvent,
  type UserJoinedEventData,
  type UserLeftEventData,
} from './hooks/useInstanceEvent'
export { useSharedFile } from './hooks/useSharedFile'
export { useWorldStorage } from './hooks/useWorldStorage'
export { useServerClock, type UseServerClockResult } from './hooks/useServerClock'
export { useViewpoint, type UseViewpointResult } from './hooks/useViewpoint'
export { useLanguage, type Language } from './contexts/LanguageContext'
export { useMutedUserIds } from './contexts/MutedUserIdsContext'
export { useRoomZone } from './hooks/useRoomZone'
export { useCurrentRoomZone } from './hooks/useCurrentRoomZone'
export {
  computeTargetTime,
  decideVideoSyncAction,
  isTimeBuffered,
  type VideoSyncAction,
} from './components/VideoScreen/utils'
export {
  SYNC_DEAD_BAND,
  SYNC_RATE_ADJUSTMENT,
  SYNC_RATE_LIMIT,
} from './components/VideoScreen/constants'
export { useVoiceVolumeOverride, useAudioVolume } from './hooks/useAudioVolume'
export { useWorldAudio } from './hooks/useWorldAudio'
export { useDefaultFont, type FontLocale } from './hooks/useDefaultFont'

// Constants
export { LAYERS, type LayerName, type LayerNumber } from './constants/layers'

// Types
export { type AvatarHeight } from './types/avatar'

export {
  type PlayerMovement,
  type Position3D,
  type Rotation3D,
  type VRTrackingData,
  type VRMovementDirection,
} from './types/movement'
