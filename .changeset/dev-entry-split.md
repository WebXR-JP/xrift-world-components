---
"@xrift/world-components": minor
---

`DevEnvironment`・`createDevItemLoader`・`DEV_ITEM_API_PREFIX` を、開発用の入口 `@xrift/world-components/dev` に移しました。本体（`@xrift/world-components`）からは import できなくなります。

これまでは、ワールドを本番用にビルドすると、開発でしか使わない VR のエミュレーターや練習用の部屋のモデル（約 8MB）も `dist` に出力されていました。それらは `xrift upload` のセキュリティチェックで弾かれます。開発用の入口に分けたので、本番のビルドには含まれません。

あわせて `package.json` に `exports` を追加しました。`@xrift/world-components/dist/...` のようにファイルを直接指す import はできなくなるので、本体か `@xrift/world-components/dev` から import してください。

`dev.tsx` の import を次のように書き換えてください。`PhysicsConfig`・`CameraConfig` の型は、これまで通り本体からも import できます。

```diff
- import { DevEnvironment, XRiftProvider } from '@xrift/world-components'
+ import { XRiftProvider } from '@xrift/world-components'
+ import { DevEnvironment } from '@xrift/world-components/dev'
```
