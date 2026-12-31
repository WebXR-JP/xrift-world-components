---
"@xrift/world-components": minor
---

1 つのインスタンスの中に部屋を作れるようにする。`<RoomZone>`（箱の形）か `useRoomZone()`（好きな形）で部屋を置くと、中に入った人の声・チャット・画面共有が、同じ部屋にいる人だけのものになる。自分がいまいる部屋は `useCurrentRoomZone()` で読める。`ScreenShareDisplay` に `roomZoneId` を付けると、その部屋にいるときだけ映像が映り、操作できる。`DevEnvironment` では、デバッグウィンドウの `Room` に、いまいる部屋が出る
