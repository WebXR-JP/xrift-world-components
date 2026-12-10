---
"@xrift/world-components": minor
---

座って遊ぶゲームのために、`<Seat>` にボタンを渡せるようにしました。

- `<Seat buttonInput>` を付けた座席では、座っている間 `onControlInput` の `input.buttons`（`primary`・`secondary`）にボタンが届きます。`primary` はジャンプと同じボタン（Space・ゲームパッドの A・VR の右手 A・スマホのジャンプ）、`secondary` は Shift・ゲームパッドの B・VR の右手 B・スマホの追加ボタンです
- `buttonInput` の座席では、ジャンプで降りなくなります。降りるのはメニューのボタンの長押し（Esc・ゲームパッドの ≡・VR の左 Y・スマホの ☰）か、ゲームから `useLeaveSeat()` で降ろしたときです
- `useLeaveSeat()` を足しました。ゲームオーバーで席を立たせるなど、ゲームの都合で降ろせます
- `buttonInput` を付けていない座席では、`input.buttons` は常に `false` です（今まで通りジャンプで降ります）

`SeatControlInput` に `buttons`、`SeatEntry` に `buttonInput`、`SeatContextValue` に `leaveSeat` が増えました。`SeatContextValue` を自分で実装している場合は `leaveSeat` を足してください。

DevEnvironment でも試せます。`buttonInput` の座席では Space が `primary`、Shift が `secondary` になり、Esc の長押しで降ります。
