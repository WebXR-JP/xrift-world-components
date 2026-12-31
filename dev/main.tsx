import { type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { RigidBody } from '@react-three/rapier'
import { DevEnvironment } from '../src/components/DevEnvironment'
import { RoomZone } from '../src/components/RoomZone'
import { ScreenShareDisplay } from '../src/components/ScreenShareDisplay'
import { SpawnPoint } from '../src/components/SpawnPoint'
import { ScreenShareProvider, type ScreenShareContextValue } from '../src/contexts/ScreenShareContext'
import { TextInput } from '../src/components/TextInput'
import { type Language, useLanguage } from '../src/contexts/LanguageContext'
import { useMutedUserIds } from '../src/contexts/MutedUserIdsContext'
import { useUsers } from '../src/contexts/UsersContext'
import { useConfirm } from '../src/hooks/useConfirm'
import { useCurrentRoomZone } from '../src/hooks/useCurrentRoomZone'
import { useWorldStorage } from '../src/hooks/useWorldStorage'
import { Text } from '@react-three/drei'
import { TestScene } from '../src/scenes/TestScene'
import { Interactable } from '../src/components/Interactable'
import { useTeleport } from '../src/hooks/useTeleport'

function Floor() {
  return (
    <RigidBody type="fixed">
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[50, 50]} />
        <meshStandardMaterial color="#444444" transparent opacity={0} />
      </mesh>
    </RigidBody>
  )
}

/** useTeleport の確認用（スポーン地点の正面の柱）。インタラクトすると反対側の床へ、向きを変えて飛ぶ */
function TeleportButton() {
  const { teleport } = useTeleport()
  const handleInteract = useCallback(() => {
    teleport({ position: [-8, 0, -8], yaw: 45 })
  }, [teleport])
  return (
    <Interactable id="dev-teleport" onInteract={handleInteract} interactionText="テレポート">
      <mesh position={[5, 1, 8]}>
        <boxGeometry args={[0.6, 2, 0.6]} />
        <meshStandardMaterial color="#7c5cff" />
      </mesh>
    </Interactable>
  )
}

/** useConfirm の確認用（テレポートの柱の右の柱）。インタラクトすると確認画面を出し、答えを上に出す */
function ConfirmButton() {
  const { requestConfirm } = useConfirm()
  const [answer, setAnswer] = useState('未回答')
  const handleInteract = useCallback(() => {
    void requestConfirm({ title: '確認', message: 'テストの確認です。続けますか？' }).then((ok) => {
      setAnswer(ok ? 'OK' : 'キャンセル')
    })
  }, [requestConfirm])
  return (
    <group position={[6.2, 0, 8]}>
      <Interactable id="dev-confirm" onInteract={handleInteract} interactionText="確認">
        <mesh position={[0, 1, 0]}>
          <boxGeometry args={[0.6, 2, 0.6]} />
          <meshStandardMaterial color="#e0a030" />
        </mesh>
      </Interactable>
      <Text position={[0, 2.3, 0]} rotation={[0, Math.PI, 0]} fontSize={0.2} color="white">
        {answer}
      </Text>
    </group>
  )
}

/** TextInput の確認用（テレポートの柱の左の板） */
function TextInputBoard() {
  const [value, setValue] = useState('')
  return (
    <group position={[3.8, 1.4, 8]} rotation={[0, Math.PI, 0]}>
      <TextInput id="dev-text" value={value} onSubmit={setValue} placeholder="名前を入力">
        <mesh>
          <boxGeometry args={[1, 0.5, 0.1]} />
          <meshStandardMaterial color="#333" />
        </mesh>
      </TextInput>
      <Text position={[0, 0, 0.06]} fontSize={0.12} color="white">
        {value || '（クリックして入力）'}
      </Text>
    </group>
  )
}

/** useWorldStorage の確認用（確認の柱のさらに右）。押すと共有の数を 1 増やす。リロードしても残る */
function StorageCounter() {
  const storage = useWorldStorage()
  const [count, setCount] = useState<number | null>(null)
  useEffect(() => {
    void storage.shared.get('dev-counter').then((value) => setCount(typeof value === 'number' ? value : 0))
  }, [storage])
  const handleInteract = useCallback(() => {
    void storage.shared.increment('dev-counter', 1).then(setCount)
  }, [storage])
  return (
    <group position={[7.4, 0, 8]}>
      <Interactable id="dev-storage-counter" onInteract={handleInteract} interactionText="数を増やす">
        <mesh position={[0, 1, 0]}>
          <boxGeometry args={[0.6, 2, 0.6]} />
          <meshStandardMaterial color="#30a0e0" />
        </mesh>
      </Interactable>
      <Text position={[0, 2.3, 0]} rotation={[0, Math.PI, 0]} fontSize={0.2} color="white">
        {count === null ? '…' : `${count}`}
      </Text>
    </group>
  )
}

const WELCOME: Record<Language, string> = { ja: 'ようこそ', en: 'Welcome', ko: '환영합니다' }

/** useLanguage の確認用（テレポートの柱の上）。ダッシュボードの「言語」で切り替わる */
function LanguageSign() {
  const language = useLanguage()
  return (
    <Text position={[5, 2.2, 8]} rotation={[0, Math.PI, 0]} fontSize={0.2} color="white">
      {WELCOME[language]}
    </Text>
  )
}

/** useMutedUserIds の確認用（言語の文の上）。ダッシュボードの「ミュート」で切り替わる */
function MuteSign() {
  const { localUser } = useUsers()
  const mutedUserIds = useMutedUserIds()
  const isMuted = localUser !== null && mutedUserIds.has(localUser.id)
  return (
    <Text position={[5, 2.5, 8]} rotation={[0, Math.PI, 0]} fontSize={0.2} color="white">
      {isMuted ? 'ミュート中' : 'マイクはオン'}
    </Text>
  )
}

/** 部屋の確認用（スポーン地点の右手の青い箱）。入ると、上の文に部屋の名前が出て、中のスクリーンが使えるようになる */
function MeetingRoom() {
  const zone = useCurrentRoomZone()
  return (
    <group position={[-6, 1.5, 6]}>
      <RoomZone id="meeting-01" name="01 Meeting" size={[5, 3, 5]} />
      <mesh>
        <boxGeometry args={[5, 3, 5]} />
        <meshBasicMaterial color="#4488ff" wireframe />
      </mesh>
      <ScreenShareDisplay
        id="dev-room-screen"
        position={[0, 0, 2.4]}
        rotation={[0, Math.PI, 0]}
        width={3}
        roomZoneId="meeting-01"
      />
      <Text position={[0, 1.2, 2.4]} rotation={[0, Math.PI, 0]} fontSize={0.2} color="white">
        {zone?.name ?? 'ロビー'}
      </Text>
    </group>
  )
}

/** dev 用の画面共有モック（getDisplayMedia で実際に画面共有できる） */
function DevScreenShareProvider({ children }: { children: ReactNode }) {
  const [videoElement, setVideoElement] = useState<HTMLVideoElement | null>(null)
  const streamRef = useRef<MediaStream | null>(null)

  const stopScreenShare = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setVideoElement(null)
  }, [])

  const startScreenShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true })
      streamRef.current = stream
      const video = document.createElement('video')
      video.srcObject = stream
      video.muted = true
      await video.play()
      setVideoElement(video)
      stream.getVideoTracks()[0]?.addEventListener('ended', stopScreenShare)
    } catch {
      // 共有ダイアログのキャンセルは無視
    }
  }, [stopScreenShare])

  const value = useMemo<ScreenShareContextValue>(
    () => ({
      videoElement,
      isSharing: videoElement !== null,
      startScreenShare,
      stopScreenShare,
      isRoomConnected: true,
    }),
    [videoElement, startScreenShare, stopScreenShare],
  )

  return <ScreenShareProvider value={value}>{children}</ScreenShareProvider>
}

function App() {
  return (
    <DevEnvironment>
      <ambientLight intensity={1} />
      <directionalLight position={[5, 10, 5]} intensity={1} castShadow />
      <DevScreenShareProvider>
        <Floor />
        <SpawnPoint position={[5, 0, 5]} yaw={180} />
        <TestScene />
        <TeleportButton />
        <ConfirmButton />
        <TextInputBoard />
        <StorageCounter />
        <LanguageSign />
        <MuteSign />
        <MeetingRoom />
      </DevScreenShareProvider>
    </DevEnvironment>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
