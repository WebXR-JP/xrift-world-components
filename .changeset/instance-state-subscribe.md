---
"@xrift/world-components": patch
---

`useInstanceState` を使う部品が、自分の `stateId` と関係ない状態の変化では再レンダーされないようにする。スイッチやドアなど、同期する仕掛けが多いワールドで負荷が減る
