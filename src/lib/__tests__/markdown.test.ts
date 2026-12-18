import { describe, expect, it } from 'vitest';
import {
  buildArticleMarkdown,
  buildTagsString,
  getArticlePath,
  getImageDir,
  parseArticleMarkdown,
} from '../markdown';
import type { ArticleDraft } from '../../types';

const sampleDraft: ArticleDraft = {
  title: 'テスト記事: コロン入り',
  shortTitle: '',
  volume: '0067',
  slug: 'SampleArticle',
  date: '2026-12-25',
  seriesTag: 'regionalRubyKaigi',
  extraTags: 'SampleArticle',
  summary: 'テストの要約です。',
  difficulty: '',
  authors: [
    {
      id: '1',
      name: 'るびま 太郎',
      github: '@rubima',
      role: '',
      profile: 'Ruby が好きです。\nX: [@rubima](https://x.com/rubima)',
    },
  ],
  guests: [],
  body: '## はじめに\n\n本文です。\n',
};

describe('markdown helpers', () => {
  it('generates article path and image dir according to rubima rules', () => {
    expect(getArticlePath(sampleDraft)).toBe('articles/0067/_posts/2026-12-25-0067-SampleArticle.md');
    expect(getImageDir(sampleDraft)).toBe('images/0067-SampleArticle');
    expect(buildTagsString(sampleDraft)).toBe('0067 regionalRubyKaigi SampleArticle');
  });

  it('quotes tags and special YAML characters safely and round-trips cleanly', () => {
    const md = buildArticleMarkdown(sampleDraft);
    expect(md).toContain('tags: "0067 regionalRubyKaigi SampleArticle"');
    expect(md).toContain('title: "テスト記事: コロン入り"');
    expect(md).toContain('github: rubima');
    expect(md).toContain('{% include base.html %}');

    const parsed = parseArticleMarkdown(md, '2026-12-25-0067-SampleArticle.md');
    expect(parsed.title).toBe('テスト記事: コロン入り');
    expect(parsed.volume).toBe('0067');
    expect(parsed.slug).toBe('SampleArticle');
    expect(parsed.seriesTag).toBe('regionalRubyKaigi');
    expect(parsed.extraTags).toBe('SampleArticle');
    expect(parsed.authors?.[0].name).toBe('るびま 太郎');
    expect(parsed.authors?.[0].github).toBe('rubima');
    expect(parsed.body).toBe('## はじめに\n\n本文です。\n');
  });
});
