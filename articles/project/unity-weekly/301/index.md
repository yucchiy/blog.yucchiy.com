---
type: unity-weekly
title: Unity Weekly 301
description: >-
  2026/12/21週のUnity Weeklyです。Unity 7のパブリックベータ、Unity 7.1で予定する破壊的変更、uGUI Demo Samples、Cloud Code 3.2.0のCloud Behaviours、Netcode for GameObjects 3.3.0とUnity Netcode 7.3.0、Unity Pipeline 1.1.0、Advent Calendar 2026の記事などを紹介しています。
pubDatetime: 2026-12-21T09:00:00+09:00
tags:
  - Unity Weekly
  - Unity
draft: false
---

## Unity Officials

### Unity 7 Beta (Preview) is now available

[Unity 7 Beta (Preview) is now available - Unity Editor Product Updates - Unity Discussions](https://discussions.unity.com/t/unity-7-beta-preview-is-now-available/1743981)

Unity 7 (Preview)のパブリックベータ（[7000.0.0b1](https://unity.com/releases/editor/beta/7000.0.0b1)）の開始を告知するディスカッションです。
ビルドは週次で共有する予定ですが、重大な問題がある時や変更が少ない時は見送ることがあり、この頻度は保証しないとしています。
最新の情報とリリースノートは[ベータのランディングページ](https://unity.com/releases/editor/beta)にまとまっており、Discussionsでは`7.0-beta`タグで議論できます。

投稿の後半では、問題を見つけた時の手順を案内しています。

- [Issue Tracker](https://issuetracker.unity3d.com/)とフォーラムの検索で、既存の報告を確認する
- 既知の未解決の問題であれば、Issue Trackerの該当項目に投票する
- 未知の問題であれば、最小の再現プロジェクトを添えて[バグ報告](https://unity.com/releases/editor/qa)を送る
- 関連するフォーラムのトピックがあれば状況を返信し、無ければバグ報告のIssue IDを添えて新しいトピックを立てる

### Planned breaking changes in Unity 7.1

[Planned breaking changes in Unity 7.1 - Unity Editor Product Updates - Unity Discussions](https://discussions.unity.com/t/planned-breaking-changes-in-unity-7-1/1744088)

Unity 7.1で予定している破壊的変更を早めに告知するディスカッションです。
[Unity 7.0のとき](https://discussions.unity.com/t/planned-breaking-changes-in-unity-7-0/1740094)と同じ形式の告知で、一覧は網羅的ではないとしたうえで、アップグレード前に[Project Auditor](https://docs.unity.com/en-us/engine/6000.7/manual/analysis/project-auditor)を実行するよう強く勧めています。
予定している変更は以下の通りです。

- com.unity.serialization package removal
    - Unity 7.1で`com.unity.serialization`パッケージのサポートを終了する。引き続き必要な場合は、アップグレード前にパッケージを埋め込んで自分で管理する
- Undo.RegisterCreatedObjectUndo no longer accepts objects that are already saved in an asset
    - アセットに保存済みのオブジェクトを渡した時の挙動が、警告を出して無視する形から`ArgumentException`を投げる形に変わる。この場合は`Undo.RecordObject`を使う
    - 保存前に`AssetDatabase.AddObjectToAsset`で追加したサブアセットは影響を受けない
- Hierarchy APIs obsolesence
    - `Unity.Hierarchy`と`Unity.Hierarchy.Editor`のSearchBegin、SearchMatch、SearchEndなどが使えなくなる。これらをオーバーライドしている場合は、`HierarchyViewModel`を受け取るオーバーロードへの移行が必要になる
- Removal of DisposeSentinel
    - 非推奨の`DisposeSentinel`を削除する。`AtomicSafetyHandle`と`UnsafeUtility.MallocTracked`への移行を案内している
- Changes to iOS/tvOS/visionOS "Append" behaviour
    - Appendでビルドした時にXcodeプロジェクトへの変更が上書きされないように修正した。スクリプトでXcodeプロジェクトを変更している場合は、既に変更されていることも考慮する。上書きしたい場合はReplaceを使う
- BuildProfile component API change
    - `BuildProfile.GetComponent<T>()`が、ビルドプロファイル自身が持つコンポーネントだけを返すようになる。グローバルなPlayer Settingsも含めて取得する場合は`GetResolvedComponent`を使う
- Most Unity API calls no longer permitted outside of CodeInitializedScope
    - `[OnCodeLoaded]`の中で`AssetDatabase.LoadAssetAtPath`などを呼ぶと実行時に例外になるため、`[OnCodeInitializing]`へ移す必要がある
    - `[OnCodeUnloading]`と`[AssemblyUnloading]`の中のAPI呼び出しは`[OnCodeDeinitializing]`へ移す。ログとTypeCacheの呼び出しは引き続き使える
    - スコープの詳細は[マニュアル](https://docs.unity.com/en-us/engine/7000.0/manual/programming-environment/code-reload-serialization/code-reload/code-lifecycle-section/lifecycle#code-lifecycle-scopes)で確認できる
- UGUI: RaycastResult.element is now an IEventHandler
    - uGUIの`RaycastResult.element`の型が`VisualElement`から`IEventHandler`に変わる。必要に応じてキャストする
    - UI Toolkitモジュールを含むものの使っていないプロジェクトで、一部のプラットフォームのプレイヤービルドからUI Toolkitを除去できるようにするための変更で、uGUIのゲームのビルドサイズと起動時間の改善を見込んでいる。プリコンパイル済みのアセンブリは再ビルドが必要になる
- IMGUIContainer no longer exists at runtime
    - `IMGUIContainer`がエディター専用になり、プレイヤーのビルドには含まれなくなる。ランタイムのアセンブリで参照している場合は`#if UNITY_EDITOR`で囲むか、エディター用のアセンブリへ移す

### uGUI Demo Samples is now on the Asset Store

[uGUI Demo Samples is now on the Asset Store - UI - Unity Discussions](https://discussions.unity.com/t/ugui-demo-samples-is-now-on-the-asset-store/1744256)

uGUIの無料のリファレンスプロジェクト「[uGUI Demo Samples](https://u3d.as/4qu6)」がAsset Storeで公開されたことを告知するディスカッションです。
Canvasの構成によるバッチングの最適化や、Event Systemのクリック判定などを、動くシーンとコードで確認できるとしています。

- What's inside
    - 基礎編の11のレッスンで、Canvas、RectTransformからLayout Group、Scroll Viewまでを扱う
    - 応用編の13のデモで、Canvasの再構築とバッチング、レスポンシブレイアウト、Event System、ランタイムのテーマ切り替え、UIのトゥイーン、画面遷移とポップアップ、ScrollRectのプーリング、カスタムGraphicのメッシュ、マスクとクリッピング、ワールド空間のUIなどを扱う
    - メインメニューのシーンから、すべてのレッスンとデモを起動できる
    - メインメニューを支えるフレームワーク「CustomMenuSystem」は、画面のスタック、モーダルポップアップのレイヤー、タブバー、テーマ、設定の保存機能を備える。画面はScriptableObjectのアセットで、ランタイムのコードはサンプルの内容に依存しないため、自分のプロジェクトへ持ち込める。移植ガイドも同梱している
- Getting started
    - Unity 6000.7以降とURPが必要で、Input SystemとTextMesh Pro Essentialsも使う
    - 初回のインポート時に、TMPインポーターの起動とURPアセットの割り当てを提案するダイアログが出る
    - プレイヤーをビルドする時は、メインメニューを先頭にしてシーンをBuild Profileに追加する

### Cloud Behaviours are here!

[Cloud Behaviours are here! - Cloud Code - Unity Discussions](https://discussions.unity.com/t/cloud-behaviours-are-here/1743985)

Cloud Code 3.2.0で使えるようになったCloud Behavioursを紹介するディスカッションです。
Cloud Behavioursは、サーバー権威のゲームロジックを1つのC#クラスで書く仕組みで、publicなフィールドは同期される状態に、publicなメソッドは呼び出せるエンドポイントになると説明しています。
以前の[ファーストルック](https://discussions.unity.com/t/cloudbehaviours-online-game-logic-the-unity-way/1738920)に続く正式な案内で、詳細は[ドキュメント](https://docs.unity.com/en-us/cloud-code/cloudbehaviours)と[配信のアーカイブ](https://www.youtube.com/watch?v=qP205iJ7txM)で確認できます。

- Built for live games
    - 切断からの再接続、セッション間の移動、複数のプラットフォームに対応する
    - クライアントは再接続後に状態を再取得し、IL2CPPとWebGLのビルドでも追加のコードなしで動く
- Catches mistakes at compile time
    - シリアライズの問題、デッドロック、名前の衝突、安全でない非推奨化を、スクリプトのコンパイル時に検出する
- Easy to author
    - Createメニューかコマンドラインから作成でき、クライアントのコードはUnityが生成する
    - Inspector、バリデーション、診断を備え、Unity AI agent skillからもCloud Behavioursの雛形作成、編集、テストができる

### Netcode for GameObjects 3.3.0 is now available

[Netcode for GameObjects 3.3.0 is now available - Multiplayer & Networking Product Updates - Unity Discussions](https://discussions.unity.com/t/netcode-for-gameobjects-3-3-0-is-now-available/1743972)

Netcode for GameObjects 3.3.0のリリースを告知するディスカッションです。
コールバックのエラー処理、クリック可能なコード生成エラー、拡張できる`NetworkManager`のライフサイクルメソッド、hybrid modeやタイミング、シリアライズの修正など、安定性の向上が中心だと説明しています。
変更の全体は[GitHubのリリース](https://github.com/Unity-Technologies/com.unity.netcode.gameobjects/releases/tag/ngo%2F3.3.0)で確認できます。

- Added
    - CLIの`netcode.gameobjects get_object`が、各NetworkBehaviourの`NetworkVariable`と`NetworkList`の値を返すようになった
    - シーン上のNetworkObjectでネットワークIDが欠けているものを調べる`netcode.gameobjects audit`を追加した
    - ILPPの診断エラーをエディター上でクリックして、発生箇所へ移動できるようになった
    - `NetworkManager.Awake`、`OnEnable`、`OnDestroy`が`protected virtual`になり、派生クラスでオーバーライドできるようになった。基底のメソッドを呼ぶ必要がある
- Changed
    - `netcode.gameobjects`のCLIコマンドのパラメーターがkebab-case（`--dry-run`、`--client-id`など）になり、従来のsnake_caseは受け付けなくなった。コマンドの利用には`com.unity.pipeline` 1.0.0以降が必要になる
- Fixed
    - シーンの保存前に追加したNetworkObjectが、IDを持たないまま保存される問題を修正した
    - `NetworkObject`の子に置いた`NetworkTransform`のInspectorが描画されない問題を修正した
    - Unity 7000.0.0a12以降で、unified bootstrapが既定のワールドを重複して作る問題を修正した
    - `ConnectionApprovalCallback`が例外を投げた時に、タイムアウトまで接続を保留せず拒否するようにした

### Unity Netcode 7.3.0 is now available

[Unity Netcode 7.3.0 is now available - Multiplayer & Networking Product Updates - Unity Discussions](https://discussions.unity.com/t/netcode-for-entities-7-3-0-is-now-available/1743976)

Unity Netcode（`com.unity.netcode`）7.3.0のリリースを告知するディスカッションです。
スナップショット配信の信頼性向上、Netcode Profilerのオーバーヘッド削減、ブラウザー版Network Debuggerの削除、新しいCLIコマンドの追加を挙げています。
変更の全体は[changelog](https://docs.unity3d.com/Packages/com.unity.netcode@7.3/changelog/CHANGELOG.html#730---2026-12-06)で確認できます。

- Added
    - サーバー上でghostが持つコンポーネントのフィールドを1つ設定する`netcode.ghost set` CLIコマンドを追加し、`script eval`を使わずにテストを準備できるようにした
    - 1 tickあたりに処理するスナップショット数の上限を指定する`ClientTickRate.MaxGhostSnapshotsProcessedPerFrame`を追加した（既定値8、最小値4）
- Changed
    - 変更があったチャンク内で、変化のないstatic-optimizedなghostを送らないようにし、通常10〜80%の帯域を削減した
    - クライアントが前回のtick以降に受信したすべてのスナップショットを処理するようになり、「packet clobbering」による見かけ上のパケットロスを解消した
    - `GhostPrefabCustomSerializer.Context.sameBaselinePerEntityPtr`の形式が変わり、既存のカスタムシリアライザーは更新が必要になる
    - `netcode`のCLIコマンドのパラメーターがkebab-caseになり、`com.unity.pipeline` 1.0.0以降が必要になった
- Fixed
    - ハンドシェイク中や承認処理中の接続が範囲外のRPCインデックスを送った時に、サーバーがRPCテーブルの範囲外を読む問題を修正し、エラーを出して切断するようにした
    - host migrationを有効にしてサーバーワールドを破棄した時の`ObjectDisposedException`とメモリリークを修正した
    - .NET 10でのコンパイル時に発生する`PhysicsWorldHistory`のエラーを修正した
- Deprecated
    - `GhostSpawnBuffer.DataOffset`と`GhostSpawnBuffer.DynamicDataSize`を非推奨にした
- Removed
    - 非推奨だったブラウザー版のNetwork Debugger（NetDbg）とそのメニュー項目を削除した。代わりにUnity ProfilerのNetcode Profilerモジュールを使う

### Unity Pipeline 1.1.0 is out!

[Unity Pipeline 1.1.0 is out! - Unity Editor Product Updates - Unity Discussions](https://discussions.unity.com/t/unity-pipeline-1-1-0-is-out/1744000)

Unity CLIからEditorを操作するための`com.unity.pipeline`パッケージ1.1.0のリリースを告知するディスカッションです。
`unity pipeline install --package-version 1.1.0`で導入でき、問題は[GitHubのIssue](https://github.com/Unity-Technologies/com.unity.pipeline/issues)で受け付けています。

- Command compatibility policy
    - 1.0.0で提供したコマンドと公開APIは、次のメジャーバージョンまで変えず、1.xの間は名前の変更や削除をしない
- New
    - `script recompile`、非同期の`test run`、`build run`、パッケージ操作が`operation`を返し、CLIの`--wait`でドメインリロードをまたいで完了を待てるようになった
    - `editor status`が`sceneDirty`や`codeLoadCount`などを返すようになり、`editor save_project`で未保存の変更をまとめて保存できるようになった
    - `terrain measure`や`terrain snapshot`などのTerrain snapshotsを追加した。利用にはUnity 7000.0.0a12以降が必要になる
    - ディスク上で変更したプロジェクトのファイルを取り込む`asset refresh`を追加した
- Changes
    - Project Settingsの`set`系のコマンドが、変更をディスクに保存しなくなった
    - `build status`が、完了したビルドの要約とレポートのパスを返すようになった
    - Editorの起動時はauto-tickがオフになった
- Fixes
    - CLIがUnity 6000.5に接続できない問題を修正した
    - Unityが終了までコンパイルを保留している時に、Play Modeで`script recompile`が完了しない問題を修正し、すぐに拒否するようにした
    - IL2CPPのプレイヤーにRoslynのコンパイラーが含まれる問題を修正した
    - AI Desktopパッケージと同じプロジェクトにインストールできない問題を修正した

### Meta VR Glasses ship without controllers. How will you design for hands-first input?

[Meta VR Glasses ship without controllers. How will you design for hands-first input? - XR - Unity Discussions](https://discussions.unity.com/t/meta-vr-glasses-ship-without-controllers-how-will-you-design-for-hands-first-input/1743999)

コントローラーなしで出荷される[Meta VR Glasses](https://discussions.unity.com/t/unity-announces-day-one-support-for-meta-vr-glasses/1736824)で、手を主な入力手段とした設計について意見を募るディスカッションです。
配信で、6つのトラッキングカメラが手を追跡し、視線とピンチ（gaze plus pinch）が中心の操作になると説明されたことを紹介しています。
ハンドトラッキング自体は新しくないものの、手が主な入力手段となりコントローラーが任意になる点を論点に挙げ、次の3点を尋ねています。

- 手を主な入力手段とした時に、精度とアクセシビリティをどう両立させるか
- 視線とピンチの操作に向けて、最初に何を設計するか
- ハンドトラッキング専用、コントローラー中心、両方を組み合わせる形のどれを計画しているか

### Build XR with Unity - Android XR e-book, available now for free

- [Build XR with Unity - Android XR e-book, available now for free - XR - Unity Discussions](https://discussions.unity.com/t/build-xr-with-unity-android-xr-e-book-available-now-for-free/1744058)
- [Our new XR e-book is here: Build XR with Unity: Android XR XREAL AURA - Unity Blog](https://unity.com/blog/our-new-xr-e-book-is-here-build-xr-with-unity:-android-xr-xreal-aura)

Android XR向けの開発を解説する無料のe-book「[Build XR with Unity - Android XR](https://unity.com/resources/build-xr-with-unity-android-xr-xreal-aura)」の公開を告知するディスカッションとブログ記事です。
XREAL AURAのようなAndroid XRを搭載した機器での新規開発や既存タイトルの移植を対象にした60ページのPDFで、[Meta XR版](https://discussions.unity.com/t/build-xr-with-unity-meta-xr-e-book-available-now-for-free/1741289)に続くものです。
Unity 6.6以降、OpenXR、XR Interaction Toolkit（XRI）を使い、VRテンプレートのサンプルに含まれるコンポーネントと、そのプレハブからXRアプリを作る方法を説明しています。
新しいUnity CLIとAIを使ったワークフローで、開発者やコーディングエージェントがEditorを操作して自動化やテストを行う方法も取り上げています。
ほかに、デプロイの要件、Android XR向けのグラフィックスの最適化、手の操作を中心にしたXRゲームを作る手順を収録しています。

ブログ記事では、Android XRの単一のAPKがSamsung Galaxy XRとXREAL AURAの両方で動くことを挙げたうえで、e-bookの抜粋として、XREAL AURAのような機器向けにUnityとGoogleが対応した4つの機能を紹介しています。

- SpaceWarp UI improvements: uGUIとTextMeshProのシェーダーがXR Motion Vector Passに対応し、Android XR向けではUIのシェーダーでApplication SpaceWarpが既定で有効になる
- Dimming control: 光学シースルーレンズの調光の度合いを、Android XRの機器間で同じ方法で読み書きできる
- Puck trackpad input: コンピュートパックのトラックパッドの操作が、Input SystemとXR Interaction Toolkitに割り当てられた
- XR Hand Capture: 実機で手のポーズを記録してEditorに取り込み、再利用できる`XRHandShape`アセットを作れる

最適化の手法として、フォービエイテッドレンダリング、Vulkanのサブサンプリング、Application SpaceWarp、レイトラッチング、動的解像度とAdaptive Performanceも挙げています。

### Meeting You Where You Work: Unity Helps You Build Games with AI Agents

[Meeting You Where You Work: Unity Helps You Build Games with AI Agents - Unity Blog](https://unity.com/blog/unity-pipeline-meet-you-where-you-work)

AIエージェントと開発するためのツール群を、クローズドベータの[Unity Pipeline](https://unity.com/features/unity-production-pipeline)を中心に振り返るブログ記事です。
Unity Pipelineは、エージェントがEditorを開かずにアセットの検証、問題の修正、バージョンの保存、ビルドまでを行えるAPIとツールの集まりで、ブラウザーから変更を確認してフィードバックを付ける仕組みも備えると説明しています。
末尾では、Unity Pipelineはクローズドベータ（一般公開は2027年）、[Unity CLI](https://docs.unity.com/en-us/unity-cli/unity-cli)は正式版といった各ツールの提供状況をまとめています。

### VR training in Unity and AI tools that put experts in charge

[VR training in Unity and AI tools that put experts in charge - Unity Blog](https://unity.com/blog/elm-park-labs-vr-training)

Unity製のVR訓練プラットフォーム「[AptiveXR](https://www.aptivexr.tech/)」を開発するElm Park Labsによるゲスト投稿です。
Unity MCPでEditorにつないだAIのコーディングエージェントで専門家向けの編集ツールを作った事例と、Meta Quest 3での最も複雑なシーンを安定した70 FPS以上にした最適化を紹介しています。

### Best of 2026: Our Favorite Industry Customer Stories

[Best of 2026: Our Favorite Industry Customer Stories - Unity Blog](https://unity.com/blog/best-of-2026-industry-customer-stories)

2026年に公開したIndustry分野の事例を、自動車、フィジカルAI、防衛、製造、運輸とエネルギーの分野別に振り返るブログ記事です。

### Unity Spark Game Jam Winners: 5 Games Built With AI and Personality

[Unity Spark Game Jam Winners: 5 Games Built With AI and Personality - Unity Blog](https://unity.com/blog/unity-spark-internal-game-jam-2026)

クローズドベータ中のAIゲーム制作ツール[Unity Spark](https://unity.com/spark)を使った社内ゲームジャムで、受賞した5作品を紹介するブログ記事です。

### Family Game Built With Unity Spark: Stefanie's Story

[Family Game Built With Unity Spark: Stefanie's Story - Unity Blog](https://unity.com/blog/stefanie-family-game-unity-spark)

コーディングの経験がないUnityのマーケティング担当VPが、Unity Sparkで親族を登場させたブラウザーゲームを作った話を紹介するブログ記事です。

### Game Idea Generator: 10 Questions to Find Your Game Idea

[Game Idea Generator: 10 Questions to Find Your Game Idea - Unity Blog](https://unity.com/blog/game-idea-generator)

初めてゲームを作る人に向けて、10の質問に順に答えてゲームのアイデアを1文にまとめる方法を紹介するブログ記事です。

### How to Design a Recognizable Character for Your Video Game

[How to Design a Recognizable Character for Your Video Game - Unity Blog](https://unity.com/blog/design-recognizable-video-game-characters)

シルエット、形、色、動きなどから、ひと目で分かるキャラクターを作るための原則を解説するブログ記事です。

### Difficulty and Balancing in Video Games: What to Change

[Difficulty and Balancing in Video Games: What to Change - Unity Blog](https://unity.com/blog/difficulty-and-balancing-in-video-games)

ゲームの難易度とバランスを決める要素を整理し、AIエージェントには変える要素を具体的に伝えるよう勧めるブログ記事です。

## Articles

### 【UI Toolkit】UI Toolkitのメモリ周りについて調べてみた。省エネUI Toolkitを目指して【Unity 6.7】

[【UI Toolkit】UI Toolkitのメモリ周りについて調べてみた。省エネUI Toolkitを目指して【Unity 6.7】 - Qiita](https://qiita.com/AtsuAtsu0120/items/6f27bd23524fdf01e124)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の14日目の記事です。

同じシナリオをUnity 6.0、6.3、6.5、6.7で動かし、UI Toolkitが何にメモリを使い、パネルの破棄後に何が残るかを調べています。
6.5以降は3,000セルのUIを破棄してもJobTempが42〜44MB残り、ListViewでは残らないことや、PanelRendererとUIDocumentのトレードオフをまとめています。

### NonToon使ってよかったこと

[NonToon使ってよかったこと - まさかみブログ](https://masakami.com/archives/2026/12/15/1173/)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の16日目の記事です。

lilxyzwのNonToonと、その基盤になっているShaderCoreを実際のプロジェクトで使った感想をまとめています。
機能をモジュール単位で組めてlilToonのマクロより拡張しやすいとする一方、モジュールのオンとオフは単なるif文のため速くならないことや、RenderPassの追加に対応しないことを挙げています。

### Codex(Claudeなどでも可)だけで行うゲーム開発

[Codex(Claudeなどでも可)だけで行うゲーム開発 - Qiita](https://qiita.com/shirokuma1101/items/960a280bd727d633b540)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の18日目の記事です。

Unity 6000.7.0f1でUnity MCPの利用に必要なAI Assistant（`com.unity.ai.assistant`）を導入し、Unity MCPとblender-mcpをCodexにつないで、AIだけでゲームを作るための準備を画像付きで説明しています。

### Unityでニューラルシェーディングを実装してみた

[Unityでニューラルシェーディングを実装してみた - Zenn](https://zenn.dev/romgameclient/articles/f5058db7c280d6)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の19日目の記事です。

UVからRGBを求めるネットワークをPythonで学習してJSONに保存し、Unity 6000.7.0f1とURP 17.7.0のHLSLで画像を復元する実装を紹介しています。
UVのみ、Fourier Features、特徴量テクスチャの3方式を比べ、容量ではASTC 6x6の方が小さいことも説明しています。

### RenderDocを使用してShaderが更新されているか確認する

[RenderDocを使用してShaderが更新されているか確認する - Qiita](https://qiita.com/ayaha401/items/c95a6505a85570bf90ad)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の20日目の記事です。

ビルドしたアプリにシェーダーの変更が入っているかを確かめるため、Development BuildのAndroidアプリをADB経由でWindowsのRenderDocにつなぎ、Pipeline Stateからシェーダーを逆アセンブルして手元の差分と照らす手順と、つまずいた点をまとめています。

### XR 開発者のための VITURE 入門： RGB カメラとハンドトラッキングでオブジェクトトラッキングしてみた

[XR 開発者のための VITURE 入門： RGB カメラとハンドトラッキングでオブジェクトトラッキングしてみた - Qiita](https://qiita.com/Q1J011/items/d17b9cbffc7dfea3f659)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の15日目の記事です。

VITURE Luma UltraとPro Neckbandで、グラスのRGBカメラ画像からボールを色で見つけ、ワールド座標にマーカーを重ねる試作を紹介しています。
Unity 6000.3.23f1とSDK 0.9.0で、ハンドレイが出ない時の切り分けや環境光の設定など、実機で確かめた注意点をまとめています。

### Unity 7 の ECS for All とその裏側

[Unity 7 の ECS for All とその裏側 - Zenn](https://zenn.dev/ruccho/articles/unity-7-ecs-status)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の16日目の記事です。

Unity 7000.0.0b1で、GameObjectにECSのコンポーネントを持たせてエンティティとして扱えるECS for Allの機能を概観しています。
`TransformRef`に加え、Instance IDから64ビットのEntityIdへの移行や、EntityIdStoreの内部構造も説明しています。
MonoBehaviour用のSystemなど、講演で示された今後の機能も紹介しています。

### 【Unity】CoreCLR時代のUnsafeUtilityの使い道

[【Unity】CoreCLR時代のUnsafeUtilityの使い道 - nuskey.md](https://www.nuskey.md/articles/unity-unsafeutility-in-coreclr-era)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の17日目の記事です。

CoreCLRへの移行に伴い、Unity 6.5から7にかけて非推奨になったUnsafeUtilityのAPIを整理しています。
Unity 7アルファのCoreCLRでは`PinGCObjectAndGetAddress()`などが実行時例外を投げるようになったことを挙げ、LitMotionをCoreCLRの場合だけGCHandleへ移行した修正も紹介しています。

### 【Unity】Unity 7 の新しいグラフィックスバックエンド UGK の概要と現状

[【Unity】Unity 7 の新しいグラフィックスバックエンド UGK の概要と現状 - LIGHT11](https://light11.hatenadiary.com/entry/2026/12/18/133511)

Unity 7に向けて発表された新しいグラフィックスバックエンド「UGK（Unity Graphics Kernel）」の概要と現状をまとめた記事です。
従来のグラフィックスバックエンドであるGfxDeviceの役割と、Direct3D 12やVulkanでバリアやメモリの管理がドライバーからアプリ側に移った背景を説明し、UGKがフレームグラフで依存関係を追ってバリアをまとめる仕組みを紹介しています。
UGKはExperimentalの段階で、Vulkanは6.7ベータ、Direct3D 12は7.0アルファから使えることや、Editorは従来のバックエンドで描画するため試すにはPlayerのビルドが必要なことを、APIごとの対応表とあわせてまとめています。
発表の詳細は[Introducing the Unity Graphics Kernel](https://discussions.unity.com/t/introducing-the-unity-graphics-kernel/1741739)で確認できます。

### Apple SiliconなんだからMacでもASTCを使いたい

[Apple SiliconなんだからMacでもASTCを使いたい - きゅぶろぐ](https://blog.kyubuns.dev/entry/2026/12/20/153426)

StandaloneのTexture Import SettingsにはASTCの選択肢がないなかで、Mac向けビルドでASTCを使う方法を紹介した記事です。
C#から`TextureImporterFormat.ASTC_6x6`を指定するだけではDXT5でインポートされますが、Standaloneのプラットフォーム別の設定で`ignorePlatformSupport`を`true`にするとASTCのまま使えると説明しています。
Apple Silicon向けのビルドで、Metalテクスチャの`pixelFormat`が`MTLPixelFormatASTC_6x6_LDR`（208）になることも確認しています。

### Unity6.7からシェーダーのビルドを高速化出来るFast Buildが追加【Unity】【最適化】

[Unity6.7からシェーダーのビルドを高速化出来るFast Buildが追加【Unity】【最適化】 - (:3[kanのメモ帳]](https://kan-kikuchi.hatenablog.com/entry/Shader_FastBuild)

Unity 6000.7.0b9で、Project SettingsのGraphicsにあるShader Build SettingsのFast Buildを使う手順を紹介しています。
有効にすると、対応するキーワードは組み合わせごとにコンパイルせず、実行時にシェーダー内で処理を切り替えるため、ビルド時間が短くなると説明しています。
端末やシェーダーによっては描画が遅くなることがあるため、リリース用のビルドではOffに戻すか、対象の端末で影響を確かめるよう勧めています。

### 10年前のUnity 3.5製 32bit Androidアプリを64bit（IL2CPP）化した手順と4大トラップ

[10年前のUnity 3.5製 32bit Androidアプリを64bit（IL2CPP）化した手順と4大トラップ - Zenn](https://zenn.dev/kiikunmujina/articles/ba73eb8c24e200)

Unity 3.5（32bitのMono）で作ったAndroidアプリを、Unity 2017.4 LTSを経由してUnity 2019.4 LTS（arm64-v8a、IL2CPP）へ段階的に移行した手順を紹介しています。
エラーの修正からビルドまでの作業はほぼAIのコーディングエージェントに任せ、`.meta`のguidを書き換えないなどのルールを最初に決めてCLIで修復を繰り返したとしています。
実機で踏んだトラップとして、静的バッチの崩れでメッシュが消えること、旧TextureFormatで色チャンネルがずれること、固定機能シェーダーがGLES3とVulkanに対応していないこと、Unity 5以降の音響仕様の変更で効果音が極端に小さくなることを挙げています。

### ワークツリーで並列開発したいけど、Unity エディタは何個も開けない問題をなんとかしたい

[ワークツリーで並列開発したいけど、Unity エディタは何個も開けない問題をなんとかしたい - Qiita](https://qiita.com/mr_ryonk/items/e56fc83f63945052b1d4)

[ENSAPIA Engineering Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ensapia)の13日目の記事です。

AIエージェントをgit worktreeで並列に動かす開発で、Unity Editorをワークツリーの数だけ開けない問題への対処を紹介しています。
Editorは1つで7GB前後のメモリを使い、新しいワークツリーではLibraryの作り直しも必要になるため、AI用と人用の2つのEditorだけを開いたままにし、確かめたい時にワークツリーの中身をそのEditorへ流し込む運用にしていると説明しています。
未コミットの変更を含む状態をどのブランチにも属さないコミットにしてEditor側のチェックアウトを切り替え、Unityが作った`.meta`やプレハブは元のワークツリーへ戻すといった工夫もまとめています。

### UnityのBGM・SE基盤を作成してみる

[UnityのBGM・SE基盤を作成してみる - Qiita](https://qiita.com/mittan1330/items/23d22b023ffb7ec3c112)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の14日目の記事です。

AudioConductorを使い、BGMとSEの再生と制御をまとめたサウンドシステムの作り方を紹介しています。
CueSheet、Cue、Trackの関係を押さえたうえで、共有のConductorの上にCueSheetごとのプレイヤーと、BGMとSEそれぞれの窓口を置く設計を示しています。

### 【アドベントカレンダー14日目】Unity Sparkのβテストで、AIとゲームを作ってみた話

[【アドベントカレンダー14日目】Unity Sparkのβテストで、AIとゲームを作ってみた話 - Qiita](https://qiita.com/haruto-kamijo/items/3fbe069811946f94dcd1)

[Qiita・Zenn・note で大学院生が一人75本 Advent Calendar 2026](https://qiita.com/advent-calendar/2026/grad-student-solo-75)の14日目の記事です。

クローズドベータのUnity Sparkを使い、赤ペンで「×」を囲んで消すゲームを作った体験記です。
Markdownの仕様書を渡し、6段階に分けて依頼し、6段階を作るまでの録画の長さが合わせて約96分だったことや、Spark自身が行う自動プレイテスト、人の手が必要だった場面を紹介しています。

### Unity 6.6 Content Directories でアセット基盤を組んで分かった、うまくハマった点と課題に感じた点

[Unity 6.6 Content Directories でアセット基盤を組んで分かった、うまくハマった点と課題に感じた点 - Zenn](https://zenn.dev/watabe_h/articles/unity-content-directories-asset)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の15日目の記事です。

Unity 6.6で正式に導入されたContent Directoriesで、小さなアセット基盤を組んだ事例を紹介しています。
DLCのためにディレクトリを分けるにはAddressables 4.xでは足りず、単体のAPI（`ContentLoadManager`と`Loadable<T>`）を使ったことや、分割するとディレクトリ間でアセットを共有できず二重にロードされる課題を挙げています。

### 【ECS for Unity】10万体の兵でフリーザ軍を作りたい【前編】

[【ECS for Unity】10万体の兵でフリーザ軍を作りたい【前編】 - Qiita](https://qiita.com/youkin06/items/c9d1767ef1556ae38733)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)の15日目の記事です。

Unite Tokyo 2026の講演をきっかけに、ECSの考え方と仕組みを入門者の目線でまとめた前編です。
コードはUnity公式のチュートリアル「ECS workflow examples」をもとにしています。

### VRChat のルービックキューブは Shader の State Machine で作れるか?

[VRChat のルービックキューブは Shader の State Machine で作れるか? - Zenn](https://zenn.dev/tshr/articles/vrchat-shader-cube)

[CyberAgent 27th Fresh Engineer’s Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ca-27th)の15日目の記事です。

VRChatのアバターで、ルービックキューブの状態管理と描画をシェーダーで行うギミックを作った事例を紹介しています。
パーツの位置と向きを表す配列を状態画像として持ち、Camera LoopとDouble Bufferingで状態を更新しながら保持する仕組みを解説しています。

### UnityのOnParticleUpdateJobScheduledで落ち葉を散らかしまくろう

[UnityのOnParticleUpdateJobScheduledで落ち葉を散らかしまくろう - Zenn](https://zenn.dev/shiwasu/articles/50a3b0646cf8d2)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の16日目の記事です。

ParticleSystemの更新時に呼ばれる`OnParticleUpdateJobScheduled`で`IJobParticleSystemParallelFor`のジョブを登録し、粒子の動きを補正する方法を紹介しています。
球の中に粒子を留めるスノードームと、動く球のコライダーの近くで落ち葉を散らす例を実装しています。

### Unity6.7のGTAOを触ってみた

[Unity6.7のGTAOを触ってみた - Qiita](https://qiita.com/Sakutaro111/items/e7137e238d90ec8134b7)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の16日目の記事です。

Unity 6000.7.0f1とURP 17.7.0で、Volumeとして追加されたGTAOの設定方法とシェーダーの実装の流れを解説しています。
iPhone 16eでの計測では、GTAOのLow（+2.66ms）がSSAOのMedium（+4.13ms）より軽く、GTAOのHighは大幅に重いという結果を載せています。

### Museちゃんの能力だけで目パチ・口パクをさせてみた（かった）

[Museちゃんの能力だけで目パチ・口パクをさせてみた（かった） - Qiita](https://qiita.com/Hiekichi/items/7345d8a787238f9b6307)

[ISCゲーム開発サークル Advent Calendar 2026](https://qiita.com/advent-calendar/2026/isc-gamecreatecircle)の17日目の記事です。

MetaのAI「Muse」に1枚絵の生成とパーツの分解、コードの作成を任せ、Unity 6.3 LTS（6000.3.8f1）でLive2D風の動きを作った試行記録です。
格子状のメッシュの頂点をeyeBlinkやmouthOpenなどのパラメーターで動かす方式で、Museだけでのパーツ分けには限界があったと結論づけています。

### [Unity] Codexと一緒に紙の厚みを考慮して折り鶴を折ってみた

[\[Unity\] Codexと一緒に紙の厚みを考慮して折り鶴を折ってみた - Qiita](https://qiita.com/KeichiMizutani/items/91614752aa1774dec2a4)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の17日目の記事です。

Origami Odysseyの鶴のデータを使い、22の工程をUnity 6.3 LTS（6000.3.30f1）で再生しながら、紙の重なり順に応じて面に厚みを付ける取り組みを紹介しています。
形状を計算するスクリプトと、メッシュを組み立てるC#の実装はCodexに任せ、著者は実物との動きの違いを伝える役割を担ったとしています。

### ELF-MN1 に Androidスマホをいろいろつないで試してみた

[ELF-MN1 に Androidスマホをいろいろつないで試してみた - Zenn](https://zenn.dev/ogacyo/articles/61fd66b7751d0b)

[ELF-MN1なんでも Advent Calendar 2026](https://adventar.org/calendars/13448)の17日目の記事です。

ソニーの空間再現ディスプレイELF-MN1向けに、Unity 6000.3.28f1とURPへ移植したユニティちゃんのライブステージを、Androidの7機種で約12分ずつ実行してFPSを比べています。
最後までおおむね60 FPSを保った機種がある一方、周回を重ねるごとにFPSが下がる機種もあり、発熱が影響しているようだと述べています。

### Neural Texture基礎とUnityのNTCについて

[Neural Texture基礎とUnityのNTCについて - しゅみぷろ](https://esprog.hatenablog.com/entry/2026/12/18/011023)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の18日目の記事です。

テクスチャの参照をMLPに置き換える基本から説明し、Unity 6.7の実験的機能であるNeural Texture Compression（NTC）の仕組みを解説しています。
NTCがテクスチャ一式を4枚の特徴画像と小さなネットワークに置き換える仕組みに加え、容量や実行時のコスト、対応環境の制限を整理しています。

### スプレッドシートでシナリオも演出も書く、自作ADVシステムの運用のしかた

[スプレッドシートでシナリオも演出も書く、自作ADVシステムの運用のしかた - Qiita](https://qiita.com/mizuki170817/items/a00a30cb7f08336d1d51)

[CyberAgent 27th Fresh Engineer’s Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ca-27th)の18日目の記事です。

個人制作のゲームの自作ADVシステムで、シナリオと演出をGoogleスプレッドシートに書き、UnityがGoogle Sheets APIで読み込んで再生する運用を紹介しています。
1行を1つの命令とし、列をヘッダーの名前で探す設計や、演出のタイミングをDOTweenのSequenceに対応させる列などを説明しています。

### Unityの3D背景シーンをUSDでMayaに取り込む

[Unityの3D背景シーンをUSDでMayaに取り込む - するめとめがね](https://tm8r.hateblo.jp/entry/advent-calendar2026_usd)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の18日目の記事です。

Unity 6000.3.15f1で組んだ背景を、USD Exporter（`com.unity.exporter.usd` 1.0.0-exp.1）でMayaへ書き出す手順を紹介しています。
標準のExporterはインスタンスを書き出せないため独自にinstanceable化し、約3,200万ポリゴンのシーンで、FBXでは約6.7分かかった表示までの時間が、USDにするだけで約19秒、インスタンス化まで行うと約3.5秒に縮んだと報告しています。

### AIにゲームを解析させてみよう！

[AIにゲームを解析させてみよう！ - Qiita](https://qiita.com/caramel_cafe/items/62140c54a18e0073bb82)

[PONOS Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ponos)の19日目の記事です。

Unity 6000.6.12f1でビルドしたゲームをCLIのエージェントに読ませ、MonoとIL2CPPのそれぞれでどこまで解析できるかを試しています。
IL2CPPでもデバッグシンボルが残っていれば解析でき、消してもシーンの情報や変数名は読めたと報告しています。

### モバイルゲーム開発時からPCプラットフォーム対応を考える

[モバイルゲーム開発時からPCプラットフォーム対応を考える - Zenn](https://zenn.dev/hatopopo_0113/articles/274f9b365c37cd)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の19日目の記事です。

モバイル版をPCへ移植した経験をもとに、SDK、入力、ファイル操作、テクスチャ圧縮の違いに開発の初期から備える方法をまとめています。
機能をインターフェースで抽象化し、asmdefのVersion DefinesとDefine Constraintsでプラットフォームの分岐をビルド時に寄せる構成を示しています。

### Museちゃん(無料)でアプリ画面の一部を揺らしてみた話

[Museちゃん(無料)でアプリ画面の一部を揺らしてみた話 - Qiita](https://qiita.com/Hiekichi/items/d34d50893f3f5f687bdd)

[ISCゲーム開発サークル Advent Calendar 2026](https://qiita.com/advent-calendar/2026/isc-gamecreatecircle)の19日目の記事です。

立ち絵のパーツを格子状のメッシュに貼り、ポインターの操作に合わせて頂点をばねと減衰で動かす、揺れのライブラリを試作した事例を紹介しています。
`mesh.vertices`をCPUで更新する構成で、Play中に揺れる範囲を調整できるエディターも用意しています。

### キャラクターモデルの可愛いについて考える

[キャラクターモデルの可愛いについて考える - Zenn](https://zenn.dev/hello_5246/articles/badf0587d70ccc)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の19日目の記事です。

Unity 6000.3のURP（Forward+）で、ユニティちゃんを自作のシェーダーだけで描き、テクスチャを貼っただけの状態から処理を1つずつ足して見た目の変化を比べています。
顔の法線転写、SDFで合成した顔影マップ、2段影のランプ、目の視差とカメラに追従するハイライト、髪のキャラクター専用シャドウマップ、深度を使うリムライトなどを、コードとともに解説しています。

### 【ELF-MN1】開発体験日記 「スマホを振ってノックすると猫が顔を出すコンテンツを Mac + Android で作った」

[【ELF-MN1】開発体験日記 「スマホを振ってノックすると猫が顔を出すコンテンツを Mac + Android で作った」 - Qiita](https://qiita.com/hiroto_302/items/634a536358fe73699225)

[ELF-MN1なんでも Advent Calendar 2026](https://adventar.org/calendars/13448)の19日目の記事です。

Unity 6000.3.25f1とSpatial Reality Display Plugin for Unity 3.0.0で、スマートフォンを振ってノックすると店番の猫が顔を出すELF-MN1向けのコンテンツを作った事例を紹介しています。
ノックの判定にInput Systemの`Accelerometer`を使い、覗き込むとカウンターの裏の猫が見える体験は、ELF-MN1の視点追従と猫の置き方だけで作れたと説明しています。

### XREAL AURAでバーチャルキャラクターと同じ空間を共有する

[XREAL AURAでバーチャルキャラクターと同じ空間を共有する - 土鍋で雑多煮](https://donabenabe.hatenablog.com/entry/XREALAURAwithCharacter)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の20日目の記事です。

XREAL AURAでユニティちゃんと散歩やハイタッチができるアプリを、Unity 6000.7.0f1とAR Foundation 6.7.1で作った事例を紹介しています。
平面検出、`NavMeshBuilder.UpdateNavMeshDataAsync`によるその場でのNavMesh生成、オクルージョン、環境プローブ、手の追跡とIKの仕組みを解説しています。

### Unity Editor を操作する MCP サーバー兼 CLI ツールを作った

[Unity Editor を操作する MCP サーバー兼 CLI ツールを作った - Zenn](https://zenn.dev/veryon_sakai/articles/f0ac7d454e000c)

[Akatsuki Games Advent Calendar 2026](https://adventar.org/calendars/13599)の20日目の記事です。

Unity 2022.3以降で使える、Unity Editorを外部から操作するMCPサーバー兼CLIツール「UniCortex」を紹介しています。
Editor内のHTTPサーバーへリクエストを送る構成をすべてC#と.NETで実装しており、100個以上の組み込みツールと、プロジェクト独自のツールの追加に対応しているとしています。

### Unityでの画像トラッキング

[Unityでの画像トラッキング - Qiita](https://qiita.com/tokurin/items/f3088620b3329b552c32)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)のシリーズ2の20日目の記事です。

展示用のARゲームで使った画像トラッキングを、Unity 6000.3.14f1、AR Foundation 6.3.5、Google ARCore XR Plugin 6.3.5で実装する手順を紹介しています。
Reference Image Libraryに実寸を登録し、AR SessionとXR Origin (Mobile AR)を構成する流れを説明しています。

### Burst のバーストを回避せよ

[Burst のバーストを回避せよ - Qiita](https://qiita.com/tangentkoh/items/01f774c50b8e4c49b080)

[名工大 Advent Calendar 2026](https://adventar.org/calendars/13028)の20日目の記事です。

UnityのBurstで起きるエラーを、Burstで使えないC#の機能によるものと、ビルドや実行の環境によるものに分けて、原因と対処をまとめています。
著者の場合は、OSのセキュリティ機能が原因だったと述べています。
