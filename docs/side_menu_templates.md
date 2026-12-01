# サイド・飲料・セット編集テンプレート詳細 v0.2

## 1. 共通契約
テンプレートは id, category, style, slots, allowed_methods, container_id, required_equipment を持つ。各slotは id, min_count, max_count, allowed_ingredient_ids, allowed_tags, quantity_min, quantity_max, default_quantity, method を持つ。数量は基準単位、UIの倍率は product_master_and_scoring.md に従い変換。以下のIDリストはM1の許可リスト。M4ではタグによる拡張を許す。未解放食材は選択不可。
商品テンプレートに必須スロットが不足する場合は試食・販売不可。編集中は欠落を表示する。任意スロットは0個可。量の変更はレシピ版に保存。サイドで高さを評価する必要はない。ドリンクの氷量は none/light/normal/much の表示差分、M1では原価・容量計算に影響させない。甘さは砂糖スロットを変更し、飲料ベース自体の既定甘さは変更しない。

## 2. M1テンプレート
|ID|主材（必須、1種）|任意スロット|量上限・調理|
|---|---|---|---|
|side_fries|potato|seasoning 0〜2種（salt/nori_salt/sugar）、sauce 0〜2種（ketchup/mayo/bbq/demi/hot_sauce/chocolate）、topping 0〜2種（beef_cutlet/cheddar）|50〜500g、fry。細/太は画像差分|
|side_nuggets|nugget|sauce 0〜2種（上記）、seasoning 0〜2種|1〜20個、fry|
|side_rings|onion_ring|sauce 0〜2種、seasoning 0〜2種|1〜20個、fry|
|side_salad|lettuce/cabbage|vegetable 0〜4種（lettuce/tomato/onion/cabbage/avocado）、protein 0〜2種（beef_cutlet/chicken_cutlet/egg）、sauce 0〜2種（mayo/tartar）|主材10〜150g、mix、肉/卵は事前加熱|
|side_soup|corn_soup|vegetable 0〜2種（onion/cabbage）、seasoning 0〜1種（salt）|100〜500ml、steam/保温盛付|
|drink_soda|cola/melon_soda|sugar 0〜1、fruit 0〜1種（pineapple/strawberry）|100〜600ml、pour、冷|
|drink_juice|orange_juice|fruit 0〜2種（pineapple/strawberry）、sugar 0〜1|100〜600ml、pour、冷|
|drink_coffee|coffee|milk 0〜100ml、sugar 0〜20g|100〜500ml、pour、温/冷|
|drink_milk|milk|chocolate 0〜30g、sugar 0〜20g|100〜500ml、pour、温/冷|
|drink_shake|milk|vanilla_ice必須40〜160g、fruit 0〜2種、chocolate/whipped_cream各0〜1|100〜400ml、blend、冷|
|dessert_sundae|vanilla_ice|fruit 0〜2種、chocolate/whipped_cream各0〜1|40〜400g、ready|
|dessert_donut|donut|chocolate/whipped_cream/strawberry各0〜1|1〜6個、ready|
|dessert_pie|pie_shell|strawberry必須10〜100g、sugar 0〜20g|1〜4個、bake|
任意スロットの分量は指定なしの場合0.5〜2人前/種（個単位は整数）、必須主材は表の量範囲。複数種枠の同じ食材は数量をまとめる。セットは別編集。
必要設備は工程から導出。fry=フライヤー、steam/保温=スープ保温器（M1はスープ専用加熱工程扱い）、mix=作業台、pour=ドリンク機、blend=ブレンダー、bake=オーブン、ready=作業台。温冷コーヒー/牛乳はM2ではドリンク機の温冷モードで提供。食品安全ルールは個別食材の許可方法が優先。
初期テンプレートは13個（サイド5、飲料5、デザート3）。ドリンクは5商品ではなく5編集形式を用意する。
フライドポテトの切り方を thin/thick とし、ウェッジ・カーリー・ワッフルはM4拡張。トッピングに肉を選んだ場合は独立加熱工程を追加。バケツポテトは400g、チョコポテトはポテト100g+チョコ15g、かつめしポテトはポテト100g+ビーフカツ1+デミ20g。容器サイズは標準量以下normal、それ以上2倍までlarge、超過bucket（飲料はS/M/Lの画像を選択）。シェイクは乳製品の合計量で容器を選択。画像の容器が違っても原価は初期包装固定値を使用、M4で差分導入。

UI05の飲料表示（2026-12-01 Claude、Codex 19:31/20:04への回答）: 飲料のS/M/Lは主材の量を標準1人前と比べて決める（0.8倍以下S、1.4倍以下M、それ超L。コーラ/メロン/オレンジ250ml・コーヒー/牛乳200ml基準）。マスタ商品と量だけが違う飲料は、その商品の完成画像（容器もその商品のもの：ソーダ/ジュースは透明カップ、コーヒーは陶器マグ）を S 0.82倍・M 等倍・L 1.14倍で描き、右上にS/M/L札を出す。具材が違う飲料は「商品画像準備中」。温冷・氷量はM1では表示も選択もしない（§1の表示差分は後回し）。紙カップは試作セットのシェイクの選択肢だけで、画像は無い（準備中表示）。シェイクの 300/420/560ml はカップ容量（牛乳150/200/280ml＋アイス・ホイップ込み）の表示で、主材の牛乳はテンプレートの100〜400ml内なので矛盾しない。専用のS/L画像やミルク（ホット/チョコ）の画像を作るかは任意で、作る場合は上の条件の組み合わせごとに1枚。

## 3. セット
M1はburger 1個必須、side 0〜2個、drink 0〜1個。サイド枠はdessertでも可。単品バーガーだけではセット登録不可（追加商品最低1）。同一サイド2個は可。構成は recipe_version_id + count、入れ子は禁止。名称・価格を自由入力。
売価は10〜99990円の10円刻み。割高・原価割れは警告後登録可。セット売価のみ変更しても単品価格に影響しない。
セットclassic例：classic350円/原価123円、fries280円/原価44円（35+1+8）、cola200円/原価35円、販売価格700円、単品合計830円、原価202円、粗利498円。包装差分0。セットdouble例：double_cheese690円/原価211円、fries280円/44円、cola200円/35円、販売価格990円、原価290円、粗利700円。価格・原価は試作バランス値。
試食総合ランクは構成品のランクを表示し、セット独自の試食ランクはM1では付けない。客層魅力は主商品0.6、サイド平均0.2、飲料0.2（存在しない枠の重みは残りで正規化）。各商品の価格軸を除いて再正規化した魅力を使用し、最終セット魅力=構成魅力×0.8+セット価格満足×0.2。個別栄養評価は参考表示のみ。
セットは旧版固定。構成商品の最新版へ一括更新するボタンを設け、価格/原価/必要設備差分を確認後、新セット版作成。元商品が販売停止でも、セット版の食材/設備が有効ならセット販売可能。レシピの削除はアーカイブ扱いとし参照整合性を維持。

## 4. 受入
各13テンプレートで有効な商品を作成・保存・販売登録できる（営業はM2）。必須スロット、未解放、量上限、異なる調理方法、設備不足をテスト。バケツ、チョコ、かつめしポテト、果物シェイクで完成画像を比較。セット原価202円/290円と粗利を独立計算で確認。構成品の改版・単品販売停止が既存セット版に影響しない。