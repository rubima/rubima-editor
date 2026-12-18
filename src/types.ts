export interface AuthorEntry {
  id: string;
  name: string;
  github: string;
  role: string;
  profile: string;
}

export interface ArticleDraft {
  title: string;
  shortTitle: string;
  volume: string;
  slug: string;
  date: string;
  seriesTag: string;
  extraTags: string;
  summary: string;
  difficulty: string;
  authors: AuthorEntry[];
  guests: AuthorEntry[];
  body: string;
}

export interface ImageAsset {
  id: string;
  filename: string;
  blob: Blob;
  mimeType: string;
  width: number;
  height: number;
  originalSize: number;
  optimizedSize: number;
}

export interface ImageOptimizeOptions {
  maxDimension: number; // 0 = 原寸
  quality: number; // 0.5 - 0.95
  format: 'image/jpeg' | 'image/webp' | 'image/png';
}

export type LintSeverity = 'error' | 'warning';
export type LintSource = 'checker' | 'rubima-lint' | 'profile-lint' | 'writing-guide';

export interface LintFinding {
  id: string;
  severity: LintSeverity;
  source: LintSource;
  rule: string;
  message: string;
  line?: number; // 本文側の 1 始まり行番号
  correctable?: boolean;
  excerpt?: string;
}

export type PreviewTheme = 'light' | 'dark';
export type PreviewWidth = 'desktop' | 'tablet' | 'mobile';
export type CssSource = 'renewal' | 'production' | 'bundled';
export type TemplateId = 'article' | 'regional' | 'interview' | 'book';
