---
"@xrift/world-components": minor
---

座って遊ぶゲームのために、`<Seat>` にボタンを渡すようにしました。あわせて、座席から降りる操作をすべての座席で統一しました。

- 座っている間、`onControlInput` の `input.buttons`（`primary`・`secondary`）にボタンが届きます。`primary` はジャンプと同じボタン（Space・ゲームパッドの A・VR の右手 A・スマホのジャンプ）、`secondary` は Shift・ゲームパッドの B・VR の右手 B・スマホの B です
- **座っている間はジャンプで降りなくなりました。** 降りるのはメニューのボタンの長押し（Esc・ゲームパッドの ≡・VR の左 Y）、スマホで座っている間だけ出る「立つ」ボタン、VR の円形メニューの「立つ」、またはゲームから `useLeaveSeat()` で降ろしたときです
- `useLeaveSeat()` を足しました。ゲームオーバーで席を立たせるなど、ゲームの都合で降ろせます

`SeatControlInput` に `buttons`、`SeatContextValue` に `leaveSeat` が増えました。`SeatContextValue` を自分で実装している場合は `leaveSeat` を足してください。

DevEnvironment でも試せます。座っている間は Space が `primary`、Shift が `secondary` になり、Esc の長押しで降ります。
