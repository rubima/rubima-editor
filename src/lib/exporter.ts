import { strToU8, zipSync } from 'fflate';
import type { ArticleDraft, ImageAsset } from '../types';
import { buildArticleMarkdown, getArticleFilename, getArticlePath, getImageDir } from './markdown';

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * 本家リポジトリと同じディレクトリ構造（articles/NNNN/_posts/*.md + images/NNNN-Slug/*）の ZIP を書き出す
 */
export async function downloadArticleZip(draft: ArticleDraft, images: ImageAsset[]): Promise<void> {
  const mdText = buildArticleMarkdown(draft);
  const articlePath = getArticlePath(draft);
  const imageDir = getImageDir(draft);

  const files: Record<string, Uint8Array> = {
    [articlePath]: strToU8(mdText),
  };

  for (const img of images) {
    const buf = await img.blob.arrayBuffer();
    files[`${imageDir}/${img.filename}`] = new Uint8Array(buf);
  }

  const zipped = zipSync(files, { level: 6 });
  const zipBlob = new Blob([zipped], { type: 'application/zip' });
  const zipName = getArticleFilename(draft).replace(/\.md$/, '.zip');
  triggerDownload(zipBlob, zipName);
}

export function downloadArticleMarkdown(draft: ArticleDraft): void {
  const mdText = buildArticleMarkdown(draft);
  const blob = new Blob([mdText], { type: 'text/markdown;charset=utf-8' });
  triggerDownload(blob, getArticleFilename(draft));
}

/**
 * GitHub の新規ファイル作成画面 URL（自動 Fork → PR 作成まで案内される）を生成する。
 * URL 長さ制限を超える長文時は value を省き、クリップボードから貼り付ける案内へ切り替える。
 */
export function buildGitHubNewFileUrl(
  draft: ArticleDraft,
  repo = 'rubima/magazine.rubyist.net',
  branch = 'master',
): { url: string; includesBody: boolean } {
  const articlePath = getArticlePath(draft);
  const mdText = buildArticleMarkdown(draft);
  const base = `https://github.com/${repo}/new/${branch}`;
  const withBody = `${base}?filename=${encodeURIComponent(articlePath)}&value=${encodeURIComponent(mdText)}`;
  if (withBody.length <= 7500) {
    return { url: withBody, includesBody: true };
  }
  return {
    url: `${base}?filename=${encodeURIComponent(articlePath)}`,
    includesBody: false,
  };
}
