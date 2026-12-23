---
title: "Unity 6.6 / 6.7 の Build Analysis と BuildHistory API：ビルド履歴の可視化から CI での差分検知まで"
description: "Unity 6.6 で導入され 6.7 LTS で拡張された Build Analysis ウィンドウと BuildHistory API の仕組みを、6.6 と 6.7 の画面比較、基本 API の使い方、CI を含めた活用例と制約まで実測をもとにまとめます。"
pubDatetime: 2026-12-23T14:46:00+09:00
tags:
  - Unity
---

Unity でビルド時間が延びたりアプリサイズが増えたりしたとき、原因を突き止める手がかりになるのはビルドレポートです。
ただ、これまでの Unity が既定で残すのは直前の 1 回分にあたる `Library/LastBuild.buildreport` だけで、過去のビルドと比べるには CI 側でレポートを自前で保存する仕組みを用意する必要がありました。

Unity 6.6 では、ビルドごとにレポート一式を履歴として残す仕組みと **Build Analysis** ウィンドウ、およびスクリプトから履歴を扱う **BuildHistory API** が追加されました。
続く Unity 6.7 LTS では、アセットがどの参照経路でビルドに含まれたかを辿る「Referenced By」ツリーや、ウィンドウ細部の改善、外部パッケージのレポートを統合する内部の仕組みも加わっています。

この記事では、Unity 6.6 と 6.7 LTS の両方で実測した結果をもとに、生成されるファイルの中身、6.6 と 6.7 のウィンドウの見た目の違い、BuildHistory API の基本的な使い方をまとめ、CI を含めた実用的な活用例にも触れます。
導入にあたって押さえておきたい点は次の 4 つです。

- Player ビルドと Content Directory ビルドのたびに `Library/BuildHistory` へ要約 JSON、構造化ログ、レポート本体が自動で残る（失敗ビルドも含む）
- 6.7 で追加された「Referenced By」ツリーは `ContentLayout.json` を使うため、Player ビルドでは `DetailedBuildReport` を付けても表示されず Content Directory ビルドが前提になる
- BuildHistory API と `IPostprocessBuildWithContext` を組み合わせると、ビルド間のアセット差分抽出や CI のコミット情報の同梱ができる
- `BuildPipeline.BuildAssetBundles` の直接呼び出しは履歴の対象外のため、AssetBundle を使っているプロジェクトでは、Player ビルドのサイズや時間、失敗ログの追跡から使い始めるとよい

確認した環境と範囲は以下の通りです。

- 検証環境: Unity 6000.6.12f1 および Unity 6000.7.0f1（いずれも 2026-12-15 時点の最新リリース、macOS arm64、最小構成の新規プロジェクト）
- 6000.6.12f1 で実測した対象: macOS Standalone の Player ビルド、`BuildPipeline.BuildContentDirectory`、生成ファイル構成、Build Analysis ウィンドウの画面確認
- 6000.7.0f1 で実測した対象: macOS Standalone の Player ビルド（通常、`BuildOptions.DetailedBuildReport`、失敗ビルド）、`BuildPipeline.BuildContentDirectory`、`BuildPipeline.BuildAssetBundles`、外部フォルダへのコピーと `BuildHistoryDirectory` 切り替え、`ApplyRetentionPolicy`、`IPostprocessBuildWithContext` での GUID 参照と上書き防止、Build Analysis ウィンドウの画面確認
- アセンブリ差分確認: 6000.6.12f1 と 6000.7.0f1 の `UnityEditor.BuildAnalysisModule.dll` および `UnityEditor.CoreModule.dll`
- 未確認: Addressables の `Debug Build Layout` 連携に必要な Addressables パッケージの下限バージョン、クラッシュ時の `Pending` 状態、別マシンで作成したレポートの読み込み

## `Library/BuildHistory` の仕組みと生成されるファイル

### 従来の `LastBuild.buildreport` との違い

Unity 6.6 以降では、対象のビルドを実行するたびに `Library/BuildHistory` 配下へ 1 ビルドにつき 1 つのディレクトリが作られます。
ディレクトリ名は `20261215-050157Z-a083831c` のように UTC の日時とビルドセッション GUID の先頭で構成され、成功したビルドだけでなく失敗したビルドも履歴に残ります。

なお、Player ビルドでは後方互換のため `Library/LastBuild.buildreport` へのコピーも引き続き出力されます。
既存のビルドレポート解析ツールや Build Report Inspector を併用していても、そのまま動きます。

### 対象ビルドと対象外

すべてのビルドが `Library/BuildHistory` に記録されるわけではありません。
実測と公式マニュアルから整理した対象と対象外の区分は次の通りです。

| ビルドの種類 | `Library/BuildHistory` への記録 | 補足 |
| --- | --- | --- |
| Player ビルド（`BuildPipeline.BuildPlayer`） | 対象 | 失敗ビルドも記録され、`LastBuild.buildreport` も残る |
| Content Directory ビルド（`BuildPipeline.BuildContentDirectory`） | 対象 | `ContentLayout.json` などのコンテンツ解析用ファイルも出力される |
| AssetBundle ビルド（`BuildPipeline.BuildAssetBundles` の直接呼び出し） | 対象外 | 実行しても `BuildHistory.GetBuildCount()` は増えない |

公式マニュアルの [Build history](https://docs.unity.com/en-us/engine/6000.7/manual/building-and-publishing/build-analyze-builds/build-history) によると、Addressables が Content Directory をビルドする構成では各ビルドのレポートディレクトリが作られます。
また、`Debug Build Layout` を有効にしている場合は Addressables のビルドが Build Analysis ウィンドウに表示され、AssetBundle のビルドでは Addressables のビルドレイアウトレポートを確認できます（必要なパッケージ下限バージョンは未検証です）。
一方、スクリプトから `BuildPipeline.BuildAssetBundles` を直接呼ぶ構成は履歴の対象外です。

### 1 ビルドごとに生成されるファイル

macOS Standalone の Player ビルドを 1 回実行すると、6.6 と 6.7 のいずれでもレポートディレクトリには次の 5 種類のファイルが出力されました（サイズは 6.7 の実測値）。

```text
Library/BuildHistory/20261215-050157Z-a083831c/
├── a083831c1454641f0ba75772147d0dcc.buildreport  (51,528 B)
├── BuildLog.jsonl                                (11,615 B)
├── BuildPlayerTEP.json                          (323,483 B)
├── BuildReportSummary.json                        (1,081 B)
└── ContentSizeSummary.txt                           (756 B)
```

それぞれの役割を順に見ていきます。

**`BuildReportSummary.json`** は、索引や検索に使う約 1 KB の小さな要約 JSON です。
6.7 での出力は次のようなフラットな構造になっています。

```json
{
    "Version": 2,
    "BuildContentOptions": [
        "None"
    ],
    "BuildManifestHash": "00000000000000000000000000000000",
    "BuildName": "BuildHistoryLab",
    "BuildOptions": [
        "None"
    ],
    "BuildProfilePath": "",
    "BuildResult": 1,
    "BuildResultName": "Succeeded",
    "BuildSessionGUID": "a083831c1454641f0ba75772147d0dcc",
    "BuildStartedAt": "2026-12-15T05:01:57.2515550Z",
    "BuildType": 1,
    "BuildTypeName": "Player",
    "ContentSourceBuildSessionGUID": "00000000000000000000000000000000",
    "OutputPath": ".../Builds/Build2/App.app",
    "ProjectGUID": "fd1126057a8ad45c08ee1b646161c363",
    "ProjectName": "BuildHistoryLab",
    "ParentBuildSessionGUID": "00000000000000000000000000000000",
    "Platform": 2,
    "PlatformName": "StandaloneOSX",
    "ProducerPackage": "",
    "Subtarget": 2,
    "SubtargetName": "Player",
    "TotalErrors": 0,
    "TotalSizeBytes": 75193718,
    "TotalTimeMs": 1646,
    "TotalWarnings": 0
}
```

同じ `Version: 2` でも、6.6（`6000.6.12f1`）の `BuildReportSummary.json` には `ProjectGUID`、`ProjectName`、`ParentBuildSessionGUID`、`ProducerPackage` の 4 フィールドがありませんでした。
公式マニュアルの [Build history file reference](https://docs.unity.com/en-us/engine/6000.7/manual/building-and-publishing/build-analyze-builds/build-history-file-reference) にある「ファイル形式や構成はバージョンによって変わり得る」という注意書きの通りです。

**`ContentSizeSummary.txt`** は、Player バイナリ全体ではなくビルドに含まれるコンテンツ（シリアライズ済みファイルとリソースデータ）の統計をまとめた要約テキストです。
`TotalSizeBytes`（75,193,718 B、Player 本体を含む出力全体）とは集計範囲が異なり、アセットや型ごとの内訳をざっと確認するのに便利です。

```text
-------------------------------------------------------------------------------
Build Report - Content Size Statistics
Serialized File count                      3
Resource file count                        2
Object count                              29
Serialized Files                      71.4 kb	   1.8%
Serialized Files Headers               1.8 kb	   0.0%
Resource data (Texture,Audio...)       3.8 mb	  98.2%
Total build size                       3.9 mb

Largest Types:
     3.3 mb	  85.4% Texture2D
   512.2 kb	  12.8% Cubemap
    65.0 kb	   1.6% Shader

Largest Assets:
   682.8 kb	  17.1% Assets/BigTestTexture.png
   577.8 kb	  14.5% Resources/unity_builtin_extra
-------------------------------------------------------------------------------
```

**`BuildLog.jsonl`** は、ビルド手順の開始と終了、所要時間（`durationTicks`）、警告やエラーを 1 行 1 JSON で並べた構造化ログです。
手順の開始（`StepStart`）と終了（`StepEnd`）は `message` に JSON 文字列として入り、コンパイラーの警告などは `log_level` が `Warning` の行として並びます。
次は、別のプロジェクト（URP を使う Unity 6000.6.12f1 の Player ビルド）の `BuildLog.jsonl` から 3 行を抜き出したものです。

```json
{"timestamp":"2026-12-10T19:43:50.347215000Z","thread_id":"8403812224","log_level":"Info","message":"{\"type\":\"StepStart\",\"stepName\":\"Preprocess Player\",\"depth\":1}"}
{"timestamp":"2026-12-10T19:43:50.399510000Z","thread_id":"8403812224","log_level":"Info","message":"{\"type\":\"StepEnd\",\"stepName\":\"Preprocess Player\",\"depth\":1,\"durationTicks\":522930}"}
{"timestamp":"2026-12-10T19:43:52.071783000Z","thread_id":"8403812224","log_level":"Warning","message":"Assets/Scripts/SymbolProbe.cs(33,5): warning UAC0008: UNITY_64 preprocessor directive has been deprecated. Please use either a runtime check (for example, condition based on IntPtr.Size) or replace it with bitness independent code instead."}
```

`durationTicks` の単位は 100 ナノ秒で、`Preprocess Player` の `522930` は約 52 ms です。
開始行と終了行の `timestamp` の差もほぼ同じ値になります。

**`BuildPlayerTEP.json`** は Trace Event Format のプロファイルログで、Chrome Tracing や Perfetto などで開いてタイムラインを確認できます。
**`{guid}.buildreport`** は従来の `BuildReport` 本体で、Unity Editor の API や UnityDataTools から詳細を読み込めます。

なお、Content Directory ビルド（`BuildPipeline.BuildContentDirectory`）では 6.6 の時点で `ContentLayout.json`、`BuildContentTEP.json`、`ScriptsOnlyCache.yaml` が出力され、6.7 ではさらに `circularrefs.json` と `ContentBuildId.txt` が加わりました。

## Build Analysis ウィンドウの見方と 6.6 から 6.7 の見た目の変化

Build Analysis ウィンドウは **Window > Analysis > Build Analysis** から開きます。
Unity 6.7 では公開 API として `UnityEditor.Build.Analysis.BuildAnalysisUtility.OpenWindow(GUID)` も追加され、スクリプトから特定のビルドを選択した状態で開けるようになりました。

### Overview タブの見た目（6.6 と 6.7 の比較）

まず、Unity 6.6（`6000.6.12f1`）で Player ビルドを選んだときの Overview タブです。

![Unity 6.6（6000.6.12f1）の Build Analysis ウィンドウ Overview タブ](05-overview-player-66.png)

次に、Unity 6.7（`6000.7.0f1`）で Player ビルド（`BuildOptions.DetailedBuildReport` 付き、14:25 の履歴）を選んだときの Overview タブです。

![Unity 6.7（6000.7.0f1）の Build Analysis ウィンドウ Overview タブ](01-overview-player.png)

左サイドバーの履歴一覧、上部の `Total Size`・`Build Duration`・`Assets` カード、中央の `Build Steps` 横バーグラフ、下部の `Build Logs` という基本構成は 6.6 と共通ですが、細部には次の違いがあります。

- `Build Details` の項目: 6.6 では Player ビルドにも `Content Options` が並んでいましたが、6.7 では整理され、代わりに親子ビルドの紐づきを示す `Related Builds` が追加されています
- 出力パス横のボタン表記: 6.6 では macOS 環境でも `Show in Explorer` と表示されていましたが、6.7 では `Reveal in Finder` に直っています
- `Build Steps` の工程名: 6.6 では `ProducePlayerScriptAssemblies` のように単語がつながった表記でしたが、6.7 では `Produce Player Script Assemblies` のように空白区切りで読みやすく整形されています

失敗したビルドを選んだときの表示（6.7）は次のようになります。

![失敗ビルド選択時の Build Analysis ウィンドウ Overview タブ](03-failed-build.png)

右上のステータスが赤い `Failure` に変わり、`Cache Reused` は `N/A` になります。
`Build Steps` では例外が発生した `Preprocess Player` にエラー数のバッジが付き、下部の `Build Logs` に `BuildFailedException` のメッセージがそのまま表示されます。

### Assets タブの見た目（6.6 と 6.7、および Player と Content Directory の比較）

6.6 と 6.7 で見た目がいちばん大きく変わるのは、Content Directory ビルドの Assets タブです。
同じ `Assets/TestRoot.asset` から `BuildPipeline.BuildContentDirectory` を実行し、`BigTestTexture.png` を選択した画面を 6.6 と 6.7 で並べます。

まず、Unity 6.6（`6000.6.12f1`）の画面です。

![Unity 6.6（6000.6.12f1）の Content Directory ビルド Assets タブ（Referenced By なし）](06-contentdir-assets-66.png)

次に、Unity 6.7（`6000.7.0f1`）の画面です。

![Unity 6.7（6000.7.0f1）の Content Directory ビルド Assets タブ（Referenced By ツリーあり）](04-contentdir-referenced-by.png)

6.6 の時点でも `Root Asset Table`（`Direct Size`、`Direct Assets`、`Total Size`、`Total Assets`）と `Asset Table` は揃っていますが、右側のインスペクターは `Asset path` で終わっています。
6.7 ではインスペクターの下部に **`Referenced By (2)`** と **`References To (0)`** のタブおよび検索欄が加わり、`BigTestTexture.png` が `BigTestMat.mat` と `TestRoot.asset (loadable)` から参照されている経路をツリーで辿れるようになりました。

一方で、6.7 であっても通常の Player ビルド（`BuildOptions.DetailedBuildReport` 付き、14:25 の履歴）で同じ `BigTestTexture.png` を選ぶと、次の通り参照ツリーは表示されません。

![Unity 6.7 の Player ビルド（DetailedBuildReport 付き）Assets タブ（Referenced By なし）](02-assets-player.png)

`BuildOptions.DetailedBuildReport` を付けた Player ビルドでは、`BuildOptions.None` の通常ビルドと違って `BuildReport.scenesUsingAssets` が埋まり `BuildLog.jsonl` も詳細化（11 KB から 135 KB へ増加）したものの、`ContentLayout.json` は出力されませんでした。
6.6 と 6.7 の `UnityEditor.BuildAnalysisModule.dll` を比較して確認した 6.7 の主な追加点は次の 3 つです。

- 公開 API: `BuildAnalysisUtility.OpenWindow(GUID)`
- レポートディレクトリ内の `ContentLayout.json` を解析して表示する「Referenced By / References To」ツリー（スクリプトには非対応）
- Editor 内部の統合の仕組み: `[ExternalBuildDrawer]` や `BuildHistory.RegisterExternalBuild`（いずれも `internal` であり、サードパーティ向けに公開された拡張ポイントではない）

6.6 の Content Directory ビルドでも `ContentLayout.json` 自体は生成されますが、ウィンドウ側でそれをツリー表示するのは 6.7 からです。
なお、公式ドキュメントの一部で触れられている改善の推奨事項に当たる実装は、6.6 と 6.7 のどちらのアセンブリにも見当たりませんでした。

## BuildHistory API の基本的な使い方

Build Analysis ウィンドウが参照しているデータは、[`UnityEditor.Build.BuildHistory`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityeditor/build/buildhistory) クラスからスクリプトで取得・管理できます。
Player ビルドと Content Directory ビルドごとのレポートディレクトリをスクリプトから扱うためのクラスで、ビルド履歴そのものの仕組みはマニュアルの [Build history](https://docs.unity.com/en-us/engine/6000.7/manual/building-and-publishing/build-analyze-builds/build-history) にまとまっています。
まず、公開 API の全体像を用途ごとに表にまとめました。

| 用途 | 主な API | 役割と補足 |
| --- | --- | --- |
| 履歴の列挙と最新取得 | `GetBuildCount()`、`GetAllBuilds()`、`TryGetLatestBuild(out GUID)` | `GetAllBuilds()` は開始時刻の新しい順にセッション GUID を返す |
| 要約とレポートの読み込み | `GetBuildSummary(GUID)`、`LoadBuildReport(GUID)` | 要約は `BuildReportSummary` 構造体（存在しない GUID で `ArgumentException`）。`LoadBuildReport` は失敗時に `null` |
| パスと個別ファイルの取得 | `TryGetBuildReportDirectory(GUID, out string)`、`TryGetFilePath(GUID, string, out string)`、`LatestBuildReportDirectory` | 履歴ディレクトリや `BuildLog.jsonl`、独自ファイルのパスを引く |
| 検索と親子関係 | `TryGetBuildSummaryForOutputPath`、`TryGetBuildSummaryForManifestHash`、6.7 追加の `TryGetParentBuild` / `GetChildBuilds` | 出力パスやマニフェストハッシュからの逆引き、親子ビルドの追跡（6.7 以降） |
| 設定と保持管理 | `DefaultRootDirectory`、`BuildHistoryDirectory`、`BuildHistoryLimit`、`Refresh()`、`RefreshFull()`、`ApplyRetentionPolicy()`、`DeleteHistory(...)` | 参照先ディレクトリと保持件数（既定 `50`）の変更、手動再読み込みと削除 |
| ウィンドウ表示（6.7 追加） | `UnityEditor.Build.Analysis.BuildAnalysisUtility.OpenWindow(GUID)` | 指定したビルドを選択した状態で Build Analysis ウィンドウを開く |

なお、旧名の `TryGetMetadataPath` と `LatestBuildDirectory` は、確認した `6000.6.12f1` と `6000.7.0f1` の両方で `[Obsolete(..., true)]` が付いており、使うとコンパイルエラーになります。
新規に書くコードでは `TryGetBuildReportDirectory` と `LatestBuildReportDirectory` を使います。

以下は、履歴の一覧取得から要約・レポート本体・個別ファイルパス・設定値の確認、6.7 でのウィンドウ起動までを一通り試す基本サンプルです。

```csharp
using UnityEditor;
using UnityEditor.Build;
using UnityEngine;
#if UNITY_6000_7_OR_NEWER
using UnityEditor.Build.Analysis;
#endif

public static class BuildHistoryBasicSample
{
    [MenuItem("Tools/Build History/Inspect Basic Info")]
    public static void InspectBasicInfo()
    {
        Debug.Log($"Directory={BuildHistory.BuildHistoryDirectory}, " +
                  $"Limit={BuildHistory.BuildHistoryLimit}, " +
                  $"Count={BuildHistory.GetBuildCount()}");

        // 1. すべての履歴を新しい順に一覧表示する
        foreach (var guid in BuildHistory.GetAllBuilds())
        {
            var summary = BuildHistory.GetBuildSummary(guid);
            Debug.Log($"[{summary.BuildStartedAt}] {summary.BuildName} | " +
                      $"{summary.PlatformName}/{summary.BuildTypeName} | " +
                      $"{summary.BuildResultName} | {summary.TotalSizeBytes:N0} B | {summary.TotalTimeMs} ms");
        }

        // 2. 最新のビルドからディレクトリ・ログ・BuildReport 本体を取得する
        if (!BuildHistory.TryGetLatestBuild(out var latestGuid))
        {
            return;
        }

        if (BuildHistory.TryGetBuildReportDirectory(latestGuid, out var reportDir))
        {
            Debug.Log($"Latest Report Dir: {reportDir}");
        }

        if (BuildHistory.TryGetFilePath(latestGuid, "BuildLog.jsonl", out var logPath))
        {
            Debug.Log($"Latest BuildLog: {logPath}");
        }

        var report = BuildHistory.LoadBuildReport(latestGuid);
        if (report != null)
        {
            Debug.Log($"Steps={report.steps.Length}, Files={report.GetFiles().Length}");
        }

#if UNITY_6000_7_OR_NEWER
        // 3. 親子関係（例: Player と Content ビルド）の確認とウィンドウ表示（6.7 以降）
        if (BuildHistory.TryGetParentBuild(latestGuid, out var parentGuid))
        {
            Debug.Log($"Parent Build: {parentGuid}");
        }

        var children = BuildHistory.GetChildBuilds(latestGuid);
        Debug.Log($"Child Builds: {children.Length}");

        BuildAnalysisUtility.OpenWindow(latestGuid);
#endif
    }
}
```

ディレクトリ名を文字列パースする代わりにセッション GUID を起点に各メソッドを呼ぶのが BuildHistory API の基本設計です。
また、`BuildReportSummary` 自体にも `BuildReportSummary.Load(string jsonPath)` が用意されているため、履歴ディレクトリ外の `BuildReportSummary.json` を直接読み込むこともできます。

## 実用的な活用例

ここからは、実測で確認した 4 つの活用例を紹介します。

### 1. 同条件の 2 ビルドを比べてアセット単位のサイズ増加を特定する

一覧を並べるだけでは変化に気付きにくいため、基準ビルドと今回のビルドの差を自動で抽出し、増えたアセットの上位を出すと原因を追いやすくなります。
ただし、単純に最新の 2 件を比べるだけでは、次のような問題が起きます。

- 比較条件の混在: `Platform`、`Subtarget`、`BuildProfilePath`、`BuildOptions`、あるいは集約フォルダ内の `ProjectGUID`（6.7 以降）が異なる履歴同士を比べると誤検知になる。時間比較では Editor のバージョンやランナー、クリーンか増分かの条件もそろえる必要がある
- アセット内訳の欠落: `LoadBuildReport` が `null` の場合や、スクリプトのみビルド等で `packedAssets` が空の場合に空辞書で続行すると、片側の全アセットが追加・削除されたように見えてしまう
- 履歴の削除との競合: 集約や保持ポリシーの実行中に履歴が消えると `GetBuildSummary` が `ArgumentException` を投げる

以下は、これらのチェックを入れたうえで、指定した 2 つのセッション GUID の差分を出す例（`Assets/Editor/BuildDiffReporter.cs`）です。

```csharp
using System;
using System.Collections.Generic;
using System.Linq;
using UnityEditor;
using UnityEditor.Build;
using UnityEditor.Build.Reporting;
using UnityEngine;

public static class BuildDiffReporter
{
    public static void CompareBuilds(GUID prevGuid, GUID currGuid)
    {
        BuildReportSummary prevSummary;
        BuildReportSummary currSummary;
        try
        {
            prevSummary = BuildHistory.GetBuildSummary(prevGuid);
            currSummary = BuildHistory.GetBuildSummary(currGuid);
        }
        catch (ArgumentException ex)
        {
            Debug.LogWarning($"比較対象の履歴を取得できませんでした: {ex.Message}");
            return;
        }

        if (prevSummary.BuildType != currSummary.BuildType
            || prevSummary.BuildResult != BuildResult.Succeeded
            || currSummary.BuildResult != BuildResult.Succeeded
            || prevSummary.Platform != currSummary.Platform
            || prevSummary.Subtarget != currSummary.Subtarget
            || prevSummary.BuildProfilePath != currSummary.BuildProfilePath
            || !prevSummary.BuildOptions.SequenceEqual(currSummary.BuildOptions))
        {
            Debug.LogWarning("ビルド条件が異なるか失敗ビルドが含まれるため、比較を中止しました。");
            return;
        }

#if UNITY_6000_7_OR_NEWER
        if (prevSummary.ProjectGUID != currSummary.ProjectGUID)
        {
            Debug.LogWarning("別プロジェクトの履歴のため、比較を中止しました。");
            return;
        }
#endif

        long sizeDelta = currSummary.TotalSizeBytes - prevSummary.TotalSizeBytes;
        long timeDelta = currSummary.TotalTimeMs - prevSummary.TotalTimeMs;
        Debug.Log($"Prev: {prevGuid} ({prevSummary.TotalSizeBytes:N0} B, {prevSummary.TotalTimeMs} ms)");
        Debug.Log($"Curr: {currGuid} ({currSummary.TotalSizeBytes:N0} B, {currSummary.TotalTimeMs} ms)");
        Debug.Log($"Size Delta: {sizeDelta:+#,##0;-#,##0;0} B ({sizeDelta / 1024.0:+0.0;-0.0;0.0} KiB), " +
                  $"Time Delta: {timeDelta:+#,##0;-#,##0;0} ms");

        var prevReport = BuildHistory.LoadBuildReport(prevGuid);
        var currReport = BuildHistory.LoadBuildReport(currGuid);
        if (prevReport == null || currReport == null)
        {
            Debug.LogWarning("BuildReport を読み込めなかったため、アセット内訳の比較は省略します。");
            return;
        }

        var prevAssets = CollectAssetSizes(prevReport);
        var currAssets = CollectAssetSizes(currReport);
        if (prevAssets.Count == 0 || currAssets.Count == 0)
        {
            Debug.LogWarning("packedAssets の内訳が欠落しているため、アセット差分は省略します。");
            return;
        }

        var topChanges = prevAssets.Keys.Union(currAssets.Keys)
            .Select(path => (
                path,
                prev: prevAssets.GetValueOrDefault(path),
                curr: currAssets.GetValueOrDefault(path)))
            .Select(x => (x.path, x.prev, x.curr, delta: (long)x.curr - (long)x.prev))
            .Where(x => x.delta != 0)
            .OrderByDescending(x => Math.Abs(x.delta))
            .Take(10);

        foreach (var item in topChanges)
        {
            Debug.Log($"  {item.delta:+#,##0;-#,##0;0} B | {item.path} ({item.prev:N0} -> {item.curr:N0})");
        }
    }

    private static Dictionary<string, ulong> CollectAssetSizes(BuildReport report)
    {
        var map = new Dictionary<string, ulong>();
        if (report?.packedAssets == null)
        {
            return map;
        }

        foreach (var packed in report.packedAssets)
        {
            foreach (var info in packed.contents)
            {
                if (string.IsNullOrEmpty(info.sourceAssetPath))
                {
                    continue;
                }

                map[info.sourceAssetPath] = map.GetValueOrDefault(info.sourceAssetPath) + info.packedSize;
            }
        }

        return map;
    }
}
```

最小シーンだけの通常 Player ビルド（`e7a31a63...`）と、1024×1024 のテクスチャとマテリアルを追加した通常 Player ビルド（`a083831c...`）を `CompareBuilds` へ渡した実測結果がこちらです。

```text
Prev: e7a31a635fb6f42528012794a9046f14 (74,434,886 B, 8916 ms)
Curr: a083831c1454641f0ba75772147d0dcc (75,193,718 B, 1646 ms)
Size Delta: +758,832 B (+741.0 KiB), Time Delta: -7,270 ms
  +699,220 B | Assets/BigTestTexture.png (0 -> 699,220)
  +57,876 B | Resources/unity_builtin_extra (533,744 -> 591,620)
  +908 B | Assets/BigTestMat.mat (0 -> 908)
  +407 B | Assets/Scenes/TestScene.unity (1,163 -> 1,570)
```

`TotalSizeBytes` は Player 出力全体が増えたかの判定に、`packedAssets` の差分はコンテンツ側の原因の絞り込みに使います。
今回の実測では、追加したテクスチャ本体（`+699,220 B`、約 `+682.8 KiB`）だけでなく、マテリアル追加に伴って組み込みシェーダーが入った `Resources/unity_builtin_extra` の増加（`+57,876 B`、約 `+56.5 KiB`）まで特定できました。

### 2. `IPostprocessBuildWithContext` で git リビジョンや CI 情報を安全に同梱する

チームで履歴を振り返るときや CI の結果を確認するとき、「このビルドはどのコミットとジョブのものか」を辿れるようにしておくと便利です。
Unity 6.6 以降では、ビルド後のコールバック [`IPostprocessBuildWithContext`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityeditor/build/ipostprocessbuildwithcontext) の中で、そのビルドのレポートディレクトリへ独自ファイルを追加できます。
スクリプトリファレンスによると、Player ビルドだけでなく AssetBundle ビルドでも呼ばれ、ビルドが失敗やキャンセルで終わった場合も実行されます。
コールバック全般の使い方は、マニュアルの [Use build callbacks](https://docs.unity.com/en-us/engine/6000.7/manual/building-and-publishing/build-customize-build-pipeline/build-callbacks) を参照してください。

ここで注意したいのは、**`BuildHistory.LatestBuildReportDirectory` ではなく、`ctx.Report.summary.buildSessionGuid` を `BuildHistory.TryGetBuildReportDirectory` へ渡してパスを取る**点です。
`LatestBuildReportDirectory` は完了時刻が最新の履歴を返すため、履歴対象外の `BuildPipeline.BuildAssetBundles` からコールバックが呼ばれた場合や現在の履歴が `Pending` の場合に、過去の別ビルドのディレクトリへ上書きしてしまう恐れがあります。

実際に `BuildPipeline.BuildPlayer` の直後に `BuildPipeline.BuildAssetBundles` を実行したところ、AssetBundle ビルドでも `IPostprocessBuildWithContext` が呼ばれました。
GUID からディレクトリを引く実装にしておくことで、履歴対象外のビルドでは `TryGetBuildReportDirectory` が `false` を返し、直前の Player ビルドのメタデータを上書きせずにスキップできることを確認しています。

```csharp
using System;
using System.IO;
using UnityEditor.Build;

public class BuildMetadataWriter : IPostprocessBuildWithContext
{
    public int callbackOrder => 0;

    public void OnPostprocessBuild(BuildCallbackContext ctx)
    {
        if (ctx.Report == null)
        {
            return;
        }

        var guid = ctx.Report.summary.buildSessionGuid;
        if (guid.Empty()
            || !BuildHistory.TryGetBuildReportDirectory(guid, out var reportDir)
            || !Directory.Exists(reportDir))
        {
            return;
        }

        var commit = Environment.GetEnvironmentVariable("GIT_COMMIT") ?? "local";
        var runId = Environment.GetEnvironmentVariable("CI_RUN_ID") ?? "0";
        var path = Path.Combine(reportDir, "custom-metadata.json");
        File.WriteAllText(path, $"{{\n  \"gitCommit\": \"{commit}\",\n  \"ciRunId\": \"{runId}\"\n}}\n");
    }
}
```

書き出したファイルは、後から `BuildHistory.TryGetFilePath(guid, "custom-metadata.json", out var path)` で取得できます。
なお、公式マニュアルの [Access the build history through scripts](https://docs.unity.com/en-us/engine/6000.7/manual/building-and-publishing/build-analyze-builds/build-history-scripts) によると、現在のレポートディレクトリへ安全にアクセスできるコールバックは `IPostprocessBuildWithContext` のみです。
`IProcessSceneWithReport`、`AssetPostprocessor.OnProcessScene`、`IPreprocessShaders`、`IPreprocessComputeShaders` から BuildHistory API で現在のレポートディレクトリを探す使い方は避けるよう書かれています。
これらのコールバックは、ビルド履歴にアクセスできないワーカープロセスで実行されることがあるためです。

### 3. PR ジョブで履歴を保管し、Unity を起動せず差分を通知する

CI の PR ジョブに組み込む場合は、次の流れで組むと扱いやすくなります。

1. ジョブの環境変数（`GIT_COMMIT`、`CI_RUN_ID`）を渡して Unity のビルドを実行し、上記の `BuildMetadataWriter` で `custom-metadata.json` を同梱する
2. ビルドの成否にかかわらず、`Library/BuildHistory/<今回ディレクトリ>` 一式を CI アーティファクトとして保管する（失敗ビルドには `ContentSizeSummary.txt` が出ないため、`BuildReportSummary.json` と `BuildLog.jsonl` を確認対象にする）
3. main ブランチ側の基準ビルドの `BuildReportSummary.json` を取得し、Unity を起動せずシェルや Python でサイズ差を比較する

以下は、基準ビルド（`BASE_SUMMARY`）と今回ビルド（`CURR_SUMMARY`）の `BuildReportSummary.json` を比較し、状態チェックと閾値判定を行う最小のシェル例です。

```bash
CURR_RESULT=$(jq -r '.BuildResultName' "$CURR_SUMMARY")
if [ "$CURR_RESULT" != "Succeeded" ]; then
  echo "Build did not succeed (result=$CURR_RESULT); inspect BuildLog.jsonl in artifacts."
  exit 0
fi

if [ ! -f "$BASE_SUMMARY" ]; then
  echo "Base summary missing; skipping size diff."
  exit 0
fi

BASE_BYTES=$(jq -r '.TotalSizeBytes' "$BASE_SUMMARY")
CURR_BYTES=$(jq -r '.TotalSizeBytes' "$CURR_SUMMARY")
DELTA_BYTES=$((CURR_BYTES - BASE_BYTES))
THRESHOLD_BYTES=$((5 * 1024 * 1024)) # 5 MiB

if [ "$DELTA_BYTES" -gt "$THRESHOLD_BYTES" ]; then
  echo "WARNING: Build size increased by ${DELTA_BYTES} B (base=${BASE_BYTES} B, curr=${CURR_BYTES} B)"
fi
```

`Failed` や `Cancelled`、クラッシュ後の `Pending`、基準レポート欠損はいずれもサイズ比較の異常値として混ぜず、別の状態として報告します。
また、前述の通り 6.6 から 6.7 でも `BuildReportSummary.json` のフィールドが増えているため、外部スクリプトが依存する項目は `BuildResultName`、`TotalSizeBytes`、`TotalTimeMs` など最小限にとどめるのが無難です。

### 4. CI で集約した履歴を手元の Build Analysis ウィンドウで調査する

レポートディレクトリには必要なファイルがそろっているため、別のフォルダへコピーした履歴も Build Analysis ウィンドウから開けます。
実際に Player ビルド 2 件のディレクトリをプロジェクト外のフォルダへコピーし、`BuildHistory.BuildHistoryDirectory` を切り替えて `BuildHistory.RefreshFull()` を呼んだところ、`GetAllBuilds()`、`LoadBuildReport()`、`TryGetFilePath(..., "custom-metadata.json")` がすべて動作しました。

ただし、`BuildHistoryDirectory` は**閲覧先と次回ビルドの書き込み先を兼ねます**。
共有の集約フォルダをそのまま指定した状態でビルドしたり保持ポリシーが適用されたりすると、集約先へ書き込んだり古い履歴を削除したりする恐れがあります。
手元で CI の履歴を調査する際は、次の手順で進めるのが安全です。

1. CI アーティファクトの履歴ディレクトリを、手元のローカル作業フォルダへ展開・コピーする（zip 等で圧縮したままでは読めない）
2. **Edit > Project Settings > Build Pipeline** で `Build History Limit` を `0`（自動削除なし）にし、`Build History Path` をローカルのコピー先へ切り替える
3. Build Analysis ウィンドウで原因を確認したら、`Build History Path` と `Build History Limit` を元の設定へ戻す

この設定は `UserSettings/BuildPipelineSettings.asset` へ保存されます。

```yaml
MonoBehaviour:
  m_EditorClassIdentifier: UnityEditor.dll::UnityEditor.Build.BuildPipelineUserSettings
  m_BuildHistoryLimit: 0
  m_BuildHistoryDirectory: /path/to/local-ci-history-copy
```

`UserSettings/` は通常 Git の管理対象外のため、他のチームメンバーの設定を汚さずに手元だけで一時的に切り替えて調査できます。

## 導入と運用で気をつけること

### AssetBundle を使っているプロジェクトでの位置付け

実務のプロジェクトでは、まだ `BuildPipeline.BuildAssetBundles` や AssetBundle ベースの Addressables を使っているケースが多いと思います。
前述の通り、`BuildPipeline.BuildAssetBundles` の直接呼び出しは履歴の対象外であり、Player ビルドでは 6.7 の「Referenced By」ツリーも表示されません（Addressables の `Debug Build Layout` を使う場合は Build Analysis ウィンドウでの表示に対応しますが、必要なパッケージ下限は未検証です）。

そのため、既存プロジェクトでは「Player ビルドのサイズ推移、手順ごとの所要時間、失敗ビルドのログを残して CI から集約する基盤」として導入し、将来 Content Directory へ移行したタイミングでアセット参照経路の解析まで広げるとよいでしょう。

### ディスク容量と `BuildHistoryLimit` の設定

最小プロジェクトの 6 ビルド分で `Library/BuildHistory` のディスク使用量を計測したところ（6.7 実測）、合計は 1.99 MiB でした。
内訳を見ると、容量の大半をプロファイリング用の `BuildPlayerTEP.json` が占めています。

| ビルド | 種別と結果 | ディレクトリ合計 | `TEP.json` のサイズと比率 |
| --- | --- | --- | --- |
| Build 1（初回） | Player / Succeeded | 1,132,057 B | 1,068,008 B（94.3%） |
| Build 2（増分） | Player / Succeeded | 392,473 B | 323,483 B（82.4%） |
| Build 5（Detailed） | Player / Succeeded | 494,839 B | 293,564 B（59.3%） |
| Build 3（失敗） | Player / Failed | 13,115 B | 1,405 B（10.7%） |
| Build 6 | ContentDirectory / Succeeded | 41,359 B | 15,890 B（38.4%） |

`BuildHistory.BuildHistoryLimit` の既定値は 6.6 と 6.7 のいずれでも `50` でした。
中規模から大規模のプロジェクトでは 1 ビルドあたりのレポートや `BuildPlayerTEP.json` も大きくなるため、ローカルの保持件数や CI アーティファクトの保存期間はプロジェクト規模に合わせて調整しておくとよいでしょう。

実際にコピー先のフォルダで `BuildHistory.BuildHistoryLimit = 1` に設定して `BuildHistory.ApplyRetentionPolicy()` を呼んだところ、古い 1 件が即座に削除されました。
なお、履歴フォルダ内に生成される `cache` サブフォルダは派生データのため、容量を空けたいときは削除しても再生成されます。

## まとめ

Unity 6.6 で導入され 6.7 LTS で参照経路の可視化や UI の整理が進んだ Build Analysis ウィンドウと BuildHistory API により、これまで `Library/LastBuild.buildreport` の上書きで消えていたビルド履歴を、失敗ビルドも含めて構造化したまま残せるようになりました。
既存の `LastBuild.buildreport` 運用を壊さずに併用できるため、まずはローカルで Build Analysis ウィンドウを開いて手順ごとの時間やアセットサイズを確認し、次に基本 API を試してから、CI でのメタデータ同梱、サイズ差分監視、履歴ディレクトリの集約へと段階的に広げていくと取り入れやすいでしょう。
