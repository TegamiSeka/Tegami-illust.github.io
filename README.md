# イラストレーター ポートフォリオ（試作品）

Pinterest風の自動敷き詰め（メーソンリー）と、優先順位による自動並び替えを備えた個人サイト試作品です。

## すぐに見る方法
`index.html` をブラウザ（Chrome / Edge / Safari など）でそのまま開くだけで動作します。

## 作品を追加・優先度を変更する方法
[works.js](works.js) をテキストエディタ（メモ帳やVS Code等）で開き、`WORKS_DATA` に1ブロック追加するだけです。

```js
{
  id: "work-13",
  title: "新作イラスト",
  src: "assets/artworks/new-work.webp",
  priority: 120, // 数字が大きいほど上から優先的に配置されます
  category: "Original",
  year: "2027",
  tools: "CLIP STUDIO PAINT",
  client: "",
  description: "作品の説明文"
}
```

- **配置調整は不要**：画像が縦長でも横長でも、プログラムが自動で隙間なく並べます。
- **試作品バーの非表示**：本番公開時は [works.js](works.js) の `showPrioritySimulator: false` に変更してください。

## 無料で公開するには（独自ドメインなしOK）
1. **Cloudflare Pages** や **GitHub Pages**、**Netlify** などにこのフォルダをそのままアップロードすれば無料で公開できます。
2. お問い合わせフォームを実際に受信できるようにするには、[Formspree](https://formspree.io/) などで無料フォームURLを作成し、`works.js` の `contactFormEndpoint` に貼り付けるだけです。
