---
"@xrift/world-components": minor
---

ワールドの音の出口（`useWorldAudio`・`WorldAudioContext`・`XRiftProvider` の `worldAudioImplementation`）を追加。`VideoPlayer`・`VideoScreen`・`LiveVideoPlayer`・`Video180Sphere`・`useVideoElement` の音は、要素ごとに AudioContext を作るのをやめ、プラットフォームと共有する1つの AudioContext からこの出口へつなぐ。プラットフォーム側で「ワールドの音量」を掛けられるようにし、音源が多いときに端末によって一部の音が鳴らなくなるのを防ぐため
