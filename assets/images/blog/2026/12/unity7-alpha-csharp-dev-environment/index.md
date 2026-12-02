---
title: Unity 7.0 Alpha の C# 開発環境を試す
description: Unity 7.0 Alpha（7000.0.0a23）で C# 14 対応や MSBuild Compilation によって変わる csproj スタイル、asmdef からの生成、NuGet、Roslyn Analyzer の挙動を実コードとともに整理します。
pubDatetime: 2026-12-02T10:00:00+09:00
tags:
  - Unity
  - C#
  - MSBuild
  - Advent Calendar
---

[Applibot Advent Calendar 2026](https://qiita.com/advent-calendar/2026/applibot) の2日目の記事です。

この記事では、Unity 7.0 Alpha で進んでいる C# 開発環境の変化について、次の 4 点を中心に紹介します。

- Unity 7.0 Alpha で C# 14 が実際に使えるか
- MSBuild Compilation により `.csproj` スタイルや `.asmdef` からの生成がどう変わるか
- NuGet パッケージを `<PackageReference>` でどう扱えるか
- Roslyn Analyzer や Source Generator が従来と比べてどう使いやすくなるか

ビルドパイプライン内部の詳しい解説は省き、概要にとどめています。
また、本記事の内容はすべて Alpha 版での確認結果であり、設定名や挙動は今後のアップデートで変更される可能性があります。

検証環境と確認範囲は以下の通りです。

- Unity 7000.0.0a23（macOS 27.0.1）
- macOS Editor 上および macOS スタンドアロン Player（MSBuild Compilation 有効・`7000.0.0a23` の既定状態）での動作確認
- IL2CPP / AOT ビルド、他プラットフォームの実機の挙動は未確認

## Unity 7.0 Alpha での C# 14 対応

2026 年 11 月 26 日に公開が案内された `7000.0.0a22` で、Unity 7.0 Alpha に .NET 10 と C# 14 への対応が入りました。
[7000.0.0a22 のリリースノート](https://unity.com/releases/editor/alpha/7000.0.0a22)には、対応プラットフォームではユーザースクリプトを .NET 10 と C# 14 でコンパイルし、それ以外のプラットフォームでは引き続き .NET Standard 2.1 と C# 9 を使うと書かれています。
対応プラットフォームの一覧はリリースノートにはなく、[Unity Discussions の公式スレッド](https://discussions.unity.com/t/coreclr-scripting-and-net-update-october-2026/1738338/106)で次のように案内されています。

- デスクトップ: Windows、macOS、Linux
- モバイル: Android、iOS
- そのほか: WebGL、Xbox、Apple TV、visionOS

なお、C# 14 でのコンパイル対応、.NET 10 BCL の参照、CoreCLR Player での実行はプラットフォームごとに段階が異なる点には注意が必要です（たとえば `7000.0.0a22` のリリースノートでは WebGL IL2CPP での .NET 10 BCL 対応が個別に案内されています）。
本記事で実際に動作を確認したのは、macOS Editor および macOS スタンドアロン Player（いずれも MSBuild Compilation 有効）での C# 14 構文 3 点のコンパイルと実行までです。

`7000.0.0a23` で新規プロジェクトを作成し、MSBuild Compilation 有効時に自動生成される `Library/MSBuild/UnityProps/Common/TargetFramework.props` を確認したところ、以下のように `net10.0` と `latest`（同梱の .NET 10 SDK コンパイラーで C# 14 に解決）が指定されていました。

```xml
<!-- This file is auto-generated. Do not edit -->
<Project>
  <PropertyGroup>
    <UnityEditorOnlyTargetFramework>net10.0</UnityEditorOnlyTargetFramework>
    <UnityEditorOnlyLangVersion>latest</UnityEditorOnlyLangVersion>
    <UnityRuntimeTargetFramework>net10.0</UnityRuntimeTargetFramework>
    <UnityRuntimeLangVersion>latest</UnityRuntimeLangVersion>
  </PropertyGroup>
</Project>
```

なお、公式マニュアルには、既定のターゲットフレームワークは `netstandard2.1` で、`net10.0` は `ProjectSettings/enablelastdotnet.config` を置いた場合に使われると書かれています。
`7000.0.0a23` の新規プロジェクトではこのファイルを置かなくても `net10.0` になっており、マニュアルの記述とは一致しませんでした。

### C# 14 の構文を実際に動かしてみる

`7000.0.0a23` 上で、C# 14 の新機能である `field` キーワード、拡張メンバー（`extension`）、null 条件付き代入（例: `sample?.Label = value`）を組み合わせたスクリプトを用意して試してみました。

```csharp
// Assets/Scripts/CSharp14Sample.cs
using UnityEngine;

public class CSharp14Sample
{
    // C# 14: field キーワードによるバッキングフィールド参照
    public string Label
    {
        get => field;
        set => field = value?.Trim() ?? string.Empty;
    }

    public static void Run()
    {
        var sample = new CSharp14Sample();
        sample.Label = "  Unity 7 + C# 14  ";
        Debug.Log($"[C# 14 field + extension] {sample.Label.WrapWithBrackets()}");

        // C# 14: null 条件付き代入（null のときは代入されない）
        CSharp14Sample nullableSample = null;
        nullableSample?.Label = "Ignored";

        sample?.Label = "Updated via ?.";
        Debug.Log($"[C# 14 ?.=] {sample.Label}");
    }
}

// C# 14: 拡張メンバー (extension)
public static class StringExtensions
{
    extension(string source)
    {
        public string WrapWithBrackets() => $"[{source}]";
    }
}
```

確認用の Editor スクリプト（`Assets/Editor/VerifyRunner.cs`）にメニュー項目を用意し、Unity 上部メニューの `Tools > Run Unity 7 Samples` から `CSharp14Sample.Run()` を実行してみました（後述する `SharedCore` や Source Generator の動作確認も、同じメニューから呼び出しています）。

```csharp
// Assets/Editor/VerifyRunner.cs（抜粋）
using UnityEditor;

public static class VerifyRunner
{
    [MenuItem("Tools/Run Unity 7 Samples")]
    public static void Run()
    {
        CSharp14Sample.Run();
    }
}
```

実行したところ、コンパイルエラーは出ず、Console に期待通りのログが出力されることを確認できました。

- `field` キーワードで前後空白をトリムした文字列に対し、`extension(string source)` で定義した `WrapWithBrackets()` が適用され、`[Unity 7 + C# 14]` と出力される
- `nullableSample?.Label = "Ignored"` は例外にならずスキップされ、`sample?.Label = "Updated via ?."` で値が更新されて `Updated via ?.` と出力される

![Unity 7.0 Alpha (7000.0.0a23) の Console で C# 14 の構文が動作している様子](console-csharp14-a23.png)

## MSBuild Compilation の概要

ここからは、Unity 7.0 Alpha で導入されている **MSBuild Compilation** による変化を見ていきます。

従来の Unity では、`Assets/` 以下のフォルダー構成と `.asmdef` をもとに、内部ビルドシステム（Bee）がスクリプトをコンパイルしていました。
Visual Studio や Rider 向けに `.csproj` や `.sln` を生成する機能はありましたが、あくまで IDE 補完用の補助ファイルであり、Unity 自身のビルド入力には使われていませんでした。

MSBuild Compilation は、このコンパイル基盤を .NET 標準の MSBuild に置き換える仕組みです。
有効・無効は `Edit > Project Settings > Editor` の `Script Compilation` にある `Disable MSBuild Compilation` のチェックボックスで切り替えられるようになっており、現時点の `7000.0.0a23` で新規プロジェクトを作成したところ、最初から既定で有効（`EditorSettings.asset` が `m_DisableMsBuildCompilationPipeline: 0`）になっていました。

有効時に生成される主なファイルは以下の通りです。

| ファイル / ディレクトリ | 編集可否 | 概要 |
| --- | --- | --- |
| `Main.EntryPoint.csproj` | 可 | ビルド全体の起点となるプロジェクト（未存在時のみ生成） |
| `global.json` | 一部可 | 使用する .NET SDK（`10.0.303`）と Unity 同梱 MSBuild SDK（`1.0.138`）のバージョン定義 |
| `NuGet.config` | 一部可 | Editor 同梱のローカル SDK フィード参照設定 |
| `{ProjectName}.slnx` | 一部可 | XML 形式のソリューションファイル |
| `Assets/**/*.gen.csproj` | 不可 | `Assets/` 内の `.asmdef` やルートスクリプトから自動生成されるプロジェクト |
| `Library/PackageCache/**/*.gen.csproj` | 不可 | UPM パッケージ内の `.asmdef` から自動生成されるプロジェクト |
| `Library/MSBuild/` | 不可 | 中間出力や自動生成された共通 `.props` / `.targets` の格納先 |

プロジェクトルートに生成される `Main.EntryPoint.csproj` の中身は以下のようになっていました。

```xml
<Project Sdk="Unity.EntryPoint.Sdk">
    <PropertyGroup>
        <SolutionGenerationPackages>Local</SolutionGenerationPackages>
    </PropertyGroup>
</Project>
```

ここで指定されている `Unity.EntryPoint.Sdk` は、内部で Microsoft 標準の `Microsoft.NET.Sdk` を import しつつ、自身では C# コードをコンパイルせずにプロジェクト全体のビルドを取りまとめる起点（オーケストレーター）の役割を担っているようです。
同梱の SDK 定義を確認すると、`Assets/` 配下の `.csproj` や UPM パッケージの `.gen.csproj` をまとめて参照し、`{ProjectName}.slnx` の生成やビルド後の `Library/ScriptAssemblies/` への DLL 配置などを制御する仕組みになっています。

### 検証プロジェクトの構成

以降の節では、次の構成の検証プロジェクトを使います。

```text
Unity7MSBuildSample/
├── UnityProject.Build.props          # ユーザーアセンブリ共通の設定
├── NuGet.config                      # NuGet フィード設定
├── SharedCore/
│   ├── SharedCore.csproj             # Pure C# プロジェクト
│   └── ScoreCalculator.cs
├── Analyzers/
│   └── ForbiddenNameAnalyzer/        # 自作 Roslyn Analyzer
├── Generators/
│   └── HelloSourceGenerator/         # 自作 Source Generator
└── Assets/
    ├── Editor/
    │   └── VerifyRunner.cs           # 動作確認用メニュー（Tools > Run Unity 7 Samples）
    └── Scripts/
        ├── CSharp14Sample.cs         # Assembly-CSharp 側
        └── SampleLib/
            ├── SampleLib.asmdef      # 独自の asmdef
            └── Greeter.cs
```

## `.csproj` スタイルと `.asmdef` からの生成

### 従来の Bee パイプラインの `.csproj`

従来の Bee パイプラインでも、VS Code や Visual Studio 2026 向けに SDK-Style を生成する設定（同梱の `com.unity.ide.visualstudio` パッケージ `2.0.24` 以降）を使うと、`.slnx` と SDK-Style の `.csproj` が出力されるようになっています。

```xml
<Project>
  <PropertyGroup>
    <BaseIntermediateOutputPath>Temp/obj/$(MSBuildProjectName)</BaseIntermediateOutputPath>
    <OutputPath>Temp/bin/Debug/</OutputPath>
  </PropertyGroup>
  <Import Project="Sdk.props" Sdk="Microsoft.NET.Sdk" />
  <PropertyGroup>
    <EnableDefaultItems>false</EnableDefaultItems>
    <TargetFramework>netstandard2.1</TargetFramework>
    <DefineConstants>UNITY_7000_0_0;UNITY_7000_0;...</DefineConstants>
    <NoStdLib>true</NoStdLib>
    <DisableImplicitFrameworkReferences>true</DisableImplicitFrameworkReferences>
  </PropertyGroup>
  <ItemGroup>
    <Compile Include="Assets/Scripts/CSharp14Sample.cs" />
    <!-- 対象となるすべての .cs ファイルが 1 行ずつ列挙される -->
  </ItemGroup>
  <ItemGroup>
    <!-- 全 Engine / Package DLL の HintPath が並ぶ -->
    <Reference Include="UnityEngine">
      <HintPath>/Applications/Unity/Hub/Editor/.../UnityEngine.dll</HintPath>
    </Reference>
  </ItemGroup>
  <Import Project="Sdk.targets" Sdk="Microsoft.NET.Sdk" />
</Project>
```

形式上は `Microsoft.NET.Sdk` を import していますが、`<NoStdLib>` と `<DisableImplicitFrameworkReferences>` で標準参照を切り、`<EnableDefaultItems>false</EnableDefaultItems>` でワイルドカード収集も止めています。
数百個の `DefineConstants` と全 DLL の `<HintPath>` を直書きしており、従来の IDE 補完用 `.csproj` を SDK-Style の形式で包み直した構造と言えます。

### MSBuild 有効時に `.asmdef` から生成される `.gen.csproj`

MSBuild パイプラインでは、ルートスクリプトと各 `.asmdef` の隣に `.gen.csproj` が自動生成されます。
まず、ルート側の `Assets/Assembly-CSharp.gen.csproj` の実ファイルです（`DesignTimeBuild` 時の `<None Include>` の一部は省略しています）。

```xml
<!-- Auto generated from '.../Assets' -->
<Project Sdk="Unity.Sdk">
  <PropertyGroup>
    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>
    <DisableTransitiveProjectReferences>true</DisableTransitiveProjectReferences>
    <EnableUnityEngineReferences>true</EnableUnityEngineReferences>
    <AssemblyName>Assembly-CSharp</AssemblyName>
    <RootNamespace></RootNamespace>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  </PropertyGroup>
  <ItemGroup>
    <Compile Include="**/*.cs" Exclude="Editor/**;Scripts/SampleLib/**;**/.*" />
  </ItemGroup>
  <ItemGroup Condition="'$(DesignTimeBuild)' == 'true'">
    <None Include="**/*.uxml" Exclude="Editor/**;Scripts/SampleLib/**" />
    <None Include="**/*.uss" Exclude="Editor/**;Scripts/SampleLib/**" />
    <None Include="**/*.shader" Exclude="Editor/**;Scripts/SampleLib/**" />
    <!-- 以下 .hlsl や .asmdef などが続く -->
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="../Library/PackageCache/com.unity.ide.visualstudio@42af3a235209/Editor/Unity.VisualStudio.Editor.gen.csproj" />
    <ProjectReference Include="Scripts/SampleLib/SampleLib.gen.csproj" />
  </ItemGroup>
  <ItemGroup>
    <UpmProjectReference Include="UnityEngine.UI.gen.csproj" />
  </ItemGroup>
</Project>
```

次に、名前だけ定義した最小の `Assets/Scripts/SampleLib/SampleLib.asmdef` から生成された `SampleLib.gen.csproj` です。

```json
{
  "name": "SampleLib"
}
```

```xml
<!-- Auto generated from '.../Assets/Scripts/SampleLib/SampleLib.asmdef' -->
<Project Sdk="Unity.Sdk">
  <PropertyGroup>
    <EnableDefaultCompileItems>false</EnableDefaultCompileItems>
    <DisableTransitiveProjectReferences>true</DisableTransitiveProjectReferences>
    <EnableUnityEngineReferences>true</EnableUnityEngineReferences>
    <AssemblyName>SampleLib</AssemblyName>
    <RootNamespace></RootNamespace>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  </PropertyGroup>
  <ItemGroup>
    <Compile Include="**/*.cs" Exclude="**/.*" />
  </ItemGroup>
  <ItemGroup Condition="'$(DesignTimeBuild)' == 'true'">
    <None Include="**/*.uxml" />
    <None Include="**/*.uss" />
    <None Include="**/*.shader" />
    <!-- 以下 .hlsl や .asmdef などが続く -->
  </ItemGroup>
  <ItemGroup>
    <UpmProjectReference Include="UnityEngine.UI.gen.csproj" />
    <UpmProjectReference Include="UnityEditor.UI.gen.csproj" />
  </ItemGroup>
</Project>
```

従来の `.csproj` と比較すると、次の点が変わっています。

- 共通設定の分離
  - `<Project Sdk="Unity.Sdk">` を使い、シンボル定義や UnityEngine の DLL 参照、TargetFramework などは `Library/MSBuild/UnityProps/Common/` 配下の `.props` から自動で import される
  - 本体にはアセンブリ固有の設定だけが残る形になる
- glob によるソース収集
  - `<Compile Include="**/*.cs" Exclude="Editor/**;Scripts/SampleLib/**;**/.*" />` のようにワイルドカードで指定され、別アセンブリとなる `Editor` フォルダーや配下に別 `.asmdef` があるフォルダー、ドット始まりのファイルが `Exclude` に入る
  - `.cs` ファイルの増減だけで `.gen.csproj` を再生成する必要がなくなる
- プロジェクト参照ベースの構成
  - 別アセンブリへの参照が DLL の `<HintPath>` から `<ProjectReference>` や Unity 独自の `<UpmProjectReference>` に変わる
  - `<UpmProjectReference>` は SDK 側が生成済みの対応表から実パスを補う仕組みになっている
- 推移参照の抑止
  - 生成される `.gen.csproj` には `<DisableTransitiveProjectReferences>true</DisableTransitiveProjectReferences>` が出力され、.NET SDK による暗黙の推移的な `<ProjectReference>` 追加が止められている

### `UnityProject.Build.props` による設定の追加

`.gen.csproj` は `.asmdef` から自動で再生成されるため、直接編集はしません。
`7000.0.0a23` 同梱の `Unity.Sdk`（`1.0.138`）の `Sdk/Sdk.props` を確認したところ、UPM パッケージ以外のユーザーアセンブリに対して、プロジェクトルートの `UnityProject.Build.props`（および `UnityProject.Build.targets`）が自動で import される仕組みになっていました（`$(SolutionDir)` は `Unity.Sdk` 側でプロジェクトルートに設定されています）。

```xml
<!-- Unity.Sdk.1.0.138/Sdk/Sdk.props より抜粋 -->
<Import Project="$(SolutionDir)UnityProject.Build.props"
        Condition="'$(CurrentPackageName)' == '' and Exists('$(SolutionDir)UnityProject.Build.props')"/>
```

なお、通常の C# / .NET 開発で広く使われる `Directory.Build.props` と `Directory.Build.targets` は、現時点の `Unity.Sdk` では既定で読み込まれません（`ImportDirectoryBuildProps=false`）。
[公式マニュアル](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild-unity.html)には、`ProjectSettings/enableDirectoryBuild.config` というファイルを作成すると有効になること、有効にしても UPM パッケージのプロジェクトと `Main.EntryPoint.csproj` には適用されないことが書かれています。
`7000.0.0a23` で空の `enableDirectoryBuild.config` を置いたところ、`Assembly-CSharp` と `SampleLib` の `.gen.csproj` で `Directory.Build.props` と `Directory.Build.targets` が読み込まれました。

マニュアルは、プロジェクト全体への設定の追加には、設定ファイルなしで同じ範囲に適用される `UnityProject.Build.props` を推奨しています。
本記事でも、`.gen.csproj` への外部プロジェクト参照や NuGet パッケージ、Roslyn Analyzer などの設定は `UnityProject.Build.props` に記述します（特定アセンブリだけに適用したい場合は `Condition` で対象を絞れます）。

### 手書きの `.csproj` の配置

`.asmdef` から自動生成される `.gen.csproj` とは別に、独自の `.csproj` を手で用意して配置することもできます。
置ける場所は、その `.csproj` が使う SDK で変わります。
次の表は、同梱の `Unity.Sdk` と `Unity.EntryPoint.Sdk`（いずれも `1.0.138`）の定義と、`7000.0.0a23` での実行結果から筆者が整理したものです。
公式マニュアルに同じ整理はなく、記載があるのは、`Assets/` 配下の手書きの `.csproj` が自動で検出されることと、後述する `~` 付きフォルダーの案内です。

| `.csproj` が使う SDK | 置き場所 | 補足 |
| --- | --- | --- |
| `Unity.Sdk` | `Assets/` 配下 | 自動で検出され、`obj/` と `bin/` は `Library/MSBuild/` 配下に出力される |
| `Microsoft.NET.Sdk` など | `Assets/` の外 | 本記事の構成。Unity 側からは `<ProjectReference>` で明示的に参照する |
| `Microsoft.NET.Sdk` など | `Assets/` 配下の `~` 付きフォルダー | 公式マニュアルが案内する方法。`7000.0.0a23` では中の `.cs` が `Assembly-CSharp` に含まれた |

`Unity.Sdk` は `obj/` と `bin/` の出力先を `Library/MSBuild/` 配下へ向け直します。
`Microsoft.NET.Sdk` などを使う `.csproj` にはこの設定が及ばず、`obj/` と `bin/` は `.csproj` の隣に出力されます。
`Assets/` 配下の通常フォルダーを避けるのは、そこへ出力された DLL が Asset Database に取り込まれるためです。
Pure C# のプロジェクトでも、後述する Analyzer や Source Generator のプロジェクトでも、この事情は同じです。

[公式マニュアル](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild-unity.html)は、サードパーティの MSBuild SDK を使う `.csproj` を、末尾に `~` を付けたフォルダー（例: `Assets/OrchLib~/OrchLib.csproj`）へ置く方法を案内しています。
`~` 付きフォルダーは `Main.EntryPoint.csproj` の自動検出から外れるため、参照を明示的に書く必要があります。
ただし `7000.0.0a23` で試したところ、`Assets/` 配下の `~` 付きフォルダーに置いた `.cs` は、`Assembly-CSharp.gen.csproj` の `**/*.cs` に含まれてコンパイルされました。
本記事ではこの重複を避けるため、`Microsoft.NET.Sdk` を使う `.csproj` をすべて `Assets/` の外に置き、`$(SolutionDir)` 経由で参照しています。

たとえば、`Assets/` 配下に `<Project Sdk="Unity.Sdk">` を使った手書きの `.csproj` を置くと、自動で検出されて `.slnx` に登録され、ビルドされた DLL が `Library/ScriptAssemblies/` に配置されました。
このとき、置いたフォルダーは `Assembly-CSharp.gen.csproj` の `Exclude` に追加され、`obj/` と `bin/` は `Assets/` 配下に出力されませんでした。

また、Unity API に依存しない Pure C# のプロジェクト（`<Project Sdk="Microsoft.NET.Sdk">`）を `Assets/` の外に配置し、`<ProjectReference>` で Unity 側から参照する構成も動かせます。
実際に、プロジェクトルート直下に `SharedCore/SharedCore.csproj` と `SharedCore/ScoreCalculator.cs` を作成して試してみました。

```xml
<!-- SharedCore/SharedCore.csproj -->
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>net10.0</TargetFramework>
  </PropertyGroup>
</Project>
```

```csharp
// SharedCore/ScoreCalculator.cs
namespace SharedCore;

public static class ScoreCalculator
{
    public static int Calculate(int baseScore, int combo) => baseScore * (1 + combo);
}
```

この `SharedCore.csproj` を、先ほどの `UnityProject.Build.props` の `<Project>` 内に `<ItemGroup>` を追加して `SampleLib.gen` から参照します（以降の各節で示す `UnityProject.Build.props` も、同じファイルへ追記する抜粋です）。

```xml
<!-- UnityProject.Build.props（抜粋: SampleLib.gen 向けに追記） -->
<ItemGroup Condition="'$(MSBuildProjectName)' == 'SampleLib.gen'">
  <ProjectReference Include="$(SolutionDir)SharedCore/SharedCore.csproj" />
</ItemGroup>
```

`Assets/Scripts/SampleLib/Greeter.cs` から `ScoreCalculator.Calculate` を呼び出すメソッドを用意します。

```csharp
// Assets/Scripts/SampleLib/Greeter.cs（抜粋）
using SharedCore;

public class Greeter
{
    public int CalculateScore(int baseScore, int combo)
    {
        return ScoreCalculator.Calculate(baseScore, combo);
    }
}
```

`VerifyRunner.Run()` および macOS スタンドアロン Player から `new Greeter().CalculateScore(100, 3)` を実行したところ、`Library/ScriptAssemblies/SharedCore.dll` まで自動で配置され、どちらでも `400` が返ることを確認できました。
Player では、`[RuntimeInitializeOnLoadMethod]` を付けたメソッドを用意し、起動時に同じ処理を呼び出しています。
なお、ここでは `net10.0` を指定しましたが、.NET Standard 2.1 のみ対応するプラットフォームを含める場合は `netstandard2.1` への変更を検討する必要がありそうです（IL2CPP / AOT での動作は未確認です）。
公式マニュアルには、1 つのプロジェクトで複数のターゲットフレームワークを対象にはできず、必要な場合はターゲットフレームワークごとに `.csproj` を分けると書かれています。
サーバー・クライアント共有ロジックなどの Pure C# プロジェクトを、そのまま Unity プロジェクト配下で管理する構成も取りやすくなりそうです。

### リポジトリで管理するファイル

`.csproj` がそのままビルドの基準になることで、従来の「`*.csproj` を `.gitignore` で一括無視する」運用も変わってくるかもしれません。
個人的な見立てとしては、`Main.EntryPoint.csproj`・`global.json`・`UnityProject.Build.props`・手書きの `.csproj` はリポジトリに含めつつ、自動生成される `*.gen.csproj`・`*.slnx`・`Library/` や、Editor インストール先の絶対パスを含む `NuGet.config` は無視する構成が考えられそうです。
また、ソースファイルが glob で解決される標準的な `.csproj` になることで、将来的には Unity を起動せず `MSBuildWorkspace` などで簡易的な静的解析を回すようなこともできるかもしれません。

## NuGet パッケージの利用とポリシー制限

MSBuild パイプラインでは、`<PackageReference>` による NuGet パッケージ参照がサポートされます。
これまで Unity で NuGet パッケージを導入する際は NuGetForUnity などの外部ツールや手動での DLL 配置を使うのが一般的でしたが、通常の .NET 開発と同じ `<PackageReference>` の書式で依存を記述できるようになります。

### 汎用ライブラリの導入例

例として、`SampleLib` アセンブリから `Newtonsoft.Json` を参照する設定を試してみます。
まず、自動生成された `NuGet.config` には Editor 同梱の `Unity Source` のみが登録されているため、`nuget.org` のフィードを追加します。

```xml
<!-- NuGet.config -->
<configuration>
    <packageSources>
        <add key="Unity Source" value="/Applications/Unity/Hub/Editor/7000.0.0a23/Unity.app/Contents/Resources/Scripting/MSBuild/sdk-nugets" />
        <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
    </packageSources>
</configuration>
```

次に、`UnityProject.Build.props` の `SampleLib.gen` 向け `<ItemGroup>` に `Newtonsoft.Json` の `<PackageReference>` を追記します。

```xml
<!-- UnityProject.Build.props（抜粋: SampleLib.gen 向け ItemGroup に追記） -->
<PackageReference Include="Newtonsoft.Json" Version="13.0.3" />
```

`Assets/Scripts/SampleLib/Greeter.cs` に、`JsonConvert.SerializeObject` を呼び出すメソッドを追加します。

```csharp
// Assets/Scripts/SampleLib/Greeter.cs（抜粋: メソッドを追加）
using Newtonsoft.Json;

public string ToJson(string name)
{
    return JsonConvert.SerializeObject(new { Message = $"Hello, {name}!" });
}
```

公式ドキュメント上は `<PackageReference>` で NuGet パッケージを利用できる仕組みとして案内されていますが、`7000.0.0a23` の手元環境で確認した結果は以下の通りでした。

| 確認段階 | 結果 | 補足 |
| --- | --- | --- |
| NuGet Restore | 成功 | パッケージの取得と復元が完了 |
| コンパイル | 成功 | `SampleLib.dll` の生成までエラーなし |
| macOS スタンドアロン Player 実行 | 成功 | `Library/PlayerScriptAssemblies/Newtonsoft.Json.dll` が配置され、`{"Message":"Hello, Player!"}` の出力を確認 |
| Editor 上での実行（メニュー・Play Mode） | 失敗 | `FileNotFoundException`（`Newtonsoft.Json`）が発生 |

ビルド成果物を確認すると、Player 向け構成（`StandaloneOSX+Release`）では `Library/PlayerScriptAssemblies/Newtonsoft.Json.dll` までコピーされスタンドアロン実行も成功する一方、Editor 向け構成では `Library/MSBuild/artifacts/Publish/Release/Newtonsoft.Json.dll` には出力されるものの `Library/ScriptAssemblies/` にはコピーされていませんでした（`Humanizer.Core` でも同じ挙動でした）。
同梱の `Unity.EntryPoint.Sdk`（`1.0.138`）を見ると、Editor 向けの構成では、`Main.EntryPoint.csproj` が参照するプロジェクトと同名のアセンブリだけが `Library/ScriptAssemblies/` へコピーされます。
NuGet パッケージの DLL はこの対象に入らないため、Editor からは読み込めません。
Player 向けの構成にはこの絞り込みがなく、出力された DLL がすべて `Library/PlayerScriptAssemblies/` へコピーされます。

### Unity API 依存パッケージのブロック（`MSBU0006` / `MSBU0007`）

NuGet パッケージであれば何でも無制限に使えるわけではありません。
公式マニュアルの [NuGet package policy](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild-nuget-policy.html) によると、ビルド前に推移的依存を含む全パッケージが検査され、ポリシーに反するパッケージはエラーでブロックされる仕組みになっています。

| エラーコード | ブロックされる条件 |
| --- | --- |
| `MSBU0006` | `UnityEngine` や `UnityEditor` の API を参照している、または Unity アセンブリを再配布している |
| `MSBU0007` | Editor 同梱のブロックリスト（既知の不具合・ライセンス非互換・UPM 代替など）に該当している |

実際に `UnityEngine.dll`（`Vector3`）を参照するローカル NuGet パッケージ（`TestUnityNugetPackage` 1.0.0）を `dotnet pack` で作成し、その `.nupkg` を置いたローカルフォルダーを `NuGet.config` の `<packageSources>` に追加したうえで、一時的に `SampleLib.gen` へ参照を足して確認してみました。

```xml
<!-- NuGet.config（検証用にローカルフィードを一時追加） -->
<add key="Local Test" value="/path/to/local-nuget-feed" />
```

```xml
<!-- UnityProject.Build.props（検証用に SampleLib.gen 向け ItemGroup へ一時追加） -->
<PackageReference Include="TestUnityNugetPackage" Version="1.0.0" />
```

すると、`7000.0.0a23` のコンパイル時に `MSBU0006` でブロックされました（意図的にコンパイルエラーを起こす検証のため、後続の検証を進める際はこの `<PackageReference>` とローカルフィードを外します）。

```text
Assets/Scripts/SampleLib/SampleLib.gen.csproj(0,0): error MSBU0006: NuGet package 'TestUnityNugetPackage' 1.0.0 references Unity APIs (UnityEngine) from 'TestNugetLib.dll', but this is not allowed. Distribute code that uses Unity APIs as an Asset Store or UPM package instead of a NuGet package. Referenced by: SampleLib.gen.csproj.
```

この検査は MSBuild プロパティや環境変数で無効化できない仕様とされています。
また、対象プロファイルで Unity が同梱している Base Class Libraries（BCL）と同名の DLL については、NuGet 側ではなく Unity 同梱版が優先されるルールのようです。
さらに、NuGet パッケージを取り込む UPM パッケージや Asset Store パッケージもブロック対象と書かれており、アプリ側のユーザーアセンブリから直接使う場合とは扱いが異なります。
公式マニュアルは、純粋な .NET ライブラリは NuGet で、Unity API に依存するコードは UPM パッケージや Asset Store パッケージで配布するという棲み分けを示しています。

## Roslyn Analyzer と Source Generator の導入

MSBuild 化で手順が変わる例として、Roslyn Analyzer や Source Generator の運用があります。

### 従来の運用で手間だった点

従来の Unity でも NuGetForUnity を経由して Analyzer や Source Generator を配布・導入する方法はありましたが、自作の Analyzer を手元で開発しながら試す場合などは、次のような手作業が必要でした。

- 別ソリューションで `netstandard2.0` の DLL を事前ビルドし、Unity プロジェクトへコピーする
- 手動配置した DLL の Inspector で全プラットフォームのチェックを外し、`RoslynAnalyzer` ラベルを付ける
- 特定アセンブリだけに適用したい場合は、フォルダー配置やラベル管理を別途工夫する

### NuGet 参照と `.csproj` 直接参照での導入

MSBuild パイプラインでは、通常の .NET 開発と同じ方法で Analyzer を組み込めます。

既製の Analyzer については、[公式マニュアル](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild-unity.html)に、手書きの `.csproj` へ `<PackageReference>` として追加できると書かれています。
`7000.0.0a23` で `UnityProject.Build.props` の `SampleLib.gen` 向け `<ItemGroup>` に `StyleCop.Analyzers`（`1.1.118`）を `PrivateAssets="all"` 付きで追加したところ、Restore は成功しましたが、警告は出力されませんでした。
一方、`Unity.Sdk` を使う手書きの `.csproj` に同じ `<PackageReference>` を直接書いた場合は、`SA1633` などの警告が出力されました。
`Meziantou.Analyzer` でも、どちらの書き方についても同じ結果でした。

さらに扱いやすいのが、自作 Analyzer の `.csproj` をプロジェクトから直接参照できる点です。
例として、型名が `Forbidden` で始まると警告 `SAMPLE001` を出す最小の Analyzer を、プロジェクトルート直下の `Analyzers/ForbiddenNameAnalyzer/` に配置してみます。

まず、`Analyzers/ForbiddenNameAnalyzer/ForbiddenNameAnalyzer.csproj` です。

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>netstandard2.0</TargetFramework>
    <IsRoslynComponent>true</IsRoslynComponent>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.CodeAnalysis.CSharp" Version="4.3.0" PrivateAssets="all" />
  </ItemGroup>
</Project>
```

次に、Analyzer 本体の `Analyzers/ForbiddenNameAnalyzer/ForbiddenNameAnalyzer.cs` です。

```csharp
using System;
using System.Collections.Immutable;
using Microsoft.CodeAnalysis;
using Microsoft.CodeAnalysis.Diagnostics;

[DiagnosticAnalyzer(LanguageNames.CSharp)]
public sealed class ForbiddenNameAnalyzer : DiagnosticAnalyzer
{
    public const string DiagnosticId = "SAMPLE001";

    private static readonly DiagnosticDescriptor Rule = new DiagnosticDescriptor(
        DiagnosticId,
        "禁止された型名",
        "型名 '{0}' は 'Forbidden' で始めてはいけません",
        "Naming",
        DiagnosticSeverity.Warning,
        isEnabledByDefault: true);

    public override ImmutableArray<DiagnosticDescriptor> SupportedDiagnostics =>
        ImmutableArray.Create(Rule);

    public override void Initialize(AnalysisContext context)
    {
        context.ConfigureGeneratedCodeAnalysis(GeneratedCodeAnalysisFlags.None);
        context.EnableConcurrentExecution();
        context.RegisterSymbolAction(AnalyzeNamedType, SymbolKind.NamedType);
    }

    private static void AnalyzeNamedType(SymbolAnalysisContext context)
    {
        var namedType = (INamedTypeSymbol)context.Symbol;
        if (namedType.Name.StartsWith("Forbidden", StringComparison.Ordinal))
        {
            var diagnostic = Diagnostic.Create(Rule, namedType.Locations[0], namedType.Name);
            context.ReportDiagnostic(diagnostic);
        }
    }
}
```

この Analyzer をプロジェクト全体のユーザーアセンブリへ適用するため、`UnityProject.Build.props` に条件なしの `<ItemGroup>` を追記します。

```xml
<!-- UnityProject.Build.props（抜粋: 全ユーザーアセンブリ向けに追記） -->
<ItemGroup>
  <ProjectReference Include="$(SolutionDir)Analyzers/ForbiddenNameAnalyzer/ForbiddenNameAnalyzer.csproj"
                    OutputItemType="Analyzer"
                    ReferenceOutputAssembly="false"
                    Private="false"
                    PrivateAssets="all" />
</ItemGroup>
```

`OutputItemType="Analyzer"` は参照先の出力を Analyzer として渡す指定で、`ReferenceOutputAssembly="false"` は通常のアセンブリ参照に加えない指定です。
`Private="false"` と `PrivateAssets="all"` は、Analyzer の DLL を出力先へコピーさせず、参照元へ伝播させない意図で付けています。
ただし `7000.0.0a23` をクリーンな状態からビルドすると、Analyzer の DLL は `Library/ScriptAssemblies/` にコピーされ、次の警告が出ました。

```text
Broken assembly Library/ScriptAssemblies/ForbiddenNameAnalyzer.dll, this assembly can cause crashes in the runtime
```

`Private="false"` と `PrivateAssets="all"` を外した場合、片方だけ指定した場合、両方指定した場合の 4 通りを試し、結果はすべて同じでした。
警告は出ますが、Analyzer による診断は動作します。
なお、macOS スタンドアロン Player をビルドすると、Analyzer と Source Generator の DLL、`Microsoft.CodeAnalysis.dll` が Player の `Managed/` フォルダーにも含まれていました。
この状態で `Assets/Scripts/SampleLib/Greeter.cs` に `public class ForbiddenSample {}` を足して `7000.0.0a23` でコンパイルすると、DLL を事前ビルドしていなくても Analyzer が自動でコンパイルされ、警告が出力されることを確認できました。

```text
Assets/Scripts/SampleLib/Greeter.cs(23,14): warning SAMPLE001: 型名 'ForbiddenSample' は 'Forbidden' で始めてはいけません
```

Analyzer のコードを書き換えてすぐに Unity 側へ反映できるため、従来の DLL コピー運用と比べると、試行の手順が短くなりそうです。

### Source Generator の直接参照

Roslyn Analyzer と同じ仕組みで、自作の Source Generator（`IIncrementalGenerator`）も `.csproj` を直接参照して組み込めます。
例として、定数文字列を持つクラスを自動生成する最小の Source Generator を `Generators/HelloSourceGenerator/` に配置してみます。

まず、`Generators/HelloSourceGenerator/HelloSourceGenerator.csproj` です（`netstandard2.0` で生文字列リテラルを使うため `<LangVersion>latest</LangVersion>` を指定しています）。

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <TargetFramework>netstandard2.0</TargetFramework>
    <LangVersion>latest</LangVersion>
    <IsRoslynComponent>true</IsRoslynComponent>
  </PropertyGroup>
  <ItemGroup>
    <PackageReference Include="Microsoft.CodeAnalysis.CSharp" Version="4.3.0" PrivateAssets="all" />
  </ItemGroup>
</Project>
```

次に、ジェネレーター本体の `Generators/HelloSourceGenerator/HelloSourceGenerator.cs` です。

```csharp
using Microsoft.CodeAnalysis;

[Generator]
public sealed class HelloSourceGenerator : IIncrementalGenerator
{
    public void Initialize(IncrementalGeneratorInitializationContext context)
    {
        context.RegisterPostInitializationOutput(ctx =>
        {
            ctx.AddSource("GeneratedGreeting.g.cs", """
                namespace SampleGenerated
                {
                    public static class GeneratedGreeting
                    {
                        public const string Message = "Hello from Source Generator!";
                    }
                }
                """);
        });
    }
}
```

Analyzer と同様に `UnityProject.Build.props` の `SampleLib.gen` 向け `<ItemGroup>` に、`OutputItemType="Analyzer"`・`ReferenceOutputAssembly="false"`・`Private="false"`・`PrivateAssets="all"` を付けて追記します。

```xml
<!-- UnityProject.Build.props（抜粋: SampleLib.gen 向け ItemGroup に追記） -->
<ProjectReference Include="$(SolutionDir)Generators/HelloSourceGenerator/HelloSourceGenerator.csproj"
                  OutputItemType="Analyzer"
                  ReferenceOutputAssembly="false"
                  Private="false"
                  PrivateAssets="all" />
```

Unity 側（`Assets/Scripts/SampleLib/Greeter.cs`）に、生成されたクラスを参照するメソッドを追加します。

```csharp
// Assets/Scripts/SampleLib/Greeter.cs（抜粋: メソッドを追加）
using SampleGenerated;

public string GetGeneratedMessage()
{
    return GeneratedGreeting.Message;
}
```

`VerifyRunner.Run()` から `new Greeter().GetGeneratedMessage()` を呼び出したところ、事前の DLL ビルドなしで `GeneratedGreeting.g.cs` が生成され、`Hello from Source Generator!` が返ることを確認できました。
Analyzer と同じく `Library/ScriptAssemblies/HelloSourceGenerator.dll` にも `Broken assembly` 警告が出ました。

なお、ここまでの検証内容をすべてまとめた `UnityProject.Build.props` の全体は以下の通りです。

```xml
<!-- UnityProject.Build.props（全体） -->
<Project>
  <ItemGroup Condition="'$(MSBuildProjectName)' == 'SampleLib.gen'">
    <PackageReference Include="Newtonsoft.Json" Version="13.0.3" />
    <ProjectReference Include="$(SolutionDir)SharedCore/SharedCore.csproj" />
    <ProjectReference Include="$(SolutionDir)Generators/HelloSourceGenerator/HelloSourceGenerator.csproj"
                      OutputItemType="Analyzer"
                      ReferenceOutputAssembly="false"
                      Private="false"
                      PrivateAssets="all" />
  </ItemGroup>
  <ItemGroup>
    <ProjectReference Include="$(SolutionDir)Analyzers/ForbiddenNameAnalyzer/ForbiddenNameAnalyzer.csproj"
                      OutputItemType="Analyzer"
                      ReferenceOutputAssembly="false"
                      Private="false"
                      PrivateAssets="all" />
  </ItemGroup>
</Project>
```

`Assets/Scripts/SampleLib/Greeter.cs` の全体は以下の通りです。

```csharp
using Newtonsoft.Json;
using SampleGenerated;
using SharedCore;

public class Greeter
{
    public int CalculateScore(int baseScore, int combo)
    {
        return ScoreCalculator.Calculate(baseScore, combo);
    }

    public string ToJson(string name)
    {
        return JsonConvert.SerializeObject(new { Message = $"Hello, {name}!" });
    }

    public string GetGeneratedMessage()
    {
        return GeneratedGreeting.Message;
    }
}

public class ForbiddenSample {}
```

`Assets/Editor/VerifyRunner.cs` の全体は以下の通りです。
`ToJson` は Editor では例外になるため、後続の呼び出しが止まらないよう、呼び出しを 1 つずつ `try` / `catch` で包んでいます。

```csharp
using System;
using UnityEditor;
using UnityEngine;

public static class VerifyRunner
{
    [MenuItem("Tools/Run Unity 7 Samples")]
    public static void Run()
    {
        CSharp14Sample.Run();

        var greeter = new Greeter();
        Try("SharedCore", () => greeter.CalculateScore(100, 3).ToString());
        Try("Newtonsoft.Json", () => greeter.ToJson("Editor"));
        Try("Source Generator", () => greeter.GetGeneratedMessage());
    }

    private static void Try(string name, Func<string> action)
    {
        try
        {
            Debug.Log($"[{name}] {action()}");
        }
        catch (Exception e)
        {
            Debug.Log($"[{name}] {e.GetType().Name}: {e.Message}");
        }
    }
}
```

## まとめ

Unity 7.0 Alpha（`7000.0.0a23`）で、C# 14 の構文、MSBuild Compilation での `.csproj` の扱い、NuGet パッケージの参照、Roslyn Analyzer と Source Generator の導入を試しました。
C# 14 の構文は Editor と Player の両方で動作し、NuGet パッケージや Analyzer も `.csproj` に書くだけで参照できることを確認できました。
通常の .NET 開発と同じ書き方で扱える範囲が広がっており、可能性を感じています。

一方で、NuGet パッケージの DLL を Editor で読み込めない、Analyzer の DLL がコピーされて警告が出るなど、動作が安定しない部分もありました。
まだ Alpha 版なのでこのあたりは仕方がなく、今後のアップデートで安定することを期待しています。

## 参考

- [Script compilation with MSBuild - Unity 7000.0 Manual](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild.html)
- [Understand MSBuild in Unity - Unity 7000.0 Manual](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild-unity.html)
- [NuGet package policy - Unity 7000.0 Manual](https://docs.unity3d.com/7000.0/Documentation/Manual/script-compilation-msbuild-nuget-policy.html)
- [CoreCLR, Scripting, and .NET Update, October 2026 - Unity Discussions](https://discussions.unity.com/t/coreclr-scripting-and-net-update-october-2026/1738338)
- [Unity 7000.0.0a22 Release Notes](https://unity.com/releases/editor/alpha/7000.0.0a22)
- [Unity 7000.0.0a23 Release Notes](https://unity.com/releases/editor/alpha/7000.0.0a23)
