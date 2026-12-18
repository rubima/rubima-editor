import type { ArticleDraft, LintFinding } from '../types';
import { getArticleFilename, normalizeVolume } from './markdown';

// editing_tools/rubima-lint.rb のルールをブラウザ JS 向けに移植（コードブロック内は誤爆防止でスキップ）
const PUNCTUATION = '、。？！';
const OPEN_BRACKETS = '「『';
const CLOSE_BRACKETS = '』」';
const THREE_POINT_LEADER = '…';
const OTHER_OK_LETTER = `${THREE_POINT_LEADER}〜：　`;
const OK_BEFORE_ASCII = `[${PUNCTUATION}${OPEN_BRACKETS}${OTHER_OK_LETTER}]`;
const OK_AFTER_ASCII = `[${PUNCTUATION}${CLOSE_BRACKETS}${OTHER_OK_LETTER}]`;

// 非ASCII と ASCII英数字 の間にスペースが抜けている箇所（Markdown のインラインコード・リンク URL は除外して判定）
const ASCII_AFTER_NON_ASCII = new RegExp(`(?<=[^\\x00-\\x7F])(?=[A-Za-z0-9_])(?<!${OK_BEFORE_ASCII})`, 'g');
const NON_ASCII_AFTER_ASCII = new RegExp(`(?<=[A-Za-z0-9_])(?=[^\\x00-\\x7F])(?!${OK_AFTER_ASCII})`, 'g');

const OK_AROUND_PAREN_CLASS = `[ !-~${PUNCTUATION}${OPEN_BRACKETS}${CLOSE_BRACKETS}${THREE_POINT_LEADER}]`;
const INVALID_OPEN_PAREN = new RegExp(`(?<!^)(?<!${OK_AROUND_PAREN_CLASS})\\(`, 'g');
const INVALID_CLOSE_PAREN = new RegExp(`\\)(?!${OK_AROUND_PAREN_CLASS})(?!$)`, 'g');

const INVALID_BLANK_PATTERNS = [
  /… \(/g,
  /[、。？！「『』」] \(/g,
  /\) [、。？！「『』」]/g,
];

const FULL_WIDTH_PAREN = /[（）]/g;
const PERIOD_AROUND_PAREN = /。\)。/;
const LAUGHTER_PERIOD = /笑\)。$/;
const SINGLE_ELLIPSIS = /(?<!…)…(?!…)/g;
const ELLIPSIS_AT_END = /…$/;
const QE_IN_PARAGRAPH = /([？！])(?!$)(?!\])(?![　？！』」])/g;
const TODO_PATTERN = /\bTODO\b/;
const BARE_URL_PATTERN = /(^|[\s、。「（(])(https?:\/\/[^\s<>)\]]+)/;

/**
 * インラインコード (`...`)・Markdown リンクの URL 部分・Liquid タグ・山括弧 URL を保護し、
 * それ以外の地の文セグメントだけに校正関数を適用する
 */
const PROTECTED_TOKEN_RE =
  /(`[^`]+`|\{\{[^}]+\}\}|\{%[^%]+%\}|<https?:\/\/[^>]+>|\]\([^)\s]+(?:\s+"[^"]*")?\))/g;

function transformProseOnly(line: string, fn: (segment: string) => string): string {
  const parts = line.split(PROTECTED_TOKEN_RE);
  return parts.map((part, idx) => (idx % 2 === 1 ? part : fn(part))).join('');
}

function getProseForCheck(line: string): string {
  return line
    .replace(/`[^`]+`/g, ' `code` ')
    .replace(/\{\{[^}]+\}\}|\{%[^%]+%\}/g, ' ')
    .replace(/<https?:\/\/[^>]+>/g, ' ')
    .replace(/\]\([^)]+\)/g, ']()');
}

function isFencedLine(line: string): boolean {
  return /^\s*(?:```|~~~)/.test(line);
}

/**
 * script/checker.rb + rubima-lint.rb + profile_lint.rb + writing_process.md の統合チェック
 */
export function lintArticle(draft: ArticleDraft): LintFinding[] {
  const findings: LintFinding[] = [];
  let seq = 0;
  const push = (item: Omit<LintFinding, 'id'>) => {
    findings.push({ id: `f-${++seq}`, ...item });
  };

  // --- 1. script/checker.rb 相当（CI 必須チェック） ---
  const filename = getArticleFilename(draft);
  const vol = normalizeVolume(draft.volume);

  if (!draft.title.trim()) {
    push({
      severity: 'error',
      source: 'checker',
      rule: 'title_required',
      message: '記事タイトル（title）が未入力です。',
    });
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(draft.date.trim())) {
    push({
      severity: 'error',
      source: 'checker',
      rule: 'date_format',
      message: 'ファイル名の日付は YYYY-MM-DD 形式で指定してください。',
    });
  }

  if (!/^\d{4}$/.test(draft.volume.trim())) {
    push({
      severity: 'error',
      source: 'checker',
      rule: 'volume_format',
      message: '号数は 4 桁の数字（例: 0067）で指定してください。',
    });
  }

  if (!draft.slug.trim() || !/^[A-Za-z0-9][A-Za-z0-9_-]*$/.test(draft.slug.trim())) {
    push({
      severity: 'error',
      source: 'checker',
      rule: 'slug_format',
      message: `記事名スラッグは半角英数字・ハイフン・アンダースコアで指定してください（現在: ${filename}）。`,
    });
  }

  if (draft.seriesTag === 'regionalRubyKaigi' && !draft.title.includes('(NUM)') && !/\(\d+\)/.test(draft.title)) {
    push({
      severity: 'warning',
      source: 'writing-guide',
      rule: 'regional_num',
      message: '地域 Ruby 会議レポートのタイトルは「RegionalRubyKaigi レポート (NUM) 〇〇」にするとビルド時に自動採番されます。',
    });
  }

  const validAuthors = draft.authors.filter((a) => a.name.trim());
  if (validAuthors.length === 0) {
    push({
      severity: 'error',
      source: 'checker',
      rule: 'authors_required',
      message: '書いた人（authors）を 1 人以上入力してください（敬称なし）。',
    });
  }

  // --- 2. profile_lint.rb 相当（著者・ゲスト紹介文の崩れチェック） ---
  const allPeople = [
    ...draft.authors.map((p, i) => ({ label: `書いた人 #${i + 1} (${p.name || '未入力'})`, person: p })),
    ...draft.guests.map((p, i) => ({ label: `登場する人 #${i + 1} (${p.name || '未入力'})`, person: p })),
  ];

  for (const { label, person } of allPeople) {
    if (person.name.trim() && /(?:さん|氏|様)$/.test(person.name.trim())) {
      push({
        severity: 'warning',
        source: 'writing-guide',
        rule: 'author_honorific',
        message: `${label}: 著者名には敬称を付けないルールです。`,
      });
    }
    const prof = person.profile.trim();
    if (!prof) continue;

    if (/^#{1,6}\s/m.test(prof)) {
      push({
        severity: 'error',
        source: 'profile-lint',
        rule: 'profile_heading',
        message: `${label} の紹介文に見出し（#）が含まれています（profile 内に見出しは書けません）。`,
      });
    }
    if (/\[\^[^\]]+\]/.test(prof)) {
      push({
        severity: 'error',
        source: 'profile-lint',
        rule: 'profile_footnote',
        message: `${label} の紹介文に脚注参照 [^...] が含まれています（profile 内に脚注は書けません）。`,
      });
    }
    if (/^\|.+\|/m.test(prof)) {
      push({
        severity: 'error',
        source: 'profile-lint',
        rule: 'profile_table',
        message: `${label} の紹介文に表（| ... |）が含まれています。`,
      });
    }
    if (/^\s*(?:```|---+$)/m.test(prof)) {
      push({
        severity: 'error',
        source: 'profile-lint',
        rule: 'profile_block',
        message: `${label} の紹介文にコードブロックまたは水平線が含まれています。`,
      });
    }
    if (prof.replace(/\s+/g, '').length > 400) {
      push({
        severity: 'warning',
        source: 'profile-lint',
        rule: 'profile_long',
        message: `${label} の紹介文が 400 字を超えています。短めにまとめると収まりが良くなります。`,
      });
    }
  }

  // --- 3. 本文チェック（rubima-lint.rb + writing_process.md） ---
  const lines = draft.body.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  let hasFootnoteRef = false;
  let hasLastHrule = false;

  for (let idx = 0; idx < lines.length; idx++) {
    const rawLine = lines[idx];
    const lineNo = idx + 1;

    if (isFencedLine(rawLine)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;

    // 脚注参照と末尾水平線の追跡（脚注定義行は末尾判定から除外）
    if (/\[\^[^\]]+\](?!:)/.test(rawLine)) {
      hasFootnoteRef = true;
    }
    if (/^-{4,}$/.test(rawLine.trim())) {
      hasLastHrule = true;
    } else if (rawLine.trim() && !/^\[\^[^\]]+\]:/.test(rawLine.trim())) {
      hasLastHrule = false;
    }

    // H1 禁止（title が H1 になるため）
    if (/^#\s+/.test(rawLine)) {
      push({
        severity: 'error',
        source: 'writing-guide',
        rule: 'no_h1',
        line: lineNo,
        message: '本文では第 1 レベル見出し（#）を使わず、##（H2）以降を使ってください。',
        excerpt: rawLine.slice(0, 60),
      });
    }

    // 生の URL（<> や Markdown リンクで囲まれていない URL）
    const withoutMdLinks = rawLine
      .replace(/`[^`]+`/g, '')
      .replace(/\]\([^)]+\)/g, '')
      .replace(/<https?:\/\/[^>]+>/g, '');
    if (BARE_URL_PATTERN.test(withoutMdLinks)) {
      push({
        severity: 'warning',
        source: 'writing-guide',
        rule: 'bare_url',
        line: lineNo,
        message: 'URL だけの記述は自動リンクにならない場合があります。<URL> で囲むか [タイトル](URL) にしてください。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    // GitHub master ブランチへの直リンク警告
    if (/https:\/\/github\.com\/[^/\s]+\/[^/\s]+\/blob\/master\//.test(rawLine)) {
      push({
        severity: 'warning',
        source: 'writing-guide',
        rule: 'github_master_link',
        line: lineNo,
        message: 'GitHub へのリンクは master ではなく、タグやコミットハッシュ固定の URL にすることが推奨されています。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    // 本文に「## 著者について」等を書いている場合の案内
    if (/^#{2,3}\s+(?:著者について|著者紹介|筆者について|書いた人)\s*$/.test(rawLine.trim())) {
      push({
        severity: 'warning',
        source: 'writing-guide',
        rule: 'author_section_in_body',
        line: lineNo,
        message: '著者紹介は本文ではなく左の「記事設定 → 書いた人」のプロフィール欄に書くと、文末の著者枠に自動表示されます。',
        excerpt: rawLine.trim(),
      });
    }

    // --- rubima-lint.rb 相当ルール ---
    const prose = getProseForCheck(rawLine);

    if (FULL_WIDTH_PAREN.test(prose)) {
      FULL_WIDTH_PAREN.lastIndex = 0;
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'full_width_parentheses',
        line: lineNo,
        correctable: true,
        message: '全角括弧（）が使われています。半角括弧 () を推奨します。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    } else {
      INVALID_OPEN_PAREN.lastIndex = 0;
      if (INVALID_OPEN_PAREN.test(prose)) {
        push({
          severity: 'warning',
          source: 'rubima-lint',
          rule: 'invalid_open_parentheses',
          line: lineNo,
          correctable: true,
          message: '開き括弧 ( の前に半角スペースが必要です。',
          excerpt: rawLine.trim().slice(0, 60),
        });
      }
      INVALID_CLOSE_PAREN.lastIndex = 0;
      if (INVALID_CLOSE_PAREN.test(prose)) {
        push({
          severity: 'warning',
          source: 'rubima-lint',
          rule: 'invalid_close_parentheses',
          line: lineNo,
          correctable: true,
          message: '閉じ括弧 ) の後に半角スペースが必要です。',
          excerpt: rawLine.trim().slice(0, 60),
        });
      }
    }

    ASCII_AFTER_NON_ASCII.lastIndex = 0;
    NON_ASCII_AFTER_ASCII.lastIndex = 0;
    if (ASCII_AFTER_NON_ASCII.test(prose) || NON_ASCII_AFTER_ASCII.test(prose)) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'missing_blank',
        line: lineNo,
        correctable: true,
        message: '半角英数字と日本語の間に半角スペースがあると読みやすくなります（指針）。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    if (INVALID_BLANK_PATTERNS.some((p) => { p.lastIndex = 0; return p.test(prose); })) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'invalid_blank',
        line: lineNo,
        correctable: true,
        message: '句読点・かぎ括弧と丸括弧の間に不要な空白があります。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    if (PERIOD_AROUND_PAREN.test(prose)) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'period_around_parentheses',
        line: lineNo,
        message: '丸括弧の前後に句点「。」が重複しています（どちらかを削除してください）。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    if (LAUGHTER_PERIOD.test(prose)) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'laughter_period',
        line: lineNo,
        correctable: true,
        message: '「(笑)」の後ろに句点は不要です。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    SINGLE_ELLIPSIS.lastIndex = 0;
    if (SINGLE_ELLIPSIS.test(prose)) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'single_three_point_leader',
        line: lineNo,
        correctable: true,
        message: '三点リーダーは「……」と 2 つ連続で使用してください。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    if (ELLIPSIS_AT_END.test(prose.trim())) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'three_point_leader_at_end',
        line: lineNo,
        message: '文末が三点リーダーで終わっています。句点「。」等で終えることを推奨します。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    QE_IN_PARAGRAPH.lastIndex = 0;
    if (QE_IN_PARAGRAPH.test(prose)) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'question_exclamation_in_paragraph',
        line: lineNo,
        correctable: true,
        message: '段落途中の疑問符・感嘆符（？！）の後ろには全角スペースが必要です。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }

    if (TODO_PATTERN.test(prose)) {
      push({
        severity: 'warning',
        source: 'rubima-lint',
        rule: 'todo',
        line: lineNo,
        message: 'TODO が残っています。公開前に確認してください。',
        excerpt: rawLine.trim().slice(0, 60),
      });
    }
  }

  if (hasFootnoteRef && !hasLastHrule) {
    push({
      severity: 'warning',
      source: 'rubima-lint',
      rule: 'footnote_hrule',
      message: '脚注を使っていますが、本文末尾（脚注定義の前）に水平線「----」がありません。',
    });
  }

  // 未使用変数の抑制を兼ねて号数整合チェック
  if (vol && Number(vol) < 67 && !draft.date) {
    push({
      severity: 'warning',
      source: 'checker',
      rule: 'legacy_volume',
      message: '0066 号以前の記事では created_on が必要です。新記事は 0067 号以降にしてください。',
    });
  }

  return findings;
}

/**
 * editing_tools/rubima-lint.rb -a 相当の自動修正を本文へ適用する
 */
export function autocorrectBody(body: string): { text: string; fixedCount: number } {
  const lines = body.replace(/\r\n/g, '\n').split('\n');
  let inFence = false;
  let fixedCount = 0;

  const nextLines = lines.map((line) => {
    if (isFencedLine(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;

    const updated = transformProseOnly(line, (seg) => {
      let s = seg;
      s = s.replace(/（/g, '(').replace(/）/g, ')');
      s = s.replace(SINGLE_ELLIPSIS, '……');
      s = s.replace(LAUGHTER_PERIOD, '笑)');
      s = s.replace(QE_IN_PARAGRAPH, '$1　');
      s = s.replace(ASCII_AFTER_NON_ASCII, ' ');
      s = s.replace(NON_ASCII_AFTER_ASCII, ' ');
      s = s.replace(INVALID_OPEN_PAREN, ' (');
      s = s.replace(INVALID_CLOSE_PAREN, ') ');
      for (const p of INVALID_BLANK_PATTERNS) {
        s = s.replace(p, (m) => m.replace(/ /g, ''));
      }
      return s;
    });

    if (updated !== line) fixedCount += 1;
    return updated;
  });

  return { text: nextLines.join('\n'), fixedCount };
}
