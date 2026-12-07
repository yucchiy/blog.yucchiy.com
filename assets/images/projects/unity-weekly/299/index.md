---
type: unity-weekly
title: Unity Weekly 299
description: >-
  2026/12/07週のUnity Weeklyです。Unity 6.7のUpscaling FrameworkとProject Auditor、2D Physics Coreのサンプル「Bunny Blitz」、Platform Toolkit 1.3.0、UVCSのMerge Requests、Advent Calendar 2026の記事などを紹介しています。
pubDatetime: 2026-12-07T09:00:00+09:00
tags:
  - Unity Weekly
  - Unity
draft: false
---

## Unity Officials

### Upscaling Improvements : A new framework, and more upscalers than ever

[Upscaling Improvements : A new framework, and more upscalers than ever - Graphics Product Updates - Unity Discussions](https://discussions.unity.com/t/upscaling-improvements-a-new-framework-and-more-upscalers-than-ever/1743195)

Unity 6.7で提供されるUpscaling Frameworkを紹介するディスカッションです。
Upscaling FrameworkはSRP Coreに置かれたアップスケーラーの共通の統合先で、URPやカスタムパイプラインなど、SRPベースのレンダーパイプラインから利用できます。
Unityの[Spatial-Temporal Post-processing（STP）](https://docs.unity.com/en-us/engine/6000.7/manual/cameras/urp/change-resolution-scale-urp/stp-upscaler)やハードウェアパートナーのアップスケーラーも、同じ[`IUpscaler`](https://docs.unity3d.com/Packages/com.unity.render-pipelines.core@17.7/api/UnityEngine.Rendering.IUpscaler.html)インターフェースを実装すると説明しています。
URPでの設定は、マニュアルの[Upscaling resolution in URP](https://docs.unity.com/en-us/engine/6000.7/manual/cameras/urp/change-resolution-scale-urp)にまとまっています。

- The Upscaler Priority List
    - Render Pipeline Assetにアップスケーラーを優先順に並べると、各プラットフォームは実行時に、リストの先頭から動かせる最初のものを使う
    - 例として、RTX搭載のWindowsはDLSS、非搭載のWindowsはFSR3、MacはMetalFX、それ以外はSTPに解決される構成を挙げている
- The UI tells you what will run
    - 各行にアイコンで対応プラットフォームを表示し、パッケージが未導入のアップスケーラーは警告付きでグレーアウトする
- Setting it up
    - URP AssetのUpscalingセクションが、従来のUpscaling Filterのドロップダウンを置き換える。手順は[Set up upscaling in URP](https://docs.unity.com/en-us/engine/6000.7/manual/cameras/urp/change-resolution-scale-urp/upscaling-set-up)で確認できる
- Installing packages
    - ベンダーやプラットフォームのアップスケーラーは、Package ManagerのBuilt-inでパッケージを有効にする必要がある
- Letting your players choose
    - 優先順位リストにあり、実行中のデバイスが対応するアップスケーラーを実行時に取得して、設定画面の選択肢を組み立てられる。[Change the upscaler at runtime in URP](https://docs.unity.com/en-us/engine/6000.7/manual/cameras/urp/change-resolution-scale-urp/upscaling-change-at-runtime)も参照できる
- Bringing your own upscaler
    - `IUpscaler`を実装して登録すると、独自のアップスケーラーを優先順位リストの1項目として扱える
- Things to keep in mind
    - 優先順位リストから外したアップスケーラーは実行されなくなるだけで、ビルドからは除かれない。ビルドサイズを減らすにはパッケージを削除する
    - どの環境でも動くアップスケーラーを上位に置くと、それより下の項目は使われない
    - フレーム生成は、現時点ではこのフレームワークでサポートしていない

### Project Auditor in Unity 6.7

[Project Auditor in Unity 6.7 - Profiling Tools - Unity Discussions](https://discussions.unity.com/t/project-auditor-in-unity-6-7/1743223)

Unity 6.7の[Project Auditor](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/project-auditor)に追加される機能を紹介するディスカッションです。

- Built-in Render PipelineからURPへの移行を支援するウィザードを追加した
- プロジェクトをCoreCLRと互換にするための助言を追加した
- Fast Enter Playmodeとの互換性に関する助言を追加した。Unity 6.4までは`RuntimeInitializeOnLoad`、アップグレード先に6.5以降を指定した場合は`AutoStaticsCleanup`を案内する
- Unityのバージョンをアップグレードする際の全般的な助言を追加した。Rulesパッケージを最新に保てば、その大部分はUnity 6.0までさかのぼって利用できる

### uGUI and UI Toolkit in player builds: what’s included, and how to remove it

[uGUI and UI Toolkit in player builds: what’s included, and how to remove it - UI - Unity Discussions](https://discussions.unity.com/t/ugui-and-ui-toolkit-in-player-builds-what-s-included-and-how-to-remove-it/1743121)

uGUIだけを使うプロジェクトのプレイヤービルドに[UI Toolkit](https://docs.unity.com/en-us/engine/6000.7/manual/uitoolkits/uielements)のコードが含まれる理由と、その対処を説明するディスカッションです。

UI Toolkitモジュールは既定で有効で、有効な間はuGUIパッケージがUI Toolkitとの連携部分をコンパイルします。
この連携は`EventSystem`からUI Toolkitのパネルへ入力を渡すためのもので、uGUIがUI Toolkitの型を参照するために、リンカーがUI Toolkitの一部をプレイヤーに残すと説明しています。

Unity 6.3以前では[Managed Stripping Level](https://docs.unity.com/en-us/engine/6000.7/manual/programming-environment/script-compilation/managed-code-stripping)がHighでもモジュールの多くが残り、iOSとAndroidで数MBのバイナリサイズとメモリを確認したとのことです。
6000.5.0b1と6000.6.0a1以降はuGUIが参照する範囲が小さくなり、MediumかHighであれば残るのは約32 KBです。

- Option 1: higher managed stripping (6.5 and later)
    - Managed Stripping LevelをMediumかHighにする。サードパーティのコードが壊れる場合は、レベルを下げずに`link.xml`で保持する
- Option 2: the DISABLE_UGUI_UITK_SUPPORT define
    - 6000.3.29f1、6000.6.9f1、6000.7.0b9以降で利用でき、6.4と6.5では利用できない
    - Scripting Define Symbolsに`DISABLE_UGUI_UITK_SUPPORT`を追加すると、uGUIは連携部分を含めずにコンパイルされる
    - Canvasとパネルは選択状態を共有しなくなり、互いのポインターイベントも遮らなくなる
    - `PanelEventHandler`、`PanelRaycaster`、`WorldDocumentRaycaster`などを使うスクリプトはコンパイルできなくなる
- Option 3: disable the UI Toolkit module
    - ランタイムでUI Toolkitを使わない場合は、Package ManagerのBuilt-inでUI Toolkitモジュールを無効にする
    - このモジュールに依存するパッケージを導入すると再び有効になるため、その場合はOption 2を使うよう案内している

### Bunny Blitz: 2D Physics Core sample project and walkthrough

[Bunny Blitz: 2D Physics Core sample project and walkthrough - 2D - Unity Discussions](https://discussions.unity.com/t/bunny-blitz-2d-physics-core-sample-project-and-walkthrough/1743050)

Unity 6.7の[2D Physics Core](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-physics-api/introduction)とそのコンポーネントを使ったサンプル「Bunny Blitz Physics」の公開を案内し、内容を解説するディスカッションです。
サンプルは[Unity Asset Store](https://assetstore.unity.com/packages/templates/packs/bunny-blitz-2d-physics-core-sample-project-426130)から入手できます。

2D Physics CoreはBox2D v3をベースにした新しい2D物理システムで、マルチスレッドでのシミュレーションに対応します。
`Rigidbody 2D`や`Collider 2D`など従来の2D物理とは独立しており、同じプロジェクトで共存できるものの、互いには作用しません。
Unity 6.3ではAPIとして提供され、6.7でコンポーネントとワークフローが[パッケージ](https://docs.unity3d.com/Packages/com.unity.2d.physics@1.2/manual/index.html)として追加されたと説明しています。

- Multithreaded 2D character controller
    - 主人公の操作に使う`DynamicBodyCharacterController`のスクリプトを掲載している
- Destructible objects
    - スプライトに対応するポリゴンを破片に分割し、破片をGameObjectの代わりに[`Graphics.RenderSprite`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/rendersprite)で描画する
    - レベルの最後では、Tilemapのタイルも同じ仕組みで破壊する
- Mass spawning physics objects using the RenderSprite API
    - Prefabをインスタンス化せずに`PhysicsBody`を直接作成し、[`Graphics.RenderSpriteInstanced`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/renderspriteinstanced)でまとめて描画する
- Particle System particles driven by Physics Core 2D
    - Particle Systemのパーティクルを2D Physics Coreのシェイプと衝突させるスクリプトで、重なりの判定をC# Job Systemで実行する
- Physics elements attached to rotating environments
    - 回転するレベルに固定したい要素をDynamicにし、[Physics Constraint Fixed](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-physics-api/connect-objects/reference-joint-fixed)でTilemap側のKinematicなボディに固定する
    - 中間と背景のレイヤーを追加し、レイヤーごとに互いに作用しない[Simulation World](https://docs.unity.com/en-us/engine/6000.7/manual/unity2d/2d-physics-api/worlds/world)に分けている
- Custom components
    - 歯車を、`PhysicsArea`を継承したカスタムコンポーネント`ExampleAreaGear`で作っている
- Examples of 2D Physics Core components
    - ヒンジ、スライダー、ローター、コリジョンフィルターなどを個別に試せるシーンを同梱している

### Platform Toolkit is improving Steam support

[Platform Toolkit is improving Steam support - Target Platforms - Unity Discussions](https://discussions.unity.com/t/platform-toolkit-is-improving-steam-support/1743057)

[Platform Toolkit](https://docs.unity3d.com/Packages/com.unity.platformtoolkit@1.3/manual/index.html) 1.3.0のリリースを紹介するディスカッションです。
Steam向けパッケージ`com.unity.platformtoolkit.steam`の改善が中心で、全体の変更は[changelog](https://docs.unity3d.com/Packages/com.unity.platformtoolkit@1.3/changelog/CHANGELOG.html)から確認できます。
Steam向けを含むプラットフォームサポートパッケージの利用には、引き続きPro以上のライセンスが必要です。
一方で`com.unity.steamworks-api`パッケージは誰でも無料で使えると、スレッドの返信でUnityの担当者が回答しています。

- Steamworks APIへのC#インターフェースを[`com.unity.steamworks-api`](https://docs.unity3d.com/Packages/com.unity.steamworks-api@latest)パッケージに移行した。Unity 6.3以降で利用できる
- 従来のバインディングを削除した。Steamworks APIの初期化は引き続きPlatform Toolkitが行う
- breaking changesではないものの、新しいパッケージに合わせて一部の古いフックを非推奨にした
- Unity 6.7以降で、macOS、Windows、Linux向けのSteamのビルドプロファイル構成に対応する
- Unity 6.7以降で、Linux向けのSteamスタンドアロンビルドに対応する
- 不具合を修正した

### [UVCS] Merge Requests are now available

[\[UVCS\] Merge Requests are now available - Unity Version Control - Unity Discussions](https://discussions.unity.com/t/uvcs-merge-requests-are-now-available/1743304)

Unity Version Controlのデスクトップアプリとコマンドラインで、Merge Requestsが利用できるようになったことを案内するディスカッションです。
Merge Requestsは、ソースブランチの変更をマージ先のブランチへ取り込む前にレビューするワークフローです。
レビュアーの指定やコメント、マージ先とのコンフリクトの確認、準備ができた変更のマージに対応します。

既存のCode Reviewsは、マージ先のブランチに紐づけずにチェンジセット、シェルブ、ブランチをレビューする機能として当面残ります。
Merge RequestsがUnity EditorとUnity Cloudのダッシュボードで使えるようになった後、Code Reviewsを非推奨にする予定とのことです。

- Using Merge Requests in the desktop app
    - ブランチを右クリックして「New merge request for this branch…」から作成する。作業中の場合はドラフトとして作成できる
    - サイドバーの「Merge Requests」ビューに、自分のレビュー待ちと自分が作成したものを件数付きで表示する
- Automatic status tracking
    - ソースブランチからマージ先へのマージがチェックインされると、Merge Requestの外で行ったマージでも自動的にMergedになる
- Using Merge Requests from the command line
    - `cm mergerequest`で作成、レビュー、マージを行い、`cm find mergerequest`で検索する
- What’s next?
    - Unity Editorへの統合、Merge Rules、Merge Queue、ビルドやテストを実行するActionsとの連携などを予定している

### Access Asset Store and AI Generators using the Unity CLI

[Access Asset Store and AI Generators using the Unity CLI - Unity Blog](https://unity.com/blog/unity-asset-store-ai-generators-coding-agents)

[Unity CLI](https://docs.unity.com/en-us/unity-cli/unity-cli)からUnity Asset StoreとAIジェネレーターを利用できるようになったことを紹介する、2026年11月23日のブログ記事です。
Asset Storeへの対応は、[298号](https://blog.yucchiy.com/project/unity-weekly/298/)でディスカッションを取り上げました。

Claude CodeやCodexなどのコーディングエージェントが、Unity CLIを通じてアセットの検索、ダウンロード、インポートを行えます。
同時に公開された[Asset Library](https://docs.unity.com/en-us/asset-store/asset-library/introduction)プラグインにより、無料または購入済みのアセットパックから個別のアセットだけを取得できます。
トライアングル数やアニメーションのリグの有無など、これまでAsset Storeに表示されていなかった情報も確認できると説明しています。

[AIジェネレーター](https://docs.unity.com/en-us/ai/generators-cli)では、60以上のモデルからスプライト、3Dモデル、効果音などを生成でき、背景の除去やアップスケールにも対応します。
生成したファイルには、使用したモデル、プロンプト、コストが記録されます。
どちらもオープンベータで、無料アセットへのアクセスは誰でも利用でき、AIジェネレーターはUnityの有料プランに含まれるクレジットを使用します。

### Meta VR Glasses: how will lightweight devices affect the future of XR?

[Meta VR Glasses: how will lightweight devices affect the future of XR? - XR - Unity Discussions](https://discussions.unity.com/t/meta-vr-glasses-how-will-lightweight-devices-affect-the-future-of-xr/1742990)

[Meta VR Glasses](https://discussions.unity.com/t/unity-announces-day-one-support-for-meta-vr-glasses/1736824)のハードウェア構成について、開発者の意見を募るディスカッションです。
[以前のライブ配信](https://www.youtube.com/watch?v=uaayV72DCNk)で紹介されたハードウェアは、約100 gのグラスと、演算部とバッテリーを収めた別体のパックを有線でつなぐ構成です。
パックは12 GBのRAMと拡張可能なストレージを備えます。
Quest 3のような一体型と比べたアプローチの違い、終日の装着と短時間のセッションのどちらを想定するか、分離型がVRグラスの将来像になるかを尋ねています。

### Unity and Google Play launch free game developer training in Nigeria, South Africa, and Kenya

[Unity and Google Play launch free game developer training in Nigeria, South Africa, and Kenya - Unity Blog](https://unity.com/blog/google-play-unity-program)

UnityとGoogle Playが、ナイジェリア、南アフリカ、ケニアでゲーム開発者を目指す人に向けて、無料のオンライン研修プログラムの募集を始めたことを案内するブログ記事です。
期間は2027年1月から6月までの5か月間で、Unity Academyでの30時間以上の自習とライブセッションで構成されます。
対象者にはUnity Certified Associate試験の無料バウチャーが提供され、応募の締め切りは2026年12月13日です。

### Designing Greak 2: Alliance of the Storms for solo, local, and online co-op

[Designing Greak 2: Alliance of the Storms for solo, local, and online co-op - Unity Blog](https://unity.com/blog/greak-2-unity-solo-local-online-co-op)

協力型メトロイドヴァニア「Greak 2: Alliance of the Storms」を開発するNaveganteに、ソロ、ローカル協力、オンライン協力を1つの基盤で実現した設計を聞いたブログ記事です。
2人のキャラクターを軸に設計し、シングルプレイを「アクティブなプレイヤーが1人だけのマルチプレイセッション」とみなすことで、3つのモードでゲームプレイのコードをできるだけ共有していると紹介しています。

オンライン協力には[Photon Fusion](https://www.photonengine.com/fusion)のHost/Client構成を採用しています。
ホストが両キャラクターのState Authorityを持ち、各プレイヤーは自分のキャラクターのInput Authorityを持つ構成です。
[Unity Profiler](https://docs.unity3d.com/Manual/Profiler.html)とカスタムのプロファイラーマーカーを使い、コンソールのビルドに接続して実機でプロファイリングしているとのことです。

### Building responsive VR storytelling in Eddie and I

[Building responsive VR storytelling in Eddie and I - Unity Blog](https://unity.com/blog/eddie-and-i-unity-vr-storytelling)

6DoFのインタラクティブなVR作品「Eddie and I」の制作者に、プレイヤーに反応する物語の作り方を聞いたブログ記事です。
プレイヤーは森の怪物Eddieとして、ろう者の少年Ronと身体の動きやアメリカ手話で交流します。

HUDや文字による説明を使わず、メニュー画面をチュートリアルにして、Ronと環境の反応でプレイヤーを導く設計を紹介しています。
ハンドトラッキングによる手話の認識や、[Timeline](https://docs.unity3d.com/Packages/com.unity.timeline@1.7/manual/index.html)のシーケンスをカスタムのインタラクション区間でつなぐ構成も紹介しています。

### Simulating the invisible: How Outsight uses Unity to prove LiDAR sensor placement before installation

[Simulating the invisible: How Outsight uses Unity to prove LiDAR sensor placement before installation - Unity Blog](https://unity.com/blog/outsight-unity-lidar-simulation)

Outsightによるゲスト投稿で、LiDARセンサーが必要な範囲をカバーできるかを設置前に検証する、Unity製のツール「SHIFT Simulator」を紹介しています。
空港ターミナルなどの仮想空間にセンサーを配置し、各センサーが実機と同じ位置と向きから放つレイを再現して、カバー範囲や死角を確認します。
Unity 6で動作し、レイキャストに[Unity Physics](https://docs.unity3d.com/Packages/com.unity.physics@6.6/manual/index.html)、デスクトップでの負荷の高いレイの処理にJob System、UIにUI Toolkitを使用していると説明しています。

### What happens when AI can test your machine software?

[What happens when AI can test your machine software? - Unity Blog](https://unity.com/blog/ai-plc-testing-unity-digital-twin)

デンマークのneexoによるゲスト投稿で、AIが書いたPLCのコードをUnityベースのデジタルツインで検証するワークフローの構想を紹介しています。
エージェントがコードのコンパイルや要件、既存の制御ロジックへのリグレッションを確認する段階と、Unity上の物理シミュレーションでテストする段階の2段階で構成する設計で、顧客事例や計測結果はまだ無いと断っています。
PLCとの通信は自社開発のneexo Gatewayに分離し、PLCのハードウェアを交換してもUnityのモデルを作り直さずに済むようにしているとのことです。

### Data is king: What energy & offshore leaders are saying about AI-driven opportunities in real-time 3D simulation

[Data is king: What energy & offshore leaders are saying about AI-driven opportunities in real-time 3D simulation - Unity Blog](https://unity.com/blog/unity-u-day-houston-energy-digital-twins-ai)

2026年11月3日に開催されたUnity U/Day Houston 2026のレポートです。
エネルギーやオフショア分野の企業が参加し、チームごとに分散した3Dデータをリアルタイムシミュレーションで継続的に活用する方法が中心のテーマだったと伝えています。
Unity Industryの新機能として、Unity CLI、ベータ版の[Pipeline Automation](https://unity.com/blog/automating-3d-production-pipelines-with-unity)、早期アクセス中の[Simulation Pro](https://unity.com/blog/unity-simulation-pro-early-access)を挙げています。

### How to use Unity Spark: A beginner’s guide

- [How to use Unity Spark: A beginner’s guide - Unity Blog](https://unity.com/blog/how-to-use-unity-spark)
- [How a web manager (and his corgi) built a game with Unity Spark - Unity Blog](https://unity.com/blog/how-a-web-manager-built-a-video-game-with-unity-spark)

ブラウザーで動作するゲーム制作ツール[Unity Spark](https://unity.com/spark)を取り上げた2本のブログ記事です。
Unity Sparkは、チャットで説明したゲームをUnity Asset Storeのアセットや生成したアセットで組み立てるツールで、現在は一部地域の18歳以上を対象とした招待制のクローズドベータです。

ゲーム制作の経験がない人に向けて、画面の主な要素と、スターターシーンからプレイテストまでの進め方を順に説明しています。
あわせて、プログラミング経験のないUnityのウェブマネージャーが、2日間で愛犬を題材にしたゲーム「Corgi Caretaker」を作った経緯を紹介しています。

### Games made with Unity: November 2026 in review

[Games made with Unity: November 2026 in review - Unity Blog](https://unity.com/blog/games-made-with-unity-november-2026-releases)

2026年11月にリリースまたは早期アクセスを開始したUnity製のゲームを、ジャンルごとに紹介するブログ記事です。
冒頭では、Unity CLI 1.0のリリース、Synty Studiosの買収、Unity Fellowshipの開始など、Unite Tokyoでの発表も振り返っています。

## Articles

### Unityのテクスチャ圧縮を自動最適化する ― 画質を維持しながらメモリ使用量を削減

[Unityのテクスチャ圧縮を自動最適化する ― 画質を維持しながらメモリ使用量を削減 - Qiita](https://qiita.com/NightOwl/items/aadeeea6ffc174e61c99)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の2日目の記事です。
ASTCのブロックサイズを変えて実際に圧縮と復号を行い、色差やSSIMを比較して設定を提案するエディター拡張「[ASTC Texture Optimizer](https://github.com/tomoyuki710/ASTCTextureOptimizer)」を紹介しています。
筆者の検証では、20枚のうち設定変更が推奨された12枚のメモリが、7.17 MiBから2.87 MiBに減ったとしています。

### SDFに代わるグリフ表現形式「Rinkaku（輪郭）」とUnity用単文字描画ライブラリ「T2Font」を作りました。

[SDFに代わるグリフ表現形式「Rinkaku（輪郭）」とUnity用単文字描画ライブラリ「T2Font」を作りました。 - 土屋つかさの技術ブログは今か無しか](https://someiyoshino.info/entry/2026/12/03/000000)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の3日目の記事です。
ベジエ曲線のデータをテクスチャに格納するグリフ形式「Rinkaku」と、Unity向けの文字描画ライブラリ「[T2Font](https://github.com/t-tutiya/T2font)」を紹介しています。
描画サイズによらずエッジを維持でき、テクスチャサイズはSDFの半分以下になる一方、処理負荷はSDFの5〜21倍になるとしています。

### Graphics.RenderSpriteとRenderSpriteInstancedの使い方、公式2Dサンプル「Bunny Blitz」での使われ方

[Graphics.RenderSpriteとRenderSpriteInstancedの使い方、公式2Dサンプル「Bunny Blitz」での使われ方 - Qiita](https://qiita.com/RyotaMurohoshi/items/cc3f68d078a3978458ba)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の6日目の記事です。
Unity 6.5で追加された、GameObjectや`SpriteRenderer`を作らずにスプライトを描画する[`Graphics.RenderSprite`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/rendersprite)と[`Graphics.RenderSpriteInstanced`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityengine/graphics/renderspriteinstanced)を解説しています。
Bunny Blitzで破片を個別に描く処理と、同じスプライトの物理オブジェクトや魚をまとめて描く処理を取り上げ、インスタンスごとに色を渡す例も紹介しています。

### シェーダーバリアント入門 第 1 回｜仕組みと、本数の数え方（Unity 6.3 LTS）

- [シェーダーバリアント入門 第 1 回｜仕組みと、本数の数え方（Unity 6.3 LTS） - Qiita](https://qiita.com/ensapia_tm/items/02fdd6b0f90e4e97a0e3)
- [シェーダーバリアント入門 第 2 回｜宣言の選び方と、増やさない書き方（Unity 6.3 LTS） - Qiita](https://qiita.com/ensapia_tm/items/0a0ccbe557aa4119a85d)
- [シェーダーバリアント入門 第 3 回｜ビルドで減らす、減らしすぎてピンクになったら（Unity 6.3 LTS） - Qiita](https://qiita.com/ensapia_tm/items/0b74afde40feeee66c6b)
- [シェーダーバリアント入門 第 4 回｜初めて描くときのカクつきを、ウォームアップで起動時に移す（Unity 6.3 LTS） - Qiita](https://qiita.com/ensapia_tm/items/9a2a4fbe8925a1f905bf)

Unity 6.3 LTSを対象に、[シェーダーバリアント](https://docs.unity.com/en-us/engine/6000.3/manual/materials-and-shaders/shaders/shader-troubleshooting/shader-reducing/shader-variants/shader-variants)を全4回で解説する連載です。
第1回はバリアントの仕組みと、キーワードの組み合わせで本数が増える様子を、検証用シェーダーのビルドログから数える方法を扱っています。
第2回は宣言の選び方と書き方、第3回はビルドでの減らし方、第4回は初めて描画するときのカクつきを扱っています。

### 限界まで軽いパーティクルエンジンへの挑戦：決定論的パーティクルエンジン「Kunai」の設計

[限界まで軽いパーティクルエンジンへの挑戦：決定論的パーティクルエンジン「Kunai」の設計 - Zenn](https://zenn.dev/kiankinakomochi/articles/kunai-deterministic-particle-engine)

個人制作のゲーム向けに開発した独自のパーティクルエンジン「Kunai」の設計を解説しています。
粒の一生を生成時に決めて、毎フレームの位置計算を経過時間からGPUで求めることで、CPUによる粒ごとの更新をなくしています。
[Particle System](https://docs.unity.com/en-us/engine/6000.7/manual/visual-effects/particle-systems/class-particle-system)で作成したエフェクトを変換するツールや、放出、衝突、カリング、バッチ描画の実装、iPhone 13 Proでの計測結果も紹介しています。

### UnityYAMLに向き合う話

[UnityYAMLに向き合う話 - Qiita](https://qiita.com/yakisabananoka/items/4ec4808dab5b7d54e7b2)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の1日目の記事です。
Unity 6.3のPrefabを例に、アセットを識別するGUIDと、ファイル内のオブジェクトを識別するfileIDの関係を解説しています。
ネストしたPrefabの上書きが`m_Modifications`にどう記録されるかや、`stripped`の付いたオブジェクトから元のPrefabをたどる方法を、実際のYAMLを示して説明しています。

### アセット管理をAddressables→Content Directoriesへ移行してみた【Unityゲーム開発者ギルド Advent Calendar 2026】

[アセット管理をAddressables→Content Directoriesへ移行してみた【Unityゲーム開発者ギルド Advent Calendar 2026】 - Qiita](https://qiita.com/Aless35/items/050ba1fd0b3a5b4f6710)

[Unityゲーム開発者ギルド Advent Calendar 2026](https://adventar.org/calendars/13110)の1日目の記事です。
Unity 6.6に更新したゲームで、プレビュー用の`VideoClip`だけを[Addressables](https://docs.unity3d.com/Packages/com.unity.addressables@latest)から[Content Directories](https://docs.unity.com/en-us/engine/6000.6/manual/assets-and-media/assets-managing-runtime/content-directories)に移行した事例を紹介しています。
`Loadable<VideoClip>`を持つルートアセットの構成、ビルド、ロードと解放の置き換えをコードで説明しています。

### Unityで作るスクリーンスペースディゾルブと粒の再集合

[Unityで作るスクリーンスペースディゾルブと粒の再集合 - Zenn](https://zenn.dev/romgameclient/articles/93a823e34b5118)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の2日目の記事です。
Unity 6.6のURPで、キャラクターが粒になって崩れ、移動先で再び集まる演出の実装を紹介しています。
色、アルファ、深度を`RenderTexture`に記録し、復元した3D位置をもとにCompute Shaderで粒を動かしています。

### Unity 7.0 Alpha の C# 開発環境を試す

[Unity 7.0 Alpha の C# 開発環境を試す - Yucchiy's Note](https://blog.yucchiy.com/2026/12/unity7-alpha-csharp-dev-environment)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の2日目の記事です。
Unity 7000.0.0a23のMSBuild連携で、C# 14の構文、NuGet、AnalyzerとSource Generatorを試しています。
macOS Playerで動作した例と、Editorで発生したNewtonsoft.Jsonの読み込みエラーなどを分けて記録しています。

### ロールバック方式のマルチプレイゲームの仕組みを概念で理解する

[ロールバック方式のマルチプレイゲームの仕組みを概念で理解する - Zenn](https://zenn.dev/tetsugaku/articles/e012999fe254fa)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の4日目の記事です。
6つのマスを使う対戦を例に、入力を待つ方式と、入力を予測して後から巻き戻す方式の違いを解説しています。
状態の保存、再計算、決定論が必要になる理由を段階的に説明しています。

### XREAL AURAのパックのトラックパッドをUnityで使う - OpenXRのマウスとPointer Capture

- [XREAL AURAのパックのトラックパッドをUnityで使う - OpenXRのマウスとPointer Capture - Zenn](https://zenn.dev/miyaura/articles/aura-unity-part1-trackpad-17ea595eba1186)
- [XREAL AURAの減光をUnityから変える - Global Passthrough Dimming - Zenn](https://zenn.dev/miyaura/articles/aura-unity-part2-dimming-51e7d700e0714a)
- [XREAL AURAのSpatial ContainerでUnityをComposeのメニューから開く - Zenn](https://zenn.dev/miyaura/articles/aura-unity-part3-spatial-container-8441f84cb733e9)
- [XREAL AURAでGeospatialのアンカーをUnityから置く - VPSの精度を見て地面に置く - Zenn](https://zenn.dev/miyaura/articles/aura-unity-part4-geospatial-7e4e13cbfe3e47)

XREAL AURAの機能をUnityから使う方法を、実機で検証した4本の記事です。
パックのトラックパッドの入力をOpenXRのマウスとAndroidのPointer Captureで受け取る方法の比較、[Unity OpenXR: Android XR](https://docs.unity3d.com/Packages/com.unity.xr.androidxr-openxr@latest)パッケージの`ARCameraFeature`からレンズの減光の度合いを取得、変更する方法、[Android XR Extensions for Unity](https://github.com/android/android-xr-unity-package) v1.5.0のSpatial ContainerでJetpack ComposeのメニューからUnityのシーンを開く方法、Geospatialの精度が十分になってから目の前の地面にアンカーを置く方法を紹介しています。
サンプルは[AndroidXR-AURA-Samples](https://github.com/TakahiroMiyaura/AndroidXR-AURA-Samples)で公開されています。

### 【Unity】Project AuditorでAutoStaticsCleanupの付け忘れ（static変数のリセット漏れ）を見つけて直す

[【Unity】Project AuditorでAutoStaticsCleanupの付け忘れ（static変数のリセット漏れ）を見つけて直す - LIGHT11](https://light11.hatenadiary.com/entry/2026/11/30/130828)

[Domain Reloadを無効にした設定](https://docs.unity.com/en-us/engine/6000.6/manual/programming-environment/code-reload-serialization/code-reload/code-reloading-editor/domain-reloading)であるReload Scene onlyが有効なときに再生をまたいで値が残る`static`変数を、[Project Auditor](https://docs.unity.com/en-us/engine/6000.6/manual/analysis/project-auditor)で検出する手順を紹介しています。
Unity 6.6ではProject Auditorの設定でUse Roslyn Analyzersをオンにして解析し、検出されたクラスに`[AutoStaticsCleanup]`と`partial`を付けて修正しています。

### Unity6.7からProfilerで通信時間やエラーを確認出来るWeb Requestsが追加【Unity】【最適化】

[Unity6.7からProfilerで通信時間やエラーを確認出来るWeb Requestsが追加【Unity】【最適化】 - (:3[kanのメモ帳]](https://kan-kikuchi.hatenablog.com/entry/Profiler_WebRequests)

Unity 6.7でProfilerに追加された[Web Requestsモジュール](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/profiler/visualizing-data/web-requests-module)の使い方を紹介しています。
`UnityWebRequest`による通信の所要時間とHTTPステータスコードを一覧で確認し、通信を選択して段階ごとの時間、ヘッダー、レスポンスの本文を確認する手順を説明しています。

### 非アクティブにしてもAnimatorの再生状態を保持するkeepAnimatorStateOnDisable【Unity】

[非アクティブにしてもAnimatorの再生状態を保持するkeepAnimatorStateOnDisable【Unity】 - (:3[kanのメモ帳]](https://kan-kikuchi.hatenablog.com/entry/Animator_KeepState)

[`Animator.keepAnimatorStateOnDisable`](https://docs.unity.com/en-us/engine/6000.3/script-reference/unityengine/animator/keepanimatorstateondisable)を`true`にして、GameObjectを非アクティブにする前のステートと再生位置を保持する方法を紹介しています。
GameObjectをアクティブのまま`Animator.enabled`だけを`false`にした場合は、設定によらず再生状態が保持されたとしています。

### コーディングエージェント時代に見つめ直すデバイスファーム活用

[コーディングエージェント時代に見つめ直すデバイスファーム活用 - QualiArtsエンジニアブログ](https://technote.qualiarts.jp/article/112)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の1日目の記事です。
内製のデバイスファームの実機をコーディングエージェントから操作し、実機検証に使う取り組みを紹介しています。
描画負荷の調査では、ゲーム内の決まった地点でカメラの向きを変えながら計測し、フレーム時間が伸びる景色をエージェントと確認しています。

### プロダクトを作る前に AI の自己改善ループを作る。シンギュラリティ駆動開発のススメ

[プロダクトを作る前に AI の自己改善ループを作る。シンギュラリティ駆動開発のススメ - Qiita](https://qiita.com/hmkz/items/ebdef0aeb725d0b85a25)

[CyberAgent AI Lab Advent Calendar 2026](https://adventar.org/calendars/13149)の1日目の記事です。
Unity製のARゲームを題材に、Claude Codeでゲーム本体と開発の手順を並行して改善した事例を紹介しています。
issueごとにworktreeとPRを分け、フックやテスト、マージ後の検証、定期的な監査で手順を見直す流れを説明しています。

### Google Antigravity ＋ Unity CLI 環境構築手順

[Google Antigravity ＋ Unity CLI 環境構築手順 - Qiita](https://qiita.com/kerimeka/items/3d68413b934f218e4efa)

[PONOS Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ponos)の4日目の記事です。
Google AntigravityからUnity Editorを操作するために、[Unity CLI](https://docs.unity.com/en-us/unity-cli/unity-cli)、エージェント向けのプラグイン[unity-agent-plugin](https://github.com/Unity-Technologies/unity-agent-plugin)、`com.unity.pipeline`を導入する手順を紹介しています。
動作確認として、Hierarchyの一覧の取得やCubeの作成をエージェントに指示する例を挙げています。
Antigravityの料金体系とクォータの仕組み、費用を抑える運用のポイントもまとめています。

### Cluster・商品500個のモールでも、1回の更新は30分以内。「木もれびショッピングモール」

[Cluster・商品500個のモールでも、1回の更新は30分以内。「木もれびショッピングモール」 - 【情報処理試験対策｜ストーリーと日常で覚えるセキュリティIT用語】](https://tech-knowledge.dream-target.jp/cluster-2/)

[Cluster #1 Advent Calendar 2026](https://adventar.org/calendars/13496)の4日目の記事です。
Clusterのワールドで、商品IDのCSVから設置用のPrefabをエディタースクリプトで生成する事例を紹介しています。
未配置と重複を確認する機能も用意し、100個前後の更新が30分以内に収まるようになったとしています。

### コードを1行も書かずに26日で5.2万行。Gemini と Claude Code と「情シスのインシデント対応」ゲームを作って Steam に出した話

[コードを1行も書かずに26日で5.2万行。Gemini と Claude Code と「情シスのインシデント対応」ゲームを作って Steam に出した話 - Qiita](https://qiita.com/candynex/items/6dadfad94c9e2b197f7a)

[個人開発ゲーム・自作ツール Advent Calendar 2026](https://qiita.com/advent-calendar/2026/indie-game-tools)の1日目の記事です。
GeminiとClaude Codeを使ったUnity製ゲームの開発事例を紹介しています。
コマンドの解釈やクリア判定を`UnityEngine`に依存しないC#として分離し、Unityを起動せずに自動で検査できるようにしています。

### ゲーム作りは紙の上から ― Unity初心者向けワークシート全7枚と部品カードの話

[ゲーム作りは紙の上から ― Unity初心者向けワークシート全7枚と部品カードの話 - Qiita](https://qiita.com/oosawak@github/items/f903d0ea54fcefca96b4)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の4日目の記事です。
Unityの初心者が小さなゲームを設計するための教材として、7枚のワークシートと部品カードを紹介しています。

### 大学祭の展示用VRアプリをBasisで作った話

[大学祭の展示用VRアプリをBasisで作った話 - Qiita](https://qiita.com/Minetake/items/1ba8fa9118c27b45aa76)

[BasisVR Advent Calendar 2026](https://qiita.com/advent-calendar/2026/basisvr)の1日目の記事です。
オープンソースのソーシャルVRフレームワーク[Basis](https://github.com/BasisVR/Basis)をベースに、Meta Quest 2単体で動くVR音楽ゲームを大学祭で展示した事例を紹介しています。
シーンから関連オブジェクトを消すだけでは、`link.xml`やAddressablesの設定によって不要な機能がビルドに残ると説明しています。

### Museだけでゲームを作っている話

[Museだけでゲームを作っている話 - Qiita](https://qiita.com/Hiekichi/items/70e6502db4d08799b8ab)

[ISCゲーム開発サークル Advent Calendar 2026](https://qiita.com/advent-calendar/2026/isc-gamecreatecircle)の3日目の記事です。
AIアシスタントのMuseにコードやシーンの構築を任せて、個人でUnityのゲームを作る進め方を紹介しています。
Unityのバージョンやテンプレートを先に決め、Museからは`Assets/`などが直下に入ったファイル一式をZIPで受け取って、筆者が用意したプロジェクトにコピーしています。

### TUに入ってから作ったゲームを作った時に考えていたことを振り返ってみる

[TUに入ってから作ったゲームを作った時に考えていたことを振り返ってみる - note](https://note.com/ogr_toast/n/n5a9e61a48dd6)

[unity1week Team-Up!!（２枠目） Advent Calendar 2026](https://adventar.org/calendars/13167)の2日目の記事です。
ゲームジャムで制作した複数の作品を振り返っています。
音楽に合わせてキャラクターやUIを拡縮する演出がWebGLビルドで動かなかった例では、変化の大きい時点を事前にサンプリングし、実行時にその動きを再生する方法に置き換えています。

### unityroom投稿のtips集　～初心者から中級者まで～

[unityroom投稿のtips集　～初心者から中級者まで～ - note](https://note.com/merikongame19/n/n4503528ba58f)

[unity1week Team-Up!! Advent Calendar 2026](https://adventar.org/calendars/13162)の6日目の記事です。
unityroomにゲームを投稿するときの確認項目として、音量やフォント、全画面表示でのUIの崩れ、スマートフォンでの見え方などをまとめています。
UnityとGodotの両方を対象にしています。
テスト用の限定公開ページを本番とは別に用意する理由も説明しています。

### 【✨激盛れ🪄】これやっとけばとりまなんとかなる画作り💕

[【✨激盛れ🪄】これやっとけばとりまなんとかなる画作り💕 - note](https://note.com/indigo_ingots/n/n7c6e570f6116)

[unity1week Team-Up!! Advent Calendar 2026](https://adventar.org/calendars/13162)の3日目の記事です。
ゲームジャムの2D作品を例に、SpotとGlobalのライト、VolumeのBloomやVignette、パーティクル、視差効果で画面の雰囲気を作る方法を紹介しています。

### 【初心者向け】UIボタンを気持ちよくしよう！

[【初心者向け】UIボタンを気持ちよくしよう！ - note](https://note.com/aidunity/n/nd7986df59bfa)

[unity1week Team-Up!! Advent Calendar 2026](https://adventar.org/calendars/13162)の2日目の記事です。
ボタンの未選択、選択、押下、選択不可の4つの状態について、ホバー時の色や枠、押下時の縮小や沈み込みをGIFアニメーションで比較しています。

### \[Vscode\]画像ファイルがフォルダ下に表示されないとき

[\[Vscode\]画像ファイルがフォルダ下に表示されないとき - Qiita](https://qiita.com/ELIXIR/items/2c5630f2c607b1cf756d)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の1日目の記事です。
UnityプロジェクトのPNGがVS Codeのファイル一覧に表示されないときに、自動生成された`.vscode/settings.json`の`files.exclude`を確認する方法を紹介しています。

### 3Dゲームのプレイエリアの作成にチャレンジ！

[3Dゲームのプレイエリアの作成にチャレンジ！ - Qiita](https://qiita.com/sabakan999/items/ff79753d7f2b783712ba)

[ISCゲーム開発サークル Advent Calendar 2026](https://qiita.com/advent-calendar/2026/isc-gamecreatecircle)の1日目の記事です。
3Dステージの外周を[Splines](https://docs.unity3d.com/Packages/com.unity.splines@latest)で描き、その座標から壁のメッシュと`MeshCollider`を生成するスクリプトを紹介しています。
Splineにアタッチしたコンポーネントの`ContextMenu`から実行します。
