import { describe, expect, it } from 'vitest';
import { autocorrectBody, lintArticle } from '../linter';
import type { ArticleDraft } from '../../types';

function makeDraft(overrides: Partial<ArticleDraft> = {}): ArticleDraft {
  return {
    title: 'きれいな記事タイトル',
    shortTitle: '',
    volume: '0067',
    slug: 'CleanArticle',
    date: '2026-12-25',
    seriesTag: '',
    extraTags: '',
    summary: '',
    difficulty: '',
    authors: [{ id: '1', name: 'るびま 太郎', github: 'rubima', role: '', profile: '紹介文です。' }],
    guests: [],
    body: '## はじめに\n\nRuby の記事です。\n',
    ...overrides,
  };
}

describe('lintArticle', () => {
  it('returns no findings for a clean article', () => {
    expect(lintArticle(makeDraft())).toEqual([]);
  });

  it('catches checker.rb errors (empty title, bad slug, missing authors)', () => {
    const findings = lintArticle(
      makeDraft({
        title: '',
        slug: '日本語スラッグ',
        authors: [],
      }),
    );
    const rules = findings.map((f) => f.rule);
    expect(rules).toContain('title_required');
    expect(rules).toContain('slug_format');
    expect(rules).toContain('authors_required');
  });

  it('catches H1 heading and profile_lint violations', () => {
    const findings = lintArticle(
      makeDraft({
        body: '# ダメな見出し\n\n本文です。\n',
        authors: [{ id: '1', name: '太郎', github: '', role: '', profile: '## 見出し\n[^1]' }],
      }),
    );
    const rules = findings.map((f) => f.rule);
    expect(rules).toContain('no_h1');
    expect(rules).toContain('profile_heading');
    expect(rules).toContain('profile_footnote');
  });

  it('detects rubima-lint rules and ignores fenced code blocks', () => {
    const findings = lintArticle(
      makeDraft({
        body: [
          '## テスト',
          '',
          'Rubyの記事（全角括弧）です…本当に？すごい！',
          '',
          '```ruby',
          '# コード内の全角括弧（無視されるべき）とRubyのコメント',
          '```',
        ].join('\n'),
      }),
    );
    const lines = new Set(findings.map((f) => f.line));
    expect(lines.has(3)).toBe(true);
    expect(lines.has(6)).toBe(false);
  });

  it('autocorrects prose without breaking code blocks or URLs', () => {
    const input = [
      '## テスト',
      '',
      'Rubyの記事（テスト）です…すごい！続きはこちら [リンク](https://example.com/a_b) と `code（そのまま）` です。',
      '',
      '```ruby',
      'puts "Rubyの記事（そのまま）"',
      '```',
    ].join('\n');

    const { text, fixedCount } = autocorrectBody(input);
    expect(fixedCount).toBe(1);
    expect(text).toContain('Ruby の記事 (テスト) です……すごい！　続きはこちら [リンク](https://example.com/a_b) と `code（そのまま）` です。');
    expect(text).toContain('puts "Rubyの記事（そのまま）"');
  });
});
