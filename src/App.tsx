import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ARTICLE_TEMPLATES, getTemplateById, getTodayIso } from './data/templates';
import { optimizeImageFile } from './lib/images';
import { autocorrectBody, lintArticle } from './lib/linter';
import { buildArticleMarkdown, getImageDir, parseArticleMarkdown } from './lib/markdown';
import { loadWorkspace, saveWorkspace } from './lib/storage';
import { ExportModal } from './components/ExportModal';
import { ImagePanel } from './components/ImagePanel';
import { LintPanel } from './components/LintPanel';
import { MetaForm } from './components/MetaForm';
import { PreviewPane } from './components/PreviewPane';
import type {
  ArticleDraft,
  CssSource,
  ImageAsset,
  ImageOptimizeOptions,
  PreviewTheme,
  PreviewWidth,
  TemplateId,
} from './types';

type LeftTab = 'write' | 'meta' | 'images' | 'lint' | 'raw';

const DEFAULT_VOLUME = '0067';

function RubimakunIcon() {
  return (
    <svg
      className="app-rubimakun"
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-174 -2 348 294"
      aria-hidden="true"
      focusable="false"
    >
      <path
        fill="#ae1a2f"
        d="M0 0L72 0C82.5 0 97 6 104.4 13.4L162.2 71.2C173.1 82.1 173.8 100.6 163.8 112.2L21.5 278C9.7 291.7 -9.7 291.7 -21.5 278L-163.8 112.2C-173.8 100.6 -173.1 82.1 -162.2 71.2L-104.4 13.4C-97 6 -82.5 0 -72 0Z"
      />
      <g>
        <circle fill="#faf9f5" cx="-43.4" cy="102.2" r="32.1" />
        <circle fill="#1f1e1b" cx="-43.4" cy="102.2" r="17.9" />
        <circle fill="#faf9f5" cx="43.4" cy="102.2" r="32.1" />
        <circle fill="#1f1e1b" cx="43.4" cy="102.2" r="17.9" />
      </g>
    </svg>
  );
}

export function App() {
  const [draft, setDraft] = useState<ArticleDraft>(() =>
    getTemplateById('article').createDraft(getTodayIso(), DEFAULT_VOLUME),
  );
  const [images, setImages] = useState<ImageAsset[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [saveState, setSaveState] = useState<'saved' | 'saving'>('saved');

  const [leftTab, setLeftTab] = useState<LeftTab>('write');
  const [theme, setTheme] = useState<PreviewTheme>('light');
  const [widthMode, setWidthMode] = useState<PreviewWidth>('desktop');
  const [cssSource, setCssSource] = useState<CssSource>('renewal');
  const [showExport, setShowExport] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [splitRatio, setSplitRatio] = useState(46);
  const [editorDragging, setEditorDragging] = useState(false);

  const [imageOptions, setImageOptions] = useState<ImageOptimizeOptions>({
    maxDimension: 1600,
    quality: 0.85,
    format: 'image/jpeg',
  });

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const workspaceRef = useRef<HTMLDivElement>(null);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800);
  }, []);

  // 初回ロード時に IndexedDB から下書きと画像を復元
  useEffect(() => {
    void loadWorkspace()
      .then(({ draft: savedDraft, images: savedImages }) => {
        if (savedDraft) setDraft(savedDraft);
        if (savedImages.length) setImages(savedImages);
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  // 変更を 500ms デバウンスで IndexedDB に自動保存
  useEffect(() => {
    if (!hydrated) return;
    setSaveState('saving');
    const t = setTimeout(() => {
      void saveWorkspace(draft, images)
        .then(() => setSaveState('saved'))
        .catch(() => setSaveState('saved'));
    }, 500);
    return () => clearTimeout(t);
  }, [draft, images, hydrated]);

  // エディタ全体のテーマ反映
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const findings = useMemo(() => lintArticle(draft), [draft]);
  const errorCount = useMemo(() => findings.filter((f) => f.severity === 'error').length, [findings]);
  const warningCount = useMemo(
    () => findings.filter((f) => f.severity === 'warning').length,
    [findings],
  );
  const correctableCount = useMemo(() => findings.filter((f) => f.correctable).length, [findings]);

  const fullMarkdown = useMemo(() => buildArticleMarkdown(draft), [draft]);
  const imageDir = useMemo(() => getImageDir(draft), [draft]);

  const insertAtCursor = useCallback((snippet: string, selectFromEnd = 0) => {
    const el = textareaRef.current;
    setDraft((prev) => {
      if (!el) return { ...prev, body: prev.body + snippet };
      const start = el.selectionStart ?? prev.body.length;
      const end = el.selectionEnd ?? prev.body.length;
      const nextBody = prev.body.slice(0, start) + snippet + prev.body.slice(end);
      requestAnimationFrame(() => {
        el.focus();
        const pos = start + snippet.length - selectFromEnd;
        el.setSelectionRange(pos, pos);
      });
      return { ...prev, body: nextBody };
    });
  }, []);

  const handleAddImageFiles = useCallback(
    async (files: FileList | File[], autoInsertToBody = false) => {
      const imageFiles = Array.from(files).filter((f) => f.type.startsWith('image/'));
      if (imageFiles.length === 0) return;

      const existingNames = new Set(images.map((i) => i.filename));
      const added: ImageAsset[] = [];

      for (let i = 0; i < imageFiles.length; i++) {
        try {
          const asset = await optimizeImageFile(
            imageFiles[i],
            imageOptions,
            existingNames,
            images.length + added.length + 1,
          );
          existingNames.add(asset.filename);
          added.push(asset);
        } catch (err) {
          notify(`画像の変換に失敗しました: ${err instanceof Error ? err.message : String(err)}`);
        }
      }

      if (added.length > 0) {
        setImages((prev) => [...prev, ...added]);
        if (autoInsertToBody) {
          const mdLines = added
            .map((a) => `![画像の説明]({{base}}{{site.baseurl}}/${imageDir}/${a.filename})`)
            .join('\n\n');
          insertAtCursor(`\n${mdLines}\n`);
        }
        notify(`画像 ${added.length} 枚を最適化して追加しました（EXIF 除去済み）`);
      }
    },
    [images, imageOptions, imageDir, insertAtCursor, notify],
  );

  const handleInsertImageMarkdown = useCallback(
    (filename: string) => {
      setLeftTab('write');
      const snippet = `\n![画像の説明]({{base}}{{site.baseurl}}/${imageDir}/${filename})\n`;
      insertAtCursor(snippet);
      notify(`${filename} を本文へ挿入しました`);
    },
    [imageDir, insertAtCursor, notify],
  );

  const handleTemplateSelect = (id: TemplateId) => {
    const tpl = getTemplateById(id);
    if (
      draft.body.trim().length > 0 &&
      !window.confirm(`「${tpl.label}」のテンプレートで現在の編集内容を置き換えますか？`)
    ) {
      return;
    }
    setDraft(tpl.createDraft(getTodayIso(), draft.volume || DEFAULT_VOLUME));
    notify(`テンプレート「${tpl.label}」を読み込みました`);
  };

  const handleImportMarkdownFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseArticleMarkdown(text, file.name);
    setDraft((prev) => ({
      ...prev,
      ...parsed,
      authors: parsed.authors && parsed.authors.length > 0 ? parsed.authors : prev.authors,
      guests: parsed.guests ?? [],
    }));
    notify(`${file.name} を読み込みました`);
  };

  const handleAutocorrect = useCallback(() => {
    const { text, fixedCount } = autocorrectBody(draft.body);
    if (fixedCount === 0) {
      notify('自動修正できる項目はありませんでした');
      return;
    }
    setDraft((prev) => ({ ...prev, body: text }));
    notify(`${fixedCount} 行の表記を自動修正しました`);
  }, [draft.body, notify]);

  const handleJumpToLine = useCallback((line: number) => {
    setLeftTab('write');
    requestAnimationFrame(() => {
      const el = textareaRef.current;
      if (!el) return;
      const lines = el.value.split('\n');
      let offset = 0;
      for (let i = 0; i < Math.min(line - 1, lines.length); i++) {
        offset += lines[i].length + 1;
      }
      const lineLen = lines[line - 1]?.length ?? 0;
      el.focus();
      el.setSelectionRange(offset, offset + lineLen);
      const ratio = line / Math.max(1, lines.length);
      el.scrollTop = Math.max(0, el.scrollHeight * ratio - el.clientHeight / 3);
    });
  }, []);

  const handleStartResize = (e: React.MouseEvent) => {
    e.preventDefault();
    const container = workspaceRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    const onMove = (ev: MouseEvent) => {
      const pct = ((ev.clientX - rect.left) / rect.width) * 100;
      setSplitRatio(Math.min(70, Math.max(28, pct)));
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        <div className="header-brand">
          <RubimakunIcon />
          <div className="brand-copy">
            <strong>るびまエディタ</strong>
            <span className="save-pill">{saveState === 'saved' ? '自動保存済み' : '保存中…'}</span>
          </div>
        </div>

        <div className="header-controls">
          <label className="header-select-wrap" title="テンプレートを適用">
            <span className="sr-only">テンプレート</span>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) {
                  handleTemplateSelect(e.target.value as TemplateId);
                  e.target.value = '';
                }
              }}
            >
              <option value="" disabled>
                テンプレート選択…
              </option>
              {ARTICLE_TEMPLATES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
          </label>

          <button
            type="button"
            className="btn-sub"
            onClick={() => importInputRef.current?.click()}
            title="既存の .md 記事を読み込む"
          >
            .md 読込
          </button>
          <input
            ref={importInputRef}
            type="file"
            accept=".md,.markdown,text/markdown,text/plain"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleImportMarkdownFile(f);
              e.target.value = '';
            }}
          />

          <div className="seg-group" role="group" aria-label="プレビュー幅">
            <button
              type="button"
              className={widthMode === 'desktop' ? 'is-active' : ''}
              onClick={() => setWidthMode('desktop')}
              title="PC 広幅（サイド柱付き・1180px）"
            >
              PC
            </button>
            <button
              type="button"
              className={widthMode === 'tablet' ? 'is-active' : ''}
              onClick={() => setWidthMode('tablet')}
              title="タブレット幅（820px）"
            >
              中幅
            </button>
            <button
              type="button"
              className={widthMode === 'mobile' ? 'is-active' : ''}
              onClick={() => setWidthMode('mobile')}
              title="スマホ幅（390px）"
            >
              スマホ
            </button>
          </div>

          <button
            type="button"
            className="btn-sub"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            title="ライト / ダーク（夜の書斎）切替"
          >
            {theme === 'light' ? '夜の書斎' : '生成り'}
          </button>

          <label className="header-select-wrap" title="プレビューに適用する本家 CSS の取得元">
            <span className="sr-only">本家 CSS</span>
            <select
              value={cssSource}
              onChange={(e) => setCssSource(e.target.value as CssSource)}
            >
              <option value="renewal">CSS: リニューアル試作</option>
              <option value="production">CSS: 本番 (magazine)</option>
              <option value="bundled">CSS: ローカル同梱</option>
            </select>
          </label>

          <button type="button" className="btn-primary" onClick={() => setShowExport(true)}>
            書き出し / PR
          </button>
        </div>
      </header>

      <div className="workspace" ref={workspaceRef}>
        <section className="pane pane-left" style={{ flexBasis: `${splitRatio}%` }}>
          <nav className="left-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'write'}
              className={leftTab === 'write' ? 'is-active' : ''}
              onClick={() => setLeftTab('write')}
            >
              本文
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'meta'}
              className={leftTab === 'meta' ? 'is-active' : ''}
              onClick={() => setLeftTab('meta')}
            >
              記事設定
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'images'}
              className={leftTab === 'images' ? 'is-active' : ''}
              onClick={() => setLeftTab('images')}
            >
              画像 {images.length > 0 && <span className="tab-count">{images.length}</span>}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'lint'}
              className={leftTab === 'lint' ? 'is-active' : ''}
              onClick={() => setLeftTab('lint')}
            >
              チェック
              {errorCount > 0 ? (
                <span className="tab-count is-error">{errorCount}</span>
              ) : warningCount > 0 ? (
                <span className="tab-count is-warn">{warningCount}</span>
              ) : (
                <span className="tab-count is-ok">OK</span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={leftTab === 'raw'}
              className={leftTab === 'raw' ? 'is-active' : ''}
              onClick={() => setLeftTab('raw')}
            >
              完成 .md
            </button>
          </nav>

          {leftTab === 'write' && (
            <div className="editor-pane">
              <div className="quick-title-row">
                <input
                  className="quick-title-input"
                  type="text"
                  value={draft.title}
                  placeholder="記事のタイトルを入力…"
                  onChange={(e) => setDraft((prev) => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="md-toolbar">
                <button type="button" onClick={() => insertAtCursor('\n## 見出し\n\n')}>
                  H2
                </button>
                <button type="button" onClick={() => insertAtCursor('\n### 小見出し\n\n')}>
                  H3
                </button>
                <button type="button" onClick={() => insertAtCursor('**強調**', 2)}>
                  太字
                </button>
                <button
                  type="button"
                  onClick={() => insertAtCursor('\n```ruby\nputs "Hello, Ruby!"\n```\n')}
                >
                  Ruby
                </button>
                <button type="button" onClick={() => insertAtCursor('[リンク文字](https://)', 1)}>
                  リンク
                </button>
                <button
                  type="button"
                  onClick={() => insertAtCursor('[^1]\n\n----\n\n[^1]: 脚注の説明')}
                >
                  脚注
                </button>
                <button
                  type="button"
                  onClick={() =>
                    insertAtCursor(
                      '[{% post_title articles/0066/2026-01-01-Sample %}]({{base}}{% post_url articles/0066/2026-01-01-Sample %})',
                    )
                  }
                  title="過去記事参照（post_url / post_title）を挿入"
                >
                  過去記事
                </button>
                <button type="button" onClick={() => imageInputRef.current?.click()}>
                  画像追加
                </button>
                <input
                  ref={imageInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  hidden
                  onChange={(e) => {
                    if (e.target.files) void handleAddImageFiles(e.target.files, true);
                    e.target.value = '';
                  }}
                />
                {correctableCount > 0 && (
                  <button
                    type="button"
                    className="toolbar-fix-btn"
                    onClick={handleAutocorrect}
                    title="rubima-lint.rb -a 相当の表記自動修正"
                  >
                    表記修正 ({correctableCount})
                  </button>
                )}
              </div>

              <div
                className={`textarea-wrap ${editorDragging ? 'is-dragging' : ''}`}
                onDragOver={(e) => {
                  if (Array.from(e.dataTransfer.types).includes('Files')) {
                    e.preventDefault();
                    setEditorDragging(true);
                  }
                }}
                onDragLeave={() => setEditorDragging(false)}
                onDrop={(e) => {
                  setEditorDragging(false);
                  if (e.dataTransfer.files.length > 0) {
                    e.preventDefault();
                    void handleAddImageFiles(e.dataTransfer.files, true);
                  }
                }}
              >
                <textarea
                  ref={textareaRef}
                  className="md-textarea"
                  value={draft.body}
                  spellCheck={false}
                  placeholder="ここに Markdown で本文を書きます（画像のドラッグ＆ドロップや貼り付けにも対応しています）"
                  onChange={(e) => setDraft((prev) => ({ ...prev, body: e.target.value }))}
                  onPaste={(e) => {
                    const files = Array.from(e.clipboardData.files).filter((f) =>
                      f.type.startsWith('image/'),
                    );
                    if (files.length > 0) {
                      e.preventDefault();
                      void handleAddImageFiles(files, true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Tab') {
                      e.preventDefault();
                      insertAtCursor('  ');
                    }
                  }}
                />
                {editorDragging && (
                  <div className="drop-overlay">ここに画像をドロップすると最適化して挿入します</div>
                )}
              </div>
            </div>
          )}

          {leftTab === 'meta' && (
            <div className="panel-scroll">
              <MetaForm draft={draft} onChange={setDraft} />
            </div>
          )}

          {leftTab === 'images' && (
            <div className="panel-scroll">
              <ImagePanel
                images={images}
                imageDir={imageDir}
                options={imageOptions}
                onChangeOptions={setImageOptions}
                onAddFiles={(files) => handleAddImageFiles(files, false)}
                onRename={(id, filename) =>
                  setImages((prev) =>
                    prev.map((img) => (img.id === id ? { ...img, filename } : img)),
                  )
                }
                onRemove={(id) => setImages((prev) => prev.filter((img) => img.id !== id))}
                onInsertMarkdown={handleInsertImageMarkdown}
              />
            </div>
          )}

          {leftTab === 'lint' && (
            <div className="panel-scroll">
              <LintPanel
                findings={findings}
                onJumpToLine={handleJumpToLine}
                onAutocorrect={handleAutocorrect}
              />
            </div>
          )}

          {leftTab === 'raw' && (
            <div className="raw-pane">
              <div className="raw-bar">
                <span>frontmatter ＋ 本文（そのまま PR に出せる形式）</span>
                <button
                  type="button"
                  className="btn-sub"
                  onClick={() => {
                    void navigator.clipboard.writeText(fullMarkdown);
                    notify('完成 Markdown をコピーしました');
                  }}
                >
                  全文コピー
                </button>
              </div>
              <pre className="raw-pre">
                <code>{fullMarkdown}</code>
              </pre>
            </div>
          )}
        </section>

        <div
          className="pane-resizer"
          role="separator"
          aria-orientation="vertical"
          onMouseDown={handleStartResize}
          title="ドラッグで幅を調整"
        />

        <section className="pane pane-right">
          <PreviewPane
            draft={draft}
            images={images}
            theme={theme}
            widthMode={widthMode}
            cssSource={cssSource}
          />
        </section>
      </div>

      {showExport && (
        <ExportModal
          draft={draft}
          images={images}
          findings={findings}
          onClose={() => setShowExport(false)}
        />
      )}

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
