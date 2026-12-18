import type { ArticleDraft, TemplateId } from '../types';

export interface ArticleTemplate {
  id: TemplateId;
  label: string;
  description: string;
  createDraft: (today: string, volume: string) => ArticleDraft;
}

const uid = () => Math.random().toString(36).slice(2, 10);

export const ARTICLE_TEMPLATES: ArticleTemplate[] = [
  {
    id: 'article',
    label: '通常記事（技術・エッセイ）',
    description: '一般的な技術解説や体験記・エッセイ向けの標準テンプレート',
    createDraft: (today, volume) => ({
      title: 'Ruby でつくる小さな道具のはなし',
      shortTitle: '',
      volume,
      slug: 'RubySmallTool',
      date: today,
      seriesTag: '',
      extraTags: '',
      summary: 'Ruby を使って日々のちょっとした不便を解決する小さな道具を作った記録です。',
      difficulty: '',
      authors: [
        {
          id: uid(),
          name: 'るびま 太郎',
          github: 'rubima',
          role: '',
          profile: 'Ruby が好きなエンジニア。週末は散歩とコーヒー。',
        },
      ],
      guests: [],
      body: `## はじめに

この記事では、Ruby を使って小さなツールを作ってみた体験を紹介します。

本文中の見出しは \`##\`（H2）から始めてください。\`#\`（H1）は記事タイトルに使われます。

## 実装のポイント

コードブロックは言語名（\`ruby\` など）を添えるとシンタックスハイライトが効きます。

\`\`\`ruby
class Greeter
  def initialize(name)
    @name = name
  end

  def call
    "こんにちは、#{@name} さん！"
  end
end

puts Greeter.new("Rubyist").call
\`\`\`

### 補足と脚注の例

文中での補足は半角の丸括弧 (前後を半角スペースで空けます) や、脚注[^1]を使うと読みやすくなります。

- リスト項目 1
- リスト項目 2
- URL は <https://magazine.rubyist.net/> のように \`<>\` で囲みます

## おわりに

右のプレビューでライト／ダーク表示やスマホ幅の折り返しを確認できたら、右上の「書き出し / PR」から出力してください。

----

[^1]: 脚注を使う場合は、本文末尾に水平線（\`----\`）を置くと区別しやすくなります。
`,
    }),
  },
  {
    id: 'regional',
    label: '地域 Ruby 会議レポート',
    description: 'RegionalRubyKaigi レポート用（(NUM) 自動採番・開催概要付き）',
    createDraft: (today, volume) => ({
      title: 'RegionalRubyKaigi レポート (NUM) 〇〇Ruby会議01',
      shortTitle: '',
      volume,
      slug: 'SampleRubyKaigi01Report',
      date: today,
      seriesTag: 'regionalRubyKaigi',
      extraTags: 'SampleRubyKaigi01Report',
      summary: '2026年12月に開催された 〇〇Ruby会議01 の開催レポートです。',
      difficulty: '',
      authors: [
        {
          id: uid(),
          name: '会議 実行委員',
          github: 'rubima',
          role: '',
          profile: '〇〇Ruby会議01 実行委員。地域の Ruby コミュニティで活動しています。',
        },
      ],
      guests: [],
      body: `## 開催概要

- 開催日：2026年12月1日
- 開催場所：〇〇市民ホール
- 主催：〇〇.rb 実行委員会
- 後援：一般社団法人 日本Rubyの会
- 公式サイト：<https://regional.rubykaigi.org/>
- 公式ハッシュタグ：#samplerb01

---

ここに開催の背景や会場の雰囲気などを書きます。写真はエディタへドラッグ＆ドロップすると自動でリサイズ・EXIF 除去されて挿入されます。

## オープニング

オープニングトークの様子や、当日の参加者数などを紹介します。

## セッション紹介

### 基調講演：タイトル

講演の要旨や印象に残った言葉、会場の反応などをまとめます。

## 懇親会とまとめ

懇親会の様子や、次回に向けたひとことを書いて締めくくります。
`,
    }),
  },
  {
    id: 'interview',
    label: 'インタビュー（Hotlinks 等）',
    description: '聞き手と語り手の対談向け（guests 欄・収録メモ・定義リスト付き）',
    createDraft: (today, volume) => ({
      title: 'Rubyist Hotlinks 【第 XX 回】 〇〇さん',
      shortTitle: '',
      volume,
      slug: 'HotlinksXX',
      date: today,
      seriesTag: 'Hotlinks',
      extraTags: '',
      summary: '〇〇さんに Ruby との出会いや最近の活動についてお話を伺いました。',
      difficulty: '',
      authors: [
        {
          id: uid(),
          name: 'るびま 太郎',
          github: 'rubima',
          role: '聞き手',
          profile: 'るびま編集部。インタビューの聞き手・編集を担当。',
        },
      ],
      guests: [
        {
          id: uid(),
          name: 'ゲスト 花子',
          github: '',
          role: '',
          profile: 'Ruby コミッター / OSS 開発者。',
        },
      ],
      body: `## はじめに

著名な Rubyist にインタビューを行う企画「Rubyist Hotlinks」。今回はゲスト 花子さんにお話を伺いました。

## インタビュー

聞き手
: るびま 太郎 (記事中「太郎」)

語り手
: ゲスト 花子さん (記事中「花子」)

日にち
: 2026年12月

### Ruby との出会い

太郎
: まずは Ruby を使い始めたきっかけを教えてください。

花子
: 最初に触ったのは学生の頃でした。書いていて楽しい言語だなと感じたのを覚えています。

太郎
: そこからコミュニティに参加されるようになったのはいつ頃ですか？

花子
: 地域の Ruby 会議に足を運んだのがきっかけです。発表を聞いて「自分も何か作ってみたい」と思いました。

### 今後の展望

太郎
: これから取り組んでみたいテーマや、読者へのメッセージをお願いします。

花子
: これからも楽しく Ruby を書いていきたいです。ぜひ地域のコミュニティにも遊びに来てください！
`,
    }),
  },
  {
    id: 'book',
    label: '書評・本紹介',
    description: '技術書・Ruby 関連書籍の書評記事向けテンプレート',
    createDraft: (today, volume) => ({
      title: '書評『本のタイトル』',
      shortTitle: '',
      volume,
      slug: 'Book-SampleTitle',
      date: today,
      seriesTag: '',
      extraTags: 'Book',
      summary: '『本のタイトル』を読んで印象に残った章と、どんな Rubyist におすすめかを紹介する書評です。',
      difficulty: '',
      authors: [
        {
          id: uid(),
          name: '書評 太郎',
          github: 'rubima',
          role: '',
          profile: '技術書を読むのが趣味の Rubyist。',
        },
      ],
      guests: [],
      body: `## 書籍情報

- 書名：『本のタイトル』
- 著者：著者名
- 出版社：出版社名
- ISBN：978-4-0000-0000-0

## この本を手に取った理由

どのような課題意識や興味からこの本を読んだのかを書きます。

## 印象に残ったポイント

> 印象的な一節を引用する時はブロッククォートを使います。

具体的な章の内容や、実務で役立った視点を紹介します。

## こんな人におすすめ

- 対象読者 1
- 対象読者 2
`,
    }),
  },
];

export function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getTemplateById(id: TemplateId): ArticleTemplate {
  return ARTICLE_TEMPLATES.find((t) => t.id === id) ?? ARTICLE_TEMPLATES[0];
}
