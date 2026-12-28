---
type: unity-weekly
title: Unity Weekly 302
description: >-
  2026/12/28週のUnity Weeklyです。Cloud Behavioursの正式公開とマルチプレイヤーサービスの一部無料化、Multiplayer Services Package 2.6.0、Windows Player向けのZstandard圧縮、Unity Pipeline 1.2.0、TextMesh ProのAdvanced Text Generator、Surface Cache GIの更新、Advent Calendar 2026の記事などを紹介しています。
pubDatetime: 2026-12-28T09:00:00+09:00
tags:
  - Unity Weekly
  - Unity
draft: false
---

## Unity Officials

### Latest Multiplayer news: Cloud Behaviours is live and some multiplayer services are now free!

[Latest Multiplayer news: Cloud Behaviours is live and some multiplayer services are now free! - Multiplayer & Networking Product Updates - Unity Discussions](https://discussions.unity.com/t/latest-multiplayer-news-cloud-behaviours-is-live-and-some-multiplayer-services-are-now-free/1744492)

Unityのマルチプレイヤー関連で12月にあった2つの大きな更新を振り返るディスカッションです。

- Cloud Behaviours are here
    - Cloud Code 3.2.0で[Cloud Behaviours](https://docs.unity.com/en-us/cloud-code/cloudbehaviours)を正式に公開した。サーバー権威のゲームロジックを1つのC#クラスで書く仕組みで、[301号](https://blog.yucchiy.com/project/unity-weekly/301)で取り上げた
    - クライアントは再接続後に状態を再取得し、自分が属するセッションの更新だけを適用する
    - シリアライズの問題、デッドロック、名前の衝突などを、スクリプトのコンパイル時に検出する
- Matchmaking, Leaderboards, Lobby and Friends are now free
    - Matchmaking、Leaderboards、Lobby、Friendsが無料になった。フェアユースの範囲内という条件があり、詳細は[料金ページ](https://unity.com/products/gaming-services/pricing)で確認できる

Multiplayer ServicesとNetcodeの新しいパッケージのリリース通知を受け取る[設定方法](https://support.unity.com/hc/en-us/articles/54516132184724-How-can-I-get-notified-of-new-package-releases-for-Multiplayer-Services-Netcode)も案内しています。

### Multiplayer Services Package 2.6.0 is now Available!

[Multiplayer Services Package 2.6.0 is now Available! - Multiplayer & Networking Product Updates - Unity Discussions](https://discussions.unity.com/t/multiplayer-services-package-2-6-0-is-now-available/1744710)

Multiplayer Services（`com.unity.services.multiplayer`）2.6.0のリリースを告知するディスカッションです。

変更の全体は[changelog](https://docs.unity3d.com/Packages/com.unity.services.multiplayer@2.6/changelog/CHANGELOG.html)で確認できます。

- Added
    - `SessionOptions.WithPlayerMapping`を有効にすると、`ISession.TryGetPlayerId`と`IReadOnlyPlayer.TryGetClientId`で、Netcode for GameObjectsのクライアントIDとセッションのプレイヤーIDを相互に引ける。プレイヤーごとに10個あるプロパティの枠を1つ使う
    - Live Releasesを有効にしたプロジェクトで`FilterByReleaseId`を指定して作ったLobbyとセッションは、同じLive Releaseのプレイヤーだけが検索、参加できる
    - セッション、専用サーバー、バックフィルの多くの呼び出しが`CancellationToken`を受け取るようになった。作成や参加を取り消した場合も、プレイヤーはセッションから退出する
- Changed
    - `CreateSessionAsync`、`JoinSessionByIdAsync`、`ReconnectToSessionAsync`、`MatchmakeSessionAsync`などが、1つずつ順に実行されるようになった。独自の`INetworkHandler`のように、これらの実行中に動くコードから別の1つをawaitすると、終わらないまま待ち続ける
    - `com.unity.services.wire`を1.7.0に更新し、Lobbyのイベントが約1時間ごとに数秒止まる問題を修正した
    - Lobbyのイベントへの接続に失敗し続けた時に、待ち続けず`LobbyServiceException`を投げるようになった
    - Netcode for Entities 1.7.0以降との組み合わせで、WebGLを対象にできるようになった。ブラウザーでホストする場合はRelayを経由する必要がある
- Fixed
    - セッションの切断後に`ISession.ReconnectAsync`が必ず`SessionError.Unknown`で失敗する問題を修正した。再接続するか、理由を示すエラーを投げるようになるため、必ず失敗する前提のコードは見直す
    - セッションの作成や参加に失敗した時に、退出できないセッションにプレイヤーが残る問題を修正した
    - セッションの作成中や参加中のプロパティの保存がレート制限を受けた時に、最大15秒間再試行するようにした。セッションのネットワークを開始している間の保存は、まだ再試行の対象外
    - ホストがネットワークを再起動した時に、クライアントが再参加するようにした

### Introducing Zstandard Compression for Windows Players

[Introducing Zstandard Compression for Windows Players - Desktop - Unity Discussions](https://discussions.unity.com/t/introducing-zstandard-compression-for-windows-players/1744522)

Unity 7000.0.0b4から、Windowsスタンドアロン向けのコンテンツをZstandardで圧縮できるようになったことを告知するディスカッションです。

Windows向けのプロジェクトではZstandardを選ぶことを勧めています。

- What is Zstandard?
    - オープンソースの圧縮アルゴリズムで、LZ4と比べて一般的なプロジェクトのビルド後のサイズが15〜30%小さくなり、ビルド時間の増加はわずかだったとしている
    - LZ4HCと比べると、ビルドが大幅に速く、サイズも小さくなり、実行時のロードにも影響しないとしている
    - Direct Storageが標準で対応しているため、より効率のよい展開処理を組める
- Where can I use this?
    - Playerのビルドデータ（ビルド設定）、Content Directories（C#）、Entitiesのプロジェクト（自動）で使える
    - Addressablesへの対応に取り組んでおり、続報は年明けになる

Direct Storageのスレッドでは、UnityがDirect Storage 1.4へ更新し、コンテンツの圧縮にZstandardを採用したことも[案内しています](https://discussions.unity.com/t/direct-storage-in-unity-where-we-are-and-whats-next/1716802/12)。

### Unity Pipeline 1.2.0 is out

[Unity Pipeline 1.2.0 is out - Unity Editor Product Updates - Unity Discussions](https://discussions.unity.com/t/unity-pipeline-1-2-0-is-out/1744535)

[301号](https://blog.yucchiy.com/project/unity-weekly/301)で1.1.0を取り上げた`com.unity.pipeline`パッケージの、1.2.0のリリースを告知するディスカッションです。

Unity 6000.3.0f1〜6000.3.10f1ではコンパイルできないため、6000.3.11f1以降への更新が必要です。
プロジェクトで`unity pipeline upgrade`を実行すると更新できます。
以下のChangesには、更新時に対応が必要なものを挙げています。

- New
    - `runtime simulate_pointer`が、イベントの届いたオブジェクトを`Hits`で返し、クリックが何にも届かない時は警告するようになった
    - `capture game_view`が、Game viewの大きさを`gameViewWidth`と`gameViewHeight`で返すようになった
    - ビルドせずにBuild Profileを有効にする`build activate_profile`を追加した
    - コマンドが失敗をどう報告するかを説明するドキュメントを追加した
- Changes
    - `Unity.Pipeline.IlInterpreter`と`Unity.Pipeline.ScenePreview`が自動で参照されなくなった。使う場合はAssembly Definitionで参照を追加する
    - `com.unity.test-framework`が依存から外れた。`test run`を使う場合はプロジェクトに追加する
    - コマンドの結果の`instanceId`が、数値でなく10進数の文字列になった
    - Pipeline 0.xの設定を移行しなくなった。0.xのプロジェクトは、先に1.0.xか1.1.xへ更新する
- Fixes
    - 指定した内容の一部しか実行していないコマンドが、何も知らせない問題を修正した
    - `console get`が、後のコンパイルで消えたエラーと警告を返す問題を修正した
    - 式形式のメソッドなどがメソッドリロードの対象から漏れる問題を修正した
    - `options`を指定しない`build run`が、Development BuildやScript Debuggingなどのビルド設定に従わない問題を修正した
    - 実機向けのDevelopment BuildのPlayerが、ランタイムサーバーを起動しないようにした
    - Unity 6000.2と7000.1でコンパイルできない問題を修正した

スレッドの返信では、推奨として表示されるPipelineの版が最新にならないという話題に対し、使っているUnity Editorの版によって変わるようだと[担当者が答えています](https://discussions.unity.com/t/unity-pipeline-1-2-0-is-out/1744535/6)。

### Advanced Text Generator in TextMesh Pro

[Advanced Text Generator in TextMesh Pro - TextMesh Pro - Unity Discussions](https://discussions.unity.com/t/advanced-text-generator-in-textmesh-pro/1744544)

Unity 6.7のTextMesh Proで、[Advanced Text Generator](https://docs.unity3d.com/Packages/com.unity.ugui@7.0/manual/TextMeshPro/AdvancedTextGenerator.html)（ATG）を実験的機能として使えるようになったことを告知するディスカッションです。

ATGはHarfBuzz、ICU、FreeTypeを使ったテキスト処理の仕組みで、Unity 6.3からUnity Editorで、6.5からUI Toolkitのランタイムの既定として使われています。

- What is the Advanced Text Generator?
    - アラビア語やヘブライ語と英語が混ざる文など、右から左へ書くテキストと双方向のテキストを扱える
    - アラビア語、ヒンディー語、タイ語などの複雑な文字の整形に対応する
    - 肌の色の違いや家族の絵文字など、複数の文字を組み合わせたカラー絵文字を表示できる
    - 合字やカーニングに限らず、フォントが持つすべてのOpenType機能を使える
- How to try it
    - 静的フォントアセットには対応しないため、[移行ウィンドウ](https://docs.unity3d.com/Packages/com.unity.ugui@7.0/manual/TextMeshPro/FontAssetsMigration.html)で動的フォントアセットへ変換する
    - TextMesh Proの設定でプロジェクト全体に、またはテキストのコンポーネントごとに[有効にする](https://docs.unity3d.com/Packages/com.unity.ugui@7.0/manual/TextMeshPro/AdvancedTextGeneratorEnable.html)
    - 従来のテキストジェネレーターとの機能の違いは、[機能の一覧](https://docs.unity3d.com/Packages/com.unity.ugui@7.0/manual/TextMeshPro/AdvancedTextGeneratorFeatures.html)で確認できる。機能をそろえる作業はまだ続いている

スレッドの返信では、UniTextやOneTextと同じ基盤の上に作られており、対応する機能は同程度だと[説明しています](https://discussions.unity.com/t/advanced-text-generator-in-textmesh-pro/1744544/4)。
性能の数値はまだ示せず、最初の実験的リリースでは既存の仕組みと同等の機能をそろえることを優先し、性能にはその次に取り組む予定だとしています。

### Surface Cache GI Preview（Unity 7.0での更新）

[Surface Cache GI Preview - Graphics Product Updates - Unity Discussions](https://discussions.unity.com/t/surface-cache-gi-preview/1720494/586)

Surface Cache GIのスレッドで、Unity 7.0で入る改善と今後の方針を案内する投稿です。

Unity 7.0では、アルファカットアウトへの対応、LODのより明示的な制御、「ray tracing culling」の改善が加わるとし、詳細は[Unity 7ベータのグラフィックスの更新](https://discussions.unity.com/t/graphics-updates-with-the-unity-7-beta-preview-release-feedback-request/1743136/2)で確認できます。
スレッドで報告された不具合の修正や、性能に関するリファクタリングなど、品質と性能の改善にも注力しているとしています。
技術的な詳細を知りたい人に向けて、オランダで開かれたGraphics Programming Conferenceでの[講演の録画](https://youtu.be/m15_Quyb4hw)も紹介しています。

### Enhancing 3D Models in Unity 2D Projects with MatCaps

[Enhancing 3D Models in Unity 2D Projects with MatCaps - Technical Articles - Unity Discussions](https://discussions.unity.com/t/enhancing-3d-models-in-unity-2d-projects-with-matcaps/1744577)

2Dプロジェクトに置いた3Dモデルを、MatCapとフレネルで見栄えよく描く方法を解説する技術記事です。

サンプルの[Bunny Blitz](https://assetstore.unity.com/packages/templates/packs/bunny-blitz-2d-3d-sample-project-393078)で使っている手法を、Shader Graphで作り直しながら説明しています。
ビュー空間の法線と視線方向の外積からUVを求め、透視投影の画面端で起きる歪みを抑える手順が中心です。

### Movie Tribute Game Built With Unity Spark: Boyoung's Story

[Movie Tribute Game Built With Unity Spark: Boyoung's Story - Unity Blog](https://unity.com/blog/boyoung-movie-tribute-game-unity-spark)

ゲームを作った経験のないUnityのAPACマーケティング責任者が、祖母と見た映画をもとに、クローズドベータ中のUnity Sparkでレースゲームを作った話を紹介するブログ記事です。

### What Is a Roguelike Game? Roguelike vs Roguelite Explained

[What Is a Roguelike Game? Roguelike vs Roguelite Explained - Unity Blog](https://unity.com/blog/what-is-a-roguelike-game)

ローグライクとローグライトの違いを、倒れた後に進行を持ち越すかどうかを軸に説明し、小規模なチームに向く理由と計画時に決めることをまとめたブログ記事です。

## Articles

### Unity7000の新Low Level Animation APIでAnimatorと性能比較してみた

[Unity7000の新Low Level Animation APIでAnimatorと性能比較してみた - Qiita](https://qiita.com/UnagiHuman/items/8e067f8cd350b1cf870e)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の21日目の記事です。

Unity 7000.0.0b2の[Low Level Animation API](https://docs.unity.com/en-us/engine/7000.0/script-reference/unity/animations)で、AnimationClipを100〜8,000体に再生させ、Animatorと処理時間を比べています。

1つのクリップをループ再生する条件では、BurstとJobで並列化すると、描画ありの数千体規模でアニメーション処理が約3倍速くなり、8,000体のフレーム時間は33.9msから20.2msに縮んだと報告しています。
この時点ではGenericリグだけに対応することや、`ClipSampler`をジョブごとに`Clone()`しないとポーズが壊れることも挙げています。

### 【Unity】壊れにくく、中身が見える。セーブデータ管理プラグイン「Saven」をリリースしました

[【Unity】壊れにくく、中身が見える。セーブデータ管理プラグイン「Saven」をリリースしました - Qiita](https://qiita.com/IShix/items/12eaf93cc9d1090de6b0)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の22日目の記事です。

Unity 6.0以降で使えるセーブデータ管理プラグイン「[Saven](https://github.com/IShix-g/Saven)」を紹介しています。

一時ファイルへ書き終えてから本体と差し替え、保存後に内容を検証し、読み込み時に本体が壊れていればバックアップから復旧すると説明しています。
値の検索と編集ができるEditor専用のSave File Viewerや暗号化も備える一方、クラウドとの通信部分は含まないとしています。

### 【Unity】uGUIのコードをきれいにしたくて、MVVMフレームワークまで作った話【Bindings】

[【Unity】uGUIのコードをきれいにしたくて、MVVMフレームワークまで作った話【Bindings】 - Qiita](https://qiita.com/Butterfly-Dream/items/d22878bdcec2f6d9f347)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の23日目の記事です。

UIの設計パターンを依存関係と制御フローの観点で整理したうえで、uGUI向けのMVVMライブラリ「[Bindings](https://github.com/AndanteTribe/Bindings)」を作った経緯を紹介しています。

Hierarchyビューでの画面構築と`SerializeField`での参照設定は残し、データバインディングに使うViewModelのコードと、Viewの定型的な処理をSource Generatorで生成すると説明しています。
友人には「難しい」と言われた一方、コーディングAIに実装させる時には相性がよかったと振り返っています。

### Unity(C#)にて自分の変更箇所のタイポをコンパイルエラーにする

[Unity(C#)にて自分の変更箇所のタイポをコンパイルエラーにする - Qiita](https://qiita.com/satotin/items/8dd13c5d370b767c4287)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の24日目の記事です。

cSpellとgitの差分を組み合わせ、自分が変更した行のタイポだけを検出する[Editor拡張](https://github.com/st0326s/TypoCheck)を紹介しています。

cSpellはコンパイルの処理に組み込めないため、実際にはコンパイルエラーにせず、UnityのConsoleへ警告を出し、コミット時にファイル単位の検査で止める形にしています。
Unity固有の語を辞書にどう登録するかの方針もまとめています。

### Unity 向けの高速な behavior-tree ライブラリ「kodama-cs」をリリースしました🎉

[Unity 向けの高速な behavior-tree ライブラリ「kodama-cs」をリリースしました🎉 - Qiita](https://qiita.com/kuto110/items/9c5a939d165b9dbd58c8)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)の25日目の記事です。

Unity 6000.0以上で使えるBehavior Treeライブラリ「[kodama-cs](https://github.com/doguto/kodama-cs)」を紹介しています。

ツリーはXMLかGUIのエディターで定義し、定義の誤りは読み込み時とビルド前に検出します。
実行中の経路をスタックに積んで先端から再開する仕組みなどを説明し、著者のベンチマーク（配達ロボットのツリー、IL2CPP、中央値）では、1 tickあたりUnity Behaviorの約17倍速かったとしています。

### UnityのMesh Compressionの落とし穴: Skin Weight端数処理

[UnityのMesh Compressionの落とし穴: Skin Weight端数処理 - Qiita](https://qiita.com/yamahigashi@github/items/a79d65d531dead110e6c)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の1日目の記事です。

[Mesh Compression](https://docs.unity3d.com/ja/current/Manual/configure-mesh-compression.html)がスキンウェイトに与える影響をUnity 6000.7.0f1で測り、有効にするとウェイトの精度が大きく落ちることと、その対策を説明しています。

4インフルエンス以下では、Low、Medium、Highのどれでも5bitに量子化され、100分率で約3.23刻みになると報告しています。
端数が最後のボーンに寄るという処理は著者の推定で、対策として、誤差の偏りを抑えた量子化をDCCツール側で先に済ませ、その状態で確認、調整することを勧めています。
なお、5インフルエンス以上の頂点が1つでも残るメッシュは、位置や法線なども含めて圧縮されなかったとしています。

### はじめてのUnity 〜2,500点の生物標本を収蔵するバーチャル博物館をつくってみた〜

[はじめてのUnity 〜2,500点の生物標本を収蔵するバーチャル博物館をつくってみた〜 - Zenn](https://zenn.dev/sikkim/articles/0ff1fd1dab2c42)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の21日目の記事です。

Unityが初めてのプログラマーが、ChatGPTとCodexを使い、Meta Quest向けのバーチャル博物館「[いきもの回廊](https://github.com/sikkimtemi/IkimonoKairo)」をUnity 6000.6.9f1で作った過程を紹介しています。

公開されている生物標本の3Dモデルを1点あたり33万ポリゴン以下に軽量化し、57GBあった全体の容量を35GBに減らしたと説明しています。
基準まで減らせなかった100点以上の標本は、同梱から外しています。

### 様々な配置パターンをサポートするCustomTilemapについての紹介

[様々な配置パターンをサポートするCustomTilemapについての紹介 - Qiita](https://qiita.com/hotaru_as/items/52db09e9af7533c41d59)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の23日目の記事です。

標準のTilemapにない、三角形の配置と、正八角形と正方形を組み合わせた配置を扱う自作のUPMパッケージ「[CustomTilemap](https://github.com/hotaru-as/CustomTilemap)」を紹介しています。

標準のTilemapと同じ名前のAPIで使えますが、対応しているのは一部です。
タイルごとにSpriteRendererを持つGameObjectを作るため、パフォーマンスの検証は今後の課題としています。

### Unity でカスタマイズ可能なスクリーンセーバーを作る方法を模索してみた

[Unity でカスタマイズ可能なスクリーンセーバーを作る方法を模索してみた - Qiita](https://qiita.com/tkooler_lufar/items/553227a5a2e11ee9bda6)

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity)のシリーズ2の25日目の記事です。

時刻に連動する正葉曲線をシェーダーで描く、WindowsとAndroid向けの[スクリーンセーバー](https://github.com/TkoolerLufar/ShaderArtScreenSaver)の制作記録です。

描く絵を設定画面で切り替えられるように、Windows版でPlayerPrefsを使って設定を渡す方法と、Androidで設定画面を本体と別のプロセスに分けた対処を紹介しています。

### 2D Light & Shadow Shader Graphs in Unity 6.7

[2D Light & Shadow Shader Graphs in Unity 6.7 - Daniel Ilett](https://danielilett.com/2026-12-21-unity6-7-2d-light-graphs/)

Unity 6.7のShader Graphに加わった、2Dライトの色を変えるグラフと、影の形や範囲を変えるグラフの使い方を解説しています。

影のグラフを使うには、URPの設定でGeometry Versionを「Enhanced」に変える必要があります。
影の形は頂点単位で決まるため、ノイズで波打つような形にはできないと説明しています。
[サンプルのプロジェクト](https://github.com/daniel-ilett/2d-light-shaders-6.7)もGitHubで公開しています。

### 【2026年振り返り】Unity / Three.jsのゲーム制作に使えるエフェクト・表現技法139選

[【2026年振り返り】Unity / Three.jsのゲーム制作に使えるエフェクト・表現技法139選 - Qiita](https://qiita.com/unt-mt/items/ce4602610995d5767de0)

UnityとThree.jsを中心に、2026年1月から11月に紹介されたエフェクトと表現技法139項目を、月ごとに短い解説とリンク付きでまとめた資料集です。

パーティクルに限らず、画風、疑似3D、素材生成、アニメーション、照明、物理シミュレーションも対象とし、Godot、Unreal Engine、Blender、WebGPU、CGの研究まで含めています。
冒頭の表では、作りたい表現から技法と作例を探せます。

### 【Unity】 Unity CLIのカスタムコマンドを作成してみた

[【Unity】 Unity CLIのカスタムコマンドを作成してみた - Zenn](https://zenn.dev/axess/articles/bb35cc3c69fa70)

Unity CLI 1.4.0とUnity Pipeline 1.2.0で、C#のメソッドをカスタムコマンドとして実行する方法を、Unity 6000.7.1f1で試しながら紹介しています。

[`CliGroupCommand`属性と`CliCommand`属性](https://docs.unity3d.com/Packages/com.unity.pipeline@1.2/manual/declare-a-command.html)の違い、サブグループ、引数の渡し方を、実行結果とともにまとめています。
Unityプロジェクトがリポジトリのサブディレクトリーにある場合の動作と、ログの表示レベルも確かめています。

### Unite Tokyoで発表された「ECS for All」のDOTS経験者評価

[Unite Tokyoで発表された「ECS for All」のDOTS経験者評価 - Qiita](https://qiita.com/Koutya-EG/items/7b5bbab8ab52bb0c606c)

[GCC Advent Calendar 2026](https://adventar.org/calendars/13164)の1日目の記事です。

Unite Tokyo 2026の講演「ECS For All」の内容を、DOTSを2年前から学んできた著者の視点で整理しています。

従来は、アニメーションやカメラをGameObjectに任せるための座標の受け渡しが必要で、特にカメラの追従ではボトルネックになったと振り返り、GameObjectとの連携が進むことに最も期待していると述べています。

### AIが書いた高速Tweenライブラリから学ぶUnity最適化技術 #3 大量のデータをどう管理するか

[AIが書いた高速Tweenライブラリから学ぶUnity最適化技術 #3 大量のデータをどう管理するか - Qiita](https://qiita.com/seikasan/items/fe04ec94a8191591117b)

[PandD Advent Calendar 2026](https://adventar.org/calendars/13216)の1日目の記事です。

AIが書いたTweenライブラリ「[MyMotion](https://github.com/seikasan/MyMotion)」の実装から最適化技術を学ぶシリーズの第3回です。

第1回は[298号](https://blog.yucchiy.com/project/unity-weekly/298)で取り上げており、今回は大量のTweenを生成、破棄する時のデータ管理を解説しています。
末尾の要素を空いた場所へ移すSwap Back Removal、格納位置の変化を吸収する`Slot`、古いハンドルを見分ける`Version`の仕組みを順に説明しています。

### Unityのプロジェクトに追加されたSourceGenerator用のdllの導入設定を自動化する機能を作りました

[Unityのプロジェクトに追加されたSourceGenerator用のdllの導入設定を自動化する機能を作りました - Qiita](https://qiita.com/_wataame/items/80ae47fb8c952e042f71)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)のシリーズ2の1日目の記事です。

Source GeneratorのDLLをUnityに追加した時の、インポート設定とラベル付けを自動化する[Editor拡張](https://github.com/HWataame/SrcGenDllConfigAutomator_Unity)を紹介しています。

目印のアセットを置いたフォルダー以下のSource Generator用のDLLが対象で、ラベルを付けて個別に除外することもできます。
Unity 2022.3.12f1以上に対応するとしています。

### 2026年12月CocoaPods終了！UnityのSPM移行調査をAIエージェントで効率化しつつ整理した話

[2026年12月CocoaPods終了！UnityのSPM移行調査をAIエージェントで効率化しつつ整理した話 - Qiita](https://qiita.com/kyorokyoro/items/53af0e1841f1c1443646)

[CYBIRD Advent Calendar 2026](https://qiita.com/advent-calendar/2026/cybird)の2日目の記事です。

CocoaPods Trunkの読み取り専用化に向けて、EDM4U、Firebase、Adjust、AppLovin MAXのSwift Package Manager（SPM）対応状況を、AIエージェントに調べさせた結果をまとめています。

広告アダプターなどがCocoaPodsに残ったままFirebaseだけをSPMへ移すと、共通のライブラリが二重にリンクされてビルドが失敗する、というAIの指摘を取り上げています。
CocoaPodsとSPMの両方の定義を持つFirebase Unity SDK 13.17.1を経由する、段階的な移行を勧めています。

### Unityで静的解析を使ってAIのトークン節約

[Unityで静的解析を使ってAIのトークン節約 - Qiita](https://qiita.com/saikoukiroku/items/0d6ed45d3ec8fb3e0c02)

[GCC Advent Calendar 2026](https://adventar.org/calendars/13164)の2日目の記事です。

公式サンプル「Happy Harvest」の50スクリプトでnullチェック漏れを探し、Roslynの解析を使う場合と、Codexがコードを読む場合を比べています。

解析では78件の警告が出て出力は約2,558トークン、Codexが50スクリプトを読む方法では25件を確認し、合計130,922トークンを使ったと報告しています。
静的解析で候補を集め、その周辺をAIに読ませる流れなら、レビューの対象を絞れそうだとしています。

### ゲームエンジンを起動する前に、ゲームのルールをテストする

[ゲームエンジンを起動する前に、ゲームのルールをテストする - Qiita](https://qiita.com/bonkoturyu/items/0a66ef1061e207bdc011)

[開発をちょっと楽にしたTipsを投稿しよう！by DoctorNet Advent Calendar 2026](https://qiita.com/advent-calendar/2026/doctornet)のシリーズ11の3日目の記事です。

ゲームのルールの処理を表示や操作から分け、ゲームエンジンを起動せずにテストする進め方を、個人開発の3つのゲームを例に紹介しています。

UnityのVRChat向けゲームでは、Unityプロジェクトにあるソースを直接参照し、.NET 8とNUnitLiteでテストしています。
見た目や操作感、VRChatでの同期などは、別に実際の環境で確認する必要があるとしています。

### 個人開発のUnityゲームをiOS・Android・Mac・Steam・Nintendo Switch™の5つに出して分かったストアごとの違い

[個人開発のUnityゲームをiOS・Android・Mac・Steam・Nintendo Switch™の5つに出して分かったストアごとの違い - Qiita](https://qiita.com/notfolder/items/226ccc9db517fb54723b)

[AIでゲームを作る Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ai-game)の6日目の記事です。

1つのUnityプロジェクトを5つのストアへ出した時に、それぞれ何に時間がかかったかを、日付と数字を添えてまとめています。

iOSでは審査員が課金の画面にたどり着けず、Google Playでは新しい個人アカウントの条件で12人のテスト参加者を集める必要があり、Steamでは本人確認に時間がかかったと振り返っています。
`-buildTarget`の付け忘れで物が消えたビルドを配信した失敗と、その後に設けた検査も紹介しています。

### ゲーム開発のためのフレームワーク作成のすすめ。

[ゲーム開発のためのフレームワーク作成のすすめ。 - Qiita](https://qiita.com/MachiaWorx/items/c789141f281e926af182)

[K3 Advent Calendar 2026](https://adventar.org/calendars/13087)の6日目の記事です。

2Dの弾やキャラクターを大量に出すゲームのために、Unity上で自作したフレームワークの構成と、作って分かった長所、短所を紹介しています。

種類ごとのManagerクラスでキャラクターをまとめて管理し、`Graphics.DrawMesh`で描画しています。
主要なキャラクターの挙動は組み込みのスクリプト言語MiniScriptで、大量に動く敵弾などはC#で制御しています。
スクリプトはC#のコンパイルを待たずに調整できる一方、不具合の原因がどの層にあるかを特定しにくいとしています。

### カードゲームのエディタ拡張を作った話

[カードゲームのエディタ拡張を作った話 - Qiita](https://qiita.com/MaximumPiplup/private/f6b7a4f1f1a9039c613c)

[GCC Advent Calendar 2026](https://adventar.org/calendars/13164)の9日目の記事です。

自作のカードゲームのカードとデッキを調整しやすくする、Editor拡張の実装を紹介しています。

カードごとのJSONを読み込んでイラスト付きの一覧に並べ、クリックで編集画面を開く仕組みと、デッキの枚数の変更、コストごとの枚数を示すマナカーブの描画を説明しています。
マナカーブを見て、気になったカードをその場で開けることが便利だったと振り返っています。

### iOSアプリをiPhone Duo対応させていく。React Native + Unityのアプリでやったこと

[iOSアプリをiPhone Duo対応させていく。React Native + Unityのアプリでやったこと - Zenn](https://zenn.dev/mogami/articles/iphone-duo-ios-app)

[最上土川ひとり Advent Calendar 2026](https://adventar.org/calendars/13602)の10日目の記事です。

3Dキャラクターの表示にUnityを使うReact Native製のアプリ「[kaiwa](https://apps.apple.com/jp/app/id6747639493)」を、iPhone Duoに対応させた事例を紹介しています。

タブバーをOS標準のUIに任せること、開閉で変わる画面サイズを測り直すこと、縦長のキャラクターイラストの顔が画面の外に出ないように調整することを挙げています。
Unityのビューは親のビューに合わせる作りだったため、サイズ調整の作り直しは不要だったと述べています。

### まるのみぱにっく！で使った変形技術まとめ

[まるのみぱにっく！で使った変形技術まとめ - Qiita](https://qiita.com/BastelColor/items/795cd038cc640e27b786)

[Keio Computer Society Advent Calendar 2026](https://qiita.com/advent-calendar/2026/kcs)の11日目の記事です。

個人開発のゲーム「[まるのみぱにっく！](https://booth.pm/ja/items/9170357)」で試した変形技術を、使いどころとあわせて紹介しています。

Blendshape、頂点シェーダー、ラティス変形、Compute Shader、Cloth、メタボールなどを扱い、最後に手法ごとの処理時間を表にまとめています。
計測の対象や条件が手法ごとに異なるため、値は参考程度としています。

### Claude+Git Worktreeを使った並行開発例

[Claude+Git Worktreeを使った並行開発例 - Qiita](https://qiita.com/kaiboy/items/ca232316f188c7b5b513)

[ENSAPIA Engineering Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ensapia)の11日目の記事です。

git worktreeとMacのAPFS cloneを使い、Unityの複数のタスクをClaude Codeで並行して進める方法を紹介しています。

約100GBのLibraryを3つのworktreeに複製しても、複製したLibraryが追加で使った容量は合わせて約5GBだったと報告しています。
初めて開く時に17〜55分かかることと、Unityを4つ開くと48GBのメモリでは足りないことを、課題に挙げています。

### AR風撮影機能で「カメラ映像が縦伸びするバグ」を見つけたので、Unityでプロトタイプ実装して原因と仕組みを解き明かしてみた

[AR風撮影機能で「カメラ映像が縦伸びするバグ」を見つけたので、Unityでプロトタイプ実装して原因と仕組みを解き明かしてみた - Qiita](https://qiita.com/shiso_c/items/4126d55a94c2bb66bc67)

[CYBIRD Advent Calendar 2026](https://qiita.com/advent-calendar/2026/cybird)の13日目の記事です。

`WebCamTexture`でキャラクターをカメラ映像に重ねる撮影機能を試作し、映像が縦に伸びる原因を調べています。

カメラと画面の縦横比が異なるまま全画面に引き伸ばすことが原因で、4:3の映像を9:20の画面に出すと約1.67倍に伸びると説明しています。
修正では、縦横比を保ったまま画面を覆うように拡大し、はみ出した部分を`RectMask2D`で切り取っています。

### 『葬送のフリーレン』エンディングテーマ絵本風シェーダーの作り方

[『葬送のフリーレン』エンディングテーマ絵本風シェーダーの作り方 - Qiita](https://qiita.com/thymesoftware/items/e42818dc528db111251a)

[Qiita 15周年記念カレンダー Advent Calendar 2026](https://qiita.com/advent-calendar/2026/15th-anniversary)のシリーズ2の13日目の記事です。

アニメのエンディング映像を手本に、色鉛筆で描いた絵本が動くような見た目のキャラクターシェーダーを、Unity 6000.6.5f1とURP 17.6で実装する考え方を解説しています。

引き伸ばしたノイズで線を作り、元の色のべき乗で濃淡の2色を作り、時間を1秒12コマで刻んで線や輪郭を描き直す手順を説明しています。
コードは簡略化したもので、係数やパラメーターの値は載せていないとしています。

### Unity&Android XRでHome Space・Spatial Container・Immersiveを切り替える

[Unity&Android XRでHome Space・Spatial Container・Immersiveを切り替える - 土鍋で雑多煮](https://donabenabe.hatenablog.com/entry/AndroidXRModeChange)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)の13日目の記事です。

XREAL AURA向けのアプリで、平面のウィンドウ、立体のウィンドウ、部屋全体への表示の3つを切り替える実装を、Unity 6000.7.0f1とAndroid XR Extensions for Unity 1.5.0で解説しています。

立体のウィンドウと部屋全体の表示は[`XRSpatialContainerFeature`](https://developer.android.com/develop/xr/unity/reference/class/Google/XR/Extensions/XRSpatialContainerFeature)の`TryRequestBoundsMode`で切り替え、平面のウィンドウへはAndroidのActivityを切り替えて戻ります。
`TryRequestBoundsMode`の戻り値は要求を受け付けたことだけを示すため、切り替えの完了は`TryGetState`で確かめる必要があるとしています。

### Unityで直感的かつ気持ちいいアクションゲームの移動処理を作る（人間らしい加速・可変ジャンプ・コヨーテタイム・先行入力）

[Unityで直感的かつ気持ちいいアクションゲームの移動処理を作る（人間らしい加速・可変ジャンプ・コヨーテタイム・先行入力） - Qiita](https://qiita.com/mentuyu/items/141495fdc1abf5bf5469)

[K3 Advent Calendar 2026](https://adventar.org/calendars/13087)の13日目の記事です。

2Dアクションゲームの移動とジャンプの処理を、Unity 6000.3.17f1、Input System、UniTaskで実装する方法を解説しています。

移動には短距離走の論文の式を使い、走り出しで強く加速し、なめらかに最高速度へ近づく動きを作っています。
停止や方向転換にも同じ式を使うのは論文の範囲外で、自然に見えることを理由にした著者の判断だとしています。

### Unity エンジニアがチラ裏スクリプトこそ C#/.NET で書くべき理由

[Unity エンジニアがチラ裏スクリプトこそ C#/.NET で書くべき理由 - Zenn](https://zenn.dev/matsuataru/articles/csharp_script_for_unity_engineer_adcale_2026)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の15日目の記事です。

開発を補助する小さなスクリプトを、Unityエンジニアが[.NET 10のfile-based app](https://learn.microsoft.com/ja-jp/dotnet/core/sdk/file-based-apps)で書く利点と書き方をまとめています。

チームの全員が読んで直せることや、`UnityEngine`に依存しないUnity側のコードを流用できることを利点に挙げています。
Unityプロジェクトでは`Assets/`の外に置くなどの注意点と、数行で済む処理やデータ分析など、向いていない用途も示しています。

### VRChat向けにコンパイルするOpenCL / ONNX / Tritonコンパイラとランタイムを作っている話

[VRChat向けにコンパイルするOpenCL / ONNX / Tritonコンパイラとランタイムを作っている話 - Zenn](https://zenn.dev/lemolatoon3/articles/udoncl-opencl-and-ml-runtime-plus-compiler)

[Keio Computer Society Advent Calendar 2026](https://qiita.com/advent-calendar/2026/kcs)の17日目の記事です。

VRChatのワールド内でOpenCLのコードやAIモデルを動かすコンパイラとランタイム「[UdonCL](https://github.com/lemolatoon/udoncl)」の仕組みを解説しています。

Cで書いたCPU側のコードをUdonAssemblyへ、GPU側のカーネルをHLSLのフラグメントシェーダーへ変換し、`VRCGraphics.Blit`で計算を実行します。
1フレームに長い処理を入れられないため、GPUの計算を待つ箇所で関数を中断し、完了の通知を受けて再開するコードに変換しています。
デモとして、12億パラメーターのLLMとStable Diffusion 1.5をワールド内で動かしています。

### VR空間の中でARグラスを身に着ける

[VR空間の中でARグラスを身に着ける - Qiita](https://qiita.com/lain_xr/items/a7d0909d6f3a67500112)

[Iwaken Lab. Advent Calendar 2026](https://qiita.com/advent-calendar/2026/iwakenlab)の19日目の記事です。

光学シースルー方式のARグラスを身に着ける体験を、VRChatのワールドで再現した事例です。

Unity 2022.3.22f1、VRChat Worlds SDK 3.10.6、UdonSharpを使い、ステンシルでレンズ越しにだけ蝶を描く仕組みと、Custom Render Textureで蝶の動きを計算する仕組みを解説しています。

### TargetSDK35対応時にBuildConfig重複エラーを解決した話

[TargetSDK35対応時にBuildConfig重複エラーを解決した話 - Qiita](https://qiita.com/R_arai/items/dfb93707b360382b009b)

[CYBIRD Advent Calendar 2026](https://qiita.com/advent-calendar/2026/cybird)の20日目の記事です。

Unity製タイトルのTargetSDK 35対応で、リリースビルドだけで起きたBuildConfigの重複エラーの原因と対処を紹介しています。

Android Gradle Pluginの更新後、namespaceが未定義のライブラリに、アプリと同じnamespaceが割り当てられるようになったことが原因だったようだとしています。
対処として、該当するライブラリの`build.gradle`に重複しないnamespaceを書くよう勧めています。

### URPのForward+をコードで理解する

[URPのForward+をコードで理解する - Zenn](https://zenn.dev/ny111/articles/urp-forward-plus)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の21日目の記事です。

URP 17.7.0のコードを追いながら、[Forward+](https://docs.unity.com/en-us/engine/6000.7/manual/render-pipelines/universal-render-pipeline/introduction/urp-concepts/rendering-paths/forward-rendering-paths)がピクセルごとに処理するライトを絞り込む仕組みを解説しています。

CPUが画面のタイルと奥行きのZ-Binごとにライトのビットマスクを作り、GPUが2つのマスクの論理積からライトの番号を取り出す流れを、図と具体的な値で説明しています。

### AI時代のゲーム開発で、品質を保ちながら開発速度を最大化するためにやっていること

[AI時代のゲーム開発で、品質を保ちながら開発速度を最大化するためにやっていること - Qiita](https://qiita.com/iida_ryota/items/6486008c147fd56ff2b3)

[サムザップ Advent Calendar 2026](https://qiita.com/advent-calendar/2026/sumzap)の22日目の記事です。

AIに並列で実装を任せるなかで、品質の確認を機械的な検査、AI、人間にどう分担させるかをまとめています。

直近の約3か月でマージされた著者のPRは505件、変更は約45万行で、その半分以上がテストコードだったとしています。
asmdefとRoslyn Analyzerによる検査や、AIに[uLoop](https://github.com/hatayama/unity-cli-loop)でUnity Editorを操作させる動作確認などを紹介しています。

### 個人ゲーム開発者のUnity開発環境2026 — AIを自走させるハーネスとツール群

[個人ゲーム開発者のUnity開発環境2026 — AIを自走させるハーネスとツール群 - Zenn](https://zenn.dev/void2610/articles/unity-agent-harness-26y12m22d)

[unity1week Team-Up!! Advent Calendar 2026](https://adventar.org/calendars/13162)の22日目の記事です。

Claude CodeなどのAIエージェントに、実装から動作確認までを任せる個人開発の環境を紹介しています。

指示書や静的解析で規約を守らせる仕組み、エージェントが自分で動作を確かめるツール、作業を並列で配る仕組みを、工程の順に説明しています。
uGUIのフォーカスを管理する「arinn」など、複数のゲームで使い回す自作ライブラリも取り上げています。

### Claude と GPT-6.3 Astra に「ひとこと」でシェーダーを作らせて見比べてみた

[Claude と GPT-6.3 Astra に「ひとこと」でシェーダーを作らせて見比べてみた - Qiita](https://qiita.com/TsuchiyaK/items/b36fee038152ab197e4f)

[花王株式会社 Advent Calendar 2026](https://qiita.com/advent-calendar/2026/kao-corporation)の22日目の記事です。

Claude Code（Opus 5.5）とCodex（GPT-6.3 Astra）に同じ短い指示を渡し、Unity 6のURPでホログラム、トゥーン調、ディゾルブのシェーダーを作らせて比べています。

どちらもエラーなく動き、見た目よりも、元のファイルを残すか書き換えるか、どこまで自分で確認するかという進め方に差が出たと報告しています。
各お題を試したのは1回ずつで、実行するたびに結果が変わる可能性があるとしています。

### unifocl v4：Unity 公式 CLI への経路移行と技術的課題

[unifocl v4：Unity 公式 CLI への経路移行と技術的課題 - Zenn](https://zenn.dev/kiankinakomochi/articles/unifocl-v4-unity-official-cli)

[CyberAgent 27th Fresh Engineer’s Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ca-27th)の22日目の記事です。

ターミナルやAIエージェントからUnity Editorを操作するツール「[unifocl](https://github.com/Kiankinakomochi/unifocl)」で、Editorとの通信を自前のHTTPサーバーからUnity公式CLIへ移した過程を紹介しています。

2026年11月に更新されたUnityの利用規約を受けた変更ですが、v4が規約への準拠を保証するものではないと断っています。
既存の機能を保つための変換層と、移行で見つかった不具合の原因も説明しています。
小さなゲームをAIに作らせる計測では、Editorを開き直す回数が減り、全体の時間の中央値が439秒から303秒に縮まったとしています。
計測は各版3回、batch modeのみのため、数値は傾向として捉えてほしいとしています。

### ELF-MN1を使ってVRMアバターと乾杯できるアプリ「Vanshaku」を作った話

[ELF-MN1を使ってVRMアバターと乾杯できるアプリ「Vanshaku」を作った話 - Qiita](https://qiita.com/fubuky35/items/a269e80d6e52316f1855)

[ELF-MN1なんでも Advent Calendar 2026](https://adventar.org/calendars/13448)の23日目の記事です。

ソニーの空間再現ディスプレイELF-MN1で、VRMアバターと乾杯できるアプリをUnity 6000.0.61f1で作った事例を紹介しています。

本体カメラの深度画像でグラスの接近を判定し、近すぎて深度が取れなくなる時は、直前まで接近を確認できていれば乾杯とみなすと説明しています。

### 【Unity】iPhone Duo のセーフエリアとレイアウト対応について考える

[【Unity】iPhone Duo のセーフエリアとレイアウト対応について考える - Qiita](https://qiita.com/mao_/items/c787cd60ce91e74dfb1f)

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot)の23日目の記事です。

Unity 6000.3.28f1とXcode 27.3で、iPhone Duoの外側と内側のディスプレイでの表示を確かめ、対応の案をまとめています。

外側のディスプレイではカメラのある側の横方向が大きく空き、内側では`UIRequiresFullScreen`がOFFの場合、アプリが許可した向きが適用されないと説明しています。
基本はレイアウトの調整とし、難しい場合の案として、独自のセーフエリアの適用やレターボックスなどを挙げています。

### Claude の描いたゲーム UI は、uGUI のプレハブになれるか

[Claude の描いたゲーム UI は、uGUI のプレハブになれるか - Zenn](https://zenn.dev/kiankinakomochi/articles/artifact-to-ugui-prefab)

[CyberAgent 27th Fresh Engineer’s Advent Calendar 2026](https://qiita.com/advent-calendar/2026/ca-27th)の23日目の記事です。

Claudeが作ったHTMLとCSSのゲームUIを、uGUIのプレハブに変換するジェネレーターの作成過程を紹介しています。

Chromeで要素の位置と見た目を取り出してUnityで組み立て、見本と比べながら、画像の共有、レイアウトグループ、9スライスを適用しています。
半透明の色がsRGBとリニアの混ぜ方の違いでずれる問題は、下の色が決まっている場合に限り、画像の画素を書き換えて合わせています。

### 【Unity】新しいSSAOの手法「CORTAO」を実装してみた

[【Unity】新しいSSAOの手法「CORTAO」を実装してみた - Qiita](https://qiita.com/numachi0622/items/12af929e6f001352bb3a)

[QualiArts Advent Calendar 2026](https://qiita.com/advent-calendar/2026/qualiarts)の24日目の記事です。

深度から拾った点を円形の遮蔽物とみなすスクリーンスペースAOの手法「[CORTAO](https://github.com/theagentd/CORTAO)」を、Unity 6000.7.0b9とURP 17.7.0で実装し、URP標準のSSAO、GTAOと比べています。

TAAと組み合わせ、サンプルの配置を毎フレーム変えると、ざらつきがかなり減ったとしています。
Galaxy S24での計測ではCORTAOによるGPU時間の増加がGTAOより大きく、最適化が済んでいない今回の実装と設定では、モバイルにはGTAOが向いていそうだと述べています。
