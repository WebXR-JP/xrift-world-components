---
"@xrift/world-components": patch
---

`DevEnvironment` で、PC の G キーを押しても `<Grabbable>` の物を掴めないのを直す。歩く・跳ぶなどに使うキー（WASD・矢印・Space・E・Shift）以外は横取りしなくなり、ワールドが自分で足したキー操作も届く。持っている物をクリックで使っている途中に別のウィンドウへ移っても、`onUseEnd` が呼ばれる
