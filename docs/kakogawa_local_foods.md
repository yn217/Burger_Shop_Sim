# 加古川ご当地食材・地域商品仕様 v0.3 拡張
調査日: 2026-11-29。加古川市・兵庫県・農林水産省・観光協会・生産者等の公開情報を参照。
実際の地域特産品の調査とゲーム用創作レシピを区別する。既存の基本食材58IDを保持し、data/kakogawa_local_foods.json の26ID・18参照レシピを追加する（合計84食材ID、42単品参照レシピ、既存セット2）。上下バンズは別ID。正式な商標使用、共同企画、実在生産者からの仕入れを意味しない。

## 1. 調査結果
- 加古川和牛：市の審査基準を満たす地域ブランド。志方牛も観光協会が加古川のブランド牛として紹介する。高級パティ、ステーキ、牛カツへ応用。両ブランドを同義にしない。
- 加古川の食肉文化：かつめしはビーフカツ・デミグラス系のたれ・米・茹でキャベツが基本。ギュッとメシは味噌漬け牛肉の文化を背景にしたご当地料理。ホルモン鍋も地域の食文化として扱う。牛肉や内臓の全てが市内産とはしない。
- 志方いちじく：志方町のブランド果実。市の紹介では甘さ・香りを活かした料理や加工品にも向く。果実、ジャム風ソース、シェイクに応用。
- デュラム小麦：加古川は国産デュラム小麦の主要産地。県の紹介では乾麺は加古川工場、生パスタは姫路で製造される例がある。原料と製造場所を区別する。ゲーム内デュラム小麦バンズは創作。
- 米：市の給食で市内産米、志方健やか米、紫黒米が利用されている。ベッチの匠米も市の特産品。志方米・紫黒米のライスバンズはゲーム独自の加工品。
- 卵：八幡町の養鶏・農場ブランド卵（オクノの玉子）を参考。トマト：市が紹介するたまとまを参考。商品名の無断利用を避け一般化した名称を採用。
- 味噌：高松味噌の地元製造文化を参考。原料が全て加古川産とは主張しない。
- イチゴ：上荘町の生産者の公開情報を参照。果実やジャム等に展開。ルッコラ・水菜は市の生産者紹介を参照。
- 海苔：尾上町を拠点とする地元養殖・加工業者の情報を確認。加古川沖の海苔を想定する。市広報の2016年の紹介では12〜4月に収穫。ゲーム内乾燥海苔は通年販売。
- ネギニラ・ショウガ等を使う志方の調味料、北部の栗等の果樹園を観光協会情報から参考とした。
- おくるみおやつ：地元果物等を包むスイーツの企画を参考に、果実や栗のデザートを開発。実在企画の名称・ロゴを公式商品として使用しない。
- 周辺地域は別分類：明石鯛・明石だこ、淡路島玉ねぎ、播磨灘産の一般水産物、神戸ビーフ等は、産地を確認した上で別の兵庫県食材拡張へ。加古川産と一括表記しない。地酒は初期の一般向けゲーム内ドリンクに追加しない。

## 2. 拡張食材マスタ
origin_type: city_production=市内/市沖での生産に基づく、city_brand=市の地域ブランド、city_processing=市の加工・製造文化に基づく（原料産地を保証しない）、food_culture=郷土料理・食肉文化由来、fictional_derivative=確認した地域食材を参考にしたゲーム独自加工品。各IDに出典・説明・供給元を保存。
価格、分量、重量、味、食感、保存期限、研究条件はゲーム用仮値であり、現実の価格や食品安全の基準ではない。
|ID|表示名（仮）|由来|原価/基準量|解放|出典|
|---|---|---|---|---|---|
|local_wagyu_patty|加古川和牛パティ|city_production|220円/1個|R5|[wagyu](#sources)|
|local_wagyu_steak|加古川和牛ステーキ|city_production|300円/1個|R5|[wagyu](#sources)|
|shikata_beef_cutlet|志方牛カツ|city_brand|170円/1個|R5|[gyu](#sources)|
|local_beef_hormone|牛ホルモン|food_culture|65円/50g|R5|[gourmet](#sources)、[gyu](#sources)|
|local_miso_beef|味噌漬け牛肉|food_culture|100円/60g|R5|[gyu](#sources)|
|local_egg|加古川のこだわり卵|city_production|40円/1個|R1|[city_food](#sources)、[city2016](#sources)|
|local_oval_tomato|加古川の肉厚トマト|city_production|22円/25g|R1|[city_food](#sources)|
|shikata_fig|志方いちじく|city_production|45円/30g|R1|[fig](#sources)|
|shikata_fig_jam|志方いちじく風ジャム|fictional_derivative|24円/15g|R1|[fig](#sources)|
|local_strawberry|加古川産イチゴ|city_production|48円/30g|R1|[farm](#sources)、[city2026](#sources)|
|local_strawberry_jam|加古川イチゴジャム|fictional_derivative|23円/15g|R1|[farm](#sources)、[city2026](#sources)|
|local_miso|加古川仕込み味噌|city_processing|18円/20g|R1|[city2026](#sources)|
|local_nori|加古川沖の焼き海苔|city_production|12円/2g|R1|[nori](#sources)、[city2016](#sources)|
|local_nori_powder|加古川海苔パウダー|fictional_derivative|9円/2g|R1|[nori](#sources)|
|local_leaf_arugula|加古川産ルッコラ|city_production|15円/15g|R1|[city2016](#sources)|
|local_leaf_mizuna|加古川産水菜|city_production|13円/15g|R1|[city2016](#sources)|
|local_neginira|志方ネギニラ風香味ソース|fictional_derivative|15円/10g|R1|[local_sauce](#sources)|
|local_durum_bottom|加古川デュラム小麦バンズ（下）|fictional_derivative|22円/1個|R1|[pasta](#sources)|
|local_durum_top|加古川デュラム小麦バンズ（上）|fictional_derivative|30円/1個|R1|[pasta](#sources)|
|shikata_rice_bottom|志方米ライスバンズ（下）|fictional_derivative|32円/1個|R1|[rice](#sources)|
|shikata_rice_top|志方米ライスバンズ（上）|fictional_derivative|32円/1個|R1|[rice](#sources)|
|local_blackrice_bottom|紫黒米ライスバンズ（下）|fictional_derivative|38円/1個|R1|[rice](#sources)|
|local_blackrice_top|紫黒米ライスバンズ（上）|fictional_derivative|38円/1個|R1|[rice](#sources)|
|local_pasta|加古川デュラム小麦パスタ|city_processing|55円/100g|R1|[pasta](#sources)、[rice](#sources)|
|local_katsumeshi_demi|かつめし風デミソース|food_culture|20円/20g|初期|[katsu](#sources)|
|local_chestnut|加古川の栗|city_production|40円/30g|R2|[orchard](#sources)|

## 3. 商品例（全てゲーム用創作）
|商品|分類|構成|原価円|売価円|
|---|---|---|---:|---:|
|加古川かつめしバーガー・特製|burger|bun_plain_bottom、cabbage、beef_cutlet、かつめし風デミソース、bun_plain_top|183|720|
|加古川和牛プレミアム|burger|加古川デュラム小麦バンズ（下）、加古川和牛パティ、加古川の肉厚トマト、加古川産ルッコラ、加古川デュラム小麦バンズ（上）|319|1280|
|志方牛ライスかつバーガー|burger|志方米ライスバンズ（下）、cabbage、志方牛カツ、かつめし風デミソース、志方米ライスバンズ（上）|272|1080|
|ホルモン味噌バーガー|burger|bun_sesame_bottom、牛ホルモン、加古川仕込み味噌、志方ネギニラ風香味ソース、cabbage、bun_sesame_top|151|690|
|味噌漬け牛肉ライスバーガー|burger|志方米ライスバンズ（下）、味噌漬け牛肉、加古川産水菜、加古川仕込み味噌、志方米ライスバンズ（上）|205|850|
|加古川たまごバーガー|burger|bun_plain_bottom、beef_patty、加古川のこだわり卵、加古川の肉厚トマト、bun_plain_top|167|550|
|志方いちじくと和牛バーガー|burger|加古川デュラム小麦バンズ（下）、加古川和牛パティ、志方いちじく、志方いちじく風ジャム、加古川デュラム小麦バンズ（上）|351|1380|
|志方いちじくクリームバーガー|burger|bun_brioche_bottom、志方いちじく、whipped_cream、志方いちじく風ジャム、bun_brioche_top|149|580|
|紫黒米の海苔バーガー|burger|紫黒米ライスバンズ（下）、chicken_patty、加古川沖の焼き海苔、加古川仕込み味噌、紫黒米ライスバンズ（上）|161|650|
|加古川パスタバーガー|burger|加古川デュラム小麦バンズ（下）、加古川デュラム小麦パスタ、かつめし風デミソース、加古川デュラム小麦バンズ（上）|137|580|
|加古川海苔ポテト|side|potato、加古川海苔パウダー|52|330|
|かつめし風ポテト|side|potato、beef_cutlet、かつめし風デミソース|178|540|
|志方いちじくサラダ|side|加古川産ルッコラ、志方いちじく、加古川の肉厚トマト|105|420|
|加古川パスタ・デミ仕立て|side|加古川デュラム小麦パスタ、かつめし風デミソース|83|480|
|志方いちじくシェイク|drink|milk、vanilla_ice、志方いちじく、志方いちじく風ジャム|157|480|
|加古川イチゴシェイク|drink|milk、vanilla_ice、加古川産イチゴ|136|480|
|志方いちじくサンデー|dessert|vanilla_ice、志方いちじく|95|450|
|加古川栗クリームドーナツ|dessert|donut、加古川の栗、whipped_cream|110|380|
定番はかつめし、たまご、海苔ポテト。高級は和牛、志方牛カツ。変化球はいちじく和牛、ホルモン、紫黒米海苔、パスタバーガー。サイド、シェイク、デザートでも地域性を出す。
レシピは参考であり、指定の組み合わせ以外も自由に開発できる。初期解放のかつめし風ソースで開始日から地域商品が作れる。初期販売メニューは既存のまま。

## 4. 仕入れ・解放・商圏
架空仕入れ先5種を追加（実在する事業者との取引や提携を示さない）。北部食肉卸 shikata、農産物直売所 kanno、八幡・志方穀物加工所 kanno、市内食品加工所 noguchi、尾上海苔加工所 onoe。kannoは神野・両荘等の既存抽象地区への割当で、実地の住所は示さない。
R1（既存のG1条件）に農産物・米・小麦・海苔・加工品を追加、R2に栗、R5に地域肉類。R5の既存研究費・期間・進行条件は維持。R5解放前の一般食材wagyuは既存R3のまま。全食材を買い占める必要はない。
通常発注・容量・在庫・価格は既存仕様に準拠。各供給元の通常納期1日。初期段階では季節制限を無効、M4から季節限定を有効化。志方いちじくは夏・秋、イチゴは冬・春、栗は秋とする（30日季節のゲーム用設定、実際の出荷期を保証しない）。ジャム・乾燥海苔は通年。季節外に持越した在庫は期限内なら使用可。欠品時は商品の販売可否を表示するがレシピ編集は可。
地域客の好み：localタグを満たす商品は加古川モデルの住民客に商品魅力+5、地域イベント中の対象客に+5（合計+10まで、0〜100にclamp）。試食点への無条件加点はしない。M3以降で導入し、定番品も競争可能な値へ調整する。

## 5. 評価・UI・合成の差分
既存 scoring_and_identity_contract.md の特殊タグを拡張。localは既存ビーフカツ＋デミ条件、または地域肉・野菜・果物・穀物等の主材1人前以上、または地域バンズ上下の組み合わせ、または地域海苔/かつめし風ソース等の特徴的な調味食材1人前以上。重複タグ加点禁止。地域食材を少量だけ追加して繰り返しボーナスを得ない。luxuryは既存wagyuにlocal_wagyu_patty、local_wagyu_steak、shikata_beef_cutletを追加。unusual_bunは地域ライス・紫黒米上下を追加。sweet_savoryの肉・甘味集合に地域肉・果物・ジャム・栗を追加。相性追加候補：和牛＋ルッコラ、牛ホルモン＋味噌、いちじく＋ホイップ。具体ボーナスは評価再計算時に決定し、既存24fixtureは変更しない。
サイドテンプレート差分はJSONに記載。既存ポテト・サラダ・シェイク・サンデー・ドーナツを拡張し、加古川パスタのサイド形式を追加。パスタはMVPで既存savory_burger目標プロファイルを暫定再利用する（高さ・標準重量はside）。パスタ加熱はgriddleの抽象工程、実際の調理方法を示すものではない。
食材一覧に「ご当地」フィルタ、由来区分、地域、解放条件、季節、仕入れ先、原価を表示。地域食材と一般食材を自由に混ぜられる。特産品のブランド説明と創作加工品を区別し、出典の文章・ロゴ・写真の無断転載は行わない。
制作アセットは既存512×512/接続アンカー基準に従う。26IDに台帳行を追加。優先順：かつめしソース、卵、肉厚トマト、和牛パティ、いちじく断面・ジャム、ライス上下・紫黒米上下、海苔、デュラム上下、ホルモン、味噌漬け肉、残り。海苔は薄いレイヤー、果物はスライス面、パスタは積層用と容器用の差分。既存の参照画像を転用せず独自制作。素材・商品名の商標等はリリース前に確認し、必要に応じ一般化。

## 6. データ統合・受入
data/kakogawa_local_foods.json は基礎master_version 0.3.0-draftに対応する追加パック。既存4ファイルを上書きしない。ロード時に拡張を明示的に有効化し、食材ID・レシピ版IDの重複、出典ID、設備、供給元、地区、研究ID、許可調理、スロット差分を検証する。既存レシピ・参照点数・セーブを変えない。拡張未実装時は地域拡張を有効と見せない。アセット未作成はプレースホルダーを明示する。
受入：26ID・18レシピの参照整合性、原価検算、地域食材フィルタ、R1/R2/R5解放、地域供給・在庫・季節判定、合成、local判定の重複防止、既存レシピへの非回帰。地域素材の評価fixture・実売・合成・商標確認は未実施。

<a id="sources"></a>
## 7. 調査出典
- city_food: https://www.city.kakogawa.lg.jp/soshikikarasagasu/chiikishinkobu/norinsuisanka/tokusanhin/45136.html
- wagyu: https://www.city.kakogawa.lg.jp/soshikikarasagasu/chiikishinkobu/norinsuisanka/tokusanhin/45137.html
- fig: https://www.city.kakogawa.lg.jp/soshikikarasagasu/chiikishinkobu/norinsuisanka/tokusanhin/51062.html
- rice: https://www.city.kakogawa.lg.jp/soshikikarasagasu/kyouiku/kakuka/kyoikusomubu/gakumuka/gakkoukyuushokunituite/42107.html
- pasta: https://web.pref.hyogo.lg.jp/ehk08/kakogawabrand.html
- gyu: https://kako-navi.jp/gyu-to-meshi/
- gourmet: https://kako-navi.jp/gourmet.html
- katsu: https://www.maff.go.jp/j/keikaku/syokubunka/k_ryouri/search_menu/menu/40_4_hyogo.html
- city2026: https://www.city.kakogawa.lg.jp/soshikikarasagasu/kikakubu/kikakubukohoka/kouhou/kohokakogawa/kohokakogawabakkunanba/reiwa8nen/tekisutoban/51146.html
- farm: https://fruits-hataya.com/
- nori: https://chizai-portal.inpit.go.jp/supportcase/2019/01/post-761.html
- city2016: https://www.city.kakogawa.lg.jp/soshikikarasagasu/kikakubu/kikakubukohoka/kouhou/kohokakogawa/kohokakogawabakkunanba/heisei28nen/text27/1477635266061.html
- local_sauce: https://kako-navi.jp/souvenir-2-3-2-2.html
- orchard: https://kako-navi.jp/member/business/foods
