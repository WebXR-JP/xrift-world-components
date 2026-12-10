/**
 * ローカル開発用の入口（`@xrift/world-components/dev`）
 *
 * DevEnvironment は VR のエミュレーター（iwer・@iwer/devui）や練習用の部屋のモデルを
 * 読み込む。本体（`@xrift/world-components`）に入れておくと、ワールドのビルドで
 * Module Federation の shared のフォールバックに巻き込まれ、本番では使わないチャンクが
 * dist に出力される。そのチャンクは `xrift upload` のセキュリティチェックで弾かれる
 * （外部ドメインへの window.open()・localStorage）。
 *
 * そのため開発でしか使わないものはこちらの入口に分け、本体からは参照しない。
 * ワールドのコード（World.tsx など）からは import しないこと。
 */

export { DevEnvironment, type DevEnvironmentProps } from './components/DevEnvironment'

export {
  createDevItemLoader,
  DEV_ITEM_API_PREFIX,
  type DevItemLoaderOptions,
  type LocalItems,
} from './components/DevEnvironment/itemLoader'

export { type PhysicsConfig, type CameraConfig } from './components/DevEnvironment/types'
