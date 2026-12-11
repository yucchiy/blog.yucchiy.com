---
title: "Unity 6.6 で DEVELOPMENT_BUILD が非推奨になった話：Managed Code Variant で何が変わるか"
description: Unity 6.6 で追加された Managed Code Variant の仕組みと、非推奨となった DEVELOPMENT_BUILD と UNITY_64 の挙動、書き換え方、実プロジェクトへの影響と対策を実測結果とともにまとめます。
pubDatetime: 2026-12-11T09:00:00+09:00
tags:
  - Unity
  - C#
  - Advent Calendar
---

[Unity Advent Calendar 2026](https://qiita.com/advent-calendar/2026/unity) の11日目の記事です。

Unity 6.6 で、Player ビルドの C# コードに含める診断機能を制御する **Managed Code Variant** が追加され、プリプロセッサシンボルの `DEVELOPMENT_BUILD` と `UNITY_64` が非推奨になりました。
どちらも Unity の実務コードで長く使われてきたシンボルですが、Unity 6.6 では使うだけで Roslyn アナライザーの警告が出るようになり、URP の Rendering Debugger をはじめとする組み込み機能の有効条件も新しいシンボルへ移行しています。

Unity 6.7 LTS のリリースを機に、新しいバージョンへ移行するプロジェクトも増えてくると思いますが、InstanceID から EntityId への移行のような破壊的変更に比べると、この変更は取り上げられる機会が少ない印象です。
一方で、開発用ビルドの作り方や既存の `#if` には影響します。
そこでこの記事では、仕組みと書き換え方、ビルド設定で見直す点を実測結果とともにまとめます。

Unity 6.6 へ上げる際に押さえておきたい点は次の 4 つです。

- Development Build をオンにしただけでは Checked 相当にならず、Rendering Debugger などの診断機能が外れる
- 開発用 Player では Build Profile の上書きかビルドスクリプトで Checked を指定し、配布用は Release のままにする
- `DEVELOPMENT_BUILD` と `UNITY_64` は 6.6 で警告になり、Unity 7.0 での定義停止が予定されている
- 6.6 の実測では iOS と Android で `UNITY_64` が定義されないことを確認した（6.5 以前は未確認）

確認した環境と範囲は以下の通りです。

- 検証環境: Unity 6000.6.12f1（macOS arm64、URP テンプレートの新規プロジェクト）
- macOS Standalone（Mono）: Player ビルド実行、シンボル出力、および Rendering Debugger の画面表示（Development Build オンの Checked と Release）を確認
- iOS・Android（IL2CPP）: `PlayerBuildInterface.CompilePlayerScripts` のコンパイル結果（Release と Checked）、および Android の APK ビルド（ARM64、Release、Development Build オフ）を確認（端末での実行は未実施）
- ソースコード確認: URP 17.6.0 の依存先である SRP Core 17.6.0（`com.unity.render-pipelines.core`）
- 未確認: IDE（Rider や VS Code）上での警告表示、6.5 以前のモバイルビルドにおける `UNITY_64` の挙動

## Managed Code Variant とは何か

### 6.6 で何が変わったか

**Managed Code Variant** は、Player ビルドの C# コードにどの段階まで診断コードを含めるかを選ぶ Player Settings の項目です。
[Upgrade to Unity 6.6](https://docs.unity.com/en-us/engine/6000.6/manual/upgrade-guides/upgrade-guide-unity66)（以降 Upgrade Guide）では、Player 本体（Unity エンジンのランタイム）の構成とは独立して C# コードに出力する診断用シンボルを制御する設定だと説明されています。
**Edit > Project Settings > Player > Other Settings > Optimization** にある「Managed Code Variant」からプラットフォームごとに設定でき、次の 4 段階（以下、バリアント）から選びます。
以下は各バリアント自体の効果です。

- **Release**: 診断用シンボルを追加せず、C# の最適化を有効にする（既定値）
- **Instrumented**: プロファイリングや計測向けのシンボルを定義し、C# コードを最適化してコンパイルする
- **Checked**: Instrumented の内容に加え、安全性チェックやアサーション向けのシンボルを定義し、C# コードを最適化してコンパイルする
- **Debug**: Checked の内容に加え、`DEBUG` を定義し、C# コードの最適化を無効にしてコンパイルする

![Project Settings > Player > Other Settings > Optimization にある Managed Code Variant の設定欄（既定値は Release）](player-settings-managed-code-variant.png)

上位のバリアントほど下位のバリアントの内容をすべて含みます。
コードの最適化を切るのは Debug だけで、Release、Instrumented、Checked の 3 つは最適化を有効にしたままコンパイルされます。

スクリプトから取得や変更を行う API として、[`UnityEditor.ManagedCodeVariant`](https://docs.unity.com/en-us/engine/6000.6/script-reference/unityeditor/managedcodevariant) 列挙型と [`PlayerSettings.GetManagedCodeVariant`](https://docs.unity.com/en-us/engine/6000.6/script-reference/unityeditor/playersettings/getmanagedcodevariant)、[`PlayerSettings.SetManagedCodeVariant(NamedBuildTarget, ManagedCodeVariant)`](https://docs.unity.com/en-us/engine/6000.6/script-reference/unityeditor/playersettings/setmanagedcodevariant) が追加されました。
また、Build Profile ごとに Player Settings を上書きしてバリアントを設定することもできます（詳細は後述）。

### なぜ変更されたか

これまでの Unity では、ビルド設定の **Development Build** チェックボックスが、Player 本体の構成と、C# スクリプトのコンパイル時の診断シンボル（`DEVELOPMENT_BUILD` や `UNITY_ASSERTIONS` など）の両方をまとめて切り替えていました。

Unity 6.6 ではこの 2 つが分離されました。
具体的には、Player 本体は Development Build オフのまま C# の安全性チェックだけを有効にする Checked ビルドや、プロファイリング計測だけを有効にする Instrumented ビルドを組み立てられるようになります。
左が Unity 6.5 まで、右が Unity 6.6 からの構成です。
点線は、移行措置として Development Build 側でも定義される一部のシンボルを示します。

![Unity 6.5 まで（左）と Unity 6.6 から（右）の Development Build と Managed Code Variant の構成比較図](mcv-split-diagram.png)

実際に macOS（Mono）で URP テンプレートの新規プロジェクトをビルドして出力サイズを比較すると、Player 本体と C# のアセンブリでサイズの増え方が大きく異なることが分かります。

| ビルド構成 | 合計サイズ（byte） | Assembly-CSharp.dll（byte） |
| --- | --- | --- |
| Release、Development Build オフ | 77,745,656 | 5,120 |
| Release、Development Build オン | 172,231,417 | 5,632 |
| Instrumented、Development Build オフ | 77,776,536 | 5,632 |
| Checked、Development Build オフ | 78,628,164 | 5,632 |
| Debug、Development Build オフ | 79,018,980 | 5,632 |

Development Build のオンとオフの差は約 94 MB あり、そのほとんどは開発用の Player 本体による差です。
一方、Development Build をオフのまま Release から Checked に切り替えた場合の増加は約 0.9 MB、Debug でも約 1.3 MB でした（内訳は未確認ですが、後述する SRP のデバッグ用リソースが含まれる可能性があります）。

また、`UNITY_64` が非推奨になった理由は、スクリプトをコンパイルする時点では実行環境のビット数が確定しないためです。
たとえば Android のように ARMv7（32 bit）と ARM64（64 bit）の両方へ同じ C# アセンブリを使う構成では、コンパイル時のプリプロセッサシンボルでビット数を分岐できません。

### 既存設定との関係

Development Build のチェックボックス自体と、実行時に開発用 Player かを判定する `Debug.isDebugBuild` は廃止されていません。
Unity 公式は [Discussions の告知スレッド](https://discussions.unity.com/t/unity-64-and-development-build-deprecation-and-managed-code-variants/1721546)で、これらは変わらないと案内しています。

変わったのは、Development Build が C# のコンパイルに与える影響です。
6.6 より前では Development Build をオンにすると Checked 相当のビルドになっていましたが、6.6 では Managed Code Variant の既定値が Release であり、Development Build をオンにしただけでは Checked 相当にはなりません。
安全性のチェックを含めたい場合は、明示的に Managed Code Variant を Checked に設定する必要があります。

ただし、Development Build で **Script Debugging** チェックボックス（`BuildOptions.AllowDebugging`）をオンにした場合は、C# の診断シンボルとコンパイラの最適化設定（`/optimize-`）が Managed Code Variant を Debug に設定した場合と同等になります。
一方で Script Debugging をオンにすると `boot.config` に `player-connection-debug=1` が付く点が異なり、Debug バリアント単体（Development Build オン、Script Debugging オフ）では `0` のままです。

Burst の安全性チェックを Debug や Checked で有効にする変更は、[7000.0.0a12 のリリースノート](https://unity.com/releases/editor/alpha/7000.0.0a12)（Unity 7.0 alpha）に記載されている変更です。
6000.6.12f1 の macOS Player（Mono、Burst 2.0.0、Collections 6.6.0）で Burst のジョブから `NativeArray` の範囲外を読む処理を試したところ、Editor ではエラーが出る一方、Release、Checked、Debug（いずれも Development Build オフ）と Release（Development Build オン）の 4 構成ではいずれも範囲外アクセスのエラーは記録されませんでした。
ほかのプラットフォームや IL2CPP での挙動は未確認です。

### 非推奨と削除のスケジュール

`DEVELOPMENT_BUILD` と `UNITY_64` は Unity 6.6（[6000.6.0a6](https://unity.com/releases/editor/alpha/6000.6.0a6)）で非推奨となり、使用時に警告（`UAC0008` と `UAC0009`）が出るようになりました。
2026 年 12 月 9 日の [Unity 6.7 LTS 公開告知](https://unity.com/blog/unity-6.7-lts-is-now-available)では、6.7 LTS が Unity 6 シリーズの完結と位置づけられ、次は 2027 年初頭の Unity 7 が案内されています（2026 年 12 月時点で 6000.8 の公開版は確認できません）。
また、[Unity 7.0 の破壊的変更予告（Discussions 1740094）](https://discussions.unity.com/t/planned-breaking-changes-in-unity-7-0/1740094)でも、両シンボルの定義を 7.0 で停止し、使用箇所はコンパイラ警告で知らせると明記しています。
これらを踏まえると、現時点では Unity 7.0 への移行を目安に準備しておくのが妥当です。

なお、6.6 当初の案内である Upgrade Guide には「Unity 6.8 で完全に削除され、使用するとコンパイルエラーになる」と書かれており、この記述は 6.7 版と 7.0 版のマニュアルにも残っています。

資料ごとの記載と確認できた内容は次のとおりです。

| 資料 | 記載内容 |
| --- | --- |
| [Discussions 1721546](https://discussions.unity.com/t/unity-64-and-development-build-deprecation-and-managed-code-variants/1721546)（2026-05-30 告知、2026-06-16 返信） | 5 月の告知で 6.8 での定義停止を予告しつつ、エラー化はフィードバック次第で警告にとどめる可能性を留保。6 月 16 日の返信でも、定義停止後は警告にとどめる方向へ傾いていると言及。 |
| [Discussions 1740094](https://discussions.unity.com/t/planned-breaking-changes-in-unity-7-0/1740094)（2026-10-22） | Unity 7.0 の破壊的変更予告で、両シンボルの定義を 7.0 で停止し、使用箇所はコンパイラ警告で知らせると明記。 |
| [7000.0.0a9](https://unity.com/releases/editor/alpha/7000.0.0a9)（2026-10-13、a8 からの変更欄）／[7000.0.0a10](https://unity.com/releases/editor/alpha/7000.0.0a10)（2026-10-15、累積欄に再掲） | 全プラットフォームで両シンボルの定義を停止し、`BuildOptions.ForceEnableAssertions` などの関連 API を「削除」と記載。シンボル使用時の警告についての記載はない。 |
| 7000.0.0a23 同梱 Roslyn アナライザー（実測） | 両シンボルを定義しない最小の C# ソースを既定の重大度でコンパイルしたところ、`UAC0008` と `UAC0009` は警告として出力された（6.7 LTS や 7.0 正式版の実測ではない）。 |
| [7000.0.0a23 ソースコード（UnityCsReference）](https://github.com/Unity-Technologies/UnityCsReference/blob/8e8c216c04ca7eea8b7433e800926be39317fd4d/Editor/Mono/BuildPipeline/Settings/BuildOptions.bindings.cs#L168) | `BuildOptions.ForceEnableAssertions` がメンバーとして残っており、`[Obsolete(..., true)]` により使うとコンパイルエラーになる（6000.7.0f1 のソースでは `[Obsolete]` の警告）。 |

両シンボルは廃止される前提で、定義の停止は Unity 7.0 で予定されています。
使用箇所がコンパイルエラーになる時期は、現時点では断定できません。
警告のままでも定義が止まれば `#if` の分岐は変わるため、6.6 か 6.7 のうちに置き換えておくのがよさそうです。

## コードで見るシンボル定義と書き換え方

### 4 バリアントと Development Build の実測結果

公式ドキュメントの間でも、Development Build 時の移行措置として残るシンボルや `DEBUG` の扱いについて記述の食い違いがあります。
たとえば 6.6 の公式マニュアルでは Development Build で `UNITY_ASSERTIONS` と `UNITY_INCLUDE_INSTRUMENTATION` が定義されると書かれていますが、Upgrade Guide では `UNITY_ASSERTIONS` と `ENABLE_PROFILER` が挙げられています（なお、公式マニュアルの表はバリアント自体が追加するシンボルを示しています）。

そこで、Unity 6000.6.12f1（macOS arm64、Mono）で `#if` と `[Conditional]` を使って各シンボルの定義有無を出力する Player をビルドし、4 バリアントと Development Build のオンとオフの全 8 通りを実測しました。
以下は、確認用クラスの中に置いた判定メソッドの抜粋です。

```csharp
using System.Collections.Generic;

public static List<string> DefinedSymbols()
{
    var symbols = new List<string>();
#if DEBUG
    symbols.Add("DEBUG");
#endif
#if UNITY_ASSERTIONS
    symbols.Add("UNITY_ASSERTIONS");
#endif
#if UNITY_ENABLE_CHECKS
    symbols.Add("UNITY_ENABLE_CHECKS");
#endif
#if UNITY_INCLUDE_INSTRUMENTATION
    symbols.Add("UNITY_INCLUDE_INSTRUMENTATION");
#endif
#if ENABLE_PROFILER
    symbols.Add("ENABLE_PROFILER");
#endif
#if DEVELOPMENT_BUILD
    symbols.Add("DEVELOPMENT_BUILD");
#endif
#if UNITY_64
    symbols.Add("UNITY_64");
#endif
    return symbols;
}
```

macOS Standalone（Mono）での実測結果は次の通りです。
○は定義されたこと、－は定義されなかったことを示します。

| バリアント | Development Build | `DEBUG` | `UNITY_ASSERTIONS` | `UNITY_ENABLE_CHECKS` | `UNITY_INCLUDE_INSTRUMENTATION` | `ENABLE_PROFILER` | `DEVELOPMENT_BUILD` | `UNITY_64` | `Debug.isDebugBuild` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Release | オフ | － | － | － | － | － | － | ○ | false |
| Release | オン | ○ | ○ | － | － | ○ | ○ | ○ | true |
| Instrumented | オフ | － | － | － | ○ | ○ | － | ○ | false |
| Instrumented | オン | ○ | ○ | － | ○ | ○ | ○ | ○ | true |
| Checked | オフ | － | ○ | ○ | ○ | ○ | － | ○ | false |
| Checked | オン | ○ | ○ | ○ | ○ | ○ | ○ | ○ | true |
| Debug | オフ | ○ | ○ | ○ | ○ | ○ | － | ○ | false |
| Debug | オン | ○ | ○ | ○ | ○ | ○ | ○ | ○ | true |

この表から読み取れる挙動は次のとおりです。

1. 既定の Release で Development Build をオンにしても、`UNITY_ENABLE_CHECKS` と `UNITY_INCLUDE_INSTRUMENTATION` は定義されない。`DEVELOPMENT_BUILD`、`DEBUG`、`UNITY_ASSERTIONS`、`ENABLE_PROFILER` は移行措置として定義される。
2. Development Build オンの行は、同じバリアントのオフの行に `DEBUG`、`UNITY_ASSERTIONS`、`ENABLE_PROFILER`、`DEVELOPMENT_BUILD` を加えたものになる
3. `DEBUG` は Debug バリアントで Development Build がオフの場合にも定義され、Release バリアントで Development Build がオンの場合はコンパイラ最適化（`/optimize+`）と共存する（`DEBUG` の定義は最適化無効を意味しない）
4. この macOS Player の組み合わせでは、`Debug.isDebugBuild` は Development Build のオンとオフだけで決まり、Debug バリアントであっても Development Build がオフなら `false` を返した
5. `[Conditional("DEVELOPMENT_BUILD")]` や `[Conditional("UNITY_INCLUDE_INSTRUMENTATION")]` の付いたメソッド呼び出しの有無は、対応するシンボルの列と一致した
6. Release バリアントで Development Build と Script Debugging をオンにした場合は、`DEBUG`、`UNITY_ASSERTIONS`、`UNITY_ENABLE_CHECKS`、`UNITY_INCLUDE_INSTRUMENTATION`、`ENABLE_PROFILER` のすべてが定義され、C# の診断シンボルとコンパイラ最適化設定（`/optimize-`）が Debug バリアント相当になった

Editor 上で同じ確認を実行すると、`DEBUG`、`UNITY_ASSERTIONS`、`UNITY_ENABLE_CHECKS`、`UNITY_INCLUDE_INSTRUMENTATION`、`ENABLE_PROFILER`、`UNITY_64` が定義され、`DEVELOPMENT_BUILD` は定義されませんでした。
実行時の値は `Debug.isDebugBuild` が `true`、`IntPtr.Size` が 8 です。

また、iOS と Android（IL2CPP）についても、`PlayerBuildInterface.CompilePlayerScripts` でコンパイルした `Assembly-CSharp.dll` とコンパイラ引数（`Assembly-CSharp.rsp`）を確認しました。
確認した Release と Checked の組み合わせでは、定義される診断シンボルは macOS と同じでしたが、`UNITY_64` だけは挙動が異なります。
なお、掲載した全行で共通して `ENABLE_IL2CPP` が定義されていました。

| ターゲット | バリアント | Development Build | 定義された診断・互換シンボル | `UNITY_64` |
| --- | --- | --- | --- | --- |
| iOS | Release | オフ | － | － |
| iOS | Release | オン | `DEBUG`、`UNITY_ASSERTIONS`、`ENABLE_PROFILER`、`DEVELOPMENT_BUILD` | － |
| iOS | Checked | オフ | `UNITY_ASSERTIONS`、`UNITY_ENABLE_CHECKS`、`UNITY_INCLUDE_INSTRUMENTATION`、`ENABLE_PROFILER` | － |
| Android | Release | オフ | － | － |
| Android | Release | オン | `DEBUG`、`UNITY_ASSERTIONS`、`ENABLE_PROFILER`、`DEVELOPMENT_BUILD` | － |
| Android | Checked | オフ | `UNITY_ASSERTIONS`、`UNITY_ENABLE_CHECKS`、`UNITY_INCLUDE_INSTRUMENTATION`、`ENABLE_PROFILER` | － |

確認した iOS と Android の構成ではいずれも `UNITY_64` が定義されず、Android でターゲットアーキテクチャを ARM64 のみにしても定義されませんでした。
Android の ARM64、Release、Development Build オフの条件で APK を実ビルドした結果でも同じです（実機端末での実行確認は未実施）。

### 警告 UAC0008 と UAC0009 の挙動

Unity 6.6 で `#if` や `[Conditional(...)]` に非推奨シンボルを使うと、Roslyn アナライザーが次の警告を出します。

- `UAC0008`: `UNITY_64` を使った場合
- `UAC0009`: `DEVELOPMENT_BUILD` を使った場合

検証用プロジェクトの `Assets/Examples/DeprecatedSymbolsExample.cs` に次のコードを用意しました。

```csharp
using System.Diagnostics;

namespace ManagedCodeVariantSample.Examples
{
    public static class DeprecatedSymbolsExample
    {
        public static string Describe()
        {
#if DEVELOPMENT_BUILD
            return "development build";
#elif UNITY_64
            return "64 bit";
#else
            return "other";
#endif
        }

        [Conditional("DEVELOPMENT_BUILD")]
        public static void LogForDevelopment(string message)
        {
            UnityEngine.Debug.Log(message);
        }
    }
}
```

Unity 6000.6.12f1 でこのコードをコンパイルすると、Console とコンパイル結果に次の警告が出ました（18 行目の `[Conditional("DEVELOPMENT_BUILD")]` にも `UAC0009` が出ます）。

```text
Assets/Examples/DeprecatedSymbolsExample.cs(9,5): warning UAC0009: DEVELOPMENT_BUILD preprocessor directive has been deprecated. Please use one of the managed code variant directives (such as DEBUG, UNITY_ENABLE_CHECKS or UNITY_INCLUDE_INSTRUMENTATION) if different code paths are desired for different managed code variants. Checking for development build is possible at runtime using Debug.isDebugBuild. See the Conditional Compilation manual page for more details.

Assets/Examples/DeprecatedSymbolsExample.cs(11,7): warning UAC0008: UNITY_64 preprocessor directive has been deprecated. Please use either a runtime check (for example, condition based on IntPtr.Size) or replace it with bitness independent code instead.

Assets/Examples/DeprecatedSymbolsExample.cs(18,22): warning UAC0009: ...（文面は 9 行目と同じ）
```

Console には 9 行目と 18 行目の `UAC0009`、11 行目の `UAC0008` が並んで表示されます。

![DeprecatedSymbolsExample.cs をコンパイルしたときに Console に表示された UAC0009 と UAC0008 の警告](console-uac-warnings.png)

警告の抑止とエラー化について、6000.6.12f1 で試した結果をまとめます。

| 設定方法 | 6000.6.12f1 での結果 |
| --- | --- |
| `#pragma warning disable UAC0009` で囲む | 指定した範囲の `UAC0009` だけ抑止できた（`UAC0008` は残る） |
| `Assets/csc.rsp` に `-warnaserror+` を書く | `UAC0008` と `UAC0009` がコンパイルエラーになった |
| `Assets/csc.rsp` に `-nowarn:UAC0008,UAC0009` を書く | `-warnaserror+` と併用しても警告とエラーの両方が 0 件になった |

Discussions 上には「`#pragma warning disable UAC0009` で抑止できない」という 2026 年 6 月時点のユーザー報告がありましたが（報告時のバージョンは未確認）、6000.6.12f1 の検証では `#pragma` で抑止できました。

### 公式が勧める書き換え方

Unity 7.0 で `DEVELOPMENT_BUILD` の定義が止まると、コンパイルエラーにならなくても `#if DEVELOPMENT_BUILD` で囲んだデバッグ機能やログが開発用 Player から静かに外れます。
逆に `#if !DEVELOPMENT_BUILD` を使って開発用 Player でスキップしていた処理（リリース向けの接続先切り替えや、FishNet 4.7.5 の [`BandwidthDisplay.cs`](https://github.com/FirstGearGames/FishNet/blob/feab0ac48b503dda6db6b9bdebf5161f46850825/Assets/FishNet/Runtime/Generated/Component/Utility/BandwidthDisplay.cs#L191-L197) にある統計表示の制限など）は、開発用 Player でも分岐が通るようになります。
6.6 のうちに用途に応じた書き換えへ移しておくのが安全です。

Upgrade Guide では、用途ごとに次の書き換え先が案内されています。

| これまでの用途 | 書き換え先 |
| --- | --- |
| 安全性チェック、入力検証、アサーション | `#if UNITY_ENABLE_CHECKS` |
| プロファイラー計測、デバッグ用の名前付け、診断ログ | `#if UNITY_INCLUDE_INSTRUMENTATION` または `[Conditional("UNITY_INCLUDE_INSTRUMENTATION")]` |
| 開発用 Player かどうかの実行時判定 | `Debug.isDebugBuild` |
| 32 bit と 64 bit の切り替え（`UNITY_64`） | 実行時の `IntPtr.Size` による判定、またはビット数に依存しない実装 |

`UNITY_ENABLE_CHECKS` と `UNITY_INCLUDE_INSTRUMENTATION` はどちらも検証環境の Editor では定義されていたため、従来の `#if UNITY_EDITOR || DEVELOPMENT_BUILD` のうち `UNITY_EDITOR ||` は多くの場合で外せます（外す前に手元の環境で定義されているか確かめてください）。
書き換え前の例です。

```csharp
#if UNITY_EDITOR || DEVELOPMENT_BUILD
void ValidateState()
{
    // 状態の整合性チェック
}
#endif
```

書き換え後の例です（Checked / Debug バリアントと Editor で有効）。

```csharp
#if UNITY_ENABLE_CHECKS
void ValidateState()
{
    // 状態の整合性チェック
}
#endif
```

プロファイラー向けの計測や診断ログには `[Conditional("UNITY_INCLUDE_INSTRUMENTATION")]` を使うと、呼び出し側に `#if` を散らさずに済みます。

```csharp
using System.Diagnostics;

[Conditional("UNITY_INCLUDE_INSTRUMENTATION")]
static void LogDiagnostic(string message)
{
    UnityEngine.Debug.Log(message);
}
```

Development Build オフの Player でも Managed Code Variant を Checked にできるため（QA 向けの検証ビルドなど）、自前のデバッグ機能は目的に応じて使い分けます。
安全性チェックや描画デバッグのように Checked ビルドにも残してよいものは、`#if UNITY_ENABLE_CHECKS` を使います。
開発用 Player かどうかを実行時に判定したい場合は、`Debug.isDebugBuild` を使います（Editor では常に `true` のため、Player のみに限定する場合は `#if !UNITY_EDITOR` などの条件と併用します）。
ただし、通常の `if` による実行時判定ではコードや文字列が Player の配布物に残ります。
チートメニューのように配布物からコード自体を除外したい機能は、開発用の Build Profile などでだけ定義する独自シンボルを用意し、`#if` で囲んでおくのが安全そうです。

`UNITY_64` の置き換え例は Upgrade Guide で次のように示されています。

書き換え前の例です。

```csharp
// メソッド本体の抜粋（HashWithoutUnalignedLoads などの実装は省略）
#if !UNITY_64 && UNITY_ANDROID
    return HashWithoutUnalignedLoads(buffer, length);
#else
    return HashWithUnalignedLoads(buffer, length);
#endif
```

書き換え後の例です。

```csharp
using System;

// メソッド本体の抜粋（HashWithoutUnalignedLoads などの実装は省略）
#if UNITY_ANDROID
    if (IntPtr.Size == 4)
        return HashWithoutUnalignedLoads(buffer, length);
#endif
    return HashWithUnalignedLoads(buffer, length);
```

Unity 6.6 より前のバージョンも同時にサポートするパッケージや共有コードでは、`UNITY_6000_6_OR_NEWER` で分岐します。

```csharp
using System.Diagnostics;

#if UNITY_6000_6_OR_NEWER
[Conditional("UNITY_INCLUDE_INSTRUMENTATION")]
#else
[Conditional("DEVELOPMENT_BUILD")]
#endif
static void LogDiagnostic(string message)
{
    UnityEngine.Debug.Log(message);
}
```

実行時の分岐であれば、6.6 未満では `Debug.isDebugBuild` を使う書き方も Upgrade Guide で案内されています。

## Development Build だけでは有効にならない機能

Unity 6.6 では Managed Code Variant の既定値が Release のため、Script Debugging をオフのまま Development Build をオンにしただけでは Checked 相当になりません。
SRP Core 17.6.0（URP 17.6.0 の依存先）のソースを確認したところ、Rendering Debugger の標準の入力登録（`DebugManager` の `RegisterDebugInputs`）と起動時の有効化処理（`DebugUpdater.RuntimeInit` の `EnableRuntime`）が `#if UNITY_ENABLE_CHECKS` で囲まれており、UI Toolkit 版の UI も `ENABLE_UIELEMENTS_MODULE && UNITY_ENABLE_CHECKS` の条件に従います。
URP 関連 3 パッケージ（Core、Universal、Universal Config）の C# ソースに `DEVELOPMENT_BUILD` は残っておらず、実測のコンパイル引数でも既定の Release で Development Build をオンにしたビルドには `UNITY_ENABLE_CHECKS` が渡りませんでした。

実際に 6000.6.12f1 の macOS Player（Mono、Development Build オン）で Checked と Release の 2 構成をビルドし、起動後に `DebugManager.instance.displayRuntimeUI = true` を設定して画面を確認しました。
Checked では Rendering Debugger のランタイム UI が開いたのに対し、Release ではビルド時の Console に `"Stripping Runtime Debug Shader Variants, you won't be able to use some features of Rendering Debugger in the Player Build."` という通知が出ており、起動後は UI が開かず Development Console に次の例外が表示されました。

```text
NotSupportedException: Rendering Debugger Runtime UI requires the UIElements module.
```

この例外は `DebugManager.UIState.cs` で `ENABLE_RENDERING_DEBUGGER_UI` が未定義のときに投げられますが、同ファイルの先頭では `#if ENABLE_UIELEMENTS_MODULE && UNITY_ENABLE_CHECKS` のときだけ `ENABLE_RENDERING_DEBUGGER_UI` が定義されます。
例外メッセージは UIElements モジュールを理由に挙げていますが、この構成で欠けているのは `UNITY_ENABLE_CHECKS` であり、メッセージだけを見ると原因を取り違えやすくなります。

Checked（Development Build オン）ではランタイム UI が開きます（macOS、Mono で確認）。

![Checked（Development Build オン）の macOS Player で Rendering Debugger のランタイム UI が開いた画面](rendering-debugger-checked-dev.png)

Release（Development Build オン）では UI が開かず、Development Console に例外が表示されます。

![Release（Development Build オン）の macOS Player で UI が開かず Development Console に NotSupportedException が表示された画面](rendering-debugger-release-dev.png)

そのほかの公式機能については、Upgrade Guide で Unity Physics の整合性チェックや Entities Journaling がバリアントに従う対象として挙げられています。
Adaptive Performance は、6000.6.12f1 同梱の Apple / Android provider（6.0.0）のログメソッドに `[Conditional("DEVELOPMENT_BUILD")]` と `[Conditional("UNITY_INCLUDE_INSTRUMENTATION")]` の 2 条件が付いており、Release の Development Build でも呼び出しが残ります（7000.0.0a23 同梱版では `UNITY_INCLUDE_INSTRUMENTATION` のみ）。

## ビルドスクリプトと CI で見直すところ

仕様と実測を踏まえ、Unity 6.6 へ上げたプロジェクトでビルドスクリプトや CI を見直す際に気づきにくい 4 点を整理します。

### 1. Development Build を組むスクリプトはバリアントも指定する

前章のとおり、Unity 6.6 では Development Build をオンにしただけでは Checked 相当にならないため、開発用 Player を組む際はバリアントも明示的に指定します。
指定方法は 2 つあります。

1 つ目は、ビルドスクリプトから [`PlayerSettings.SetManagedCodeVariant`](https://docs.unity.com/en-us/engine/6000.6/script-reference/unityeditor/playersettings/setmanagedcodevariant) を呼ぶ方法です。
この API はプロジェクト設定を書き換えるため、一時的な切り替えとして使う場合はビルド後に元の値へ戻します。
Build Profile を指定してビルドする場合は、指定したプロファイルがビルド直前にアクティブになるため、Player Settings の上書きがある構成では設定と復元が別の Player Settings に向くことがあります。
先に対象の Build Profile をアクティブにしてから使ってください。

以下は Editor フォルダか Editor 専用 asmdef に置いてそのままコンパイルできるコード例です。

```csharp
using System;
using UnityEditor;
using UnityEditor.Build;

public static class VariantBuild
{
    public static void BuildWithVariant(NamedBuildTarget target, ManagedCodeVariant variant, Action buildAction)
    {
        var previous = PlayerSettings.GetManagedCodeVariant(target);
        PlayerSettings.SetManagedCodeVariant(target, variant);
        try
        {
            buildAction();
        }
        finally
        {
            PlayerSettings.SetManagedCodeVariant(target, previous);
        }
    }
}
```

呼び出し例（Standalone の開発用 Player を Checked でビルドする場合）です。

```csharp
VariantBuild.BuildWithVariant(
    NamedBuildTarget.Standalone,
    ManagedCodeVariant.Checked,
    () => BuildPipeline.BuildPlayer(buildOptions));
```

2 つ目は、Build Profile 側で Player Settings を上書きする方法です。
Build Profile で Development Build と Script Debugging をオンにすると、Development Build の下に設定の一部が Managed Code Variant へ分かれた旨の案内が表示され、Script Debugging の下に Wait For Managed Debugger の欄が現れます。

![Build Profile で Development Build と Script Debugging をオンにした画面。Development Build の下に 6.6 の案内、Script Debugging の下に Wait For Managed Debugger が表示される](build-profile-development-build.png)

対象プロファイルで **Add Settings > Player Settings** を追加すると、その中の **Other Settings > Optimization** からプロファイルごとに Managed Code Variant を選べます。

![Build Profile で Add Settings > Player Settings により上書きした中の Managed Code Variant 設定欄](build-profile-player-settings-override.png)

Unity 6.7 LTS では、この上書きをスクリプトから作成・取得・削除できる [`BuildProfilePlayerSettings`](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityeditor/build/profile/buildprofileplayersettings) API も追加されています。
なお、Player Settings 全体を上書きせずに済む専用項目を求める要望が [Unity Discussions](https://discussions.unity.com/t/unity-64-and-development-build-deprecation-and-managed-code-variants/1721546/25) で挙がっており、Unity 公式は検討すると回答していますが、現時点では提供されていません。

### 2. 非推奨になったビルド関連の API

ビルド自動化スクリプトやエディター拡張で使う API にも、非推奨になったものがあります。
確認できた範囲では、たとえば次のものです。

- `BuildOptions.ForceEnableAssertions`（Unity 本体）: `PlayerSettings.SetManagedCodeVariant(namedBuildTarget, ManagedCodeVariant.Checked)` を使う（6000.6.12f1 と 6000.7.0f1 のソースでは `[Obsolete]` の警告、7000.0.0a23 のソースでは `[Obsolete(..., true)]` により使うとコンパイルエラー）
- `CoreBuildData.developmentBuild`（SRP Core）: 6.6 で常に `false` を返すようになったため、`useDiagnosticChecks`（選択中のバリアントが Checked か Debug かを返す）に置き換える
- `CodeAnalysisFlags.DevelopmentBuild`（Project Auditor）: `CodeAnalysisFlags.DebugManagedCodeVariant` を使う（6000.6.12f1 で `[Obsolete]`）

これ以外にも、利用しているパッケージによっては同様の非推奨 API が含まれる可能性があります。

### 3. CI の warnings as errors

対象アセンブリで `-warnaserror+` などにより `UAC0008` や `UAC0009` をエラーにしている CI では、6.6 へ上げた直後にビルドが止まります。
アップグレード作業とコード移行を分けたい場合は、`Assets/csc.rsp` に `-nowarn:UAC0008,UAC0009` を一時的に追加するか、該当ファイルを `#pragma warning disable UAC0008, UAC0009` のように対象の診断 ID を両方指定して囲みます（`UAC0009` だけでは `UAC0008` が残ります）。

移行期間中の一時抑止として `Assets/csc.rsp` に書く内容の例です。

```text
-warnaserror+
-nowarn:UAC0008,UAC0009
```

### 4. `UNITY_64` のモバイルでの扱い

前述のとおり、6000.6.12f1 で確認した iOS と Android の構成では `UNITY_64` が定義されず、`#if UNITY_64` は `#else` 側がコンパイルされました（実機端末での実行と、6.5 以前のモバイルでの挙動は未確認）。
ネイティブプラグインとの連携やメモリレイアウトの都合でポインタサイズに応じた分岐が必要な場合は、`#if UNITY_64` をやめて `IntPtr.Size == 8`（または `4`）による実行時判定へ置き換えます。

## まとめ

Unity 6.6 の Managed Code Variant により、Player 本体の構成と C# の診断コードが分離されました。
既定値が Release であることから、Script Debugging をオフにしたままこれまで通り Development Build を作るだけでは `UNITY_ENABLE_CHECKS` が定義されず、SRP のデバッグ機能などが外れます。

まずはプロジェクト内の `DEVELOPMENT_BUILD` と `UNITY_64` の使用箇所を洗い出し、開発用の Build Profile かビルドスクリプトで Checked を指定して配布用は Release のままにする運用へ整えたうえで、用途に応じた新シンボルや `Debug.isDebugBuild`、`IntPtr.Size` への移行を進めておくと、今後の Unity 7 への移行でも慌てずに済みます。

## 参考

- [Configure a build for debugging and profiling（Unity 6.6 Manual）](https://docs.unity.com/en-us/engine/6000.6/manual/building-and-publishing/managed-code-variants)
- [Upgrade to Unity 6.6（Unity 6.6 Manual）](https://docs.unity.com/en-us/engine/6000.6/manual/upgrade-guides/upgrade-guide-unity66)
- [Build Profiles window reference（Unity 6.6 Manual）](https://docs.unity.com/en-us/engine/6000.6/manual/building-and-publishing/build-settings/build-profiles-reference#add-settings)
- [Scripting symbol reference（Unity 6.6 Manual）](https://docs.unity.com/en-us/engine/6000.6/manual/programming-environment/script-compilation/conditional-compilation/scripting-symbol-reference)
- [ManagedCodeVariant（Unity 6.6 Scripting API）](https://docs.unity.com/en-us/engine/6000.6/script-reference/unityeditor/managedcodevariant)
- [BuildProfilePlayerSettings（Unity 6.7 Scripting API）](https://docs.unity.com/en-us/engine/6000.7/script-reference/unityeditor/build/profile/buildprofileplayersettings)
- [Unity 6.7 LTS is now available（Unity Blog）](https://unity.com/blog/unity-6.7-lts-is-now-available)
- [UNITY_64 and DEVELOPMENT_BUILD deprecation and Managed Code Variants（Unity Discussions）](https://discussions.unity.com/t/unity-64-and-development-build-deprecation-and-managed-code-variants/1721546)
- [Planned breaking changes in Unity 7.0（Unity Discussions）](https://discussions.unity.com/t/planned-breaking-changes-in-unity-7-0/1740094)
- [Unity 6000.6.0a5 Release Notes](https://unity.com/releases/editor/alpha/6000.6.0a5)
- [Unity 6000.6.0a6 Release Notes](https://unity.com/releases/editor/alpha/6000.6.0a6)
- [Unity 7000.0.0a9 Release Notes](https://unity.com/releases/editor/alpha/7000.0.0a9)
- [Unity 7000.0.0a10 Release Notes](https://unity.com/releases/editor/alpha/7000.0.0a10)
- [Unity 7000.0.0a12 Release Notes](https://unity.com/releases/editor/alpha/7000.0.0a12)
