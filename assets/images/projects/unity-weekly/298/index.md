---
type: unity-weekly
title: Unity Weekly 298
description: >-
  2026/11/30週のUnity Weeklyです。Unity 7 Alpha 22の.NET 10とC# 14、Unity CLIのAsset Store対応、GhostObjectsのサンプル更新などを紹介しています。
pubDatetime: 2026-11-30T09:00:00+09:00
tags:
  - Unity Weekly
  - Unity
draft: false
---

## Unity Officials

### CoreCLR, Scripting, and .NET Update, October 2026（Unity 7 Alpha 22）

[CoreCLR, Scripting, and .NET Update, October 2026 - C# & .NET - Unity Discussions](https://discussions.unity.com/t/coreclr-scripting-and-net-update-october-2026/1738338/106)

[291号](https://blog.yucchiy.com/project/unity-weekly/291/)で取り上げたCoreCLRと.NETのスレッドで、Unity 7 Alpha 22の公開を案内する投稿です。
ユーザースクリプトを.NET 10とC# 14でコンパイルできるようになり、対象はWindows、macOS、Linux、Android、iOS、WebGL、Xbox、Apple TVです。
長寿命の`AssemblyLoadContext`も導入され、従来のドメインリロードと比べて反復作業にかかる時間の短縮が見込まれるとしています。

[7000.0.0a22のリリースノート](https://unity.com/releases/editor/alpha/7000.0.0a22)によると、それ以外のプラットフォームは.NET Standard 2.1とC# 9を引き続き使用します。

### Asset Store access is now in the Unity CLI

[Asset Store access is now in the Unity CLI - Unity Editor Product Updates - Unity Discussions](https://discussions.unity.com/t/asset-store-access-is-now-in-the-unity-cli/1742644)

Unity CLIからUnity Asset Storeのアセットを検索し、プロジェクトにインポートできるようになったことを案内するディスカッションです。
[Asset Library CLIのドキュメント](https://docs.unity.com/en-us/asset-store/asset-library/cli)では、ターミナルやコーディングエージェントから`unity assetlibrary`を使う手順を紹介しています。

Unity IDで利用権を確認し、パック全体ではなく必要なアセットだけを取得できます。
初回リリースの対象は購入済みまたは無料のアセットで、有料アセットについては小規模な試験提供を進めているとのことです。

### Prediction in GameObject Netcode - GhostObjects Released

[Prediction in GameObject Netcode - GhostObjects Released - Multiplayer & Networking Product Updates - Unity Discussions](https://discussions.unity.com/t/prediction-in-gameobject-netcode-ghostobjects-released/1741239/11)

[295号](https://blog.yucchiy.com/project/unity-weekly/295/)で取り上げた、GameObjectでクライアント予測を扱うGhostObjectsの告知スレッドで、NetcodeSamplesの更新を案内する投稿です。
[masterブランチのGameObjectSample](https://github.com/Unity-Technologies/EntityComponentSystemSamples/tree/master/NetcodeSamples/Assets/GameObjectSample)はUnity 6000.7.0b10とUnity Netcode 7.2.0を使用しています。
Netcode for Entities 1.x向けのサンプルは、別の[`netcode/1-x-sample`ブランチ](https://github.com/Unity-Technologies/EntityComponentSystemSamples/tree/netcode/1-x-sample/NetcodeSamples)を使うよう案内しています。

### Unity、インディースタジオを支援する「Unity Fellowship」を開始

[Unity、インディースタジオを支援する「Unity Fellowship」を開始 - ユニティ・テクノロジーズ・ジャパン株式会社](https://unity3d.jp/news/unity-fellowship/)

[297号](https://blog.yucchiy.com/project/unity-weekly/297/)で取り上げたUnity Fellowshipの日本語プレスリリースです。
今後12か月以内のローンチを予定するインディーチームを10組選び、株式の取得や返済を求めない5万米ドルの助成金を提供すると説明しています。
選出されたスタジオは2027年3月のGDCで発表される予定です。

## Articles

### 【Unity】Unity 6.5で追加されたLifecycle APIと、従来のAPIとの対応

- [【Unity】Unity 6.5で追加されたLifecycle APIと、従来のAPIとの対応 - LIGHT11](https://light11.hatenadiary.com/entry/2026/11/26/165658)
- [【Unity】Unity 6.5で追加されたAutoStaticsCleanupアトリビュートで、Domain Reloadなしでもstatic変数をリセットする - LIGHT11](https://light11.hatenadiary.com/entry/2026/11/24/134252)
- [【Unity】Unity 6.5で追加されたAutoStaticsCleanupアトリビュートの付け忘れを、Roslynアナライザで見つける - LIGHT11](https://light11.hatenadiary.com/entry/2026/11/27/131357)

Unity 6.5で追加されたLifecycle APIと`[AutoStaticsCleanup]`を取り上げた3本の記事です。
コードのロードやPlayモード切り替えを扱う8つのアトリビュートと従来のAPIとの対応や呼び出し順、Domain Reloadを無効にしたときも`[AutoStaticsCleanup]`で`static`フィールドをリセットする方法、`.globalconfig`でRoslynアナライザを有効にしてアトリビュートの付け忘れを見つける方法を紹介しています。

### UnityでXREAL AURA向けの開発環境をセットアップする

[UnityでXREAL AURA向けの開発環境をセットアップする - Zenn](https://zenn.dev/meson_tech_blog/articles/xreal-aura-unity-setup)

Unity 6.6でXREAL AURA向けの開発環境を最小限の構成で整える手順を紹介しています。
Android XRのBuild ProfileとOpenXRを設定し、空のURPプロジェクトからAPKをインストールして、キューブを表示するまでを説明しています。
Windows 11では、Android XR Engine HubとXR Stream Clientを使うDirect Previewで実機プレビューする設定も解説しています。

### アセットの依存関係と参照元を可視化するUnityエディタ拡張の設計と実装

[アセットの依存関係と参照元を可視化するUnityエディタ拡張の設計と実装 - Sumzap Engineering Blog](https://tech.sumzap.co.jp/entry/unity-asset-dependency-viewer-design-and-implementation)

サムザップが自社のプロジェクト横断で再利用するために整備しているUPMパッケージ群「Spica」のうち、アセットの参照先と参照元を一覧やグラフで調べるエディタ拡張「Spica.DependencyViewer」の実装を紹介しています。
テキストからGUIDを抽出して参照先のインデックスを並列に構築し、参照元を逆引きできるようにする設計や、アセット変更時の増分更新を解説しています。

### AIでテクスチャを圧縮する？ Unity 6.7のNeural Texture Compressionを調べてみた

[AIでテクスチャを圧縮する？ Unity 6.7のNeural Texture Compressionを調べてみた - Qiita](https://qiita.com/matsu_r11/items/f1a971ba2f8ca65cdeb5)

Unity 6.7で実験的に提供されているNeural Texture Compressionについて、サンプル「Atrio」のシェーダーから圧縮データを描画時に復元する仕組みを調べています。
筆者のRTX 2060での比較では、従来のBCnに対して`Texture2D`全体のメモリ使用量が約32%減り、1080pでのGPU時間は約1.5〜2.3 ms増えたと報告しています。

### AIが書いた高速Tweenライブラリから学ぶUnity最適化技術 #1 データ指向設計

[AIが書いた高速Tweenライブラリから学ぶUnity最適化技術 #1 データ指向設計 - Qiita](https://qiita.com/seikasan/items/dd66a1d53d60a2cf679f)

Tweenライブラリ「MyMotion」の内部実装を題材に、更新処理が読むデータを小さく保つ工夫を解説しています。
`float`と`Vector3`より大きい値だけを追加領域に分ける設計や、`bool`の代わりにビットフラグで状態を持つ工夫、計算結果の反映に必要な情報だけを小さな構造体に書き出す設計を紹介しています。

### Unity 6.7でSpriteの「Physics Shape」が「Physics Outline」に改名される

[Unity 6.7でSpriteの「Physics Shape」が「Physics Outline」に改名される - Qiita](https://qiita.com/RyotaMurohoshi/items/7fd0bb3ccc9e1dff44f0)

Unity 6000.7.0b11でSprite Editorの「Custom Physics Shape」が「Custom Physics Outline」に変わることを確認した記事です。
`Sprite.GetPhysicsShape`から`Sprite.GetPhysicsOutline`への変更など、旧APIと新APIの対応をまとめています。
旧APIは非推奨になるものの、引き続き動作し、自動アップグレードにも対応するとしています。
