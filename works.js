/**
 * サイト全体の設定・作品データ
 * ---------------------------------------------------------
 * 新しい作品を追加するときは、WORKS_DATA に1ブロック追加して
 * priority（優先度）の数字を決めるだけです。
 * 数字が大きい作品ほど、自動でページの上部へ配置されます。
 */

window.SITE_CONFIG = {
  artistName: "Atelier Sora",
  artistSubtitle: "Illustrator & Background Artist",
  statusText: "2027年1月〜のご依頼受付中",
  statusAvailable: true,
  email: "hello@example.com",
  // Formspree等を使う場合はここにフォーム送信先URLを設定（空文字ならデモ動作）
  contactFormEndpoint: "",
  // 試作品用の「優先度シミュレーター（配置テスト）」を表示するか（本番公開時は false に）
  showPrioritySimulator: true,
  socialLinks: [
    { label: "X (Twitter)", url: "https://x.com/" },
    { label: "Instagram", url: "https://instagram.com/" },
    { label: "pixiv", url: "https://www.pixiv.net/" }
  ]
};

window.WORKS_DATA = [
  {
    id: "work-01",
    title: "夜明け前の屋上 / Before Dawn",
    src: "assets/artworks/art-01-night-rooftop.svg",
    width: 600,
    height: 800,
    priority: 100, // 数字が大きいほど上に表示されます
    category: "Original",
    year: "2026",
    tools: "CLIP STUDIO PAINT",
    client: "",
    description: "都市の静けさと夜明けのグラデーションをテーマにしたオリジナル作品。逆光と窓明かりの対比を意識して描きました。"
  },
  {
    id: "work-02",
    title: "海沿いのローカル線 / Coastal Railway",
    src: "assets/artworks/art-02-summer-rail.svg",
    width: 800,
    height: 500,
    priority: 95,
    category: "Background",
    year: "2026",
    tools: "Photoshop / Procreate",
    client: "MV背景イラスト（架空）",
    description: "夏の入道雲と水平線を走るレトロな電車の背景アート。開放感とノスタルジーを大切にしました。"
  },
  {
    id: "work-06",
    title: "静かな視線 / Editorial Portrait",
    src: "assets/artworks/art-06-character-study.svg",
    width: 600,
    height: 780,
    priority: 92,
    category: "Character",
    year: "2026",
    tools: "CLIP STUDIO PAINT",
    client: "",
    description: "雑誌の挿絵をイメージした人物イラスト。色数を絞り、シルエットの美しさを引き立てています。"
  },
  {
    id: "work-11",
    title: "小説装画案『太陽の書庫』",
    src: "assets/artworks/art-11-book-cover.svg",
    width: 600,
    height: 740,
    priority: 90,
    category: "Client Work",
    year: "2026",
    tools: "Illustrator / Photoshop",
    client: "〇〇出版（サンプル）",
    description: "文庫本の装画を想定したグラフィック寄りのイラストレーション。書店で目を引く配色設計です。"
  },
  {
    id: "work-05",
    title: "雨の日のスケッチブック / Rainy Cafe",
    src: "assets/artworks/art-05-rainy-cafe.svg",
    width: 700,
    height: 525,
    priority: 85,
    category: "Background",
    year: "2025",
    tools: "Procreate",
    client: "",
    description: "雨の日の喫茶店から見た外のにじむ光と、温かい室内空間のコントラストを描いた日常風景。"
  },
  {
    id: "work-04",
    title: "霧の朱鳥居 / Misty Shrine",
    src: "assets/artworks/art-04-shrine-mist.svg",
    width: 540,
    height: 900,
    priority: 82,
    category: "Original",
    year: "2025",
    tools: "CLIP STUDIO PAINT",
    client: "",
    description: "縦長の画面構成を活かした和風ファンタジー風景。水面の映り込みと秋霧の奥行きを表現しました。"
  },
  {
    id: "work-03",
    title: "植物とテラコッタ / Still Life",
    src: "assets/artworks/art-03-botanical-vase.svg",
    width: 600,
    height: 600,
    priority: 75,
    category: "Client Work",
    year: "2025",
    tools: "Illustrator",
    client: "雑貨ブランドコラボ（サンプル）",
    description: "ポストカードやパッケージ展開を想定したスクエア構図のボタニカルイラスト。"
  },
  {
    id: "work-07",
    title: "砂漠の天文台 / Desert Observatory",
    src: "assets/artworks/art-07-desert-observatory.svg",
    width: 840,
    height: 460,
    priority: 70,
    category: "Background",
    year: "2025",
    tools: "Photoshop",
    client: "ゲーム背景コンセプト（サンプル）",
    description: "薄明の砂漠に佇む古い天文台。横長ワイド構図で空の広がりを演出しています。"
  },
  {
    id: "work-09",
    title: "光の温室 / Morning Greenhouse",
    src: "assets/artworks/art-09-greenhouse.svg",
    width: 600,
    height: 840,
    priority: 65,
    category: "Original",
    year: "2025",
    tools: "CLIP STUDIO PAINT",
    client: "",
    description: "朝の光が差し込むガラス温室。植物の重なりと柔らかな空気感を意識しました。"
  },
  {
    id: "work-08",
    title: "蓮池の錦鯉 / Quiet Pond",
    src: "assets/artworks/art-08-koi-pond.svg",
    width: 600,
    height: 600,
    priority: 60,
    category: "Original",
    year: "2024",
    tools: "Procreate",
    client: "",
    description: "俯瞰視点で水面の波紋と色彩の対比を描いた作品。"
  },
  {
    id: "work-12",
    title: "空の灯台島 / Floating Lighthouse",
    src: "assets/artworks/art-12-sky-lighthouse.svg",
    width: 600,
    height: 660,
    priority: 55,
    category: "Character",
    year: "2024",
    tools: "CLIP STUDIO PAINT",
    client: "",
    description: "ファンタジー世界の小さな浮島と灯台。絵本のような柔らかい色合いでまとめました。"
  },
  {
    id: "work-10",
    title: "雪夜の山小屋 / Winter Cabin",
    src: "assets/artworks/art-10-winter-cabin.svg",
    width: 720,
    height: 480,
    priority: 50,
    category: "Background",
    year: "2024",
    tools: "Photoshop",
    client: "",
    description: "深い青の雪夜と、窓から漏れる暖色の灯りをテーマにした季節イラスト。"
  }
];
