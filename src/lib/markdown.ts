import yaml from 'js-yaml';
import { SERIES_MAP } from '../data/series';
import type { ArticleDraft, AuthorEntry } from '../types';

const uid = () => Math.random().toString(36).slice(2, 10);

export function normalizeVolume(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return '0067';
  return digits.padStart(4, '0').slice(-4);
}

export function getArticleFilename(draft: Pick<ArticleDraft, 'date' | 'volume' | 'slug'>): string {
  const date = draft.date.trim() || '2026-12-25';
  const vol = normalizeVolume(draft.volume);
  const slug = draft.slug.trim() || 'UntitledArticle';
  return `${date}-${vol}-${slug}.md`;
}

export function getArticlePath(draft: Pick<ArticleDraft, 'date' | 'volume' | 'slug'>): string {
  const vol = normalizeVolume(draft.volume);
  return `articles/${vol}/_posts/${getArticleFilename(draft)}`;
}

export function getImageDir(draft: Pick<ArticleDraft, 'volume' | 'slug'>): string {
  const vol = normalizeVolume(draft.volume);
  const slug = draft.slug.trim() || 'UntitledArticle';
  return `images/${vol}-${slug}`;
}

export function buildTagsString(draft: Pick<ArticleDraft, 'volume' | 'seriesTag' | 'extraTags'>): string {
  const tokens: string[] = [];
  const vol = normalizeVolume(draft.volume);
  tokens.push(vol);
  if (draft.seriesTag.trim()) {
    tokens.push(draft.seriesTag.trim());
  }
  for (const t of draft.extraTags.split(/\s+/)) {
    const trimmed = t.trim();
    if (trimmed && !tokens.includes(trimmed)) {
      tokens.push(trimmed);
    }
  }
  return tokens.join(' ');
}

function serializePeople(key: 'authors' | 'guests', list: AuthorEntry[]): string[] {
  const valid = list.filter((p) => p.name.trim() || p.github.trim() || p.profile.trim());
  if (valid.length === 0) return [];
  const lines: string[] = [`${key}:`];
  for (const person of valid) {
    lines.push(`  - name: ${yamlScalar(person.name.trim())}`);
    if (person.github.trim()) {
      lines.push(`    github: ${yamlScalar(person.github.trim().replace(/^@/, ''))}`);
    }
    if (person.role.trim()) {
      lines.push(`    role: ${yamlScalar(person.role.trim())}`);
    }
    if (person.profile.trim()) {
      const profileLines = person.profile.replace(/\r\n/g, '\n').trimEnd().split('\n');
      if (profileLines.length === 1 && !needsBlockScalar(profileLines[0])) {
        lines.push(`    profile: ${yamlScalar(profileLines[0])}`);
      } else {
        lines.push('    profile: |');
        for (const pl of profileLines) {
          lines.push(pl ? `      ${pl}` : '');
        }
      }
    }
  }
  return lines;
}

function needsBlockScalar(str: string): boolean {
  return str.includes('\n') || str.includes('"') || str.includes("'") || str.includes(': ');
}

// YAML で壊れやすい文字（コロン、先頭記号、クォート等）を含む場合は安全にダブルクォートする
function yamlScalar(value: string): string {
  if (value === '') return '""';
  if (/^[\w\u3000-\u9FFF\uF900-\uFAFF\u3040-\u309F\u30A0-\u30FF\-_.()（）【】『』「」・\s]+$/.test(value) &&
      !/^\s|\s$/.test(value) &&
      !/^(true|false|null|yes|no|on|off|\d[\d._-]*)$/i.test(value) &&
      !value.includes(': ')) {
    return value;
  }
  return JSON.stringify(value);
}

/**
 * ドラフトからるびま本番仕様の完全な Markdown（frontmatter + {% include base.html %} + 本文）を生成する
 */
export function buildArticleMarkdown(draft: ArticleDraft): string {
  const lines: string[] = ['---', 'layout: post'];
  lines.push(`title: ${yamlScalar(draft.title.trim())}`);
  if (draft.shortTitle.trim()) {
    lines.push(`short_title: ${yamlScalar(draft.shortTitle.trim())}`);
  }
  // tags は 0067 のようなゼロ埋め号数が YAML で 8 進数化しないよう必ずダブルクォートで囲む
  lines.push(`tags: ${JSON.stringify(buildTagsString(draft))}`);
  if (draft.summary.trim()) {
    lines.push(`summary: ${yamlScalar(draft.summary.trim())}`);
  }
  if (draft.difficulty.trim()) {
    lines.push(`difficulty: ${yamlScalar(draft.difficulty.trim())}`);
  }
  lines.push(...serializePeople('authors', draft.authors));
  lines.push(...serializePeople('guests', draft.guests));
  lines.push('---');
  lines.push('{% include base.html %}');
  lines.push('');

  const cleanBody = draft.body.replace(/\r\n/g, '\n').replace(/^\n+/, '');
  return lines.join('\n') + cleanBody + (cleanBody.endsWith('\n') ? '' : '\n');
}

/**
 * 既存のるびま Markdown（frontmatter 付き）をドラフト構造に読み込む
 */
export function parseArticleMarkdown(raw: string, filenameHint?: string): Partial<ArticleDraft> {
  const normalized = raw.replace(/\r\n/g, '\n');
  const fmMatch = normalized.match(/^---\s*\n([\s\S]*?)\n---\s*(?:\n|$)/);
  const result: Partial<ArticleDraft> = {};

  if (filenameHint) {
    const base = filenameHint.split('/').pop() ?? filenameHint;
    const m = base.match(/^(\d{4}-\d{2}-\d{2})-(\d{4})-(.+)\.md$/);
    if (m) {
      result.date = m[1];
      result.volume = m[2];
      result.slug = m[3];
    }
  }

  let body = normalized;
  if (fmMatch) {
    body = normalized.slice(fmMatch[0].length);
    try {
      const parsed = yaml.load(fmMatch[1]) as Record<string, unknown> | null;
      if (parsed && typeof parsed === 'object') {
        if (typeof parsed.title === 'string') result.title = parsed.title;
        if (typeof parsed.short_title === 'string') result.shortTitle = parsed.short_title;
        if (typeof parsed.summary === 'string') result.summary = parsed.summary;
        if (typeof parsed.difficulty === 'string') result.difficulty = parsed.difficulty;

        if (parsed.tags != null) {
          const rawTags = Array.isArray(parsed.tags)
            ? parsed.tags.map(String)
            : String(parsed.tags).split(/\s+/);
          const volToken = rawTags.find((t) => /^\d{4}$/.test(t));
          if (volToken && !result.volume) result.volume = volToken;
          const seriesToken = rawTags.find((t) => SERIES_MAP.has(t));
          if (seriesToken) result.seriesTag = seriesToken;
          const rest = rawTags.filter((t) => t && t !== volToken && t !== seriesToken);
          result.extraTags = rest.join(' ');
        }

        if (Array.isArray(parsed.authors)) {
          result.authors = parsed.authors
            .filter((a): a is Record<string, unknown> => Boolean(a && typeof a === 'object'))
            .map((a) => ({
              id: uid(),
              name: String(a.name ?? ''),
              github: String(a.github ?? ''),
              role: String(a.role ?? ''),
              profile: String(a.profile ?? '').trimEnd(),
            }));
        }

        if (Array.isArray(parsed.guests)) {
          result.guests = parsed.guests
            .filter((g): g is Record<string, unknown> => Boolean(g && typeof g === 'object'))
            .map((g) => ({
              id: uid(),
              name: String(g.name ?? ''),
              github: String(g.github ?? ''),
              role: String(g.role ?? ''),
              profile: String(g.profile ?? '').trimEnd(),
            }));
        }
      }
    } catch {
      // YAML パース失敗時は本文だけ取り込む
    }
  }

  // 先頭の {% include base.html %} は自動付与するので本文編集欄からは外す
  result.body = body.replace(/^\s*\{%\s*include\s+base\.html\s*%\}\s*\n?/, '');
  return result;
}
