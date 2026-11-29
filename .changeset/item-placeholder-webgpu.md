---
"@xrift/world-components": minor
---

`<Item>` の仮の箱（読み込み中・読めないとき）の名札を、WebGPURenderer のワールドでも読めるようにする（これまでは赤い四角になっていた）。あわせて、ワールドのレンダラーにアイテムが対応していないことを表す `ItemLoadErrorCode` の `UNSUPPORTED_RENDERER` を足し、名札に `Item: not supported on this renderer` と出す
