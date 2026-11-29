# Burger_Shop_Sim

兵庫県加古川市を参考にした架空都市で、自由なバーガー・サイドメニュー開発と店舗経営・チェーン展開を楽しむゲーム。

## 仕様書 v0.2（2026-11-29）

詳細設計レビューを反映。v0.1の基本方針を維持し、具体的な値・処理・操作は対応するv0.2詳細仕様を優先する。価格・需要等はプレイテスト用仮値。

| 文書 | 内容 |
|---|---|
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

現在は仕様設計段階。ゲーム本体、モックアップ、アセット、実行テストは未完成。エンジン、画風、正式タイトル、経済バランス、地図の実地確認は未確定。
