# 商品画像（完成品）

| Asset | 用途・状態 |
|---|---|
| `fries_wedges.png` | 商品テンプレート `side_fries`。ウェッジ・スパイシー・チーズソースの初期コンボ表示。 |
| `fries_thin.png` | 同テンプレートの細切り・スパイシー・チーズソース表示。ウェッジ版と同じバスケット、視点、画面占有率。 |
| `shake_strawberry.png` | UI05定番コンボ（いちご・クリアカップ・ホイップあり）。 |
| `shake_strawberry_plain.png` | 基礎レシピ `shake_v1`（いちご・クリアカップ・ホイップなし）。 |
| `nuggets_bbq.png` | `nuggets_v1`（ナゲット5個、BBQディップ）。 |
| `salad_mayo.png` | `salad_v1`（レタス、キャベツ、トマト、マヨネーズ）。 |
| `corn_soup.png` | `corn_soup_v1`（150ml、赤いマグ）。 |
| `cola.png` | `cola_v1`（250ml、氷入り透明カップ、赤白ストロー）。 |
| `coffee.png` | `coffee_v1`（200mlブラック、白マグ）。 |
| `sundae.png` | `sundae_v1`（バニラ80g、チョコ15g、ホイップなし）。 |
| `donut_chocolate.png` | `donut_sweet_v1`（チョコグレーズ1個）。 |
| `strawberry_pie.png` | `strawberry_pie_v1`（いちご入り小型ハンドパイ1個）。 |
| `fries_classic.png` | `fries_v1`（100g、細切り、塩のみ）。 |
| `fries_bucket.png` | `bucket_fries_v1`（400g、赤い大型バケツ）。 |
| `fries_chocolate.png` | `choco_fries_v1`（100g、チョコ15g、他の味付けなし）。 |
| `onion_rings.png` | `onion_rings_v1`（5個、ディップなし）。 |
| `orange_juice.png` | `orange_v1`（250ml、氷なし）。 |
| `melon_soda.png` | `melon_v1`（250ml、氷入り）。 |

すべて512×512透過PNG。商品カード縮小（56px）と大きい商品パネルの両方で輪郭が残るよう、正面寄り3/4視点、同じ暖色光、中央配置で揃えています。各画像は基礎レシピの内容・数量・容器を確認して作成しました。UI05商品開発プレビューには、ポテト（定番・カスタム状態3種）、シェイク2種、ほか8テンプレートの計13画像を統合済みです。10テンプレートを実画面で選択し、読込を確認済みです。UI04の層画像は別系統の `prototype/assets/ingredients/*_layer.png` です。

現行の画像は該当レシピ状態専用です。`fries_wedges.png` / `fries_thin.png` はUI05初期コンボ（スパイシー＋チーズ）用、塩味の `fries_v1` は `fries_classic.png` を使い、チョコ/バケツポテトにも専用画像を使います。イベント・商品カードも recipe ID と内容が一致する場合だけ割り当てます。商品カード/イベント枠はrecipe IDと内容に一致する完成画像だけを表示します。`milk_plain_200ml.png` はdrink_milkの牛乳だけ・200ml状態向け候補です。透明な提供用グラスで、検査用ビーカー形状ではありません。通常runtimeへの接続と表示確認が済むまで台帳はprocessedです。

縮小プレビュー: `product_card_preview_56.png`（56px）、`product_card_preview.jpg`（112px、各6枚×3段）。台帳: `assets/asset_manifest.products.json`。

