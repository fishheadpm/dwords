# 難読語 一問一答アプリ

## ファイル構成
- index.html
- style.css
- app.js
- data.json

## 使い方
1. 4ファイルを同じフォルダに置く
2. GitHub Pages などにアップロードする
3. index.html を開く

## 第1回・第3回を追加する方法
data.json の `series` 配列に、次の形式で追加してください。

```json
{
  "id": "series1",
  "title": "第1回",
  "subtitle": "難読語",
  "questionType": "kanji_to_reading_meaning",
  "items": [
    {
      "kanji": "邂逅",
      "reading": "かいこう",
      "meaning": "思いがけなく出会うこと"
    }
  ]
}
```

id は `series1`, `series2`, `series3` のように重複しない値にしてください。
