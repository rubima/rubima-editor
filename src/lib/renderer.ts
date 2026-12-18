import MarkdownIt, { type PluginSimple } from 'markdown-it';
import footnote from 'markdown-it-footnote';
import deflist from 'markdown-it-deflist';
import attrs from 'markdown-it-attrs';
import hljs from 'highlight.js/lib/core';
import ruby from 'highlight.js/lib/languages/ruby';
import javascript from 'highlight.js/lib/languages/javascript';
import typescript from 'highlight.js/lib/languages/typescript';
import bash from 'highlight.js/lib/languages/bash';
import shell from 'highlight.js/lib/languages/shell';
import yamlLang from 'highlight.js/lib/languages/yaml';
import jsonLang from 'highlight.js/lib/languages/json';
import xml from 'highlight.js/lib/languages/xml';
import cssLang from 'highlight.js/lib/languages/css';
import diff from 'highlight.js/lib/languages/diff';
import sql from 'highlight.js/lib/languages/sql';
import cLang from 'highlight.js/lib/languages/c';
import rust from 'highlight.js/lib/languages/rust';
import go from 'highlight.js/lib/languages/go';
import python from 'highlight.js/lib/languages/python';
import markdownLang from 'highlight.js/lib/languages/markdown';
import { SERIES_MAP } from '../data/series';
import type { ArticleDraft, AuthorEntry, CssSource, PreviewTheme } from '../types';
import { normalizeVolume } from './markdown';

hljs.registerLanguage('ruby', ruby);
hljs.registerLanguage('rb', ruby);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('shell', shell);
hljs.registerLanguage('console', shell);
hljs.registerLanguage('yaml', yamlLang);
hljs.registerLanguage('yml', yamlLang);
hljs.registerLanguage('json', jsonLang);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('erb', xml);
hljs.registerLanguage('css', cssLang);
hljs.registerLanguage('diff', diff);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('c', cLang);
hljs.registerLanguage('rust', rust);
hljs.registerLanguage('go', go);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('markdown', markdownLang);
hljs.registerLanguage('md', markdownLang);

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const md = new MarkdownIt({
  html: true,
  linkify: false, // るびまは kramdown autolink: true（<URL> 形式）。生 URL はリンク化しない本番挙動に合わせる
  typographer: false,
  highlight(str: string, lang: string): string {
    const cleanLang = lang.trim().toLowerCase().split(/\s+/)[0] ?? '';
    if (cleanLang && hljs.getLanguage(cleanLang)) {
      try {
        const result = hljs.highlight(str, { language: cleanLang, ignoreIllegals: true });
        return `<pre class="highlight"><code>${result.value}</code></pre>`;
      } catch {
        // fallback below
      }
    }
    return `<pre class="highlight"><code>${escapeHtml(str)}</code></pre>`;
  },
})
  .use(footnote)
  .use(deflist)
  .use(attrs as unknown as PluginSimple);

// 脚注のマークアップを本家 kramdown（sup[role="doc-noteref"] > a.footnote、div.footnotes）に揃える
md.renderer.rules.footnote_ref = (tokens, idx) => {
  const id = String(tokens[idx].meta.id + 1);
  const subId = tokens[idx].meta.subId > 0 ? `:${tokens[idx].meta.subId}` : '';
  return `<sup id="fnref:${id}${subId}" role="doc-noteref"><a href="#fn:${id}" class="footnote" rel="footnote">${id}</a></sup>`;
};
md.renderer.rules.footnote_open = (tokens, idx) => {
  const id = String(tokens[idx].meta.id + 1);
  return `<li id="fn:${id}" role="doc-endnote">`;
};
md.renderer.rules.footnote_anchor = (tokens, idx) => {
  const id = String(tokens[idx].meta.id + 1);
  const subId = tokens[idx].meta.subId > 0 ? `:${tokens[idx].meta.subId}` : '';
  return ` <a href="#fnref:${id}${subId}" class="reversefootnote" role="doc-backlink">&#8617;&#xfe0e;</a>`;
};
md.renderer.rules.footnote_block_open = () => '<div class="footnotes" role="doc-endnotes"><ol>\n';
md.renderer.rules.footnote_block_close = () => '</ol></div>\n';

const profileMd = new MarkdownIt({
  html: false,
  linkify: false,
  typographer: false,
});

const GITHUB_ICON_SVG =
  '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>';

const CHEVRON_UP_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 8l-6 6 1.41 1.41L12 10.83l4.59 4.58L18 14z"/></svg>';

export const CSS_SOURCE_URLS: Record<CssSource, string> = {
  renewal: 'https://rubima-renewal.igiari.workers.dev/css/renewal.css',
  production: 'https://magazine.rubyist.net/css/renewal.css',
  bundled: '',
};

/**
 * 本文中の Liquid 記法・画像パスをプレビュー用に解決する
 */
export function preprocessLiquid(
  rawBody: string,
  imageUrlsByFilename: Map<string, string>,
  imageDir: string,
): string {
  let out = rawBody.replace(/^\s*\{%\s*include\s+base\.html\s*%\}\s*\n?/, '');

  // {{base}}{{site.baseurl}}/images/... の解決
  out = out.replace(
    /\{\{\s*base\s*\}\}(?:\{\{\s*site\.baseurl\s*\}\})?\/images\/([^\s)"'>]+)/g,
    (_m, relPath: string) => {
      const filename = relPath.split('/').pop() ?? relPath;
      const localUrl =
        imageUrlsByFilename.get(relPath) ??
        imageUrlsByFilename.get(filename) ??
        imageUrlsByFilename.get(`${imageDir}/${filename}`);
      if (localUrl) return localUrl;
      return `https://magazine.rubyist.net/images/${relPath}`;
    },
  );

  // {% post_url ... %}
  out = out.replace(
    /(?:\{\{\s*base\s*\}\})?\{%\s*post_url\s+([^%]+?)\s*%\}/g,
    (_m, target: string) => `#post-url-${encodeURIComponent(target.trim())}`,
  );

  // {% post_title ... %}
  out = out.replace(
    /\{%\s*post_title\s+([^%]+?)\s*%\}/g,
    (_m, target: string) => `[記事タイトル: ${target.trim().split('/').pop()}]`,
  );

  // {% post_link ... %}
  out = out.replace(
    /\{%\s*post_link\s+([^%]+?)\s*%\}/g,
    (_m, args: string) => {
      const parts = args.trim().split(/\s+/);
      const label = parts.slice(1).join(' ') || parts[0];
      return `[${label}](#post-link)`;
    },
  );

  // {% isbn ... %} / {% isbn_image* ... %}
  out = out.replace(
    /\{%\s*isbn_image(?:_right|_left)?\s+['"]?([^'"%\s]+)['"]?\s*%\}/g,
    (_m, isbn: string) => `<span class="preview-liquid-badge">書影 ISBN: ${escapeHtml(isbn)}</span>`,
  );
  out = out.replace(
    /\{%\s*isbn\s+['"]([^'"]+)['"]\s*,\s*['"]([^'"]+)['"]\s*%\}/g,
    (_m, _isbn: string, title: string) => `<a href="#isbn">${escapeHtml(title)}</a>`,
  );

  return out;
}

function getInitial(name: string): string {
  const trimmed = name.trim();
  return trimmed ? Array.from(trimmed)[0] : '?';
}

function renderAuthorFace(a: AuthorEntry): string {
  const initial = escapeHtml(getInitial(a.name));
  const gh = a.github.trim().replace(/^@/, '');
  if (gh) {
    const src = `https://github.com/${encodeURIComponent(gh)}.png?size=48`;
    return `<img src="${src}" alt="" loading="lazy" data-initial="${initial}" onerror="var s=document.createElement('span');s.className='noface';s.textContent=this.dataset.initial;this.replaceWith(s)">`;
  }
  return `<span class="noface">${initial}</span>`;
}

function renderAuthorNames(list: AuthorEntry[]): string {
  return list.map((a) => escapeHtml(a.name.trim())).join('・');
}

function renderAuthorLinks(a: AuthorEntry): string {
  const gh = a.github.trim().replace(/^@/, '');
  if (!gh) return '';
  return `<span class="sign-links"><a href="https://github.com/${encodeURIComponent(gh)}" target="_blank" rel="noopener" aria-label="GitHub">${GITHUB_ICON_SVG}${escapeHtml(gh)}</a></span>`;
}

function renderRailAuthor(byline: AuthorEntry[], guests: AuthorEntry[]): string {
  if (byline.length === 0 && guests.length === 0) return '';
  const shown = byline.slice(0, 2);
  const rest = byline.slice(2);

  let html = '<div class="rail-author">';
  if (byline.length > 0) {
    html += '<p class="rail-author-label">書いた人</p>';
    for (const a of shown) {
      const roleHtml = a.role.trim() ? `<span class="who-role">${escapeHtml(a.role.trim())}</span>` : '';
      html += `<div class="who">${renderAuthorFace(a)}<span class="who-name">${escapeHtml(a.name.trim())}${roleHtml}</span></div>`;
    }
    if (rest.length > 0) {
      const stack = rest.slice(0, 5).map(renderAuthorFace).join('');
      html += `<a class="rail-more" href="#written-by"><span class="chip-stack">${stack}</span><span class="rail-more-label">ほか ${rest.length} 人</span></a>`;
    }
  }
  if (guests.length > 0) {
    const stack = guests.slice(0, 6).map(renderAuthorFace).join('');
    html += `<p class="rail-author-label">登場する人</p><a class="rail-guests" href="#guests"><span class="chip-stack">${stack}</span><span class="rail-guests-names">${renderAuthorNames(guests)}</span></a>`;
  }
  html += '</div>';
  return html;
}

function renderProfileHtml(profile: string): string {
  const trimmed = profile.trim();
  if (!trimmed) return '';
  // 本家 _plugins/author_note.rb 同様に表誤認を避けるため行頭以外の | をエスケープ
  const escaped = trimmed
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => (l.startsWith('|') ? l : l.replace(/(?<!\\)\|/g, '\\|')))
    .join('\n');
  return profileMd.render(escaped).trim();
}

function renderEndBox(byline: AuthorEntry[], guests: AuthorEntry[]): string {
  if (byline.length === 0 && guests.length === 0) return '';
  let html = '<div class="end-box">';
  if (byline.length > 0) {
    html += '<p class="author-note-title" id="written-by">書いた人</p><div class="author-grid">';
    for (const a of byline) {
      const roleHtml = a.role.trim() ? `<span class="sign-role">${escapeHtml(a.role.trim())}</span>` : '';
      const noteHtml = renderProfileHtml(a.profile);
      html += `<div class="author-entry"><div class="article-sign">${renderAuthorFace(a)}<p class="sign-name"><span>${escapeHtml(a.name.trim())}${roleHtml}</span>${renderAuthorLinks(a)}</p></div>${noteHtml ? `<div class="article-body author-note">${noteHtml}</div>` : ''}</div>`;
    }
    html += '</div>';
  }
  if (guests.length > 0) {
    html += '<p class="author-note-title" id="guests">登場する人</p><div class="author-grid">';
    for (const g of guests) {
      const noteHtml = renderProfileHtml(g.profile);
      html += `<div class="author-entry"><div class="article-sign">${renderAuthorFace(g)}<p class="sign-name"><span>${escapeHtml(g.name.trim())}</span>${renderAuthorLinks(g)}</p></div>${noteHtml ? `<div class="article-body author-note">${noteHtml}</div>` : ''}</div>`;
    }
    html += '</div>';
  }
  html += '</div>';
  return html;
}

// highlight.js のクラスを本家 css/renewal.css の --code-* トークンへ繋ぐ薄いマッピング
const HLJS_TOKEN_BRIDGE_CSS = `
.highlight .hljs-comment, .highlight .hljs-quote { color: var(--code-comment); font-style: italic; }
.highlight .hljs-keyword, .highlight .hljs-selector-tag, .highlight .hljs-operator, .highlight .hljs-tag, .highlight .hljs-deletion { color: var(--code-keyword); }
.highlight .hljs-string, .highlight .hljs-regexp, .highlight .hljs-addition { color: var(--code-string); }
.highlight .hljs-regexp { color: var(--code-regex); }
.highlight .hljs-symbol, .highlight .hljs-bullet { color: var(--code-symbol); }
.highlight .hljs-number, .highlight .hljs-literal, .highlight .hljs-subst { color: var(--code-number); }
.highlight .hljs-title.class_, .highlight .hljs-class .hljs-title, .highlight .hljs-type, .highlight .hljs-built_in { color: var(--code-constant); }
.highlight .hljs-title.function_, .highlight .hljs-function .hljs-title, .highlight .hljs-section { color: var(--code-function); }
.highlight .hljs-variable, .highlight .hljs-attr, .highlight .hljs-attribute, .highlight .hljs-property { color: var(--code-variable); }
.highlight .hljs-strong { font-weight: 700; }
.highlight .hljs-emphasis { font-style: italic; }
.preview-liquid-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: var(--radius-sm, 4px);
  background: var(--color-bg-soft, #f1efe7);
  border: 1px solid var(--color-border, #e4e1d6);
  color: var(--color-text-sub, #726e64);
  font-size: 0.85em;
  font-family: var(--font-mono, monospace);
}
`;

// 本家 js/renewal.js の記事本文 DOM 後処理＋目次自動生成をプレビュー用に抜粋
const PREVIEW_POSTPROCESS_SCRIPT = `
(function () {
  var body = document.getElementById('post-body');
  if (!body) return;

  // 文字を伴う見出しの画像は話者アイコンに
  body.querySelectorAll('h2, h3, h4').forEach(function (h) {
    if (!h.textContent.trim()) return;
    h.querySelectorAll('img').forEach(function (img) { img.classList.add('heading-icon'); });
  });

  // 写真だけの段落は .img-row / .photo-row
  body.querySelectorAll('p').forEach(function (p) {
    var kids = Array.prototype.slice.call(p.children);
    if (kids.length < 2 || p.textContent.trim()) return;
    var only = kids.every(function (k) {
      return k.tagName === 'IMG' || (k.tagName === 'A' && k.children.length === 1 && k.firstElementChild.tagName === 'IMG');
    });
    if (!only) return;
    p.classList.add('img-row');
    if (!p.querySelector('img.right, img.left, img[class=""]')) p.classList.add('photo-row');
  });

  // コードブロック先頭・末尾の空行をトリム
  body.querySelectorAll('pre > code').forEach(function (code) {
    var first = code.firstChild, last = code.lastChild;
    if (first && first.nodeType === 3) first.nodeValue = first.nodeValue.replace(/^(?:[ \\t]*\\n)+/, '');
    if (last && last.nodeType === 3) last.nodeValue = last.nodeValue.replace(/\\n(?:[ \\t]*\\n)+$/, '\\n');
  });

  // 対談の収録メモ（先頭 dt が「聞き手」）を .rec-note に
  body.querySelectorAll('dl').forEach(function (dl) {
    var dt = dl.querySelector('dt');
    if (dt && dl.firstElementChild === dt && dt.textContent.trim().indexOf('聞き手') === 0) {
      dl.classList.add('rec-note');
    }
  });

  // サイド目次・モバイル目次を自動生成
  var tocs = [document.getElementById('toc'), document.getElementById('side-toc')].filter(Boolean);
  var hs = body.querySelectorAll('h2, h3');
  if (tocs.length && hs.length >= 2) {
    hs.forEach(function (h, i) { if (!h.id) h.id = 'sec-' + i; });
    tocs.forEach(function (toc) {
      var ul = document.createElement('ul');
      hs.forEach(function (h) {
        var li = document.createElement('li');
        li.className = h.tagName.toLowerCase();
        var a = document.createElement('a');
        a.href = '#' + h.id;
        a.textContent = h.textContent;
        li.appendChild(a);
        ul.appendChild(li);
      });
      toc.appendChild(ul);
      toc.hidden = false;
    });
    var tocBox = document.getElementById('toc-box');
    if (tocBox) tocBox.hidden = false;
  }

  // 外部リンクは新しいタブで開く（プレビュー iframe 内で別サイトに飛ばないよう）
  document.querySelectorAll('a[href]').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    if (href.startsWith('#')) return;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
  });
})();
`;

export interface RenderPreviewOptions {
  draft: ArticleDraft;
  theme: PreviewTheme;
  cssSource: CssSource;
  baseUrl: string;
  imageUrlsByFilename: Map<string, string>;
  imageDir: string;
}

/**
 * プレビュー iframe に流し込む完全な HTML ドキュメントを生成する
 */
export function buildPreviewHtml(opts: RenderPreviewOptions): string {
  const { draft, theme, cssSource, baseUrl, imageUrlsByFilename, imageDir } = opts;

  const validAuthors = draft.authors.filter((a) => a.name.trim());
  const mainAuthors = validAuthors.filter((a) => !a.role.trim());
  const creditAuthors = validAuthors.filter((a) => Boolean(a.role.trim()));
  const byline = [...mainAuthors, ...creditAuthors];
  const validGuests = draft.guests.filter((g) => g.name.trim());

  const volNum = normalizeVolume(draft.volume);
  const series = draft.seriesTag ? SERIES_MAP.get(draft.seriesTag) : undefined;
  const titleText = draft.title.trim() || '（無題の記事）';

  const processedBody = preprocessLiquid(draft.body, imageUrlsByFilename, imageDir);
  const bodyHtml = md.render(processedBody);

  const kickerParts: string[] = [];
  if (volNum) {
    kickerParts.push(`<span class="kicker-vol"><span class="kicker-num">${escapeHtml(volNum)}</span><span class="kicker-go">号</span></span>`);
  }
  if (series) {
    kickerParts.push(`<span class="kicker-series">${escapeHtml(series.title)}</span>`);
  }
  const kickerHtml = kickerParts.length > 0 ? `<p class="meta-row article-kicker">${kickerParts.join('')}</p>` : '';

  const headAuthors = mainAuthors.length > 0 ? mainAuthors : byline;
  const metaItems: string[] = [];
  if (headAuthors.length > 0) {
    const faces = headAuthors.slice(0, 3).map(renderAuthorFace).join('');
    metaItems.push(`<li class="meta-author"><span class="meta-faces">${faces}</span>${renderAuthorNames(headAuthors)}</li>`);
  }
  metaItems.push(`<li><time datetime="${escapeHtml(draft.date)}">${escapeHtml(draft.date || '公開予定日')}</time> 掲載</li>`);
  if (draft.difficulty.trim()) {
    metaItems.push(`<li>難易度：${escapeHtml(draft.difficulty.trim())}</li>`);
  }

  const railAuthorHtml = renderRailAuthor(byline, validGuests);
  const endBoxHtml = renderEndBox(byline, validGuests);

  const fallbackCssUrl = `${baseUrl.replace(/\/$/, '')}/fallback-renewal.css`;
  const primaryCssUrl = cssSource === 'bundled' ? fallbackCssUrl : CSS_SOURCE_URLS[cssSource];

  return `<!DOCTYPE html>
<html lang="ja" class="js" data-theme="${theme}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400..700&family=Zen+Old+Mincho:wght@600;700&family=Noto+Serif:ital,wght@0,400..700;1,400..700&family=Noto+Serif+JP:wght@400..700&family=Plus+Jakarta+Sans:ital,wght@0,400..800;1,400..800&display=swap" rel="stylesheet">
  <link rel="stylesheet" href="${escapeHtml(primaryCssUrl)}" onerror="this.onerror=null;this.href='${escapeHtml(fallbackCssUrl)}'">
  <style>${HLJS_TOKEN_BRIDGE_CSS}</style>
</head>
<body>
  <main class="article-page">
    <header class="article-chrome article-head">
      <div>
        ${kickerHtml}
        <h1 class="article-title">${escapeHtml(titleText)}</h1>
        <ul class="meta-row article-meta" role="list">
          ${metaItems.join('')}
        </ul>
      </div>
    </header>
    <div class="article-shell">
      <div class="article-main" id="article-main">
        <div class="mobile-rail article-chrome">
          ${railAuthorHtml ? `<div class="mr-box">${railAuthorHtml}</div>` : ''}
          <details class="mr-box mr-toc" id="toc-box" hidden>
            <summary>目次</summary>
            <nav class="rail-toc" id="toc"></nav>
          </details>
        </div>
        <div class="article-rail-col article-chrome">
          <aside class="article-rail">
            <div class="rail-title"><a href="#" tabindex="-1">${escapeHtml(titleText)}${CHEVRON_UP_SVG}</a></div>
            ${railAuthorHtml}
            <nav class="rail-toc" id="side-toc" hidden><h4>目次</h4></nav>
          </aside>
        </div>
        <article class="article-body post-body" id="post-body">
          ${bodyHtml}
        </article>
        <div class="article-chrome article-col article-end">
          ${endBoxHtml}
        </div>
      </div>
    </div>
  </main>
  <script>${PREVIEW_POSTPROCESS_SCRIPT}</script>
</body>
</html>`;
}
