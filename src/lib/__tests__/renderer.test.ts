import { describe, expect, it } from 'vitest';
import { buildPreviewHtml, preprocessLiquid } from '../renderer';
import type { ArticleDraft } from '../../types';

const draft: ArticleDraft = {
  title: 'プレビューテスト記事',
  shortTitle: '',
  volume: '0067',
  slug: 'PreviewTest',
  date: '2026-12-25',
  seriesTag: 'Hotlinks',
  extraTags: '',
  summary: '',
  difficulty: '中級',
  authors: [
    { id: '1', name: '聞き手 太郎', github: 'rubima', role: '聞き手', profile: '編集部の **聞き手** です。' },
  ],
  guests: [
    { id: '2', name: 'ゲスト 花子', github: '', role: '', profile: 'Ruby コミッター' },
  ],
  body: `## はじめに

![会場]({{base}}{{site.baseurl}}/images/0067-PreviewTest/01.jpg)

[過去記事]({{base}}{% post_url articles/0066/2026-01-01-Sample %})

\`\`\`ruby
puts "hello"
\`\`\`
`,
};

describe('renderer', () => {
  it('resolves local blob URLs and Liquid tags in preprocessLiquid', () => {
    const map = new Map([['01.jpg', 'blob:http://localhost/01']]);
    const out = preprocessLiquid(draft.body, map, 'images/0067-PreviewTest');
    expect(out).toContain('blob:http://localhost/01');
    expect(out).toContain('#post-url-');
  });

  it('renders full rubima article HTML skeleton with renewal.css and fallback', () => {
    const html = buildPreviewHtml({
      draft,
      theme: 'dark',
      cssSource: 'renewal',
      baseUrl: 'https://rubima.github.io/rubima-editor/',
      imageUrlsByFilename: new Map([['01.jpg', 'blob:http://localhost/01']]),
      imageDir: 'images/0067-PreviewTest',
    });

    expect(html).toContain('data-theme="dark"');
    expect(html).toContain('https://rubima-renewal.igiari.workers.dev/css/renewal.css');
    expect(html).toContain('https://rubima.github.io/rubima-editor/fallback-renewal.css');
    expect(html).toContain('Rubyist Hotlinks');
    expect(html).toContain('class="article-body post-body"');
    expect(html).toContain('class="end-box"');
    expect(html).toContain('ゲスト 花子');
    expect(html).toContain('hljs-string');
  });

  it('renders kramdown-compatible footnote markup', () => {
    const html = buildPreviewHtml({
      draft: { ...draft, body: '本文[^1]です。\n\n----\n\n[^1]: 注釈の中身' },
      theme: 'light',
      cssSource: 'bundled',
      baseUrl: 'http://localhost:5173/',
      imageUrlsByFilename: new Map(),
      imageDir: 'images/0067-PreviewTest',
    });

    expect(html).toContain('role="doc-noteref"');
    expect(html).toContain('class="footnote"');
    expect(html).toContain('class="footnotes"');
  });

  it('keeps Hotlinks interview dialogue separate from rec-note metadata block', async () => {
    const { getTemplateById } = await import('../../data/templates');
    const hotlinks = getTemplateById('interview').createDraft('2026-12-25', '0067');
    const html = buildPreviewHtml({
      draft: hotlinks,
      theme: 'light',
      cssSource: 'bundled',
      baseUrl: 'http://localhost:5173/',
      imageUrlsByFilename: new Map(),
      imageDir: 'images/0067-HotlinksXX',
    });

    // 収録メモ（先頭 dt が「聞き手」）と対談本体（先頭 dt が話者名「太郎」）が別々の <dl> になる
    const dlMatches = [...html.matchAll(/<dl>[\s\S]*?<\/dl>/g)].map((m) => m[0]);
    expect(dlMatches.length).toBeGreaterThanOrEqual(2);
    expect(dlMatches[0]).toContain('<dt>聞き手</dt>');
    expect(dlMatches[1]).toContain('<dt>太郎</dt>');
    expect(dlMatches[1]).not.toContain('<dt>聞き手</dt>');
  });
});
