---
"@xrift/world-components": minor
---

`useMutedUserIds()` を公開する。マイクをミュートしている人の id の一覧（`ReadonlySet<string>`）を返すので、ワールドやアイテムが自分とほかの人のミュートに合わせて見た目や動きを変えられる。id は `useUsers()` の `User.id` と同じ。`DevEnvironment` では、ダッシュボード（右上の ☰）の「ミュート」で自分のミュートを切り替えて確かめられる
