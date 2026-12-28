---
title: "unity-worktree-cow による AI エージェント向け Unity 作業コピーの複製：macOS でのインポート時間とディスク使用量"
description: "Unity が公開した unity-worktree-cow を macOS（APFS）で試し、AI エージェント 3 体の並行開発を想定したサンプルで、通常の git worktree と作業コピーを開く時間、インポート件数、ディスク使用量を比べます。仕組みを公式ドキュメントとスクリプトの実装から説明します。"
pubDatetime: 2026-12-28T13:30:00+09:00
tags:
  - Unity
  - AI
---

Claude Code や Codex のようなコーディングエージェントに、複数の作業を同時に任せる使い方が増えてきました。
エージェントごとに作業を分けるには git worktree が手軽ですが、Unity プロジェクトでは作業コピーごとに `Library` が無い状態から始まります。
そのため、作業コピーを作るたびにアセットの全インポートが走り、ディスクも `Library` の分だけ増えていきます。

Unity はこの問題を扱う Agent Skill とスクリプト「[unity-worktree-cow](https://github.com/Unity-Technologies/unity-worktree-cow)」を [Unity Discussions で公開しました](https://discussions.unity.com/t/announcing-unity-worktree-cow-parallel-ai-agents-on-one-unity-project-without-the-disk-cost/1742245)。
インポート済みのプロジェクトをスナップショットにし、ファイルシステムのコピーオンライト（以下 CoW）で `Library` ごと作業コピーを複製するツールです。

worktree と `Library` の組み合わせは、Unity でエージェントを並行させようとすると必ず突き当たる問題で、各々がスクリプトやツールで対応していました。

unity-worktree-cow は、この問題への対処を Unity 自身がツールとして公開したものです。
後で紹介する `uwt doctor` は、シンボリックリンクやハードリンクで `Library` を共有しない理由を、Editor のロックやデータベースの書き込み方から説明しています。
自作ツールで経験則として扱われがちだった判断に、Editor の挙動に基づく理由が付いた点も、公式から出た意味だと考えています。
ただし、告知では実験的なツールと位置付けられ、公式サポートの対象ではないと書かれています。

公開されている計測値はほとんどが Windows（ReFS）のものなので、この記事では macOS（APFS）で試し、AI エージェント 3 体が並行して作業する場面を想定したサンプルで効果を測ります。

先に結果をまとめると、次のようになりました。

- GUI の Editor で作業コピーを初めて開く時間は、通常の worktree の約 164 秒から約 39 秒に縮んだ
- インポートは 3,452 件から 0 件（ローカルのキャッシュから 38 件）になり、インポートの段階は 84.2 秒から 1.8 秒になった
- スクリプトのコンパイルは作業コピーごとに走り、3 つの作業コピーを同時に開くとコンパイルは約 40 秒から約 100 秒に延びた
- 作業コピー 1 つが専有するディスクは、約 1.4 GiB から約 0.2〜0.3 GiB に減った

確認した環境は次のとおりです。

- マシン: Apple M4（10 コア）、メモリ 24 GB、macOS 27.0.1（APFS）
- Unity 6000.7.0f1、unity-worktree-cow v0.3.6、git 2.54.0
- GUI の Editor と batchmode（`-batchmode -nographics -quit`）の両方で開いて計測した
- GUI の Editor での計測は各 1 回

## git worktree と Unity の Library

### git worktree が共有する範囲

[git worktree](https://git-scm.com/docs/git-worktree) は、1 つのリポジトリに複数の作業ツリーを結び付ける機能です。
公式ドキュメントでは、追加した作業ツリーを "linked worktree" と呼び、`HEAD` や `index` のような作業ツリーごとのファイルを除いて、リポジトリを共有すると説明しています。
エージェントごとに branch と作業ディレクトリを分けられるので、同じファイルを同時に書き換える心配がありません。

ただし、共有されるのは git が管理しているものだけです。
`.gitignore` で外したファイルは、追加した作業ツリーには入りません。

### インポート結果のキャッシュとしての Library

Unity の [Asset Database のドキュメント](https://docs.unity.com/en-us/engine/6000.7/manual/assets-and-media/asset-database/contents)では、元のファイルを source asset、インポートした結果を artifact と呼んでいます。
Asset Database は `Library` フォルダーにある 2 つのデータベースで、次の役割を持ちます。

| データベース | 役割 |
| --- | --- |
| Source Asset Database（`Library/SourceAssetDB`） | source asset のメタ情報を持ち、ファイルが変更されたかの判定に使う |
| Artifact Database（`Library/ArtifactDB`） | 各 source asset のインポート結果の情報を持つ |

同じページでは、artifact を「source asset からいつでも作り直せるのでキャッシュとして扱う」と説明し、これらのデータベースをバージョン管理から外すよう注意しています。
そのため、`git worktree add` で作った作業コピーには `Library` が無く、Unity は初めて開いた時にすべてのアセットとパッケージをインポートし直します。
作業コピーを 3 つ作れば、この全インポートが 3 回走り、`Library` も 3 つ分ディスクを使います。

![通常の git worktree で作業コピーを作った場合のディスク上のブロック](cow-before.svg)

この記事のサンプルで言うと、`agent/spawner` と `agent/combo` の作業コピーは、どちらも全アセットをインポートし直し、それぞれ約 1.4 GiB を専有します。
main の `Library` はすでにあるのに、作業コピーからは使えません。

インポート結果を共有する公式の仕組みとしては、[Unity Accelerator](https://docs.unity.com/en-us/engine/6000.7/manual/assets-and-media/importing-caching-assets/unity-accelerator) があります。
Accelerator は、インポート結果やシェーダーのコンパイル結果をキャッシュし、同じ処理をマシンごとに繰り返さないようにするサーバーです。
unity-worktree-cow は、同じマシンの同じボリュームにある作業コピーどうしで、`Library` そのものを複製する点が異なります。

## unity-worktree-cow の仕組み

unity-worktree-cow（以下 uwt）は、本体の bash スクリプトと計測用の補助スクリプト、エージェント向けの `SKILL.md` などで構成されています。
主なコマンドは次のとおりです。

| コマンド | 役割 |
| --- | --- |
| `doctor` | ボリュームが CoW で複製できるか、Editor が閉じているかなどを確かめる |
| `seed` | 作業ツリーと `Library` を、作業コピーの複製元になるスナップショットとして `.git/uwt/golden` に保存する |
| `new BRANCH` | スナップショットを CoW で複製して作業コピーを作り、指定した branch にリセットする |
| `list` | 作業コピーの一覧と、`Library` がどこから来たかを表示する |
| `measure` | 作業コピーごとに専有しているディスクを数える |
| `remove PATH` | 作業コピーを削除する |

uwt はこのスナップショットを golden と呼び、コマンドの出力にもこの名前で出てきます。

### APFS のクローンによるブロックの共有

macOS では、複製に `cp -c` を使います。
`cp` の man ページによると、`-c` は clonefile(2) でファイルをコピーするオプションです。
clonefile(2) の man ページでは、クローンしたファイルが元のファイルとデータブロックを共有し、以後どちらかに書き込むとその変更は書き込んだファイルだけのものになる（copy-on-write）と説明しています。

つまり、複製した直後の作業コピーはディスクをほとんど使わず、Unity やエージェントが書き換えた部分だけが専有になります。

![uwt で作業コピーを作った場合のディスク上のブロック](cow-after.svg)

uwt では、main から `seed` で作ったスナップショットを、`agent/spawner` と `agent/combo` の作業コピーへクローンします。
各作業コピーは、それぞれ独立したファイルとして `Library` を持ちます。
ディスク上では、テクスチャや Artifact Database のような未変更の部分のブロックを共有し、作業コピーを開いた時に作り直される `Bee` や `BurstCache`、エージェントが足したスクリプトだけが、各作業コピーの専有になります。
ファイルとしては別物なので、ある作業コピーで Unity がデータベースを書き換えても、スナップショットや他の作業コピーの中身は変わりません。
`cp -c` は、クローンできないファイルシステムでは通常のコピーに切り替えますが、uwt は事前にクローンできるかを試し、できないボリュームではコマンド自体を拒否します。

`uwt doctor` の出力には、採用しなかった方法とその理由も書かれています。

![uwt doctor の出力](doctor.png)

- `Library` をシンボリックリンクで共有しない。Unity 6 はロックを `Temp/` に置くので、2 つの Editor が同じ `Library` を開いても排他されない。
- Artifact Database をハードリンクで共有しない。Unity はこれらをメモリマップして書き込むので、共有した作業コピーがすべて壊れる。
- クローンできないボリュームで通常のコピーに切り替えない

### seed と new の処理

スクリプトを読むと、`seed` と `new` は次の手順で動いています。

`seed` は、Editor が閉じていることを確かめてからスナップショットを作ります。

1. `Library/ArtifactDB` が空でないこと、つまり一度インポート済みであることを確かめる
2. Editor が開いていないかを、`Temp/UnityLockfile` や `Library/ArtifactDB` などを開いているプロセスを `lsof` で調べて確かめる
3. 作業ツリーを `cp -Rpc` で複製する。`.git`、`Library`、`Temp`、`Logs`、`UserSettings`、`*.csproj` などは除く。
4. `Library` を複製する。`Bee`、`BurstCache`、`BuildCache`、`ScriptAssemblies`、`Search`、`TempArtifacts`、`VP` は除く。
5. git の index をコピーし、スナップショットとして使える状態にする

`new` は、スナップショットから作業コピーを作ります。

1. `git worktree add --no-checkout` で、ファイルを書き出さずに作業ツリーだけを登録する
2. スナップショットの作業ツリーを新しい作業コピーへクローンし、index をコピーする
3. `git reset --hard` で、指定した branch と違うファイルだけを書き戻し、追跡しているファイルに差分が無いことを確かめる
4. `git clean -xdf` で、追跡していないファイルを消す
5. スナップショットの `Library` をクローンし、`EditorInstance.json` やロックファイルなど、元の Editor の状態を指すファイルを消す

スナップショットから変わっていないアセットは、ファイルの中身と `Library` がそのまま一致するので、Source Asset Database が見ても変更がありません。
そのため、作業コピーを初めて開いた時にインポートが必要なのは、スナップショットと差分があるアセットだけです。
一方、`seed` の手順 4 で `Bee` や `ScriptAssemblies` を除いているので、スクリプトのコンパイルは作業コピーごとにやり直しになります。

## サンプルプロジェクトの準備

計測用に、Unity 6000.7.0f1 で次のプロジェクトを作りました。

- Editor 同梱の URP テンプレート（`com.unity.template.urp-blank`）から作成する
- インポートの負荷を作るため、1024×1024 の PNG を 150 枚（合計約 0.4 GiB）`Assets/Sample/Textures` に置く
- 共通のロジックとして、得点を数える `ScoreCounter` を置く

```csharp
namespace WorktreeCowSample
{
    // 並行開発のサンプルで、各エージェントが共通に使う小さなドメインロジック
    public sealed class ScoreCounter
    {
        public int Score { get; private set; }

        public void Add(int points)
        {
            if (points <= 0) return;
            Score += points;
        }

        public void Reset() => Score = 0;
    }
}
```

uwt の skill フォルダーは、プロジェクトのリポジトリに入れて commit します。
`new` は作業コピーを branch の内容にリセットするので、commit していない skill は作業コピーに入りません。
Claude Code で使う場合は `.claude/skills/` に置きます。

```bash
cp -R unity-worktree-cow/skills/unity-worktree-cow .claude/skills/
git add .claude/skills/unity-worktree-cow
git commit -m "Add unity-worktree-cow skill"
```

`seed` は、プロジェクトを一度 Unity で開いて `Library` ができている状態で、Editor を閉じてから実行します。

```bash
uwt=.claude/skills/unity-worktree-cow/scripts/unity-worktree-cow.sh
$uwt doctor
$uwt seed
```

今回の `seed` は 21,833 ファイルのスナップショットを 7〜18 秒で作りました。

## 3 体のエージェントによる並行開発

ここからは、3 体のエージェントがそれぞれ別の機能を実装する場面を想定します。
次の表のように、branch ごとに担当と追加するファイルを分け、同じファイルを書き換えないようにしました。

| branch | 担当 | 追加するファイル |
| --- | --- | --- |
| `agent/spawner` | ターゲットを一定間隔で出す | `TargetSpawner.cs` |
| `agent/hud` | 得点を画面に出す | `ScoreHud.cs` |
| `agent/combo` | 連続得点の倍率を決める | `ComboRule.cs` |

まず、エージェントごとに作業コピーを作ります。

```bash
$uwt new agent/spawner
$uwt new agent/hud
$uwt new agent/combo
```

作業コピーはリポジトリの隣に `WorktreeCowSample-agent-spawner` のような名前で作られます。
1 つ作るのにかかった時間は 6〜22 秒でした。
次の実行例では、全体の 20 秒のうち 14 秒が `Library` のクローン（21,448 ファイル）です。

![uwt new の出力](new.png)

`uwt list` で見ると、3 つの作業コピーの `Library` が uwt から来ていることが分かります。

![uwt list と git worktree list の出力](list.png)

次に、各作業コピーでエージェントが実装を進めます。
たとえば `agent/combo` の担当は、連続得点の回数から倍率を返すルールを足します。

実装を終えたエージェントは、自分の作業コピーを Unity で開いてコンパイルを確かめます。
`agent/combo` の作業コピーを GUI の Editor で開くと、インポートを待たずにスクリプトのコンパイルへ進み、エラーなく開きました。

各作業コピーで commit したら、main にマージします。
3 体は別々のファイルを足しただけなので、衝突は起きません。

```bash
git merge agent/spawner agent/hud agent/combo
```

マージ後の main も batchmode で開き、コンパイルが通ることを確かめました。
最後に、作業コピーを削除します。
`--delete-branch` は、マージ済みで作業が残っていない branch だけを消します。

```bash
$uwt remove ../WorktreeCowSample-agent-spawner --delete-branch
```

## 計測結果

### GUI の Editor での初回起動時間

通常の `git worktree add` で作った作業コピーと、`uwt new` で作った作業コピーを、GUI の Editor で初めて開いて比べました。
次の表の 1 行目は、起動してから Editor のウィンドウが開くまでの時間です。
2 行目以降はその内訳で、Editor ログの `Asset Pipeline Refresh` から取っています。

| 項目 | 通常の worktree | uwt |
| --- | --- | --- |
| Editor のウィンドウが開くまで | 約 164 秒 | 約 39 秒 |
| Asset Pipeline Refresh の合計 | 148.2 秒 | 21.4 秒 |
| インポート件数 | 3,452 件 | 38 件（すべてローカルのキャッシュから） |
| インポートの段階（ImportOutOfDateAssets） | 84.2 秒 | 1.8 秒 |
| スクリプトのコンパイル（CompileScripts） | 12.3 秒 | 14.7 秒 |

ウィンドウが開くまでの時間は約 164 秒から約 39 秒になり、4 分の 1 ほどに縮みました。
内訳で最も大きく減ったのはインポートの段階で、84.2 秒から 1.8 秒になっています。
一方、スクリプトのコンパイルは 12.3 秒と 14.7 秒で、uwt でも短くなりません。
その結果、uwt では Asset Pipeline Refresh の 21.4 秒のうち、約 7 割をコンパイルが占めています。

表の「38 件」の内訳は Editor ログで確かめられます。

![Editor ログの Asset Pipeline Refresh の比較](refresh-summary.png)

uwt の作業コピーで実際にインポートした件数（actual）は 0 件で、38 件はすべてローカルのキャッシュから取り出していました。

### batchmode での初回起動時間

エージェントが自動で検証する時は batchmode で開くことが多いので、こちらも測りました。
次の表の 1 行目は、起動してから Editor が終了するまでの時間です。

| 項目 | 通常の worktree | uwt |
| --- | --- | --- |
| 開いて終了するまで | 84.7 秒 | 59.0 秒 |
| インポート件数 | 3,452 件 | 0 件 |
| インポートの段階（ImportOutOfDateAssets） | 26.1 秒 | 1.6 秒 |
| スクリプトのコンパイル（CompileScripts） | 36.2 秒 | 40.1 秒 |

全体の時間は 84.7 秒から 59.0 秒になり、短縮は約 26 秒でした。
これは、インポートの段階が 26.1 秒から 1.6 秒に減った分とほぼ同じです。
コンパイルは通常の worktree で 36.2 秒、uwt で 40.1 秒かかり、uwt では全体の約 7 割を占めるので、GUI の Editor ほどは縮みませんでした。
GUI と batchmode でインポートやコンパイルの時間が大きく違う理由は、今回は調べていません。

### 3 つの作業コピーの同時起動

3 つの作業コピーを同時に batchmode で開き、エージェントが一斉に検証する状況を再現しました。

```bash
for a in spawner hud combo; do
  Unity -batchmode -nographics -quit -projectPath ../WorktreeCowSample-agent-$a -logFile $a.log &
done
wait
```

3 つとも終わるまで 136 秒かかりました。
インポートは 3 つとも 0 件でしたが、コンパイルは 1 つだけで開いた時の約 40 秒から約 100 秒に延びています。
3 つのコンパイルが同時に CPU を使うためと考えられます。

エージェントを増やすほどインポートの節約は積み上がりますが、同時に走るコンパイルの待ち時間は延びます。
並行させる数は、マシンのコア数とコンパイルの重さを見て決めるのがよさそうです。

### ディスク使用量

APFS でクローンしたファイルは、`du` では元のサイズで数えられます。
そこで、uwt の `measure` コマンドで、作業コピーごとに専有しているブロックを数えました。

![uwt measure の出力](measure.png)

この出力から、通常の worktree と、開き方の違う uwt の作業コピーを抜き出したのが次の表です。
論理サイズは作業コピーにあるファイルの合計、専有は他の作業コピーと共有していないブロックの量を表します。
ディスクはブロック単位で割り当てられるので、何も共有していない通常の worktree では、専有が論理サイズを少し上回ります。

| 作業コピー | 論理サイズ | 専有 |
| --- | --- | --- |
| 通常の worktree（GUI の Editor で開いた `WorktreeCowSample-plain`） | 1,419 MiB | 1,462 MiB |
| uwt の作業コピー（batchmode で開いた `agent-hud` と `agent-spawner`、それぞれ） | 1,430 MiB | 197 MiB |
| uwt の作業コピー（GUI の Editor で開いた `agent-combo`） | 1,470 MiB | 262 MiB |

論理サイズはどれも約 1.4 GiB で、ほとんど変わりません。
専有は、通常の worktree の 1,462 MiB に対し、uwt では batchmode で開いたものが 197 MiB、GUI の Editor で開いたものが 262 MiB で、5 分の 1 以下に収まっています。

batchmode で開いた時の内訳を見ると、uwt の作業コピーが専有していたのは、主に開いた時に作り直される `Library/Bee`（約 100 MiB）と `Library/BurstCache`（約 94 MiB）でした。
通常の worktree では、`Library/PackageCache`（576 MiB）やテクスチャを置いた `Assets/Sample`（417 MiB）が、作業コピーを作るたびにそのまま増えます。

## 運用上の注意

uwt を使う上で、今回の検証で気付いた点と、ドキュメントに書かれている注意をまとめます。

- Editor を閉じてから `seed` する。uwt は Editor を閉じないので、開いたままだとコマンドを拒否する。
- Unity のバージョンを上げた後や、スナップショットが古くなった時は `seed --force` で作り直す
- スナップショットを作った時のビルドターゲットが作業コピーに引き継がれる。別のプラットフォームでビルドすると切り替えとインポートが走るので、普段ビルドするターゲットで `seed` する。
- `new` は追跡していないファイルを消す。残したいファイルは、リポジトリのルートに置いた `.uwt-keep` に書いて commit するか、`--inherit-untracked` を付ける。
- テンプレートから作ったプロジェクトでは、`doctor` が `Library/BurstCache` を別の環境で作られたものとして警告した。`seed` と `new` は `BurstCache` を複製しないので、作業コピーには持ち込まれない。
- Claude Code が自動で作る worktree は、通常の `git worktree add` によるものなので `Library` が無い。`WorktreeCreate` フックを設定すると、代わりに `uwt new` で作れる。設定例は `HOOKS.md` にある。

## まとめ

unity-worktree-cow を使うと、AI エージェントごとに作業コピーを分けても、アセットのインポートとディスクの増加をほぼ避けられます。
今回の小さなプロジェクトでも、GUI の Editor で開くまでの時間は約 164 秒から約 39 秒に縮みました。
残るのは作業コピーごとのスクリプトのコンパイルで、エージェントを並行させる時は、同時に走るコンパイルが遅くなる点に気を付けると、待ち時間を見積もりやすくなります。
