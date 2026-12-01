# 食材アセット

## バーガー開発画面・優先A

以下18点を `data/ingredients.json` のIDと同じファイル名で用意しました。すべて512×512の透過PNGです。

`bun_plain_top`, `bun_plain_bottom`, `bun_sesame_top`, `bun_sesame_bottom`, `bun_brioche_top`, `bun_brioche_bottom`, `bun_rice_top`, `bun_rice_bottom`, `bun_donut_top`, `bun_donut_bottom`, `beef_patty`, `beef_cutlet`, `bacon`, `lettuce`, `tomato`, `onion`, `cheddar`, `demi`

画像はChatGPT ImageGenで個別に作成しました。ごまバンズ上は先行作成画像を正規ID名・512×512へ整えています。レイヤー接触アンカーと合成状態は未確定のため、台帳状態は `processed` で止めています。採用前に画面内スケール、上下接触面、重なりを確認してください。

台帳は `assets/asset_manifest.food.json` です。

## バーガー積層用レイヤー

優先レイヤー10点（プレーン上下バンズ、牛パティ、ビーフカツ、チェダー、レタス、トマト、赤たまねぎ、キャベツ、デミソース）を `*_layer.png` として追加しました。幅512px、食材別の見かけ幅に整え、`assets/asset_manifest.layers.json` に接触アンカーを登録しています。デミソースは接触面の `demi_layer.png` と前面垂れの `demi_drips.png` に分けています。プレーン上下バンズは、優先Aサムネイルの最終画像から積層用の縦横比に調整しました。

`layers_contact_preview.jpg` は各画像の相対サイズ、`layers_stack_preview.jpg` は classic バーガーの仮合成です。単品と仮合成を見てトマトを薄い正面断面へ直しました。仮合成では上の層がチーズなど中間層を隠すため、ゲーム画面には未統合・未検証です。Claude 側のアンカーと前後描画対応後に、浮き・隠れ・貫通を再確認します。

## 地域食材の画像候補

| ファイル | 用途 | 状態 |
|---|---|---|
| `local_wagyu_steak.png` | `local_wagyu_steak`（`food_local_wagyu_steak`）の仕入れカード | 512×512透過の表示用。元画像 `kakogawa_wagyu.png` を保持。生肉で、既存の加熱後 `wagyu` パティとは別ID。runtime統合待ち |
| `shikata_fig.png` | `shikata_fig`（`food_shikata_fig`） | 512×512透過の表示用。元画像 `shihou_fig.png` を保持。whole-and-cut画像。runtime統合待ち |
| `kakogawa_durum_wheat.png` | 加古川産デュラム小麦の由来素材 | 生穀物のIDは拡張に未定義。デュラムバンズ/パスタの完成状態へ割り当てない |
| `shihou_healthy_rice.png` | 志方健やか米の由来素材 | 生米画像。拡張の志方米ライスバンズとは別用途で、バンズのレイヤーには使わない |

地域食材候補の台帳は `assets/asset_manifest.regional.json` です。元画像はCodexの生成画像フォルダーにも保持しています。
