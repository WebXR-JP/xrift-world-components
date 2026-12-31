import { useCallback, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { Canvas } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import { XR, XROrigin, createXRStore } from '@react-three/xr'
import { Physics } from '@react-three/rapier'
import { GrabbableProvider } from '../../contexts/GrabbableContext'
import { ItemLoaderProvider } from '../../contexts/ItemLoaderContext'
import { SeatProvider } from '../../contexts/SeatContext'
import { SpawnPointProvider } from '../../contexts/SpawnPointContext'
import { TeleportProvider } from '../../contexts/TeleportContext'
import { WorldStorageProvider } from '../../contexts/WorldStorageContext'
import { ConfirmProvider } from '../../contexts/ConfirmContext'
import { DEFAULT_LANGUAGE, LanguageContext } from '../../contexts/LanguageContext'
import { MutedUserIdsContext, NO_MUTED_USER_IDS } from '../../contexts/MutedUserIdsContext'
import { createRoomZoneTracker } from '../../contexts/roomZoneTracker'
import { TextInputProvider, type TextInputContextValue } from '../../contexts/TextInputContext'
import { UsersProvider, type UsersContextValue, type User } from '../../contexts/UsersContext'
import { XRiftContext, type XRiftContextValue } from '../../contexts/XRiftContext'
import type { PlayerMovement } from '../../types/movement'
import type { AvatarHeight } from '../../types/avatar'
import { PCFShadowMap, type Camera, type Group, type Object3D } from 'three'
import type { Props } from './types'
import { invokeInteract, resolveMoveSpeed, toThreeOutputBufferType } from './utils'
import {
  DEFAULT_SPAWN_POSITION,
  DEFAULT_GRAVITY,
  DEFAULT_ALLOW_INFINITE_JUMP,
  DEFAULT_CAMERA_NEAR,
  DEFAULT_CAMERA_FAR,
  RESPAWN_Y_THRESHOLD,
  DEV_LOCAL_USER_ID,
  DEV_LOCAL_USER_DISPLAY_NAME,
  DEV_AVATAR_HEIGHT,
  DEV_EYE_HEIGHT,
  DEFAULT_WORLD_STORAGE_KEY,
} from './constants'
import { PhysicsPlayer } from './components/PhysicsPlayer'
import { GrabSystem } from './components/GrabSystem'
import { createDevGrabStore } from './components/GrabSystem/store'
import { createDevSeatStore } from './components/DevSeat/store'
import { createDevTeleportStore } from './components/DevTeleport/store'
import { CenterRaycaster } from './components/CenterRaycaster'
import { Crosshair } from './components/Crosshair'
import { PointerLockStatus } from './components/PointerLockStatus'
import { ControlsHelp } from './components/ControlsHelp'
import { createDevItemLoader } from './itemLoader'
import { DevXRGrab } from './components/DevXR/DevXRGrab'
import { TouchControls } from './components/DevTouch/TouchControls'
import { TouchLook } from './components/DevTouch/TouchLook'
import { FINE_POINTER_QUERY } from './components/DevTouch/constants'
import { createDevDialogStore } from './components/DevDialogs/store'
import { createDevWorldStorage, createLocalStorageBackend } from './components/DevWorldStorage/store'
import { ConfirmModal } from './components/DevDialogs/ConfirmModal'
import { TextInputOverlay } from './components/DevDialogs/TextInputOverlay'
import { VRConfirmPanel } from './components/DevDialogs/VRConfirmPanel'
import { DevXRInput } from './components/DevXR/DevXRInput'
import { EnterVRButton } from './components/DevXR/EnterVRButton'
import type { DevVRInput } from './components/DevXR/types'
import { createDevDebugStore } from './components/DevDebug/store'
import { createDevLanguageStore } from './components/DevLanguage/store'
import { DEV_MUTED_USER_IDS } from './components/DevMute/constants'
import { createDevMuteStore } from './components/DevMute/store'
import { DevRoomZoneProvider } from './components/DevRoomZone/DevRoomZoneProvider'
import { RenderStatsCollector } from './components/DevDebug/RenderStatsCollector'
import { DebugWindow } from './components/DevDebug/DebugWindow'
import {
  DashboardMenuButton,
  DevDashboard,
  TopRightButtons,
  useOpenDashboardByEscape,
} from './components/DevDashboard'

const DEV_LOCAL_USER: User = {
  id: DEV_LOCAL_USER_ID,
  displayName: DEV_LOCAL_USER_DISPLAY_NAME,
  avatarUrl: null,
  isGuest: true,
}

const DEV_LOCAL_AVATAR_HEIGHT: AvatarHeight = {
  height: DEV_AVATAR_HEIGHT,
  eyeHeight: DEV_EYE_HEIGHT,
}

const EMPTY_REMOTE_USERS: User[] = []

export type DevEnvironmentProps = Props

const containerStyle: React.CSSProperties = {
  width: '100vw',
  height: '100vh',
  position: 'relative',
}

function subscribePointerLock(listener: () => void): () => void {
  document.addEventListener('pointerlockchange', listener)
  return () => {
    document.removeEventListener('pointerlockchange', listener)
  }
}

/** タッチの端末か（本番と同じく、マウスで細かく狙える端末でなければタッチ扱い） */
function subscribeTouchMode(listener: () => void): () => void {
  const query = window.matchMedia(FINE_POINTER_QUERY)
  query.addEventListener('change', listener)
  return () => query.removeEventListener('change', listener)
}

function getTouchModeSnapshot(): boolean {
  return !window.matchMedia(FINE_POINTER_QUERY).matches
}

function getPointerLockSnapshot(): boolean {
  return document.pointerLockElement !== null
}

export function DevEnvironment({
  children,
  camera,
  moveSpeed: moveSpeedProp,
  shadows = true,
  spawnPosition = DEFAULT_SPAWN_POSITION,
  respawnThreshold: respawnThresholdProp,
  physicsConfig,
  outputBufferType: outputBufferTypeStr,
  items,
  worldStorageKey = DEFAULT_WORLD_STORAGE_KEY,
}: Props) {
  const [isHit, setIsHit] = useState(false)
  // <Item itemId> の読み込み（差し込まれたローカルのソース → 開発サーバーの中継）。
  // ローダーは1回だけ作る。items をそのまま依存に取ると、dev.tsx で items={{...}} と書いた
  // だけで再レンダーのたびに作り直され、キャッシュが消えて全部の <Item> が読み直す
  // （DevEnvironment は十字線のヒット判定で頻繁に再レンダーする）。表は ref から都度引く
  const itemsRef = useRef(items)
  // 描画中に ref へ書かない（React の決まり）。ローダーが ref を読むのは <Item> の effect からなので、
  // layout effect で写しておけば間に合う
  useLayoutEffect(() => {
    itemsRef.current = items
  }, [items])
  const [itemLoader] = useState(() =>
    createDevItemLoader({ items: (itemId) => itemsRef.current?.[itemId] }),
  )
  // ローカル掴みストア（<Grabbable> の登録先 & 開発プレビュー用 GrabSystem の状態）
  const [grabStore] = useState(createDevGrabStore)
  // 掴んでいる間はクリックが「使う」になるので、インタラクトしない（本番と同じ）
  // VR（@react-three/xr）。エミュレーターは「VR に入る」を押したときに EnterVRButton が入れる
  // （components/DevXR/emulator.ts）。offerSession を切って、エミュレーターの「Enter XR」を出さない
  const [xrStore] = useState(() => createXRStore({ emulate: false, offerSession: false }))
  // useConfirm() と TextInput の画面（本番と同じ見た目。ブラウザの confirm・prompt は VR では見えない）。
  // 文字入力は本番と同じく、VR 中なら先に VR を抜けてから出す
  const [dialogStore] = useState(() =>
    createDevDialogStore({
      beforeTextInput: async () => {
        await xrStore.getState().session?.end()
      },
    }),
  )
  // VR では持っている手のトリガーだけが「使う」で、もう片方の手ではインタラクトできる（本番と同じ）
  const canInteract = useCallback(
    (hand?: XRHandedness) => {
      // 確認画面が開いている間は、後ろの物を押さない（レイは確認画面のボタンに使う）
      if (dialogStore.getState().confirm) return false
      const { phase, vrHold, hand: heldHand } = grabStore.getState()
      if (phase !== 'holding') return true
      return vrHold != null && hand !== heldHand
    },
    [grabStore],
  )
  // ローカル座席ストア（<Seat> / <Vehicle> の登録先 & 着席状態。単独プレイヤー用）
  const [seatStore] = useState(createDevSeatStore)
  // ローカルのテレポート（useTeleport() の行き先を PhysicsPlayer が次のフレームで消化する）。
  // 外側の XRiftProvider に teleportImplementation を渡していても、DevEnvironment の中ではこちらが効く
  // （XRiftProvider は渡されなければ console.log だけの既定を入れるので、区別できない）
  const [teleportStore] = useState(createDevTeleportStore)
  // World Storage は localStorage に保存する（本番と同じくリロードしても残る。制限も本番と同じ）
  const worldStorage = useMemo(
    () => createDevWorldStorage(createLocalStorageBackend(worldStorageKey)),
    [worldStorageKey],
  )
  // デバッグウィンドウ（本番の設定にある「デバッグウィンドウ」と同じ中身）。統計は Canvas の中で集める
  const [debugStore] = useState(createDevDebugStore)
  const isDebugVisible = useSyncExternalStore(
    debugStore.subscribe,
    debugStore.isVisible,
    () => false,
  )
  // 画面の言語（useLanguage() の値）。本番ではプラットフォームの言語設定が渡るので、ここではダッシュボードで選ぶ
  const [languageStore] = useState(createDevLanguageStore)
  const language = useSyncExternalStore(
    languageStore.subscribe,
    languageStore.getLanguage,
    () => DEFAULT_LANGUAGE,
  )
  // 自分のミュート（useMutedUserIds() の値）。本番ではマイクのオン・オフが渡るので、ここではダッシュボードで切り替える
  const [muteStore] = useState(createDevMuteStore)
  const isMuted = useSyncExternalStore(muteStore.subscribe, muteStore.isMuted, () => false)
  // 部屋（<RoomZone> / useRoomZone）の登録先と、出入りの判定。いまいる部屋はデバッグウィンドウに出す
  const [roomZoneTracker] = useState(createRoomZoneTracker)
  // ダッシュボード（本番と同じく右上の ☰ か Esc で開く）。言語・ミュート・デバッグウィンドウの切り替えを置いている
  const [isDashboardOpen, setIsDashboardOpen] = useState(false)
  const openDashboard = useCallback(() => setIsDashboardOpen(true), [])
  const closeDashboard = useCallback(() => setIsDashboardOpen(false), [])
  const canOpenDashboard = useCallback(() => {
    const { confirm, textInput } = dialogStore.getState()
    return confirm == null && textInput == null && xrStore.getState().session == null
  }, [dialogStore, xrStore])
  useOpenDashboardByEscape({
    isOpen: isDashboardOpen,
    canOpen: canOpenDashboard,
    onOpen: openDashboard,
  })
  const xrOriginRef = useRef<Group>(null)
  const isTextInputActive = useSyncExternalStore(
    dialogStore.subscribe,
    () => dialogStore.getState().textInput != null,
    () => false,
  )
  const textInputValue = useMemo<TextInputContextValue>(
    () => ({ requestTextInput: dialogStore.requestTextInput, isActive: isTextInputActive }),
    [dialogStore, isTextInputActive],
  )
  const isInVR = useSyncExternalStore(
    xrStore.subscribe,
    () => xrStore.getState().session != null,
    () => false,
  )
  // 画面中央のクロスヘアのクリックは、VR 中は使わない（エミュレーターの操作パネルのクリックで物を押さない）
  // VR の掴む操作も、確認画面が開いている間は止める
  const canGrabByVR = useCallback(() => dialogStore.getState().confirm == null, [dialogStore])
  // スマホ（タッチの端末）の操作。本番と同じく、画面中央のクロスヘアで狙い、ボタンで押す・掴む
  const isTouchMode = useSyncExternalStore(subscribeTouchMode, getTouchModeSnapshot, () => false)
  const isTouchModeRef = useRef(isTouchMode)
  useLayoutEffect(() => {
    isTouchModeRef.current = isTouchMode
  }, [isTouchMode])
  const touchInputRef = useRef<DevVRInput>({ moveX: 0, moveY: 0, jump: false })
  const crosshairHitRef = useRef<Object3D | null>(null)
  const cameraRef = useRef<Camera | null>(null)
  // スマホではタップがクロスヘアのクリック（mousedown）にもなるので、クリックでは押さない（ボタンで押す）
  const canInteractByCrosshair = useCallback(
    () => xrStore.getState().session == null && !isTouchModeRef.current && canInteract(),
    [xrStore, canInteract],
  )
  const handleTouchInteract = useCallback(() => {
    if (canInteract()) invokeInteract(crosshairHitRef.current)
  }, [canInteract])
  const handleTouchGrabToggle = useCallback(() => {
    const { phase, hoveredId } = grabStore.getState()
    if (phase === 'holding') {
      grabStore.release()
      return
    }
    const camera = cameraRef.current
    if (!hoveredId || !camera || dialogStore.getState().confirm) return
    grabStore.grab(hoveredId, camera.position)
  }, [grabStore, dialogStore])
  // 掴める物を狙うのは、PC はポインターロック中、スマホは常に（本番と同じ）
  const canAimGrab = useCallback(
    () => document.pointerLockElement != null || isTouchModeRef.current,
    [],
  )
  const vrInputRef = useRef<DevVRInput>({ moveX: 0, moveY: 0, jump: false })
  const isPointerLocked = useSyncExternalStore(
    subscribePointerLock,
    getPointerLockSnapshot,
    () => false,
  )
  const handleHitChange = useCallback((hit: boolean) => setIsHit(hit), [])

  // ローカルユーザーの位置情報を保持する ref。PhysicsPlayer が毎フレーム書き込み、
  // useUsers().getLocalMovement() がここから読み取る（再レンダリングは発生しない）
  const localMovementRef = useRef<PlayerMovement>({
    position: { x: spawnPosition[0], y: spawnPosition[1], z: spawnPosition[2] },
    direction: { x: 0, z: 0 },
    horizontalSpeed: 0,
    verticalSpeed: 0,
    rotation: { yaw: 0, pitch: 0 },
    isGrounded: true,
    isJumping: false,
  })

  const usersImplementation = useMemo<UsersContextValue>(
    () => ({
      localUser: DEV_LOCAL_USER,
      remoteUsers: EMPTY_REMOTE_USERS,
      getMovement: () => undefined,
      getLocalMovement: () => localMovementRef.current,
      getAvatarHeight: () => undefined,
      getLocalAvatarHeight: () => DEV_LOCAL_AVATAR_HEIGHT,
    }),
    [],
  )

  // Interactable の登録先（useXRift を使うコンポーネントを dev 環境で動かすため）
  const [interactableObjects] = useState(() => new Set<Object3D>())
  const registerInteractable = useCallback(
    (object: Object3D) => {
      interactableObjects.add(object)
    },
    [interactableObjects],
  )
  const unregisterInteractable = useCallback(
    (object: Object3D) => {
      interactableObjects.delete(object)
    },
    [interactableObjects],
  )
  const xriftContextValue = useMemo<XRiftContextValue>(
    () => ({
      baseUrl: '/',
      interactableObjects,
      registerInteractable,
      unregisterInteractable,
    }),
    [interactableObjects, registerInteractable, unregisterInteractable],
  )

  const gravity = physicsConfig?.gravity ?? DEFAULT_GRAVITY
  const allowInfiniteJump =
    physicsConfig?.allowInfiniteJump ?? DEFAULT_ALLOW_INFINITE_JUMP
  // xrift.json 由来の値は型どおりとは限らないので、本番（frontend の normalizeWorldPhysics）と同じく
  // 有限の数値だけを使う。文字列などを素通しすると、ローカルと本番でリスポーンの高さが食い違う
  const physicsRespawnThreshold = physicsConfig?.respawnThreshold
  const respawnThreshold =
    respawnThresholdProp ??
    (typeof physicsRespawnThreshold === 'number' &&
    Number.isFinite(physicsRespawnThreshold)
      ? physicsRespawnThreshold
      : RESPAWN_Y_THRESHOLD)
  const moveSpeed = resolveMoveSpeed(moveSpeedProp, physicsConfig?.moveSpeed)

  const outputBufferType = toThreeOutputBufferType(outputBufferTypeStr)
  const glProps = useMemo(
    () =>
      outputBufferType
        ? { preserveDrawingBuffer: true, stencil: true, outputBufferType }
        : { preserveDrawingBuffer: true, stencil: true },
    [outputBufferType],
  )

  const cameraPosition = camera?.position ?? spawnPosition
  const cameraFov = camera?.fov ?? 50
  const cameraNear = camera?.near ?? DEFAULT_CAMERA_NEAR
  const cameraFar = camera?.far ?? DEFAULT_CAMERA_FAR

  return (
    <div style={containerStyle}>
      <Canvas
        shadows={shadows ? { type: PCFShadowMap } : false}
        camera={{
          position: cameraPosition,
          fov: cameraFov,
          near: cameraNear,
          far: cameraFar,
        }}
        gl={glProps}
      >
        <XR store={xrStore}>
          <XROrigin ref={xrOriginRef} />
          {isDebugVisible && <RenderStatsCollector store={debugStore} />}
          {/* VR 中はマウスで視点を回さない（エミュレーターの操作パネルのクリックでロックを取りに行かない） */}
        <PointerLockControls enabled={!isInVR && !isTouchMode} />
          <CenterRaycaster
            onHitChange={handleHitChange}
            canInteract={canInteractByCrosshair}
            hitRef={crosshairHitRef}
          />
          <TouchLook enabled={isTouchMode && !isInVR} cameraRef={cameraRef} />
          <Physics gravity={[0, -gravity, 0]} timeStep="vary">
            <XRiftContext.Provider value={xriftContextValue}>
              <SpawnPointProvider>
                <UsersProvider implementation={usersImplementation}>
                  <GrabbableProvider implementation={grabStore.contextValue}>
                    <SeatProvider implementation={seatStore.contextValue}>
                      <ItemLoaderProvider value={itemLoader}>
                        <TeleportProvider value={teleportStore.contextValue}>
                          <WorldStorageProvider value={worldStorage}>
                            <ConfirmProvider value={dialogStore.confirmContextValue}>
                              <TextInputProvider value={textInputValue}>
                                <VRConfirmPanel store={dialogStore} />
                                {/* 入力（スナップ回転を含む）を先に読むため、PhysicsPlayer より前に置く */}
                                <DevXRInput
                                  inputRef={vrInputRef}
                                  originRef={xrOriginRef}
                                  canInteract={canInteract}
                                />
                                <PhysicsPlayer
                                  moveSpeed={moveSpeed}
                                  spawnPosition={spawnPosition}
                                  respawnThreshold={respawnThreshold}
                                  allowInfiniteJump={allowInfiniteJump}
                                  movementRef={localMovementRef}
                                  seatStore={seatStore}
                                  teleportStore={teleportStore}
                                  vrInputRef={vrInputRef}
                                  touchInputRef={touchInputRef}
                                  xrOriginRef={xrOriginRef}
                                />
                                <GrabSystem store={grabStore} canAim={canAimGrab} />
                                <DevXRGrab store={grabStore} canGrab={canGrabByVR} />
                                <LanguageContext.Provider value={language}>
                                  <MutedUserIdsContext.Provider
                                    value={isMuted ? DEV_MUTED_USER_IDS : NO_MUTED_USER_IDS}
                                  >
                                    <DevRoomZoneProvider
                                      tracker={roomZoneTracker}
                                      movementRef={localMovementRef}
                                    >
                                      {children}
                                    </DevRoomZoneProvider>
                                  </MutedUserIdsContext.Provider>
                                </LanguageContext.Provider>
                              </TextInputProvider>
                            </ConfirmProvider>
                          </WorldStorageProvider>
                        </TeleportProvider>
                      </ItemLoaderProvider>
                    </SeatProvider>
                  </GrabbableProvider>
                </UsersProvider>
              </SpawnPointProvider>
            </XRiftContext.Provider>
          </Physics>
        </XR>
      </Canvas>
      {/* VR 中は画面のクロスヘアとマウスロックの案内を出さない（エミュレーターの操作パネルと重なる） */}
      {!isInVR && <Crosshair active={isHit} />}
      {!isInVR && !isTouchMode && <PointerLockStatus isLocked={isPointerLocked} />}
      {!isTouchMode && <ControlsHelp />}
      {isTouchMode && !isInVR && (
        <TouchControls
          inputRef={touchInputRef}
          grabStore={grabStore}
          isHit={isHit}
          onInteract={handleTouchInteract}
          onGrabToggle={handleTouchGrabToggle}
        />
      )}
      {!isInVR && (
        <DebugWindow
          store={debugStore}
          movementRef={localMovementRef}
          avatarHeight={DEV_AVATAR_HEIGHT}
          roomZones={roomZoneTracker}
        />
      )}
      <TopRightButtons>
        <EnterVRButton store={xrStore} />
        {!isInVR && <DashboardMenuButton onOpen={openDashboard} showKeyHint={!isTouchMode} />}
      </TopRightButtons>
      <DevDashboard
        isOpen={isDashboardOpen && !isInVR}
        onClose={closeDashboard}
        debugStore={debugStore}
        languageStore={languageStore}
        muteStore={muteStore}
      />
      <ConfirmModal store={dialogStore} hidden={isInVR} />
      <TextInputOverlay store={dialogStore} />
    </div>
  )
}
