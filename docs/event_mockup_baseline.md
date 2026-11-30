# イベント画面モックアップ基準

イベント関連の画面・演出モックアップを `assets/mockups/events/` に登録する。画面配置、情報の優先順位、操作順序は対応する画像を実装基準とする。画像内の開催日、価格、売上、進捗、報酬量は例示値であり、ゲーム内マスターや計算結果を正とする。

## 1. 画面一覧

| ID | 参照画像 | 画面用途 | 実装上の要点 |
|---|---|---|---|
| EVT01 | `11_event_festival_calendar.png` | イベント年間カレンダー・管理 | 4月〜翌年3月の年間配置、開催中イベント、今後の予定、地域フェアの説明。告知・編集・中止操作を持つ。 |
| EVT02 | `12_event_announcement_modal.png` | イベント発生告知 | イベント名と期間、効果、対象商品、ミッション、会場への移動、後で確認を一画面で示す。背面の経営画面は暗くする。 |
| EVT03 | `13_event_result_report.png` | イベント終了結果 | 総売上、通常時との比較、集客、人気商品、地域貢献度をまとめ、詳細・次イベント・通常営業へ遷移する。 |
| EVT04 | `14_event_gourmet_fair.png` | 地域グルメフェアのトップ | 期間限定メニュー、イベント効果、目標、地域の魅力をまとめた案内を表示する。 |
| EVT05 | `15_event_fig_harvest.png` | 志方いちじく収穫祭 | いちじくを使う期間限定商品、調達・販売ミッション、目玉報酬を扱う。 |
| EVT06 | `16_event_rice_fair.png` | 新米フェア | 志方米・紫黒米を使う限定レシピ、仕入れ、収穫体験、イベントポイント報酬を扱う。 |
| EVT07 | `17_event_egg_tomato_fair.png` | たまご・トマトフェア | 地元食材の紹介、限定バーガー、イベントストーリー、販売チャレンジ、報酬を扱う。 |
| EVT08 | `18_event_meat_offal_festival.png` | 肉とホルモンうまいもん祭 | 和牛・ホルモン・かつめし等の限定商品、特別仕入れ契約、販売ランキング、コンボを扱う。 |
| EVT09 | `19_event_strawberry_fig_sweets.png` | スイーツ・いちごフェア | バーガー、シェイク、ドーナツ、セット等の限定商品とミッション・報酬を扱う。 |
| EVT10 | `20_event_summer_burger_fair.png` | 夏のバーガーフェア詳細 | EVT04の全画面レイアウト・書体を踏襲し、タイトルは意図した2行組み。開催日・金額・進捗・報酬・効果など変動箇所は実データを重ねる。 |
| EVT11 | `21_event_spring_new_life.png` | 春の新生活フェア | 全画面モックアップを作成し、日付・金額・進捗・価格・ミッション・効果は実データで重ねる。 |
| EVT12 | `22_event_riverside_marche.png` | 加古川河川敷マルシェ連動フェア | EVT04相当の全画面レイアウトで作成。タイトルは画像内に組み、変動値は実データで重ねる。 |
| EVT13 | `23_event_riverside_festival.png` | 加古川河川敷まつり | 夜祭りの全画面レイアウトを作成。タイトルは画像内に組み、変動値は実データで重ねる。 |
| EVT14 | `24_event_katsumeshi_festival.png` | かつめし祭り | 加古川名物を主題にした全画面レイアウト。タイトルは画像内に組み、変動値は実データで重ねる。 |

### 現行フェアIDと全画面画像の対応

| data/events.json のID | 全画面画像 |
|---|---|
| spring_gourmet | 14_event_gourmet_fair.png |
| fig_fair | 15_event_fig_harvest.png |
| autumn_fair | 16_event_rice_fair.png |
| strawberry_fair | 19_event_strawberry_fig_sweets.png |
| egg_tomato_fair | 17_event_egg_tomato_fair.png（開催前の詳細画面で確認済み） |
| meat_offal_fes | 18_event_meat_offal_festival.png（開催前の詳細画面で確認済み） |
| summer_burger_fair | prototype/assets/events/summer_burger_fair_screen.png |
| spring_new_life | prototype/assets/events/spring_new_life_screen.png |
| river_marche | prototype/assets/events/river_marche_screen.png |
| river_festival | prototype/assets/events/river_festival_screen.png |
| katsumeshi_fes | prototype/assets/events/katsumeshi_festival_screen.png |

2026-11-30の実画面確認で、spring_gourmet / fig_fair / autumn_fair / strawberry_fair / spring_new_life / summer_burger_fair / river_marche / river_festival / katsumeshi_fes の9画面を全画面モックアップベースで受入済み。確認画像は `.shots/event_spring_gourmet_slots_1672x941.png`、`.shots/event_fig_fair_slots_1672x941.png`、`.shots/event_autumn_fair_slots_1672x941.png`、`.shots/event_strawberry_fair_slots_1672x941.png`、`.shots/event_summer_burger_fair_afterfix_1672x941.png`、`.shots/event_river_marche_afterfix_1672x941.png`、`.shots/event_river_festival_afterfix_1672x941.png`、`.shots/event_spring_new_life_current_1672x941.png`、`.shots/event_katsumeshi_fes_accept_1672x941.png`。タイトル・書体・改行を保持し、可変値を各画面固有の欄へ表示する。全画面モックアップのないイベントを追加する場合は、最初に全画面モックアップを用意してから、可変値だけを差し替える範囲を定める。EVT07/EVT08のモックアップは追加された egg_tomato_fair / meat_offal_fes にそれぞれ対応する。両画面の詳細プレートと可変欄を開催前の現行画面で確認済み（.shots/event_new_detail_review.jpg）。EVT01〜EVT03はそれぞれ `11_event_festival_calendar.png` / `12_event_announcement_modal.png` / `13_event_result_report.png` を実装参照とする。春フェア告知は透過題字ワイド版を組み込んだ実画面 `.shots/event_announce_live_1672x941.png` で題字の幅・欄内収まり・開催期間/状態/商品/報酬/ミッションとの重なりなしを確認済み。ワイド版はevent manifestでintegrated、初版はprocessed。年間カレンダーは `.shots/event_calendar_after_fix_1672x941.png` の実画面で「1年目 4月〜翌年3月」が168×22px欄に14px・一行で収まり、文字切れ/月見出しとの重なりなし、console/pageerrorなしを確認。event manifestのEVT01参照をintegratedへ更新。結果報告画面は合成データでの配置確認のみで、本番結果値の受入根拠にはしない。

EVT05〜EVT09はイベント詳細画面のテーマ別バリエーションである。基本タブ構成と操作場所を共通化し、季節テーマに応じてキービジュアル、対象商品、食材、効果色、ミッション、報酬を差し替える。画像の複数案を一つの画面へ詰め込まない。

## 2. 画面遷移とデータ

年間カレンダー → イベント詳細/準備 → 告知 → 期間中の進行 → 結果レポート → 年間カレンダーまたは通常営業を基本経路とする。告知は後から開き直せる。中止できる場合は中止確認を挟み、既に獲得した報酬や売上を巻き戻さない。

期間、対象地区、対象商品・食材、需要/売上補正、ミッション、達成進捗、イベントポイント、報酬、解放条件はイベントデータから表示する。表示用サンプル値を固定実装しない。同じイベントの効果・報酬は再ロードや再表示で二重適用しない。数値ルールと再発制限は `progression_and_events.md` を参照する。

## 3. アセット分割・制作基準

- 非キャラクターのイベント背景・地域景観・小物は ChatGPT ImageGen で作成する。通常の背景素材には文字・UI・ロゴ・固定商品を焼き込まず、HTMLで描画する。ただしイベント詳細画面の全画面モックアップは、ユーザー指定に従い固定タイトルとその書体・改行を含む画像をベースに使う。開催日・金額・進捗・価格・ミッション状態など変動値だけを実データで上書きし、焼き込みタイトルと重複させない。
- 河川敷マルシェ共通背景、春/夏の河川敷候補、志方いちじく収穫祭・新米フェア・イチゴフェア向けのテーマ背景を作成済み。春/夏の候補2点は現在それぞれ全画面モックアップを使うため未使用・未受入。いちじく/新米/イチゴの詳細画面で実画面表示を確認した（1672×941、背景HTTP 200、console/pageerrorなし）。全画面モックアップが優先される河川敷/肉まつり背景2点は現状の詳細分岐では未使用のため、台帳ではgeneratedを維持する。確認画像は `.shots/event_bg_fig_fair_1672x941.png`、`.shots/event_bg_autumn_rice_fair_1672x941.png`、`.shots/event_bg_strawberry_fig_fair_1672x941.png`。
- イベントの対象商品とセットは完成レシピID単位で販売する。告知・詳細にある固定の商品絵は元の全画面モックアップを使う。限定商品カードと結果の売上TOP3には、対象レシピに対応する完成品画像を1枚ずつ表示する。売上TOP3は売上額で順位を決め、販売実績がある商品のみを掲載する。開発・仕入れでは具材画像を個別に使える。
- キャラクターはイベント背景から分離した透過素材とする。キャラクター生成は指定されたComfyUI/animaの制作手順で行い、ChatGPT ImageGenでは生成しない。
- 地域食材の個別透過素材は調達カードやレシピ素材に再利用できる。食材マスターID、画像ID、ライセンス、寸法、アンカーを台帳で対応付ける。
- 採用前に背景・キャラクター・完成品画像・UIを実画面で確認する。参考画像の情報密度や余白を保ち、文字を小さくして全要素を押し込まない。

## 4. 対応する既存仕様

- 画面UI18と遷移: `ui_and_screen_flow.md`
- 発生条件、期間、クールダウン、効果、再ロード時の重複防止: `progression_and_events.md`
- 画像寸法、透過、品質確認、台帳状態: `asset_production_and_test_plan.md`

この文書は参照画像の登録と要求整理を行うもので、画面実装やアセット採用の完了を意味しない。

2026-11-30: EVT02告知の春の新生活フェア題字は、全画面モックアップ21を参照した透過素材のワイド版 `prototype/assets/events/titles/spring_new_life_title_wide.png` を告知に組み込み、`.shots/event_announce_live_1672x941.png` で文字形・幅556px内の収まり・可変値との非重複を確認済み。event manifestのwide版はintegrated。初版 `spring_new_life_title.png` は可視幅が小さいため未採用/processedを維持する。

EVT02の11フェアは、各詳細モックアップの書体と段組みを参照した正式題字PNGへ接続済み。開催予定の実画面を1672×941で確認し、共通プレートの残存文字形、題字の中心ずれ、開催札のヒーロー画像による隠れが解消した。題字の比較は `.shots/event_announce_all_live_titles_review.jpg`。撮影はゲーム内の予定告知を一時的に投入したもの。
