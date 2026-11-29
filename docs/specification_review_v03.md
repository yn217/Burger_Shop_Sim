# 第2回仕様レビュー v0.3

## 確認・追加
- data/ingredients.json: 58食材、初期44。調理許可・属性・保管を具体化。
- data/recipes_and_methods.json: 24レシピ、2セット、10調理方法。
- data/scoring_reference.json: 24参照評価、目標味、相性。実際に参照計算を行い、具材なしがB評価になる問題を発見。総合39上限に修正（販売は自由）。
- data/city_and_operations.json: 10地区、30区画、16双方向接続（橋2）、13設備、初期店舗・競合。
- scoring_and_identity_contract.md: 評価順序、タグ条件、丸め、署名、話題性の改版悪用防止。
- data_and_persistence_contract.md: 検証、保存対象、取引・tick順序・乱数。
- balance_and_playtest.md: 損益分岐、初期の単品専業赤字問題、固定seedの検証条件。
- 初期店舗 west_01 の面積は固定レイアウト12×8=96タイルを正とする（旧区画面積の例外）。初期設備・資金・営業時間は data/city_and_operations.json を正とする。
- 栄養値は未設定null。未計算の栄養値・カロリー実績を確定値として表示しない。

## 照合結果
取得した4 JSONをパースし、ID・選択した参照整合性・調理許可・正整数数量・原価・セット原価・地区客層重み・参照評価範囲を確認。検出エラー0。
```json
{
  "ingredients": 58,
  "unlocked": 44,
  "methods": 10,
  "recipes": 24,
  "sets": 2,
  "fixtures": 24,
  "districts": 10,
  "sites": 30,
  "equipment": 13,
  "errors": [],
  "rank_counts": {
    "A": 20,
    "B": 3,
    "F": 1
  },
  "scope": "JSON parse, IDs, selected references, cooking permissions, quantities, costs, segment weights and fixture ranges; not formal schema or game runtime tests"
}
```
これは限定的なデータ検査であり、正式JSON Schema検証、全テンプレート制約、ゲーム実装テスト、評価式の独立二重実装検証とは異なる。

## 残る不足と優先順位
P0: M0エンジン選定、目標7画面のモックアップ、食材合成試作、正式スキーマとvalidator、サイドテンプレート全フィールド/研究/イベントのJSON化。
P1: 評価のS/SSS到達性（24参照レシピでは未確認）、30日営業シミュレーションの黒字戦略、客層別好みの調整、設備処理・在庫・セーブの実装テスト。
P1: 加古川実地図との照合・独自マップ背景、代表食材制作、キャラクター・店舗アセットの採用確認。
P2: 150食材拡張、商用家庭用ゲーム品質のUI/演出、長期経営・性能・配布。
すべての数値は設計仮値。実ゲーム・正式アート・地理検証は未完了。v0.3実データおよびv0.3詳細契約は旧v0.1/0.2の同一項目を具体化する。仕様変更はデータ・参照値・テストを同時に更新する。
