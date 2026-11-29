# 商品評価・初期マスタ詳細仕様 v0.2
本書は product_development.md と implementation_and_assets.md の具体化。数値は初期プレイテスト用であり、実測食品情報ではない。

## 1. 食材数量とマスタ
食材使用量 quantity は基準単位の整数（g/ml/個）。UIで「1人前」を選んだとき portion_quantity に変換し、0.5/1/1.5/2人前は整数へ四捨五入、最低1単位。上下バンズは各1個固定。原価は使用量×単位原価を商品全体で合算し最後に円へ丸める。下記の価格は1人前の原価であり、単位原価は price/portion_quantity。浮動小数で金額を積算せず有理数または固定小数を利用する。
標準量 g と記載したものはg、個は別途重量を持つ。飲料ml。バンズ・パティなどの個単位は半分指定不可。調理済歩留まりは表示重量に反映し、仕入れ消費は調理前量で統一。

| ID | 名称 | 分類 | 1人前 | 原価円 | 重量g（概算） | 初期解放 |
|---|---|---|---|---:|---:|---|
| bun_plain_bottom | プレーン下 | bun_bottom | 1個 | 12 | 25 | yes |
| bun_plain_top | プレーン上 | bun_top | 1個 | 18 | 35 | yes |
| bun_sesame_bottom | ごま下 | bun_bottom | 1個 | 14 | 25 | yes |
| bun_sesame_top | ごま上 | bun_top | 1個 | 21 | 35 | yes |
| bun_rice_bottom | ライス下 | bun_bottom | 1個 | 25 | 60 | R1 |
| bun_rice_top | ライス上 | bun_top | 1個 | 25 | 60 | R1 |
| bun_donut_bottom | ドーナツ下 | bun_bottom | 1個 | 30 | 35 | yes |
| bun_donut_top | ドーナツ上 | bun_top | 1個 | 30 | 35 | yes |
| bun_brioche_bottom | ブリオッシュ下 | bun_bottom | 1個 | 22 | 25 | yes |
| bun_brioche_top | ブリオッシュ上 | bun_top | 1個 | 28 | 35 | yes |
| beef_patty | 牛パティ | protein | 1個 | 65 | 75 | yes |
| chicken_patty | 鶏パティ | protein | 1個 | 45 | 75 | yes |
| pork_patty | 豚パティ | protein | 1個 | 52 | 75 | R1 |
| bacon | ベーコン | protein | 20g | 25 | 20 | yes |
| wagyu | 和牛パティ | protein | 1個 | 170 | 85 | R3 |
| beef_cutlet | ビーフカツ | protein | 1個 | 115 | 85 | yes |
| chicken_cutlet | チキンカツ | protein | 1個 | 70 | 85 | yes |
| shrimp_cutlet | エビカツ | protein | 1個 | 90 | 80 | R1 |
| white_fish | 白身魚 | protein | 1個 | 70 | 70 | R1 |
| egg | 卵 | protein | 1個 | 25 | 50 | yes |
| cheddar | チェダー | cheese | 1個 | 18 | 18 | yes |
| mozzarella | モッツァレラ | cheese | 20g | 28 | 20 | R2 |
| blue_cheese | ブルーチーズ | cheese | 20g | 45 | 20 | R2 |
| lettuce | レタス | vegetable | 15g | 10 | 15 | yes |
| tomato | トマト | vegetable | 25g | 15 | 25 | yes |
| onion | 玉ねぎ | vegetable | 15g | 6 | 15 | yes |
| cabbage | キャベツ | vegetable | 20g | 8 | 20 | yes |
| pickle | ピクルス | vegetable | 10g | 7 | 10 | yes |
| avocado | アボカド | vegetable | 30g | 35 | 30 | R2 |
| pineapple | パイナップル | fruit | 30g | 20 | 30 | yes |
| strawberry | イチゴ | fruit | 30g | 35 | 30 | yes |
| anko | あんこ | sweet | 30g | 18 | 30 | R2 |
| whipped_cream | ホイップ | sweet | 30g | 20 | 30 | yes |
| chocolate | チョコ | sweet | 15g | 15 | 15 | yes |
| natto | 納豆 | special | 30g | 18 | 30 | R2 |
| takoyaki | たこ焼き | special | 1個 | 22 | 25 | R2 |
| potato | じゃがいも | side_base | 100g | 35 | 100 | yes |
| nugget | ナゲット | side_base | 1個 | 18 | 20 | yes |
| onion_ring | オニオンリング | side_base | 1個 | 15 | 20 | yes |
| corn_soup | コーンスープベース | soup_base | 150ml | 40 | 150 | yes |
| ketchup | ケチャップ | sauce | 10g | 5 | 10 | yes |
| mayo | マヨ | sauce | 10g | 6 | 10 | yes |
| teriyaki | 照焼 | sauce | 10g | 7 | 10 | yes |
| demi | デミグラス | sauce | 20g | 15 | 20 | yes |
| tartar | タルタル | sauce | 15g | 12 | 15 | R1 |
| hot_sauce | 激辛ソース | sauce | 10g | 10 | 10 | yes |
| bbq | BBQソース | sauce | 10g | 8 | 10 | yes |
| salt | 塩 | seasoning | 1g | 1 | 1 | yes |
| nori_salt | 海苔塩 | seasoning | 2g | 3 | 2 | R1 |
| cola | コーラベース | drink_base | 250ml | 25 | 250 | yes |
| orange_juice | オレンジジュース | drink_base | 250ml | 40 | 250 | yes |
| melon_soda | メロンソーダ | drink_base | 250ml | 30 | 250 | yes |
| coffee | コーヒーベース | drink_base | 200ml | 35 | 200 | yes |
| milk | 牛乳 | drink_base | 200ml | 38 | 200 | yes |
| vanilla_ice | バニラアイス | dessert_base | 80g | 40 | 80 | yes |
| donut | ドーナツ | dessert_base | 1個 | 40 | 60 | yes |
| pie_shell | パイ生地 | dessert_base | 1個 | 35 | 45 | yes |
| sugar | 砂糖 | seasoning | 5g | 2 | 5 | yes |

M1初期解放は上表のyes 42品、後続解放16品を含め58品を初期カタログ目標とする（旧仕様の40種は概数）。R1/R2/R3は研究段階（progression_and_events.md）。上下一対を独立画像/IDとして数えるため、実際の食材の種類数とは異なる。
ソース量は0.5/1/2人前。レシピ具材0〜24層（上下バンズを含め最大26レイヤー）。下/上は同一系統のみを要求しない。試食は評価のみ無料、営業用在庫を消費しない。価格は10〜99990円、10円刻み。売価変更は新メニュー版を作る。

## 2. 味・調理パラメータ
ベクトル順を甘/塩/酸/旨/苦/辛/脂/香と固定（0〜100）。
各食材は以下分類の既定値を継承し、個別override可能。欠落はエラー。個別値が未調整の食材も既定値で実装できる。
|分類|味ベクトル|食感(柔,サク,汁,粘)|厚みmm|
|---|---|---|---:|
|bun上下|25,12,4,15,0,0,15,25|65,15,5,5|上25/下15|
|protein|5,25,3,85,3,0,55,55|35,10,65,10|15|
|cheese|8,50,8,75,3,0,75,55|65,0,10,45|3|
|vegetable|20,5,10,15,4,0,3,20|25,45,70,5|5|
|fruit|80,2,40,5,0,0,2,45|55,20,70,5|8|
|sweet|85,8,3,5,4,0,50,40|70,5,10,40|8|
|special|15,30,10,50,5,0,30,50|50,20,30,30|12|
|side_base|20,15,5,35,3,0,15,25|40,20,25,5|8|
|soup_base|25,35,5,55,0,0,25,35|100,0,80,20|0|
|sauce|30,40,20,30,0,5,35,40|90,0,70,35|2|
|seasoning|5,75,5,15,0,0,0,30|10,0,0,0|1|
|drink_base|50,3,15,5,5,0,2,20|100,0,100,0|0|
|dessert_base|75,10,5,5,0,0,45,35|70,15,15,15|10|
override: ketchup=(55,35,45,25,0,0,2,30), mayo=(5,30,15,20,0,0,90,30), teriyaki=(60,45,5,65,0,0,10,50), demi=(20,30,8,80,5,0,30,60), hot_sauce=(10,45,25,20,5,100,5,85), salt=(0,100,0,0,0,0,0,0), pickle=(10,35,75,10,0,0,0,35), blue_cheese香95, natto香95・粘95, coffee苦75・甘5, chocolate苦35, donut上下甘65・脂45。
調理法ごとに効果を加算してclamp。ready（加熱不要・調理済み）0秒、raw（生食許可のみ）0秒、toast 20秒 香+10サク+15、griddle 60秒 香+15旨+5、fry 90秒 脂+15サク+40、steam 75秒 柔+20、mix 10秒、pour 8秒、bake 90秒、blend 25秒。griddle歩留まり0.85、fry0.90、その他1.0を初期値。生肉・卵は許可リストからready/rawを除外し、ビーフ/鶏パティはgriddle、カツ・ナゲットはfry。食材カテゴリで許可を継承し個別例外を設定（牛乳はpour/blend、バンズtoast/ready等）。

## 3. 評価計算の基準版
profile[k]=Σ(調理後味[k]×重量×強度)/Σ(重量×強度)。ソース強度3、調味料8、その他1。重量ゼロは無効。目標カテゴリは savory burger (甘20,塩30,酸15,旨55,苦5,辛10,脂40,香45)、sweet burger/dessert (65,12,15,12,5,0,35,40)、fried side(18,35,8,40,4,8,40,45)、salad(20,15,20,20,4,0,10,25)、soup(25,30,10,50,4,5,20,40)、drink(50,5,20,5,10,0,5,25)。ユーザーが商品スタイルを選択、客層は目標を補正。極辛などの特殊スタイルも後から追加。
初期式：taste=clamp(100-2×平均絶対距離+synergy-excess,0,100)。従来式のweight合計1を維持し、スケール2を加える。基本味の重みは均等。excess=max(0,辛-75)*0.3+max(0,塩-65)*0.5（辛党ターゲットでは辛味罰なし）。
相性（食材ID/タグの組、重複不可）：牛+チェダー +8、鶏+照焼 +8、魚+タルタル +8、ビーフカツ+デミ +10、豚+パイン +6、あん+バター +10（バターは後続食材）、ベーコン+卵 +6、牛+チョコ -8、納豆+ブルーチーズ -8。合計±20、隣接補正はM4まで0。
食感=clamp(65+調理後サクと汁の平均×0.3-同一具材6層目以降×3,0,100)。
香り=clamp(100-abs(profile香-目標香)*1.2,0,100)。
見た目=clamp(65+異なる色タグ数×5-高さ120mm超過分×0.15,0,100)。色タグ未設定時は分類ごとに1色。
量=clamp(重量/カテゴリ標準重量×65,0,100)。標準g：burger200、side100、drink250、dessert150。
健康=clamp(80-脂×0.6-塩×0.35+野菜重量比×25,0,100)。ゲーム内評価で医療・栄養指標ではない。
食べやすさ=clamp(100-max(0,高さ-70)*0.5-max(0,重量-250)*0.1,0,100)。非バーガーは高さ項を省略し重量閾値はカテゴリ標準×1.25。
話題性=clamp(15+特殊タグ種類×15+max(0,具材数-5)*4+max(0,高さ-100)*0.1,0,100)。特殊タグはsweet_savory, unusual_bun, giant, luxury, local, extreme_spicy, unusual_pair、成立条件をレシピから計算。重複不可。
総合試食ランクの重み・境界は product_development.md §5。計算は小数保持、表示だけ四捨五入。ランクは表示整数で決定（95=SSS等）。価格は別。販売後話題性の増分は毎日0.85倍、味など恒常評価は変えない。
客層ごとの商品魅力は評価9軸（価格満足度含む）を重み付き平均。一般客は taste .30, texture .10, aroma .05, appearance .05, volume .10, health .05, ease .10, novelty .05, price .20。学生はvolume+0.10/novelty+0.05/price+0.05/taste-0.10/health-0.05/ease-0.05。大食いはvolume+0.30/ease-0.10/price-0.10/taste-0.10。辛党・健康・高級等の残りは既定を継承しM3で調整。価格満足=clamp(100-50×max(0,価格/予算-1),0,100)。予算初期値burger学生450/一般650/高級1000、side300、drink250、dessert400、set1000。

## 4. 初期レシピ・テスト
全バーガーは上下バンズ必須。順序は下→上、表では具材のみ。
|ID|バンズ|具材（量省略=1人前）|販売価格|
|---|---|---|---:|
|classic|plain|ketchup, beef_patty, pickle, onion|350|
|double_cheese|sesame|beef_patty, cheddar, beef_patty, cheddar|690|
|teriyaki_chicken|plain|mayo, chicken_patty, teriyaki, lettuce|450|
|katsumeshi|plain|cabbage, beef_cutlet, demi|720|
|tower10|sesame|beef_patty×10, cheddar×3, bbq|1680|
|donut_bacon|donut|beef_patty, bacon, bbq|680|
|strawberry_cream|brioche|whipped_cream, strawberry, chocolate|480|
|hot|plain|beef_patty, hot_sauce×2, cheddar|550|
|empty|plain|なし|100|
|fries|容器|potato, salt（fry）|280|
|bucket_fries|容器|potato×4, salt×2|650|
|choco_fries|容器|potato, chocolate|350|
|nuggets|容器|nugget×5, bbq|320|
|onion_rings|容器|onion_ring×5|280|
|salad|容器|lettuce×3, tomato, cabbage, mayo|350|
|corn_soup|カップ|corn_soup|280|
|cola|カップ|cola|200|
|orange|カップ|orange_juice|250|
|melon|カップ|melon_soda|250|
|coffee|カップ|coffee|250|
|shake|カップ|milk, vanilla_ice, strawberry|380|
|sundae|カップ|vanilla_ice, chocolate|350|
|donut_sweet|袋|donut, chocolate|220|
|apple_like_pie|袋|pie_shell, strawberry, sugar（名称はイチゴパイ）|280|
包装原価：burger10, side8, drink10, dessert10。double_cheeseの原価は35+130+36+10=211円（旧仕様245円は独立した例示であり本値を正とする）。set classic/double等は単品包装をそのまま使う初期仕様、追加包装0円。
試食の期待条件：全評価0〜100、同一条件で不変、タワーは通常より量/話題性が高く食べやすさが低い、甘味カテゴリでイチゴクリームを評価可能、奇抜商品が一律販売不可にならない。具体スコアのgolden値は式実装後に独立計算して記録。バランス調整はデータ変更と回帰テストで行う。
