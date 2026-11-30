# イベント画像

## 全画面モックアップの参照元

| イベントID | ベース画像 | 画面での想定 |
|---|---|---|
| spring_gourmet | assets/mockups/events/14_event_gourmet_fair.png | 汎用地域グルメフェアの全画面モックアップ |
| fig_fair | assets/mockups/events/15_event_fig_harvest.png | 志方いちじく収穫祭の全画面モックアップ |
| autumn_fair | assets/mockups/events/16_event_rice_fair.png | 新米フェアの全画面モックアップ |
| strawberry_fair | assets/mockups/events/19_event_strawberry_fig_sweets.png | スイーツ・いちごフェアの全画面モックアップ |
| egg_tomato_fair | assets/mockups/events/17_event_egg_tomato_fair.png | たまご・トマトフェア |
| meat_offal_fes | assets/mockups/events/18_event_meat_offal_festival.png | 肉とホルモンうまいもん祭 |
| summer_burger_fair | assets/mockups/events/20_event_summer_burger_fair.png | 夏のバーガーフェア |
| spring_new_life | assets/mockups/events/21_event_spring_new_life.png | 春の新生活フェア |
| river_marche | assets/mockups/events/22_event_riverside_marche.png | 河川敷マルシェ |
| river_festival | assets/mockups/events/23_event_riverside_festival.png | 河川敷まつり |
| katsumeshi_fes | assets/mockups/events/24_event_katsumeshi_festival.png | かつめし祭り |

年間カレンダー・告知・結果のレイアウト基準は同じフォルダのモックアップ11・12・13。フェア別の告知・結果は `assets/mockups/events/fair_specific/<fair_id>/` の `announce.png` と `result.png` に、例示値を含む制作時の全画面を保存する。かつめし祭りの結果原画は1671×941で、実行用の画像は1672×941。

全画面モックアップのあるイベントは画像全体をベースとして使い、タイトルのフォントと改行を維持する。実行時に変わる日付・所持金・評価・進捗・商品価格・ミッション状態・効果値だけを重ね、画像中の例示値を隠して二重表示を避ける。背景画像だけしかないイベントが追加された場合は、部分背景で画面を組み立てず、まず全画面モックアップを用意してから可変値の位置を決める。

## 実行用の画像

`announce/<fair_id>.png` と `result/<fair_id>.png` に各11フェアの1672×941の画像がある。日付・売上・順位・進捗などの可変欄はゲームが描画する。告知は固定の対象商品とミッション文を含み、いちじく収穫祭は4件、肉とホルモンうまいもん祭は6件のミッションを載せる。達成マークは画像内のチェック欄に重ねる。

`detail/<fair_id>.png` には元モックアップの可変欄だけを消去した夏フェアとかつめし祭りの画像がある。対応するPNGがない詳細画面の一部は、`tools/make_plates.py evt:<fair_id>` が上の元画像と `prototype/js/event_slots.js` の欄座標から生成する実行用JPEGを使う。

## 背景候補

| 用途 | ファイル | 画面での想定 |
|---|---|---|
| 春の新生活・ご当地フェア | `kakogawa_spring_riverside_fair_bg.png` | イベント詳細の桜背景。商品・情報カード位置を避ける |
| 共通の昼間フェア | `kakogawa_riverside_fair_bg.png` | 河川敷マルシェ、共通の昼間景 |
| 夏のバーガーフェア用背景候補 | `kakogawa_summer_riverside_fair_bg.png` | 全画面EVT10へ移行したため現在は未使用の背景候補 |
| 志方いちじく収穫祭 | `kakogawa_shikata_fig_harvest_bg.png` | EVT05、果樹園と晩夏の収穫会場 |
| 新米フェア | `kakogawa_shikata_rice_fair_bg.png` | EVT06、志方の田園と初秋の会場 |
| 肉とホルモン祭 | `kakogawa_meat_offal_festival_bg.png` | EVT08、秋の夕景と灯りのある広場 |
| いちご・いちじくスイーツフェア | `kakogawa_strawberry_fig_sweets_bg.png` | EVT09、春の河川敷と花の会場 |

背景候補は1672×941。使用先が決まっているものはイベント台帳の確認欄を参照。

対応画面とテーマ要件は `docs/event_mockup_baseline.md`、生成情報・寸法・確認状態は `assets/asset_manifest.events.json` を参照。
