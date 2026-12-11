---
"@xrift/world-components": patch
---

DevEnvironment で座席から降りる操作を本番に揃えた。座っている間に Space（ジャンプ）を押した瞬間に降りる。Esc の長押しで降りる処理はなくした。座っている間の Space は `buttons.primary` に渡さない（本番で `primary` に届くのはゲームパッドの A だけで、DevEnvironment はゲームパッドを読まないので常に `false`）。
