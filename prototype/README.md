# Burger Shop Sim UI prototype

`index.html` をブラウザで開く（`file://` でも動作）か、リポジトリ直下を静的サーバーで配信して `/prototype/index.html` を開く。画面は 1672×941（登録モックアップと同じ座標系）の固定ステージで、ウィンドウに合わせて拡大縮小する。

## 構成

| ファイル | 内容 |
|---|---|
| `scoring.js` | 評価・原価エンジン（v0.3 契約）。`node tools/test_scoring.js` で参照24レシピ＋2セットと照合 |
| `master_data.js` | `data/*.json` の束ね（`node tools/build_master_data.js` で再生成。手で編集しない） |
| `js/app.js` | ステージ拡縮、画面遷移（`#view=<name>`）、画面ごとの上部ナビ、トースト・確認ダイアログ |
| `js/recipe.js` | UI04 バーガー開発（データ駆動、Undo/Redo、並べ替え、分量、評価・原価・客層） |
| `js/screens.js` | UI01 タイトル、UI07 試食結果 |
| `js/dashboard.js` `operation.js` `map.js` `inventory.js` `staff.js` `research.js` `product.js` `plates.js`（日報） | 残りの画面 |
| `placeholder/` | モックアップから切り出した仮画像と「clean plate」（文字・数値・ボタンを消した下地）。`tools/make_placeholders.py` `tools/make_plates.py` で再生成。最終アセットが届いたら差し替える |

画面とモックアップの対応は `../docs/mockup_visual_baseline.md`。URL 末尾に `&overlay` を付けるか Alt+O でモックアップを半透明で重ね、ずれを確認できる。`python tools/shoot.py [view ...]` は headless Chrome で撮影し、モックアップとの重ね合わせ画像を作る。

## 実装済み / 未実装

- 実装済み: 11画面の配置と主要操作、バーガー開発と試食の評価計算（参照値一致）、サイド・ドリンクの原価・評価、地区データによる出店試算、発注リスト、シフト編集と人員判定、研究ツリーの開始・中止。
- 未実装: 客・スタッフ・注文の営業シミュレーション（営業画面とダッシュボードの数値は簡易の動き）、セーブ／ロード、全18画面のうち残り（商品一覧、セット開発、設備、メニュー価格、経営分析、イベント画面群）。
- 画面内の売上・在庫・スタッフ等の数値の一部はモックアップの例示値。
