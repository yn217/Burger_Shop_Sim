# Burger_Shop_Sim

兵庫県加古川市を参考にした架空都市で、自由なバーガー・サイドメニュー開発と店舗経営・チェーン展開を楽しむゲーム。

## 仕様書 v0.3（2026-11-29）

第2回仕様レビューを反映。v0.1の基本方針を維持し、具体的な値・処理・操作は対応するv0.3契約と実データ、次にv0.2詳細仕様を優先する。価格・需要等はプレイテスト用仮値。

| 文書 | 内容 |
|---|---|
| [加古川ご当地食材・地域商品仕様](docs/kakogawa_local_foods.md) | 公開資料に基づく地域食材26ID、創作レシピ18種、仕入れ・季節・評価の拡張 |
| [第2回仕様レビュー](docs/specification_review_v03.md) | 実データ検査、評価・経済課題、残タスク |
| [評価・レシピ同一性契約](docs/scoring_and_identity_contract.md) | 計算順序、特殊タグ、評価参照値、改版 |
| [データ・セーブ契約](docs/data_and_persistence_contract.md) | 検証、保存、復元、取引・乱数 |
| [経営バランス・プレイテスト](docs/balance_and_playtest.md) | 損益分岐、初期の行き詰まり、検証シナリオ |
| [仕様レビュー・決定事項](docs/specification_review.md) | 仕様の不足、修正、優先順位、未確定事項 |
| [ゲーム基本仕様](docs/game_design.md) | コンセプト、営業、経営、UI、ロードマップ |
| [商品開発詳細仕様](docs/product_development.md) | 定番・奇抜・ご当地バーガー、サイド、セット、評価 |
| [初期食材・評価詳細](docs/product_master_and_scoring.md) | 58食材ID（44初期）、レシピ、計算、原価 |
| [サイド・飲料・セット詳細](docs/side_menu_templates.md) | 13編集テンプレート、スロット、数量、セット原価 |
| [店舗営業・経済](docs/store_operations_and_economy.md) | 注文、設備、スタッフ、仕入れ、会計、需要 |
| [街マップ・出店基本](docs/city_map.md) | 加古川を参考にした10地区と出店方針 |
| [マップ・店舗レイアウト詳細](docs/map_and_store_layout.md) | 30区画、道路グラフ、競合、店舗投影 |
| [画面・操作](docs/ui_and_screen_flow.md) | 18画面、遷移、バーガー編集、UI検査 |
| [進行・研究・イベント](docs/progression_and_events.md) | 目標、解放条件、広告、演出 |
| [アセット・実装品質](docs/implementation_and_assets.md) | 画像合成、データ契約、シミュレーション |
| [アセット制作・テスト計画](docs/asset_production_and_test_plan.md) | 制作台帳、品質ゲート、実装順、テストID |

## 初期マスタ v0.3

| ファイル | 内容 |
|---|---|
| [kakogawa_local_foods.json](data/kakogawa_local_foods.json) | 地域拡張26食材ID、18レシピ、5仕入れ先（基礎マスタと合わせ84ID・42単品） |
| [ingredients.json](data/ingredients.json) | 58食材ID、初期44 |
| [recipes_and_methods.json](data/recipes_and_methods.json) | 24レシピ、2セット、10調理法 |
| [scoring_reference.json](data/scoring_reference.json) | 24参照評価、味目標、相性 |
| [city_and_operations.json](data/city_and_operations.json) | 10地区、30区画、13設備、初期店舗 |

仕様設計・初期マスタに加えて、ユーザー承認モックアップを登録し、11画面のUIプロトタイプを実装中。全18画面、完全な営業シミュレーション、経済バランス、最終エンジン選定は未完了。

## Mockup UI prototype

- [Mockup visual baseline](docs/mockup_visual_baseline.md) maps each registered screenshot to its prototype view.
- The prototype entry point is [prototype/index.html](prototype/index.html).
- Reference screenshots are retained in assets/mockups/. Non-character illustrations use ChatGPT ImageGen; the manager character uses a ComfyUI Anima render.
