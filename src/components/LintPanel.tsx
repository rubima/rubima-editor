import type { LintFinding } from '../types';

interface LintPanelProps {
  findings: LintFinding[];
  onJumpToLine: (line: number) => void;
  onAutocorrect: () => void;
}

const SOURCE_LABELS: Record<LintFinding['source'], string> = {
  checker: 'CI 必須',
  'rubima-lint': '表記指針',
  'profile-lint': '著者紹介',
  'writing-guide': '執筆ルール',
};

export function LintPanel({ findings, onJumpToLine, onAutocorrect }: LintPanelProps) {
  const errors = findings.filter((f) => f.severity === 'error');
  const warnings = findings.filter((f) => f.severity === 'warning');
  const correctableCount = findings.filter((f) => f.correctable).length;

  return (
    <div className="lint-panel">
      <div className="lint-summary-bar">
        <div className="lint-counts">
          <span className={`lint-pill ${errors.length > 0 ? 'is-error' : 'is-ok'}`}>
            エラー {errors.length}
          </span>
          <span className={`lint-pill ${warnings.length > 0 ? 'is-warning' : 'is-ok'}`}>
            提案・警告 {warnings.length}
          </span>
        </div>
        {correctableCount > 0 && (
          <button type="button" className="btn-sub btn-fix" onClick={onAutocorrect}>
            表記を自動修正（{correctableCount} 件）
          </button>
        )}
      </div>

      {findings.length === 0 ? (
        <div className="lint-all-clear">
          <strong>チェック項目はすべてクリアしています！</strong>
          <p>
            CI チェック（<code>script/checker.rb</code>）・表記統一（<code>rubima-lint.rb</code>）・著者紹介（<code>profile_lint.rb</code>）相当の検査を通過しています。
          </p>
        </div>
      ) : (
        <ul className="lint-list">
          {findings.map((f) => (
            <li key={f.id} className={`lint-item is-${f.severity}`}>
              <div className="lint-item-head">
                <span className={`lint-badge is-${f.severity}`}>
                  {f.severity === 'error' ? 'エラー' : '警告'}
                </span>
                <span className="lint-source">{SOURCE_LABELS[f.source]}</span>
                {f.line != null && (
                  <button
                    type="button"
                    className="lint-line-btn"
                    onClick={() => onJumpToLine(f.line!)}
                  >
                    {f.line} 行目へ移動
                  </button>
                )}
                {f.correctable && <span className="lint-auto-tag">自動修正可</span>}
              </div>
              <p className="lint-msg">{f.message}</p>
              {f.excerpt && <code className="lint-excerpt">{f.excerpt}</code>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
