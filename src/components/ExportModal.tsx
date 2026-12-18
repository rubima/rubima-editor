import { useState } from 'react';
import {
  buildGitHubNewFileUrl,
  downloadArticleMarkdown,
  downloadArticleZip,
} from '../lib/exporter';
import { buildArticleMarkdown, getArticlePath, getImageDir } from '../lib/markdown';
import type { ArticleDraft, ImageAsset, LintFinding } from '../types';

interface ExportModalProps {
  draft: ArticleDraft;
  images: ImageAsset[];
  findings: LintFinding[];
  onClose: () => void;
}

export function ExportModal({ draft, images, findings, onClose }: ExportModalProps) {
  const [copied, setCopied] = useState<'md' | 'cmd' | null>(null);
  const [zipBusy, setZipBusy] = useState(false);

  const errorCount = findings.filter((f) => f.severity === 'error').length;
  const articlePath = getArticlePath(draft);
  const imageDir = getImageDir(draft);
  const branchName = `article/${draft.volume}-${draft.slug.toLowerCase().replace(/[^a-z0-9-]+/g, '-') || 'draft'}`;
  const prCommands = [
    `git checkout -b ${branchName}`,
    `# ダウンロードした ZIP をリポジトリ直下で展開`,
    `unzip -o ~/Downloads/${articlePath.split('/').pop()?.replace(/\.md$/, '.zip')}`,
    `git add ${articlePath}${images.length > 0 ? ` ${imageDir}` : ''}`,
    `git commit -m "Add article: ${draft.title.replace(/"/g, '\\"')}"`,
    `git push -u origin ${branchName}`,
    `gh pr create --title "${draft.title.replace(/"/g, '\\"')}" --body "記事を寄稿します。"`,
  ].join('\n');

  const handleCopyMarkdown = async () => {
    await navigator.clipboard.writeText(buildArticleMarkdown(draft));
    setCopied('md');
    setTimeout(() => setCopied(null), 2000);
  };

  const handleCopyCommands = async () => {
    await navigator.clipboard.writeText(prCommands);
    setCopied('cmd');
    setTimeout(() => setCopied(null), 2000);
  };

  const handleDownloadZip = async () => {
    setZipBusy(true);
    try {
      await downloadArticleZip(draft, images);
    } finally {
      setZipBusy(false);
    }
  };

  const handleOpenGitHub = async () => {
    const md = buildArticleMarkdown(draft);
    await navigator.clipboard.writeText(md).catch(() => {});
    const { url } = buildGitHubNewFileUrl(draft);
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const ghPreview = buildGitHubNewFileUrl(draft);

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="modal-card" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>書き出し / Pull Request 作成</h2>
          <button type="button" className="btn-icon-close" onClick={onClose} aria-label="閉じる">
            ×
          </button>
        </div>

        {errorCount > 0 && (
          <div className="modal-alert">
            <strong>CI 必須チェックに {errorCount} 件のエラーがあります。</strong>
            PR を出す前に「チェック」タブで直しておくとスムーズです。
          </div>
        )}

        <div className="export-option is-primary">
          <div className="export-option-head">
            <h3>1. ZIP で一括ダウンロード（おすすめ・画像込み）</h3>
            <button
              type="button"
              className="btn-primary"
              disabled={zipBusy}
              onClick={() => void handleDownloadZip()}
            >
              {zipBusy ? '作成中…' : `ZIP をダウンロード（記事 + 画像 ${images.length} 枚）`}
            </button>
          </div>
          <p>
            本家リポジトリと同じフォルダ構成（<code>{articlePath}</code>
            {images.length > 0 && (
              <>
                {' '}
                と <code>{imageDir}/</code>
              </>
            )}
            ）のまま ZIP にまとめます。リポジトリ直下で展開して PR を出せます。
          </p>
          <div className="cmd-box">
            <pre>
              <code>{prCommands}</code>
            </pre>
            <button type="button" className="btn-sub" onClick={() => void handleCopyCommands()}>
              {copied === 'cmd' ? 'コピーしました' : 'コマンドをコピー'}
            </button>
          </div>
        </div>

        <div className="export-option">
          <div className="export-option-head">
            <h3>2. GitHub ブラウザ画面で直接 PR 作成（画像なし記事向け）</h3>
            <button type="button" className="btn-sub" onClick={() => void handleOpenGitHub()}>
              GitHub の新規作成画面を開く
            </button>
          </div>
          <p>
            GitHub 側が自動で Fork → PR 作成まで案内します。
            {ghPreview.includesBody
              ? '本文も自動で入力された状態で開きます（念のためクリップボードにもコピーします）。'
              : '記事が長いため、クリップボードに本文をコピーした状態で開きます。画面で貼り付けてください。'}
            {images.length > 0 && (
              <span className="export-note-warn">
                {' '}
                ※ 添付画像が {images.length} 枚あります。画像は ZIP から追加コミットしてください。
              </span>
            )}
          </p>
        </div>

        <div className="export-option">
          <div className="export-option-head">
            <h3>3. Markdown 単体で保存 / コピー</h3>
            <div className="export-inline-btns">
              <button type="button" className="btn-sub" onClick={() => downloadArticleMarkdown(draft)}>
                .md をダウンロード
              </button>
              <button type="button" className="btn-sub" onClick={() => void handleCopyMarkdown()}>
                {copied === 'md' ? 'コピーしました' : 'Markdown をコピー'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
