# アセット・データ・実装品質仕様 v0.1

## 1. 技術方針
Godot 4.xを第一候補とするが、エンジンはUI・合成試作後に確定する。まず画面とシミュレーションを分離し、マスタデータ駆動で実装する。アートは2.5D斜め見下ろし＋アニメ調立ち絵を暫定とする。
推奨構成（エンジン決定後調整）:
- docs/: 仕様、画面モックアップ、仕様変更記録
- data/: ingredients, recipes, side_templates, taste_profiles, synergies, customer_segments, districts, sites, events, equipment
- src/: domain, simulation, ui, rendering, persistence
- assets/: food, containers, characters, shops, map, ui, audio
- tools/: マスタ検証、画像検査、テスト実行
- tests/: unit, integration, scenario, visual
- saves/: ローカルのみ、Git管理外
アセットの元画像、生成メタデータ、採用済みゲーム画像は区別。大量の中間画像やセーブをコミットしない。大容量ファイルは方針決定後Git LFS等を検討。

## 2. 食材画像合成
組み合わせ全数の画像生成を禁止。パーツを積層して完成商品を動的生成する。
- 食材単体：透過PNG、sRGB、512×512基準キャンバス、斜め正面の固定視点、左上固定光源。影の方向と縮尺を統一。背景・皿・文字を含まない。
- バンズは上・下を別画像にする。標準バーガー1個の直径を基準とした共通scaleで描画し、画像ごとの自動トリミングで相対サイズを変えない。
- metadata: asset_id, ingredient_id, variant_id, anchor_top_px, anchor_bottom_px, nominal_width_px, stack_height_px, draw_offset_px, contact_overlap_px, source, license.
- 下面アンカーを直下食材の上面アンカーに合わせる。接触面の自然な重なりを許容。アルファ境界だけで高さを推定しない。
- ソースは薄いレイヤーとして扱い、量差分を用意。半透明・垂れ表現は下層との重なりを検査。
- 調理差分、切り方、分量ごとにアセット変換規則を用意する。分量で単純拡大すると不自然な場合は専用差分または個数変更。
- 完成画像の外接矩形を算出し、アスペクト比を保持して表示枠に収める。巨大バーガーも上部が切れない。
- 合成キャッシュはrecipe_version、asset_version、描画サイズをキーにする。編集時は該当キャッシュのみ無効化。ゲーム実行時に生成AIを要求しない。

初期アセット制作順序：標準ごまバンズ・牛パティ・チェダー・レタス・トマト・ピクルス・ソースで代表完成形を作り、視点、スケール、接続位置を確定。その後カツ、野菜、特殊バンズ、甘味へ拡張する。
サイドは容器、ベース、具材、トッピング、ソース、飲料色、氷を分離。容器ごとに内側マスク、充填位置、前面重ねレイヤーを持つ。トッピングが容器から不自然に浮かない。
合成テスト：標準、ダブル、カツ、ライス、10段、甘味、ソース多め、バケツポテト、トッピングシェイク。透明境界、影、隙間、色、視点、サイズを目視確認。

## 3. その他アセット
店舗：床、壁、窓、入口、厨房機器、レジ、カウンター、テーブル、椅子、看板、駐車場。共通タイルサイズ、論理フットプリント、通行/操作点、描画順を定義。初期は1種類の店舗を完成させてから拡張。
キャラクター：客とスタッフは同じ視点・縮尺、足元アンカーを統一。待機、歩行、注文、調理、配膳、着席、退出。最初は簡易スプライトでも可、採用画像の権利を確認。
立ち絵・イベント：試食SSS/S/A/B/C/F、特殊リアクション、完売、行列、売上達成、祭り、取材。商品は原則合成画像を使い、プレイヤーのレシピとイベント画像が矛盾しないようにする。
マップ：河川・橋・鉄道・道路・建物・田園・臨海部の共通配色、独自の地図を制作。背景と選択可能な地区の論理データを分離。
UI：アイコン、パネル、ボタン、商品カード、通知、グラフ、状態表示を共通化。モックアップを承認後、スタイルガイド、基準余白、文字サイズ、画像枠を確定。
全素材に出典・ライセンス・生成手法・採用版を記録。外部作品のキャラクター・素材を許諾なく製品に使用しない。

## 4. データ契約
JSON等のUTF-8データを採用。schema_version必須、IDは安定したASCII文字列。日本語名は表示専用。数値は範囲検証、参照整合性を起動時/テスト時に検証。
|型|主要フィールド|
|---|---|
|Ingredient|id, name_ja, category, tags, unit, portion_quantity, unit_cost_yen, mass_g, flavor, texture, nutrition, allowed_methods, asset_variants, unlock_id|
|CookingMethod|id, equipment_id, duration_sec, yield_ratio, flavor_delta, texture_delta|
|RecipeVersion|id, recipe_id, version, category, name, ordered_layers/slots, serving_size, price_yen, asset_cache_key|
|Layer|ingredient_id, method_id, quantity, variant_id|
|SideTemplate|id, category, slots, min/max_count, allowed_tags, equipment_ids, container_asset_id|
|SetVersion|id, components[{recipe_version_id, count}], price_yen, packaging_cost_delta_yen|
|TasteProfile|id, category, segment_id, target_vector, weights|
|Synergy|id, tag_a, tag_b, delta, adjacency_required|
|Store|id, site_id, type, equipment, staff_ids, menu_versions, open_hours, reputation|
|InventoryLot|id, store_id, ingredient_id, quantity, unit_cost_yen, expiry_day, reserved_quantity|
|Order|id, store_id, customer_segment, menu_version_id, status, reserved_lots, accepted_at, completed_at, price_snapshot_yen|
|LedgerEntry|id, day, store_id, type, amount_yen, source_id|
|Save|schema_version, master_version, rng_state, game_clock, entities, ledger|
区画等の型は city_map.md を参照。
レシピ例（概念JSON、実装時スキーマ検証）:
```json
{
  "schema_version": 1,
  "id": "burger_double_cheese_v1",
  "recipe_id": "burger_double_cheese",
  "version": 1,
  "category": "burger",
  "name": "ダブルチーズバーガー",
  "ordered_layers": [
    {"ingredient_id":"bun_sesame_bottom","method_id":"toast","quantity":1},
    {"ingredient_id":"beef_patty","method_id":"griddle","quantity":1},
    {"ingredient_id":"cheddar","method_id":"ready","quantity":1},
    {"ingredient_id":"beef_patty","method_id":"griddle","quantity":1},
    {"ingredient_id":"cheddar","method_id":"ready","quantity":1},
    {"ingredient_id":"bun_sesame_top","method_id":"toast","quantity":1}
  ],
  "price_yen": 690
}
```
quantityは各食材マスタの基準単位。上例は1個単位の食材。g/mlの食材はその単位で記録する。

## 5. シミュレーション実装
固定tickまたは離散イベント方式。時間倍率はゲーム時刻の進行だけに作用させ、注文や在庫の重複処理を防ぐ。
注文状態：queued → accepted/reserved → cooking → ready → completed。任意の許可状態から cancelled へ。完了/取消は終端。引当と会計はトランザクション的に処理し、同じイベントIDは再適用しない。
価格やレシピは受注時点の版・スナップショットを参照。食品ロット消費と原価計上は一貫させる。
テスト用にUIを起動せずシミュレーションを実行できる入口を設ける。乱数は明示seedを使用し、描画演出用乱数と分離。
ゲーム状態更新は単一の権威モデルに集約し、UIから直接在庫・資金を書き換えない。

## 6. 品質・受入
単体テスト：評価式境界、原価、相性上限、食材制約、セット循環禁止、在庫引当、金額丸め、需要配分、セーブ移行。
結合テスト：商品開発→メニュー→営業→会計→日次結果、欠品/取消/廃棄、価格改版、複数店舗、ロード再開。
シナリオ：初日チュートリアル、7日経営、30日連続、10店舗、奇抜商品ヒット、競合出店。seed固定で回帰比較。
UIテスト：1280×720と1920×1080、長い日本語名、多数の食材、24層、スクロール、Esc取消、Undo/Redo、キーボードフォーカス。
画像検査：透過PNG、基準サイズ、アンカー範囲、ID重複、欠落、重なり、見切れ。代表レシピのスクリーンショットを保存して比較する。
性能目標（仮）：1080p・標準1店舗60fps、商品変更からプレビュー更新100ms以内、10店舗集計で操作停止を発生させない。実測環境と測定条件を記録する。
各実装PRは仕様への参照、変更点、実行したテスト、未対応項目を記録する。UI変更は実画面スクリーンショットを添付。テスト未実行をPASSと記載しない。
