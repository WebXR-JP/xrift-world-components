# @xrift/world-components

## 0.83.0

### Minor Changes

- 0517cb0: 1 つのインスタンスの中に部屋を作れるようにする。`<RoomZone>`（箱の形）か `useRoomZone()`（好きな形）で部屋を置くと、中に入った人の声・チャット・画面共有が、同じ部屋にいる人だけのものになる。自分がいまいる部屋は `useCurrentRoomZone()` で読める。`ScreenShareDisplay` に `roomZoneId` を付けると、その部屋にいるときだけ映像が映り、操作できる。`DevEnvironment` では、デバッグウィンドウの `Room` に、いまいる部屋が出る

## 0.82.0

### Minor Changes

- 5c6d3b7: `DevEnvironment` の `physicsConfig` で `moveSpeed`（歩く速さ。m/s、1〜15、既定 5）を使えるようにする。`xrift.json` の `physics.moveSpeed` を渡すと、本番と同じ速さで歩いて確かめられる。`moveSpeed` prop を指定しているときは、これまでどおりそちらを優先する

## 0.81.1

### Patch Changes

- 22b1003: `DevEnvironment` で、PC の G キーを押しても `<Grabbable>` の物を掴めないのを直す。歩く・跳ぶなどに使うキー（WASD・矢印・Space・E・Shift）以外は横取りしなくなり、ワールドが自分で足したキー操作も届く。持っている物をクリックで使っている途中に別のウィンドウへ移っても、`onUseEnd` が呼ばれる
- 22b1003: `DevEnvironment` で、キーを離したのに歩き続けてしまうのを直す。W などを押したまま Shift を押してから離したとき・別のウィンドウやタブへ切り替えたとき・Mac で Cmd を押している間に離したときに止まる

## 0.81.0

### Minor Changes

- 3cb5657: `useMutedUserIds()` を公開する。マイクをミュートしている人の id の一覧（`ReadonlySet<string>`）を返すので、ワールドやアイテムが自分とほかの人のミュートに合わせて見た目や動きを変えられる。id は `useUsers()` の `User.id` と同じ。`DevEnvironment` では、ダッシュボード（右上の ☰）の「ミュート」で自分のミュートを切り替えて確かめられる

## 0.80.0

### Minor Changes

- 192cc31: `useLanguage()` を公開する。XRift で選ばれている言語（`'ja' | 'en' | 'ko'`）を返すので、ワールドやアイテムの文・画像・音声を言語ごとに出し分けられる。型は `Language`。`DevEnvironment` では、ダッシュボード（右上の ☰）の「言語」で切り替えて確かめられる

## 0.79.0

### Minor Changes

- 467a81f: `XRiftProvider` の `language` に合わせて、部品が持つ既定の文も英語・韓国語で出す。対象は `Portal`・`useInstance` の移動の確認・`VideoPlayer`・`LiveVideoPlayer`・`EntryLogBoard`・`TagBoard`・`Seat`・`TextInput`。文言を props で渡しているところと、`language` を渡さないときの日本語の表示は変わらない

### Patch Changes

- 4388565: URL が無い `LiveVideoPlayer` の画面で、見上げたり見下ろしたりすると案内文の明るさが変わるのを直す

## 0.78.0

### Minor Changes

- b9e2cd1: `XRiftProvider` に `language`（`'ja' | 'en' | 'ko'`）を渡せるようにし、`ScreenShareDisplay` の案内文をその言語で出す。渡さなければ、これまでどおり日本語

## 0.77.4

### Patch Changes

- 7fc448d: `VideoPlayer` がブラウザの自動再生制限で再生できなくなったとき、音を消して映像だけ再生するようにしました。最初のユーザー操作で音を戻します

## 0.77.3

### Patch Changes

- a4d8580: `useInstanceState` を使う部品が、自分の `stateId` と関係ない状態の変化では再レンダーされないようにする。スイッチやドアなど、同期する仕掛けが多いワールドで負荷が減る。あわせて、続けて更新したときに描画の途中で送信していたのを直す

## 0.77.2

### Patch Changes

- 2cb7739: `<Vehicle>` が同期されてきた姿勢へ寄せる処理を、ほかの毎フレームの処理より先に走らせる。乗っている人の体を座面に置く処理が先に走ると、速い乗り物で体が車体から 1 コマぶん遅れて見えていたため

## 0.77.1

### Patch Changes

- df65242: DevEnvironment で座席から降りる操作を本番に揃えた。座っている間に Space（ジャンプ）を押した瞬間に降りる。Esc の長押しで降りる処理はなくした。座っている間の Space は `buttons.primary` に渡さない（本番で `primary` に届くのはゲームパッドの A だけで、DevEnvironment はゲームパッドを読まないので常に `false`）。

## 0.77.0

### Minor Changes

- 821834e: 座って遊ぶゲームのために、`<Seat>` にボタンを渡すようにしました。あわせて、座席から降りる操作をすべての座席で統一しました。
  
  - 座っている間、`onControlInput` の `input.buttons`（`primary`・`secondary`）にボタンが届きます。`primary` はジャンプと同じボタン（Space・ゲームパッドの A・VR の右手 A・スマホのジャンプ）、`secondary` は Shift・ゲームパッドの B・VR の右手 B・スマホの B です
  - **座っている間はジャンプで降りなくなりました。** 降りるのはメニューのボタンの長押し（Esc・ゲームパッドの ≡・VR の左 Y）、スマホで座っている間だけ出る「立つ」ボタン、VR の円形メニューの「立つ」、またはゲームから `useLeaveSeat()` で降ろしたときです
  - `useLeaveSeat()` を足しました。ゲームオーバーで席を立たせるなど、ゲームの都合で降ろせます
  
  `SeatControlInput` に `buttons`、`SeatContextValue` に `leaveSeat` が増えました。`SeatContextValue` を自分で実装している場合は `leaveSeat` を足してください。
  
  DevEnvironment でも試せます。座っている間は Space が `primary`、Shift が `secondary` になり、Esc の長押しで降ります。

## 0.76.0

### Minor Changes

- e722f4f: ワールドの音の出口（`useWorldAudio`・`WorldAudioContext`・`XRiftProvider` の `worldAudioImplementation`）を追加。`VideoPlayer`・`VideoScreen`・`LiveVideoPlayer`・`Video180Sphere`・`useVideoElement` の音は、要素ごとに AudioContext を作るのをやめ、プラットフォームと共有する1つの AudioContext からこの出口へつなぐ。プラットフォーム側で「ワールドの音量」を掛けられるようにし、音源が多いときに端末によって一部の音が鳴らなくなるのを防ぐため

## 0.75.0

### Minor Changes

- 78db058: `DevEnvironment`・`createDevItemLoader`・`DEV_ITEM_API_PREFIX` を、開発用の入口 `@xrift/world-components/dev` に移しました。本体（`@xrift/world-components`）からは import できなくなります。
  
  これまでは、ワールドを本番用にビルドすると、開発でしか使わない VR のエミュレーターや練習用の部屋のモデル（約 8MB）も `dist` に出力されていました。それらは `xrift upload` のセキュリティチェックで弾かれます。開発用の入口に分けたので、本番のビルドには含まれません。
  
  あわせて `package.json` に `exports` を追加しました。`@xrift/world-components/dist/...` のようにファイルを直接指す import はできなくなるので、本体か `@xrift/world-components/dev` から import してください。
  
  `dev.tsx` の import を次のように書き換えてください。`PhysicsConfig`・`CameraConfig` の型は、これまで通り本体からも import できます。
  
  ```diff
  - import { DevEnvironment, XRiftProvider } from '@xrift/world-components'
  + import { XRiftProvider } from '@xrift/world-components'
  + import { DevEnvironment } from '@xrift/world-components/dev'
  ```

### Patch Changes

- 11dd819: `DevEnvironment` の VR で掴んだ物を、本番と同じく物の原点を手のひらに合わせて持つ（これまでは外形の中心を合わせていた）。デスクトップ・スマホの持ち方とそろえるため

## 0.74.0

### Minor Changes

- b0dde24: DevEnvironment の画面を本番に近づける
  
  - 本番と同じデバッグウィンドウ（FPS・ジオメトリとテクスチャの数・VRAM の概算・位置や移動の状態）を画面の左に出せるようにする。切り替えは本番と同じく、右上の ☰ か Esc で開くダッシュボードの「開発向け設定」で行い、リロードしても残る
  - 操作方法の案内を本番と同じ見た目・中身にし、右下に 5 秒だけ出す
  - VR に入るボタンを本番と同じ見た目にし、右上の ☰ の左に置く

## 0.73.0

### Minor Changes

- cd5659b: `DevEnvironment` の VR で掴んだ物を、本番と同じく手のひらに吸い付かせる（触れて・レイの先のどちらで掴んでも、外形の中心を手のひらに、物の前（-Z）を手の指す向きに合わせる）。レイの先に浮かせる持ち方と、右スティック上下で距離を変える操作はなくした

## 0.72.0

### Minor Changes

- 1b57745: Mirror が、離れても反射を映し続けるようにした。これまでは 10m 離れると灰色の擬似ミラーに切り替えていたが、鏡が画面上で小さく見えるほど反射の解像度を自動で下げ、画面上で十分小さくなった（長いほうの辺が 32px 未満）ときだけ擬似ミラーにする。`lodDistance` の既定値は無くなり、指定したときだけその距離でも擬似ミラーに切り替える

### Patch Changes

- e874773: Mirror を軽くする。鏡の枠のうち画面に見えている範囲だけを描くようにし、鏡の中に映る他の鏡は、遠くの鏡と同じ擬似ミラーで映すようにした。同じ解像度でも画面に見えている鏡面に使われる画素が増えるので、映りも細かくなる

## 0.71.0

### Minor Changes

- e78b0cd: DevEnvironment でスマホの操作（本番と同じ仮想ジョイスティックとボタン）を使えるようにする
  
  - タッチの端末（マウスで細かく狙えない端末）では、左下にジョイスティック、右下に「掴む／離す」「インタラクト（持っている間は使う）」「ジャンプ」を出す
  - 画面を 1 本の指でなぞって見回す（本番と同じ感度・上下の限界）
  - 本番と同じく、画面中央のクロスヘアで狙い、ボタンで押す・掴む
  - タッチ中はポインターロックを取りに行かず、タップではインタラクトしない。マウスロックの案内と操作説明は出さない
  - Chrome の DevTools のデバイスモード（タッチ）で確かめられる

## 0.70.0

### Minor Changes

- 5a231c0: DevEnvironment の World Storage（useWorldStorage）を localStorage に保存し、リロードしても残るようにする
  
  - これまではメモリだけで、リロードすると消えていた
  - 本番と同じ制限（キーの形式・1 件 100KB・キー数・合計 10MB）で、同じエラーコードを返す
  - 保存先のキーは `DevEnvironment` の `worldStorageKey`（既定: `xrift-dev-world-storage`）で変えられる

## 0.69.0

### Minor Changes

- 9da69e6: DevEnvironment の確認画面（useConfirm）と文字入力（TextInput）を本番と同じにする
  
  - これまではブラウザの confirm・prompt だった（VR では見えない）
  - PC は本番と同じ見た目の確認画面（Esc でキャンセル・Enter で OK）と入力欄（Enter か ✓ で確定・Esc でやめる）
  - VR の確認は目の前に 3D のパネルを出し、レイで押す。右の B でキャンセル
  - VR 中の文字入力は、本番と同じく VR を抜けてから入力欄を出す
  - 確認画面を開いている間は、後ろの物を押さない・画面の中で押したキーで歩かない

## 0.68.0

### Minor Changes

- 1419dde: DevEnvironment の VR で掴めるようにする（本番と同じ操作）
  
  - グリップを握る: 手で触れている物を掴む（手にくっつく）。無ければレイの先の物を掴む（手の先に浮く）
  - グリップを離す: 置く。持っている手のトリガーで「使う」（onUseStart / onUseEnd）
  - 右スティック上下: レイの先に浮かせている物を遠ざける・近づける
  - VR を抜けたら、VR で持っていた物を離す
  - VR 中は画面のクロスヘアとマウスロックの案内を出さない

## 0.67.0

### Minor Changes

- 5779c60: DevEnvironment（ワールドの `npm run dev`）から VR に入れるようにする。
  
  - 画面下の真ん中の「VR に入る」ボタンで入る。localhost ではヘッドセットが無くても、エミュレーター（IWER・Meta Quest 3 相当）で PC から試せる
  - 左スティックで移動、右スティックで 45° スナップ回転、右 A でジャンプ・降車、トリガー（手はピンチ）でレイの先の `Interactable` を押す
  - 部屋の中を実際に歩いた分だけ体も動く。VR でも座れる
  - 依存に `@react-three/xr`・`iwer`・`@iwer/devui` を追加
