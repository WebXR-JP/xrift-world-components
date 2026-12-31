---
"@xrift/world-components": minor
---

`DevEnvironment` の `physicsConfig` で `moveSpeed`（歩く速さ。m/s、1〜15、既定 5）を使えるようにする。`xrift.json` の `physics.moveSpeed` を渡すと、本番と同じ速さで歩いて確かめられる。`moveSpeed` prop を指定しているときは、これまでどおりそちらを優先する
