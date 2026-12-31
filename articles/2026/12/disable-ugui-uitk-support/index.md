---
title: "DISABLE_UGUI_UITK_SUPPORT：uGUI だけのプレイヤーから UI Toolkit を外す"
description: "uGUI から UI Toolkit との連携コードを外すシンボル DISABLE_UGUI_UITK_SUPPORT を紹介します。外れるコードと設定方法、Built-in Render Pipeline と URP で測ったビルドサイズの変化、使えなくなる機能、モジュールを無効化する方法をまとめます。"
pubDatetime: 2026-12-31T13:56:00+09:00
tags:
  - Unity
---

`DISABLE_UGUI_UITK_SUPPORT` は、uGUI に含まれる UI Toolkit との連携コードを、コンパイルの対象から外すシンボルです。
Unity 6000.3.29f1、6000.6.9f1、6000.7.0b9 以降で使えます。
Unity 6.4 と 6.5 では使えません。

UI を uGUI だけで作っていても、プレイヤービルドには UI Toolkit のコードが残ることがあります。
uGUI の連携コードが UI Toolkit の型を参照しているためで、このシンボルを定義すると参照ごと外せます。
Unity は [Discussions の投稿](https://discussions.unity.com/t/ugui-and-ui-toolkit-in-player-builds-what-s-included-and-how-to-remove-it/1743121)で、このシンボルと残る理由を説明しています。

ただし、効果はレンダーパイプラインで変わりました。
Unity 6.7 で試したところ、Built-in Render Pipeline ではこのシンボルで UI Toolkit が外れましたが、URP では URP 自身の参照が残り、ほとんど小さくなりませんでした。
この記事では、シンボルが外すコードと設定方法を説明し、ビルドサイズの変化と、URP でも UI Toolkit を外す方法の効果を、実際にビルドしながら検証します。

ビルドサイズは、次の環境で計測しました。

- Unity 6000.7.0f1、uGUI 2.7.0
- Built-in Render Pipeline と URP 17.7.0
- Android 向けの APK、IL2CPP、ARM64、Release ビルド、Strip Engine Code は有効

Android の Mono は ARM64 に対応していないため、計測は IL2CPP に絞っています。
以降のサイズは、1 KB を 1,000 B、1 MB を 1,000,000 B として丸めた値です。

## `DISABLE_UGUI_UITK_SUPPORT` が外すコード

uGUI の `EventSystem` は、UI Toolkit のパネルへ入力を渡す役割も持っています。
uGUI 2.7.0 の `EventSystem.cs` を見ると、そのためのコードがシンボルで囲まれています。

```csharp
        protected virtual void Update()
        {
#if !DISABLE_UGUI_UITK_SUPPORT && PACKAGE_UITOOLKIT
            m_UIToolkitInterop.Update();
#endif
```

`PACKAGE_UITOOLKIT` は、UI Toolkit のモジュール `com.unity.modules.uielements` がプロジェクトにある時に、uGUI のアセンブリ定義が付けるシンボルです。
モジュールは既定で有効なので、何も設定しなければ連携コードはコンパイルされます。

ビルド時のストリッピングでは、Unity のリンカーがコードの参照をたどって、残す型を決めます。
uGUI のシーンには `EventSystem` を置くため、リンカーは `EventSystem` が参照する連携コードを、UI Toolkit の画面が 1 つも無くても使われているものとして扱います。
その結果、連携コードが参照する UI Toolkit の型も残ります。
`DISABLE_UGUI_UITK_SUPPORT` を定義すると、この参照がコンパイルの段階で無くなります。

同じ条件で囲まれているのは、次のコードです。

- `EventSystem` が持つ連携用のブリッジ `UIToolkitInteroperabilityBridge` と、その呼び出し
- UI Toolkit のパネルにイベントを渡す `PanelEventHandler`
- パネルへのレイキャストを行う `PanelRaycaster` と `WorldDocumentRaycaster`
- `RaycastResult` の `panelComponent` と `element`
- `BaseInputModule.ConvertUIToolkitPointerId` の変換処理

## 設定方法

Player Settings の Other Settings にある Scripting Define Symbols に、`DISABLE_UGUI_UITK_SUPPORT` を追加します。
Scripting Define Symbols はプラットフォームごとの設定なので、サポートするプラットフォームのそれぞれに追加します。

例えば Android に追加すると、`ProjectSettings/ProjectSettings.asset` には次のように保存されます。

```yaml
  scriptingDefineSymbols:
    Android: DISABLE_UGUI_UITK_SUPPORT
```

## ビルドサイズの変化

Canvas に Button と Scroll View を置き、入力に `StandaloneInputModule` を使うシーンをビルドしました。
UI Toolkit モジュールに依存する既定の 3 モジュール（`vectorgraphics`、`localizationruntime`、`smartstrings`）は、あらかじめ `manifest.json` から外しています。

比べるのは、ストリッピング後に残った UI Toolkit の DLL（`UnityEngine.UIElementsModule.dll`）と、APK に入っている `libil2cpp.so` を展開したサイズです。
補足として、APK 全体のサイズの差も示します。
IL2CPP は残った DLL を C++ に変換してコンパイルするため、UI Toolkit が残っているかどうかは `libil2cpp.so` に表れます。

### Built-in Render Pipeline

シンボルの有無だけを変えて、Managed Stripping Level ごとにビルドしました。
まず、ストリッピング後に残った UI Toolkit の DLL のサイズです。

| Managed Stripping Level | 定義なし | 定義あり |
| --- | ---: | ---: |
| Minimal | 約 1.9 MB | なし |
| Low | 約 1.9 MB | なし |
| Medium | 約 23 KB | なし |
| High | 約 19 KB | なし |

シンボルを定義すると、どの Stripping Level でも UI Toolkit の DLL が残りませんでした。

次に、`libil2cpp.so` を展開したサイズです。

| Managed Stripping Level | 定義なし | 定義あり |
| --- | ---: | ---: |
| Minimal | 約 30.3 MB | 約 13.0 MB |
| Low | 約 30.2 MB | 約 12.9 MB |
| Medium | 約 12.3 MB | 約 12.2 MB |
| High | 約 11.0 MB | 約 10.9 MB |

Minimal と Low では `libil2cpp.so` が約 17 MB 減り、APK 全体では約 4.9 MB 小さくなりました。
IL2CPP ビルドの既定値は Minimal なので、Stripping Level を変えていないプロジェクトでは効果が大きく出ます。

Medium と High では、定義しなくても UI Toolkit の大部分が外れるため、`libil2cpp.so` の差は約 75 KB、APK の差は約 30 KB でした。
High で残った約 19 KB の DLL の中身は、`IPanel`、`IPointerEvent`、`PanelInputSettings` など、連携に使う型です。
`VisualElement` や UI Toolkit の `Button` は含まれていません。

これは、6000.5.0b1 と 6000.6.0a1 以降の uGUI で、参照する UI Toolkit の範囲が小さくなったためです。
[Unity の投稿](https://discussions.unity.com/t/ugui-and-ui-toolkit-in-player-builds-what-s-included-and-how-to-remove-it/1743121)では、Medium か High で残るのは約 32 KB と説明されています。
一方、Unity 6.3 以前では High でもモジュールの多くが残るとされているため、6000.3.29f1 以降の 6.3 では High でも効果が見込めます。

### URP

URP では、シンボルを定義した場合に加えて、UI Toolkit のモジュールを無効にした場合も計測しました。
無効にする手順は「[モジュールの無効化](#モジュールの無効化)」で説明します。
次の表は、`libil2cpp.so` を展開したサイズです。

| Managed Stripping Level | 定義なし | 定義あり | モジュールを無効化 |
| --- | ---: | ---: | ---: |
| Minimal | 約 47.8 MB | 約 47.8 MB | 約 30.9 MB |
| Low | 約 45.5 MB | 約 45.5 MB | 約 28.6 MB |
| Medium | 約 41.0 MB | 約 41.0 MB | 約 24.0 MB |
| High | 約 37.4 MB | 約 37.4 MB | 約 20.5 MB |

シンボルを定義しても、どの Stripping Level でも `libil2cpp.so` は約 75 KB しか減らず、APK の差は約 30 KB でした。
UI Toolkit の DLL も約 1.9 MB のまま残っています。
Built-in Render Pipeline と違い、High に上げても外れません。

モジュールを無効にすると UI Toolkit の DLL が無くなり、`libil2cpp.so` は約 17 MB 減りました。
APK 全体では、どの Stripping Level でも約 4.8 MB 小さくなっています。

### URP で UI Toolkit が残る理由

シンボルを定義した Release ビルドの DLL を Mono.Cecil で調べると、UI Toolkit を呼び出しているメソッドは、URP の `DrawScreenSpaceUIPass.Setup` だけでした。
[`DrawScreenSpaceUIPass.cs`](https://github.com/Unity-Technologies/Graphics/blob/6000.7/staging/Packages/com.unity.render-pipelines.universal/Runtime/Passes/DrawScreenSpaceUIPass.cs) では、次のように書かれています。

```csharp
        internal void Setup(UniversalCameraData cameraData)
        {
#if ENABLE_UIELEMENTS_MODULE
            m_RequiresComposition = cameraData.rendersOverlayUI
                && UIElementsRuntimeUtility.AnyOverlayPanelHasBackdropFilter()
                && !cameraData.stackLastCameraOutputToHDR;
#else
            m_RequiresComposition = false;
#endif
        }
```

UI Toolkit のパネルが背景フィルターを使っているかを調べる処理です。
この呼び出しを囲む `ENABLE_UIELEMENTS_MODULE` は、UI Toolkit のモジュールが有効な時に、URP のアセンブリ定義が付けるシンボルです。
`DISABLE_UGUI_UITK_SUPPORT` は関係しないため、uGUI 側の参照を外しても、URP からの参照で UI Toolkit が残ります。
モジュールを無効にすると、このシンボルが付かなくなり、URP からの参照も外れます。

### 削減されたコードと残ったコード

URP の High のビルドで、どのコードが減り、どのコードが残ったかも Mono.Cecil で調べました。
何もしない場合と比べた結果を、コードの種類ごとにまとめます。

| コードの種類 | シンボルを定義 | モジュールを無効化 |
| --- | --- | --- |
| uGUI の連携コード | 消えた | 消えた |
| URP から UI Toolkit への参照 | 残った | 消えた |
| UI Toolkit 本体 | ほぼ残った | 消えた |
| UI Toolkit と一緒に残っていたモジュール | 残った | 消えた |
| UI Toolkit だけが使っていた .NET の標準ライブラリのコード | 残った | 消えた |
| ストリッピング後の DLL の合計 | 約 30 KB 減 | 約 2.4 MB 減 |

シンボルの定義で消えたのは、ほぼ uGUI の連携コードだけです。
UI Toolkit 本体まで消えたのは、モジュールを無効にした場合だけでした。

#### シンボルを定義した場合

`UnityEngine.UI.dll` から消えた主な型は、次のとおりです。

| 型 | メソッド数 | IL のサイズ |
| --- | ---: | ---: |
| `PanelEventHandler`（内部の `PointerEvent` を含む） | 92 | 約 3.4 KB |
| `UIToolkitInteroperabilityBridge` | 26 | 約 1.8 KB |
| `WorldDocumentRaycaster` | 6 | 約 0.5 KB |
| `PanelRaycaster` | 11 | 約 0.5 KB |

どれも uGUI と UI Toolkit をつなぐ型で、`UnityEngine.UI.dll` のファイルサイズは約 18 KB 減りました。
シンボル自体は URP でも働いています。
一方、UI Toolkit 本体の `UnityEngine.UIElementsModule.dll` から消えた型は `PanelInputSettings` など 9 個だけで、約 1,700 個の型が残りました。
残った型には、`VisualElement` や `ScrollView` などの UI 要素のほか、描画、スタイルシート、レイアウトの処理が含まれます。
IL のサイズで見ると、UI Toolkit 本体の 99% 以上が残っています。

#### モジュールを無効にした場合

ストリッピング後の DLL は、合計で約 2.4 MB 減りました。
主な内訳は次のとおりです。

| 減ったコード | 減ったサイズ |
| --- | ---: |
| UI Toolkit 本体（`UnityEngine.UIElementsModule.dll`） | 約 1.9 MB |
| .NET の標準ライブラリ（`System.dll`、`mscorlib.dll`）の一部 | 約 0.24 MB |
| 一緒に残っていたモジュール（`PropertiesModule`、`InputForUIModule`、`AccessibilityModule`、`HierarchyCoreModule`） | 約 0.18 MB |
| そのほかの Unity の DLL（`TextCoreTextEngineModule`、`CoreModule` など）の一部 | 約 0.15 MB |

シンボルの定義では残っていた UI 要素、描画、スタイルシート、レイアウトの処理が、DLL ごと消えました。
今回のシーンでは、UI Toolkit と一緒に残っていたモジュールと、標準ライブラリの一部のコードも外れました。
標準ライブラリもストリッピングの対象で、使われているコードだけが残ります。
例えば正規表現は、主に UI Toolkit がスタイルシートの解析などに使っていたため、UI Toolkit が消えると一緒に外れます。

## 使えなくなる機能

シンボルを定義すると、uGUI と UI Toolkit は互いを認識しなくなります。
[Unity の投稿](https://discussions.unity.com/t/ugui-and-ui-toolkit-in-player-builds-what-s-included-and-how-to-remove-it/1743121)では、Canvas とパネルの間で選択状態が共有されず、互いのポインターイベントも遮らなくなると説明されています。
両方を同じ画面で使うプロジェクトでは、定義しないほうがよいでしょう。

`PanelEventHandler`、`PanelRaycaster`、`WorldDocumentRaycaster` を参照するスクリプトは、コンパイルエラーになります。
`RaycastResult` の `panelComponent` と `element` を参照している場合も同じです。

一方、`BaseInputModule.ConvertUIToolkitPointerId` はメソッドが残り、常に `-1` を返すようになります。
コンパイルエラーでは気づけないため、独自の入力モジュールから呼んでいる場合は確認が必要です。

## モジュールの無効化

URP のプロジェクトから UI Toolkit を外すには、UI Toolkit のモジュールを無効にします。
Package Manager の Built-in で UI Toolkit を選んで無効にするか、`Packages/manifest.json` から次の行を削除します。

```json
    "com.unity.modules.uielements": "1.0.0",
```

無効にすると `PACKAGE_UITOOLKIT` と `ENABLE_UIELEMENTS_MODULE` がどちらも定義されなくなり、uGUI と URP の参照が両方とも外れます。
そのため、`DISABLE_UGUI_UITK_SUPPORT` を定義する必要はありません。
ただし、無効化はプロジェクト全体に効くため、シンボルのようにプラットフォームごとには切り替えられません。
「[使えなくなる機能](#使えなくなる機能)」で挙げたコンパイルエラーや `-1` を返す変化は、モジュールを無効にした場合にも起こります。
加えて、ランタイムの UI Toolkit 自体が使えなくなります。

また、UI Toolkit モジュールに依存するパッケージやモジュールが 1 つでも残っていると、無効にしても有効に戻ると、[Unity の投稿](https://discussions.unity.com/t/ugui-and-ui-toolkit-in-player-builds-what-s-included-and-how-to-remove-it/1743121)で説明されています。
先に、次のものを使っていないかを確かめて、使っていなければ `manifest.json` から外します。

- 既定で入っている 3 モジュール（`vectorgraphics`、`localizationruntime`、`smartstrings`）
- Input System（`com.unity.inputsystem`）

Input System を使っているプロジェクトでは、モジュールを無効にできません。
URP のテンプレートから作ったプロジェクトには、Input System が最初から入っていることがあるので注意してください。

無効にした後は、`Packages/packages-lock.json` に `com.unity.modules.uielements` が残っていないことを確認します。
URP 17.7.0 とその依存パッケージは、このモジュールに依存していませんでした。

## 使いどころ

ランタイムで UI Toolkit を使わず、「[使えなくなる機能](#使えなくなる機能)」にも頼っていないなら、レンダーパイプラインに合わせて方法を選びます。
UI Toolkit をビルドから外すには、どちらの方法でも、自分のスクリプトやパッケージが UI Toolkit を参照していないことが前提です。

ここでまとめるのは、Unity 6000.7.0f1、uGUI 2.7.0、URP 17.7.0 で調べた結果です。
今回の Release ビルドで URP に残った参照は 1 か所だけなので、今後のバージョンで改善され、URP でもシンボルの定義だけで外せるようになる可能性があります。
ほかのバージョンを使う場合は、ストリッピング後に `UnityEngine.UIElementsModule.dll` が残っているかを確かめてから選んでください。
Android の IL2CPP ビルドなら、ストリッピング後の DLL は `Library/Bee/artifacts/Android/ManagedStripped/arm64/` にあります。

現状の URP では、モジュールの無効化を選びます。
今回のシーンでは、シンボルの定義で減ったのは APK で約 30 KB でしたが、モジュールを無効にすると約 4.8 MB 減りました。
Input System などに依存していてモジュールを無効にできない場合は、シンボルを定義しても URP からの参照が残るため、サイズはほとんど変わりません。

Built-in Render Pipeline では、`DISABLE_UGUI_UITK_SUPPORT` を定義するだけで UI Toolkit を外せます。
Input System を入れたプロジェクトでは約 10 KB の DLL が残りますが、Low で APK が約 4.8 MB 小さくなり、効果はほとんど変わりませんでした。
特に効果が大きいのは、Managed Stripping Level が Minimal か Low のプロジェクトです。

Built-in Render Pipeline で Stripping Level を Medium 以上に上げられるなら、シンボルを定義しなくても UI Toolkit の大部分が外れ、使われていないほかのコードも減ります。
今回のシーンでは、Minimal から Medium へ上げるだけで、APK が約 5.1 MB 小さくなりました。
Low は [Unity のマニュアル](https://docs.unity.com/en-us/engine/6000.7/manual/programming-environment/script-compilation/managed-code-stripping/configure)で将来の廃止が予告されており、Minimal か Medium を使うよう案内されています。
Stripping Level を上げると、リフレクションだけで使うコードが削られることがあるため、必要なコードは `link.xml` や `[Preserve]` 属性で残します。
