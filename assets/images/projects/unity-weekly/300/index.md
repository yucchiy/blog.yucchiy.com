---
type: unity-weekly
title: Unity Weekly 300
description: >-
  2026/12/14週のUnity Weeklyです。Unity 7.0の低レベルAnimation API、Unity 6.7 LTSの2D機能とuGUIの更新、本番での利用が推奨になったSwift Xcodeプロジェクト形式、Matchmakingなど4サービスの無料化、Advent Calendar 2026の記事などを紹介しています。
pubDatetime: 2026-12-14T09:00:00+09:00
tags:
  - Unity Weekly
  - Unity
draft: false
---

## Unity Officials

### New Unity Animation low level API in 7.0

[New Unity Animation low level API in 7.0 - Animation Product Updates - Unity Discussions](https://discussions.unity.com/t/new-unity-animation-low-level-api-in-7-0/1743526)

Unity 7000.0.0a23から利用できる、新しい低レベルのUnity Animation APIを紹介するディスカッションです。
[Unite Tokyoのロードマップ](https://youtu.be/gJV4fZ7dpQw?t=873)で発表したアニメーションシステムの改善の一環で、今後のアニメーション機能はこのAPIの上に作られると説明しています。
APIは`Unity.Animations`名前空間にあり、[Scripting Reference](https://docs.unity.com/en-us/engine/7000.0/script-reference/unity/animations)が公開されています。

- Burstでコンパイルされる低レベルのC# API
- ECSと互換
- Transform、Sprite、プロパティに対応
- 負荷の高いシミュレーションで2倍以上の性能

既存のプロジェクトは変更なしで動き続け、新しいAPIはスクリプトを書いて任意に導入する形です。
Unity 7の後続のアップデートでは、Animatorのバックエンドを差し替えられるようにする予定とのことです。
現時点では、本番での利用は推奨していないとしています。

スレッドの返信では、Unityの担当者が以下のように回答しています。

- [低レベルAPIは、Animatorの機能セットには制限されない](https://discussions.unity.com/t/new-unity-animation-low-level-api-in-7-0/1743526/10)
- [7.0では状態の管理は開発者が担うが、ステートマシン全体を再現する必要はない](https://discussions.unity.com/t/new-unity-animation-low-level-api-in-7-0/1743526/11)
- [従来のAnimationコンポーネントに近い単純なコンポーネントを低レベルAPIの上に作ると、はるかに高い性能が得られる](https://discussions.unity.com/t/new-unity-animation-low-level-api-in-7-0/1743526/11)
- [Burstと併用するとステートレスかつ決定論的に動くため、Netcode for Entitiesに特に適するはず](https://discussions.unity.com/t/new-unity-animation-low-level-api-in-7-0/1743526/11)
- [SkinnedMeshRendererのECS対応は、現時点では計画がない](https://discussions.unity.com/t/new-unity-animation-low-level-api-in-7-0/1743526/12)

### Meta VR Glasses: How would you design for a new category of device?

[Meta VR Glasses: How would you design for a new category of device? - XR - Unity Discussions](https://discussions.unity.com/t/meta-vr-glasses-how-would-you-design-for-a-new-category-of-device/1743586)

[Meta VR Glasses](https://discussions.unity.com/t/unity-announces-day-one-support-for-meta-vr-glasses/1736824)向けのアプリ設計について、開発者の意見を募るディスカッションです。
[299号](https://blog.yucchiy.com/project/unity-weekly/299/)で取り上げたハードウェア構成についてのディスカッションに続くものです。

以前のライブ配信で紹介した、Meta初のVRグラスは約100 gで、視野角は70°×66°、画素密度は36.67 PPD（pixels per degree）です。
軽さと鮮明な文字表示は、文章中心の生産性用途や、映画、テレビ、スポーツの視聴に向く一方で、没入感のあるゲームには別の設計が必要になるかもしれないと述べています。
そのうえで、以下の3点を質問しています。

- 軽量で視野角70°の端末で没入感を生むには、どのような設計上の工夫が必要か
- 36.7 PPDは、文字やUIの多いアプリの作り方をどう変えるか
- この端末に最も合うシナリオと利用者は何か

### 2D Graphics in Unity 6.7 LTS

[2D Graphics in Unity 6.7 LTS - 2D Product Updates - Unity Discussions](https://discussions.unity.com/t/2d-graphics-in-unity-6-7-lts/1743693)

Unity 6.3 LTS以降に2Dグラフィックスへ追加された機能を、Unity 6.7 LTS向けにまとめたディスカッションです。

- Custom 2D render passes
    - C#で書いた[レンダーパス](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-urp/scriptable-renderer-features-2d/custom-render-pass-workflow-urp-2d)を、`Universal2DResourceData`のテクスチャを使ってURPの2D Rendererのフレームループに注入でき、URPをフォークせずに独自のポストプロセスを作れるようになった
- Custom 2D lights and shadow shapes
    - [`Light2DProvider`](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.7/api/UnityEngine.Rendering.Universal.Light2DProvider.html)と[`ShadowShape2DProvider`](https://docs.unity3d.com/Packages/com.unity.render-pipelines.universal@17.7/api/UnityEngine.Rendering.Universal.ShadowShape2DProvider.html)で、独自のライトの種類と影の形状を定義できるようになった
- Render Sprites without GameObjects
    - [`RenderSprite`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/rendersprite)と[`RenderSpriteInstanced`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/renderspriteinstanced)でGameObjectを使わずにスプライトを描画できるようになった。こうして描画したスプライトも、2Dライト、Sprite Mask、SRP Batcherの対象になる
- Per-renderer shader data
    - 6.7で[Renderer Shader User Value（RSUV）](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/shaders/renderer-shader-user-value/intro)がSprite、SpriteShape、Tilemap、中間レンダラーに対応し、マテリアルを分けずにレンダラーごとの値を共有のシェーダーへ渡せるようになった
- Rendering Layer support for 2D lights
    - 2DライトがSorting Layerに加えてRendering Layerで対象を絞れるようになり、使わない2Dライトのシェーダーバリアントを除いてビルドを小さくできる
- Shader stripping for 2D lights
    - 除外できる2Dのシェーダーバリアントを増やし、ビルドサイズを減らした
- Shadows on GPU-skinned sprites
    - GPUスキニングしたスプライトが2Dの影を落とせるようになった
- Shader Graph for 2D lights and shadows
    - Shader Graphに[Light 2D](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/built-in/shaders-in-universalrp/prebuilt-shader-graphs-urp/light2d)と[Shadow Caster 2D](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/built-in/shaders-in-universalrp/prebuilt-shader-graphs-urp/shadow2d)のターゲットを追加し、色、影、ボリューメトリック、ディスプレイスメント、ソフトネスのポートを公開した
- Custom materials on lights and shadow casters
    - Global以外の[Light 2D](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-urp/2d-index/2d-light-custom-material)と[`ShadowCaster2D`](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-urp/2d-index/2d-shadows/2d-shadow-custom-material)に、カスタムシェーダー用のマテリアルを任意で設定できるようになった
    - 影のジオメトリの生成を差し替えられる仕組みも追加し、長さが有限のソフトシャドウを生成する処理を同梱した

### 2D Physics Core in Unity 6.7 LTS

[2D Physics Core in Unity 6.7 LTS - 2D Product Updates - Unity Discussions](https://discussions.unity.com/t/2d-physics-core-in-unity-6-7-lts/1743695)

Unity 6.3 LTS以降の2D Physics Coreの変更をUnity 6.7 LTS向けにまとめたディスカッションです。

- 2D Physics Core
    - Unity 6.3の低レベルAPIを`PhysicsCore2D`に改名し、`Unity.U2D.Physics`名前空間に移動した
    - 専用のProject Settingsを持ち、3D空間の任意の角度でのシミュレーション、最大1024個（従来は128個）のワールド、コンタクトフィルターと無視フィルター、オブジェクトの所有権に対応する
    - 従来のPhysics 2Dモジュールを無効にして、メモリとビルドサイズを節約できるようになった。詳細は[2D Physics with 2D Physics Core](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-physics-api)で確認できる
- 2D Physics Core components
    - `com.unity.2d.physics`パッケージのPose、Area、Constraintコンポーネントで、GameObjectとコンポーネントのワークフローで物理シーンを組めるようになった
    - これらのコンポーネントは、Rigidbody 2DやCollider 2Dとは作用しない
    - Goldmetal Kimさんの発表資料[Creating New 2D Gaming Experiences with Physics Core 2D](https://docs.google.com/presentation/d/1rf1WQDu7I8P9VECBbmMQ8POZWfdmBI8OeBX2rB-8CFM/edit)を紹介している
- Deeper simulation control
    - [ワールドの状態のハッシュ](https://docs.unity.com/en-us/engine/6000.7/script-reference/unity/u2d/physics/physicsworld/statehash)、[接触前のコールバック](https://docs.unity.com/en-us/engine/6000.7/script-reference/unity/u2d/physics/physicsshape/precontactcallbacks)、[爆発の制御](https://docs.unity.com/en-us/engine/6000.7/script-reference/unity/u2d/physics/physicsworld/explosiondefinition)、名前付きのワールド、オブジェクトごとの描画先、高速化した接触ソルバー、跳ね返りの挙動の作り直しなどを含む
    - 決定論の検証や、接触の解決前の介入、デバッグがしやすくなった
- Improved Custom Physics Outline for sprites
    - Sprite Editorウィンドウの[Custom Physics Outline](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/sprite/sprite-editor-window-reference/custom-physics-shape-editor-reference)（旧Custom Physics Shape）の輪郭生成を改善し、衝突用の輪郭がスプライトの形により正確に沿うようになった
- Bunny Blitz Physics sample project
    - マルチスレッドの物理、破壊できるTilemap、複数のワールド、浮力を示す公式サンプルで、[Unity Asset Store](https://assetstore.unity.com/packages/templates/packs/bunny-blitz-2d-physics-core-sample-project-426130)から入手できる。解説のディスカッションは[299号](https://blog.yucchiy.com/project/unity-weekly/299/)で取り上げた
- 2D Physics Examples - Now with component samples in "The Workshop"
    - [2D Physics Examples](https://github.com/Unity-Technologies/PhysicsExamples2D)のリポジトリに、Physics Pose、Physics Area、Physics Constraintコンポーネントで作った例を集めたプロジェクト[The Workshop](https://github.com/Unity-Technologies/PhysicsExamples2D/tree/master/Workshop)を追加した

### 2D Profilers in Unity 6.7 LTS

[2D Profilers in Unity 6.7 LTS - 2D Product Updates - Unity Discussions](https://discussions.unity.com/t/2d-profilers-in-unity-6-7-lts/1743696)

Unity 6.7 LTSで使える、2Dの各サブシステム向けのProfilerモジュールを紹介するディスカッションです。

- 2D Profiler
    - [スプライトとアトラス向けのモジュール](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/sprite/profiler-2d)で、各フレームで描画したスプライトの数と使ったアトラスをリアルタイムに表示し、無駄の多いアトラスを見つけられる
- 2D Tilemap Profiler
    - [Tilemap向けのモジュール](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/tilemaps/reference/tilemap-profiler-module)で、描画されたTilemapと、描画、更新、衝突にかかった時間を追跡する
- 2D Graphics Profiler
    - [URPの2Dグラフィックス向けのモジュール](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-urp/2d-index/2d-graphics-profiler-module-reference)で、2Dライト、影、ライトのバッチ、テクスチャ、法線マップを扱い、ライティングが重い原因を調べられる
- 2D Animation Profiler
    - [2D Animation向けのモジュール](https://docs.unity3d.com/Packages/com.unity.2d.animation@17.0/manual/Animation2DProfilerModule.html)で、アニメーションするキャラクターの性能と変形の指標を表示する
- Physics Core 2D Profiler
    - [2D Physics Core向けのモジュール](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-physics-api/profiler-module-reference)で、シミュレーションの時間を一貫した階層で表示する

### Tilemaps in Unity 6.7 LTS

[Tilemaps in Unity 6.7 LTS - 2D Product Updates - Unity Discussions](https://discussions.unity.com/t/tilemaps-in-unity-6-7-lts/1743697)

Unity 6.3 LTS以降のTilemapの変更をUnity 6.7 LTS向けにまとめたディスカッションです。

- Tilemaps that work with jobs and Burst
    - Tilemapのデータ構造を作り直して[`EntityIDTile`](https://docs.unity3d.com/Packages/com.unity.2d.tilemap.extras@10.0/manual/EntityTiles-landing.html)を追加し、Tilemapの処理をJobやBurstでコンパイルしたコードから実行できるようにした
    - Tilemap全体の処理も高速になった
- Tilemap APIs with native containers
    - アロケーターを受け取る[`GetTiles`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/tilemaps/tilemap/gettiles)、[`GetUsedTiles`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/tilemaps/tilemap/getusedtiles)、[`GetUsedSprites`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/tilemaps/tilemap/getusedsprites)のオーバーロードと、ネイティブバッファーを受け取る[`SetTiles`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/tilemaps/tilemap/settiles)を追加した
    - タイルの設定の高速化と合わせて、大きなTilemapを少ないガベージで速く読み書きできるようになった
- Tile Palette upgrades
    - [Tile Palette](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/tilemaps/create-tile-palette/tile-palette-editor-reference)でTilemapを名前で絞り込めるほか、ブラシとパレットをアクティブなTilemapに連動できるようになった
    - Flood Fillの範囲のプレビューと上限の設定、Sceneビューでのブラシ名の表示に対応した
    - レイヤーを切り替えても、ブラシを選び直す必要がなくなった
- Tilemap chunk debugging
    - Editor Diagnosticsの表示で、SceneビューにTilemapのチャンクを描画できるようになった

### 2D Animation & 2D Art Pipeline in Unity 6.7 LTS

[2D Animation & 2D Art Pipeline in Unity 6.7 LTS - 2D Product Updates - Unity Discussions](https://discussions.unity.com/t/2d-animation-2d-art-pipeline-in-unity-6-7-lts/1743698)

Unity 6.3 LTS以降の、2D Animationと2Dアートのパイプラインの変更をUnity 6.7 LTS向けにまとめたディスカッションです。

- Runtime sprite atlases
    - [`SpriteAtlasManager.CreateSpriteAtlas`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/u2d/spriteatlasmanager/createspriteatlas)で、ダウンロードしたスプライトやユーザーが作ったスプライトを実行中にアトラスへまとめられるようになった
- BlendShape APIs for Sprites
    - スプライト向けの[BlendShape API](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/sprite)を追加した。FFD風の変形を実現するための下地で、ボーンだけでは難しい曲げや潰しをツールから行えるようにする
- Skinning Editor Quality-of-Life
    - [Skinning Editor](https://docs.unity3d.com/Packages/com.unity.2d.animation@17.0/manual/SkinEdToolsShortcuts.html)にホバー時のハイライトと、ズームの上限の調整を追加した
    - 元ファイル由来のスプライトデータに編集保護を設け、PSDやAsepriteのファイルから取り込んだ変更を誤って上書きしにくくした
- Bone Overlay in the Scene View
    - Sceneビューに、アクターのボーンを色分けする[Bone overlay](https://docs.unity3d.com/Packages/com.unity.2d.animation@17.0/manual/BoneOverlay.html)を追加した
- Delaunay Subdivision for Sprites
    - スプライトの[新しいメッシュ生成方法](https://docs.unity.com/en-us/engine/6000.7/manual/materials-and-shaders/textures/textures-reference/texture-type-sprite)で、メッシュを輪郭に沿わせて、透明な領域とオーバードローを減らす

### uGUI in Unity 6.7 LTS

[uGUI in Unity 6.7 LTS - UI Product Updates - Unity Discussions](https://discussions.unity.com/t/ugui-in-unity-6-7-lts/1743699)

Unity 6.3 LTS以降のuGUIとTextMesh Proの変更をUnity 6.7 LTS向けにまとめたディスカッションです。

- Safe Area component
    - [Safe Area](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/manual/script-SafeArea.html)コンポーネントで、カットアウト、角丸、システムの領域を避けてUIを配置できるようになった
    - 選んだ辺に余白を付けられ、画面を回転しても余白が追従する
    - 中央寄せを保つために、反対側の辺にも余白を付けられる
- Maximum sizes for layouts
    - Layout Elementに[Max WidthとMax Height](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/manual/script-LayoutElement.html)、[Content Size Fitter](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/manual/script-ContentSizeFitter.html)にClampedモードを追加した
    - Horizontal、Vertical、GridのLayout Groupは、この上限に従う
- Right-to-left and complex scripts in TextMesh Pro (experimental)
    - TextMesh Proで、アラビア語、ヘブライ語、ヒンディー語などの複雑な文字体系と、左右の書字方向が混在するテキストを正しく扱えるようになった
    - 6.7では実験的機能で、テキストごとのExtra Settingsか、Project Settings > TextMesh ProのUse Advanced Textで有効にする
- Raycast Receiver component
    - 透明なImageの代わりにクリックやタップを受けられる、何も描画しない[Raycast Receiver](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/manual/script-RaycastReceiver.html)を追加した
- RectTransform helpers
    - 矩形を別の矩形の内側に収める[`FitInsideCoplanarRectTransform`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/fitinsidecoplanarrecttransform)のほか、[`GetWorldRect`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/getworldrect)、[`Contains`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/contains)、[`SetAnchors`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/setanchors)、[`GetLocalTop`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/getlocaltop)や[`SetLocalTop`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/setlocaltop)などの辺を扱うメソッドを追加した
- Faster UI with no changes on your side
    - 内容を変えずに動くCanvasはバッチを作り直さなくなり、Image、Outline、Shadowのメッシュ生成も軽くなった
    - Selectableの色の遷移はまとめて更新し、プレイヤーでOn Demand Renderingを使う場合は描画しないフレームのバッチ処理を省く（[`Canvas.batchingInterval`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/canvas/batchinginterval)）
- Fewer workarounds in your UI scripts
    - TextMesh Proの[`SetText`](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/api/TMPro.TMP_Text.html#TMPro_TMP_Text_SetText_System_ReadOnlySpan_System_Char__)が`ReadOnlySpan<char>`を、RectTransformの[`GetLocalCorners()`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/getlocalcorners)と[`GetWorldCorners()`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/recttransform/getworldcorners)がspanを受け取るようになった
    - [`LayoutGroup.WaitForLayoutAsync()`](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/api/UnityEngine.UI.LayoutGroup.html#UnityEngine_UI_LayoutGroup_WaitForLayoutAsync_System_Threading_CancellationToken_)で、スクリプトからレイアウトの完了を待てるようになった
    - Selectableの[`IsPressed()`](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/api/UnityEngine.UI.Selectable.html#UnityEngine_UI_Selectable_IsPressed)と[`IsHighlighted()`](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/api/UnityEngine.UI.Selectable.html#UnityEngine_UI_Selectable_IsHighlighted)が公開になった
    - GridLayoutGroupの[`generatedRowCount`](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/api/UnityEngine.UI.GridLayoutGroup.html#UnityEngine_UI_GridLayoutGroup_generatedRowCount)と[`generatedColumnCount`](https://docs.unity3d.com/Packages/com.unity.ugui@2.7/api/UnityEngine.UI.GridLayoutGroup.html#UnityEngine_UI_GridLayoutGroup_generatedColumnCount)でレイアウト後の行数と列数を取得できるようになった

### [Apple] Swift Xcode project type is production ready in 6.7 LTS

[\[Apple\] Swift Xcode project type is production ready in 6.7 LTS - Mobile - Unity Discussions](https://discussions.unity.com/t/apple-swift-xcode-project-type-is-production-ready-in-6-7-lts/1743710)

Unity 6.7 LTSで、iOS、iPadOS、tvOS向けの[Swift Xcodeプロジェクト形式](https://docs.unity.com/en-us/engine/6000.7/manual/platform-specific/iphone/ios-developing/ios-swift-xcode-project-type/ios-introducing-swift)が実験的機能でなくなったことを案内するディスカッションです。
UnityエンジンとAppleのプラットフォームをつなぐ層を、Swiftで作り直したものです。
6.5と6.6でのフィードバックを受けて公開APIを確定し、従来のObjective-Cの層と機能が同等になったため、本番での利用を推奨すると説明しています。

- If you are a game developer
    - 6.7以降の本番のタイトルでの利用を勧めており、[移行ガイド](https://docs.unity.com/en-us/engine/6000.7/manual/platform-specific/iphone/ios-developing/ios-swift-xcode-project-type/ios-migrate-swift-project-type)を用意している
    - Firebase SDKとLevelPlayのプラグインは対応済みで、未対応のプラグインがあればメンテナーに伝えるよう求めている
    - Unity as a Libraryへの対応は、7.xの後続のリリースで提供する
- If you are a plug-in maintainer
    - 移行ガイドと[API](https://docs.unity.com/en-us/engine/6000.7/manual/platform-specific/iphone/ios-developing/ios-swift-xcode-project-type/ios-swift-api-reference)を用意しており、一つのプラグインで両方のプロジェクト形式に対応できる
    - 新しい主要なインターフェース`UnityPlayer`が`UnityAppController`の多くを置き換え、ライフサイクルのイベントは`NotificationCenter`で通知する
- Future plans
    - 暫定の予定として、2026年12月の6.7 LTSで本番利用を推奨し、2027年初めの7.0で新規プロジェクトの既定にする
    - 2027年中の7.xで全プロジェクトに推奨し、Objective-Cのプロジェクト形式の非推奨化を検討する

### Matchmaking, Leaderboards, Lobby and Friends are now free

[Matchmaking, Leaderboards, Lobby and Friends are now free - Multiplayer & Networking - Unity Discussions](https://discussions.unity.com/t/matchmaking-leaderboards-lobby-and-friends-are-now-free/1743742)

Unity Gaming ServicesのMatchmaking、Leaderboards、Lobby、Friendsが、フェアユースの範囲で無料になったことを告知する、2026年12月10日のディスカッションです。
投稿にはフェアユースの具体的な条件は書かれておらず、料金は更新された[UGS Pricing](https://unity.com/products/gaming-services/pricing)のページで確認するよう案内しています。

### How do you manage the AssetBundle cache? Input wanted for content directory distribution

[How do you manage the AssetBundle cache? Input wanted for content directory distribution - Content Directories - Unity Discussions](https://discussions.unity.com/t/how-do-you-manage-the-assetbundle-cache-input-wanted-for-content-directory-distribution/1742150/7)

Content Directoriesのダウンロードとキャッシュの機能を開発するにあたり、AssetBundleキャッシュの管理方法を募るディスカッションへの返信です。
元のディスカッションでは、Addressablesの有無を問わず、現在の[`Caching`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/caching)の使い方や、回避策が必要だった点を尋ねています。
この返信は元はユーザーの投稿で、アカウントの問題で消えたため、Unityの担当者が本文を再投稿しています。

- 古いバージョンを消しても、他のバージョンと共有するパックの容量は空かないため、削除とパックファイルのコンパクションを分けて扱う
- コンテンツのハッシュからパック内の位置を引けるようにキャッシュを内容アドレス化し、変更のないコンテンツは再ダウンロードせずに再利用する
- 新しいコンテンツのダウンロードと検証が終わるまで古いマニフェストを有効にしておき、更新が中断しても古いバージョンが動くようにする
- 削除は固定、必須の依存、任意、破棄可能といった優先度のグループ単位で行い、LRUはグループ内だけで使う
- コンパクションはI/Oの予算を設けて中断と再開ができる段階的な処理にし、特にモバイルでのフレーム時間のスパイクを避ける
- パックの物理サイズと有効なコンテンツ量、回収できる容量、固定や参照中のコンテンツ、更新やコンパクションに必要な一時領域、ダウンロード量と再利用量を統計として公開する
- ダウンロードしたコンテンツは、有効にする前に整合性を検証する

返信の最後では、パックを不変にしてマニフェストの世代を切り替えるのか、既存のパックを書き換えるのかを尋ねています。

## Articles

### Unity：CoreCLR が来るので、C# 14 / .NET 10 までに増えた機能をおさらいする

[Unity：CoreCLR が来るので、C# 14 / .NET 10 までに増えた機能をおさらいする - Zenn](https://zenn.dev/ruccho/articles/unity-coreclr-features)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の7日目の記事です。

Unity 7000.0.0a22でC# 14と.NET 10のコードをコンパイルできるようになったことを受け、C# 10〜14と.NET 5〜10で増えた機能をゲーム開発の視点で紹介しています。
file-scoped namespaceやコレクション式、`params ReadOnlySpan<T>`、`CollectionsMarshal.AsSpan`、エディター拡張で使える`UnsafeAccessorTypeAttribute`などを取り上げています。
Unity 6以前もサポートするコードでは、これらの機能を使えない点にも触れています。

### [Unity] AI Assistant を導入する

[\[Unity\] AI Assistant を導入する - Qiita](https://qiita.com/ELIXIR/items/560defde7864c2b7566b)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の8日目の記事です。

古いバージョンから上げたプロジェクトでUnity AI Assistantが使えない場合に、`com.unity.ai.assistant`を名前で指定して導入する手順を紹介しています。
Project SettingsのAI > IntegrationsからAIサービスを設定し、接続を確かめるまでを画像で示しています。

### Unityでビルドし直さずにVR実機のMipMapをリアルタイムに調整する

[Unityでビルドし直さずにVR実機のMipMapをリアルタイムに調整する - Qiita](https://qiita.com/NightOwl/items/858e750c662b466ad2f2)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の9日目の記事です。

この記事の著者が開発した[Runtime Texture Tuner](https://github.com/tomoyuki710/RuntimeTextureTuner)を紹介しています。
HMDをかぶったままテクスチャのMip Map Bias、Aniso Level、Filter Modeを変えて見比べ、決めた値をJSONで持ち帰って`TextureImporter`に反映できるツールです。
調整用の機能は専用のスクリプト定義シンボルを付けたビルドだけに含まれ、実機向けのビルドは調整用と確認用の2回で済むとしています。

### AIにUnity開発を爆走させるための100の準備

[AIにUnity開発を爆走させるための100の準備 - Qiita](https://qiita.com/muo_jp/items/425847ec235aa3a06225)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の10日目の記事です。

Unity製の英会話アプリfondiで、開発をAI前提に移すために進めた取り組みを時系列で振り返っています。
CoreCLRベースでのC#のコンパイルとテストランナーの整備、UniRxからR3への移行、headlessのLinuxでのuGUIとUI Toolkitのレイアウト検証、実機の自動QAなどを、やったこと、やめたこと、チームに共有したことに分けて書いています。

### Unity 6.6 で DEVELOPMENT_BUILD が非推奨になった話：Managed Code Variant で何が変わるか

[Unity 6.6 で DEVELOPMENT_BUILD が非推奨になった話：Managed Code Variant で何が変わるか - Yucchiy's Note](https://blog.yucchiy.com/2026/12/unity66-managed-code-variant)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の11日目の記事です。

Unity 6.6で追加されたManaged Code Variantと、非推奨になった`DEVELOPMENT_BUILD`と`UNITY_64`の扱いをまとめています。
Development Buildを有効にしただけでは`UNITY_ENABLE_CHECKS`が定義されず、Rendering Debuggerなどが含まれなくなることを、実際に確かめています。

### Unity で信頼できる性能比較を手軽に行うために、ベンチマーク CLI「UniBench」を試作した

[Unity で信頼できる性能比較を手軽に行うために、ベンチマーク CLI「UniBench」を試作した - Zenn](https://zenn.dev/aakei/articles/unity-player-benchmarks)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の12日目の記事です。

この記事の著者が試作した[UniBench](https://github.com/akeit0/UniBench)を紹介しています。
BenchmarkDotNetのように、プレイヤーのビルドから計測、比較までをターミナルで済ませるCLIです。
公式のPerformance Testingとの比較に加え、Burst Inspectorを呼び出してARM64の命令や、ベクトル化されなかった理由を取り出す例も載せています。

### UnityのXR Interaction Toolkit 3 のテレポートを改造して「シフト移動（ダッシュ移動）」を実装する

[UnityのXR Interaction Toolkit 3 のテレポートを改造して「シフト移動（ダッシュ移動）」を実装する - Qiita](https://qiita.com/NightOwl/items/e77ce66f5c31f5f2b552)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の13日目の記事です。

XRI 3.xの`TeleportationProvider`を継承し、テレポートを0.2〜0.3秒の等速のスライドに変える実装を紹介しています。
行き先の決定には既存の仕組みをそのまま使い、回転は一度だけ適用し、ビネットには`TunnelingVignetteController`を使うという、酔いを抑えるための方針も示しています。

### Unity アプリからのメール送信 (MailKit)

[Unity アプリからのメール送信 (MailKit) - Qiita](https://qiita.com/tetr4lab/items/ce28d81b69c12e978534)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の7日目の記事です。

サーバーに置いたCGIが悪用されたことから、モバイルアプリからのメール送信をMailKitに置き換えた事例を紹介しています。
Unity 6000.3.29f1でNuGetForUnityからMailKitを導入し、SMTPで送信するコンポーネントをエディターとAndroidで試した結果を紹介しています。

### 『呪術廻戦 ファントムパレード』シネマティックシーンの3D対応 ~Spineと3Dキャラクターをなじませるまで~

[『呪術廻戦 ファントムパレード』シネマティックシーンの3D対応 ~Spineと3Dキャラクターをなじませるまで~ - Sumzap Engineering Blog](https://tech.sumzap.co.jp/entry/3d-cinematic-scene-in-jujutsuphanpara)

『呪術廻戦 ファントムパレード』で、Spineの2Dキャラクターが中心だったシネマティックシーンに、3Dキャラクターを取り入れた取り組みを紹介しています。
Unity 6とURP 17をもとにした社内のカスタムURPで、2D向けのポストエフェクトを透視投影に対応させ、Spine用の色調整パラメーターで2Dと3Dの色味をそろえています。
3D用のシェーダーに加えた疑似リムライトや、手前と奥のブラーへの対応、背面法のアウトライン、実機でだけ3Dキャラクターが黒く塗りつぶされた不具合の原因と対処もまとめています。

### Unity で OS のステータスバーを出したまま全画面に描く（iOS / Android、Unity 6.7）

[Unity で OS のステータスバーを出したまま全画面に描く（iOS / Android、Unity 6.7） - Zenn](https://zenn.dev/michikusa_log/articles/unity-status-bar-overlay)

Unity 6.7のiOSとAndroidで、OSのステータスバーを表示したまま、その裏までアプリを全画面に描く方法を解説しています。
iOSではネイティブプラグインで`UnityViewControllerBase`の`preferredStatusBarStyle`を差し替え、背景に合わせてステータスバーの文字色を切り替えています。
Androidでは、Unity 6.6までは描画領域がバーの下に縮むため、Unity 6.7のSystem Barsの設定でバーの裏に描き、文字色を`AndroidWindowInsets.SetAppearance`で切り替えています。

### 【Unity】Unity 6.7 で追加された Surface Cache GI で間接光をリアルタイムに計算する

[【Unity】Unity 6.7 で追加された Surface Cache GI で間接光をリアルタイムに計算する - LIGHT11](https://light11.hatenadiary.com/entry/2026/12/11/130930)

Unity 6.7で追加された[Surface Cache GI](https://docs.unity.com/en-us/engine/6000.7/manual/lighting-overview/direct-and-indirect-lighting/lightmapping/surface-cache-gi-introduction)で、床や壁で跳ね返る間接光をベイクせずにリアルタイムに計算する方法を解説しています。
カメラ周辺の面をパッチに分けて光をキャッシュし、複数フレームで平均する仕組みと、URPのRenderer FeatureとVolumeのLightingオーバーライドでの設定手順を紹介しています。
半透明のマテリアルが光を受けないことや、鏡面反射を作らないこと、メモリの消費が大きいことも、苦手な点として挙げています。

### Unity開発者はC#オレオレアナライザーを作ろう

[Unity開発者はC#オレオレアナライザーを作ろう - Zenn](https://zenn.dev/void2610/articles/csharp-analyzer-26y02m12d)

AIが生成したコードやチーム内でのコードスタイルのばらつきを背景に、Roslynで独自のアナライザーを作る方法を紹介しています。
検出を行う`DiagnosticAnalyzer`と自動修正を行う`CodeFixProvider`の実装例に加え、netstandard2.0を対象にしたプロジェクト構成や.editorconfigでの設定もまとめています。
この記事の著者がUnity向けに実装した10個のルールは、[unity-coding-standards](https://github.com/void2610/unity-coding-standards)として公開されています。

### Unityの公式マニュアルとスクリプトリファレンスがリニューアルされ、ドメインもdocs.unity.comに変わった【2026年秋】

[Unityの公式マニュアルとスクリプトリファレンスがリニューアルされ、ドメインもdocs.unity.comに変わった【2026年秋】 - Qiita](https://qiita.com/RyotaMurohoshi/items/5700c41f4f02a878c137)

2026年秋に行われた、Unityの公式マニュアルとスクリプトリファレンスのリニューアルを紹介しています。
ドメインが`docs.unity3d.com`から`docs.unity.com`に変わり、ダークモードや作り直された検索、スクリプトリファレンスでの型、名前空間、アセンブリの表示が加わったとしています。
URLの末尾に`.md`を付けてMarkdownで取得する方法や`llms.txt`など、AIに読ませやすくなった点もまとめています。

### Unity で Google Play Games Services の Game Stats を導入する

[Unity で Google Play Games Services の Game Stats を導入する - Zenn](https://zenn.dev/kozu_pid/articles/b7e36bc5387b17)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の11日目の記事です。

Google Play Games plugin for Unity 2.2.1でGame Statsを導入する流れを、Play Consoleの設定からイベントの送信まで説明しています。
導入後に古いGMSの端末でクラッシュした原因として、依存関係の解決で選ばれた`androidx.core`のバージョンが古かったことを挙げています。
依存関係の確認方法も、チェックリストにまとめています。

### Unity・Houdini・Blenderで1つのOpenUSD Stageを往復編集する

[Unity・Houdini・Blenderで1つのOpenUSD Stageを往復編集する - Qiita](https://qiita.com/natane/items/466e0999a8b70b5dab61)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の9日目の記事です。

一つのUSD Stageを、Unity、Houdini、Blenderで順に編集し、開いたままのUnityで読み直すまでの一周を試した結果を紹介しています。
入口の位置は`entrance.usda`、アーチの形は`arch.usda`と、ツールごとに触るファイルを分けると、配置と材質が保たれたと報告しています。

### Unityで音声に耳で聞こえないウォーターマークを埋め込んでみる

[Unityで音声に耳で聞こえないウォーターマークを埋め込んでみる - Qiita](https://qiita.com/thammin/items/28c62b1ecb118d0366e5)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の7日目の記事です。

2022年の画像版の続編で、ウェーブレット変換と離散コサイン変換を使い、音声の0〜5.5 kHzの帯域にテキストやQRコードを埋め込む実験を紹介しています。
値を目盛りに合わせるSTDM方式に変えると、AAC 64 kbpsに圧縮した後のエラーが50%から0.4%に減ったと報告しています。

### アニメのような動きを目指して、Unityでコマ落としを見比べてみた

[アニメのような動きを目指して、Unityでコマ落としを見比べてみた - Qiita](https://qiita.com/kamioka-zap/items/f532d4566fa512b41f53)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の7日目の記事です。

ダンスのアニメーションで、再生時刻を1/12秒と1/8秒の間隔に切り下げるコマ落としと、アニメーションカーブのConstant化を、通常の再生と並べて比較しています。
`AnimationClipPlayable`に時刻を渡して`PlayableGraph`を手動で評価する実装と、物理で動く髪を止める処理も紹介しています。

### Google Antigravity ＋ Unity CLI 〜スキル導入編〜

[Google Antigravity ＋ Unity CLI 〜スキル導入編〜 - Qiita](https://qiita.com/kerimeka/items/9c0b52338174f4cd6c2e)

[PONOS Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ponos)の7日目の記事です。

環境構築を扱った前回の記事の続編で、AntigravityのAgent Skillsを使い、UnityのC#コードのレビューを`/code-review-unity`で呼べるスキルを作る手順を紹介しています。
`.agents/skills/`に`SKILL.md`を置き、`disable-model-invocation: true`で明示的に呼んだ時だけ動かす設定も説明しています。

### Unite Tokyo 2026に参加したのでお気に入りセッションを紹介します

[Unite Tokyo 2026に参加したのでお気に入りセッションを紹介します - Qiita](https://qiita.com/SuguruHasegawa/items/ba835e10750c015714a9)

[フリュー Advent Calendar 2026](https://qiita.com/advent-calendar/2026/furyu)の8日目の記事です。

Unite Tokyo 2026の参加記で、セッション「Unity 7が来る前に：CoreCLR 移行の仕組みと実践」を紹介しています。
CoreCLRでエディターのコードを常駐するDefault ALCに、ユーザーのコードをアンロードできるUser ALCに分けて読み込む仕組みを解説しています。
あわせて、Unity 2022.3 LTSから7.0まで、バージョンごとに変更を分けて移行を検証する進め方もまとめています。

### ライトベイクは片面ポリゴンでトラブル

[ライトベイクは片面ポリゴンでトラブル - tabibito18’s diary](https://tabibito18.hateblo.jp/entry/2026/10/17/093743)

[Cluster #1 Advent Calendar 2026](https://adventar.org/calendars/13496)の8日目の記事です。

ライトベイクで、片面ポリゴンや重なったポリゴンの影がぼやける原因を、Texel Validityの表示で調べた内容をまとめています。
マテリアルの「Double Sided Global Illumination」を有効にすると解消した事例を、植物のアセットの例とあわせて紹介しています。

### 【Unity × Meta Quest】ヘッドセットを外さずにデバッグできる「Immersive Debugger」入門

[【Unity × Meta Quest】ヘッドセットを外さずにデバッグできる「Immersive Debugger」入門 - Qiita](https://qiita.com/Kenty1003/items/f87961c660d172774857)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)の7日目の記事です。

Meta XR Core SDKに含まれるImmersive Debuggerで、Questをかぶったままアプリのログやシーンのヒエラルキーを見る手順を紹介しています。
Project Setup ToolとBuilding Blocksで準備し、Immersive DebuggerのEnableとDisplay at Start-upをオンにするまでを説明しています。

### 自作のUnityプログラムをUnityCLIから叩きたい！

[自作のUnityプログラムをUnityCLIから叩きたい！ - Qiita](https://qiita.com/Kuni29292/items/e474e85ffd73a8da1dbd)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)の9日目の記事です。

Unity CLI 1.0.0とPipelineパッケージ1.0.1を使い、起動中のUnity Editorに自作のコマンドを追加する手順を紹介しています。
`CliCommand`アトリビュートを付けるだけで、既存のエディター拡張をCLIから呼べるようになったとしています。
