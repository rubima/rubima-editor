import { SERIES_LIST } from '../data/series';
import { buildTagsString, getArticlePath, getImageDir } from '../lib/markdown';
import type { ArticleDraft, AuthorEntry } from '../types';

interface MetaFormProps {
  draft: ArticleDraft;
  onChange: (updater: (prev: ArticleDraft) => ArticleDraft) => void;
}

const uid = () => Math.random().toString(36).slice(2, 10);

function PeopleEditor({
  title,
  hint,
  list,
  showRole,
  onUpdate,
}: {
  title: string;
  hint: string;
  list: AuthorEntry[];
  showRole: boolean;
  onUpdate: (next: AuthorEntry[]) => void;
}) {
  const updateAt = (index: number, patch: Partial<AuthorEntry>) => {
    onUpdate(list.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const removeAt = (index: number) => {
    onUpdate(list.filter((_, i) => i !== index));
  };

  const addPerson = () => {
    onUpdate([...list, { id: uid(), name: '', github: '', role: '', profile: '' }]);
  };

  return (
    <section className="meta-section">
      <div className="meta-section-head">
        <div>
          <h3>{title}</h3>
          <p className="field-hint">{hint}</p>
        </div>
        <button type="button" className="btn-sub" onClick={addPerson}>
          ＋ 追加
        </button>
      </div>
      {list.length === 0 ? (
        <p className="empty-note">未設定（必要な場合のみ追加してください）</p>
      ) : (
        <div className="people-list">
          {list.map((person, idx) => {
            const gh = person.github.trim().replace(/^@/, '');
            const initial = person.name.trim() ? Array.from(person.name.trim())[0] : '?';
            return (
              <div className="person-card" key={person.id}>
                <div className="person-card-top">
                  <div className="person-avatar">
                    {gh ? (
                      <img src={`https://github.com/${encodeURIComponent(gh)}.png?size=48`} alt="" />
                    ) : (
                      <span>{initial}</span>
                    )}
                  </div>
                  <div className="person-fields-row">
                    <label className="field">
                      <span>名前（敬称なし）</span>
                      <input
                        type="text"
                        value={person.name}
                        placeholder="例: るびま 太郎"
                        onChange={(e) => updateAt(idx, { name: e.target.value })}
                      />
                    </label>
                    <label className="field">
                      <span>GitHub ID（任意）</span>
                      <input
                        type="text"
                        value={person.github}
                        placeholder="例: rubima"
                        onChange={(e) => updateAt(idx, { github: e.target.value })}
                      />
                    </label>
                    {showRole && (
                      <label className="field field-role">
                        <span>役割（任意）</span>
                        <input
                          type="text"
                          value={person.role}
                          placeholder="聞き手 / 訳"
                          onChange={(e) => updateAt(idx, { role: e.target.value })}
                        />
                      </label>
                    )}
                  </div>
                  <button
                    type="button"
                    className="btn-icon-danger"
                    title="削除"
                    onClick={() => removeAt(idx)}
                  >
                    ×
                  </button>
                </div>
                <label className="field">
                  <span>紹介文（任意・Markdown リンク可 / 見出し・表・脚注不可）</span>
                  <textarea
                    rows={2}
                    value={person.profile}
                    placeholder="一言プロフィールや SNS リンク（[@handle](https://...)）"
                    onChange={(e) => updateAt(idx, { profile: e.target.value })}
                  />
                </label>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function MetaForm({ draft, onChange }: MetaFormProps) {
  const setField = <K extends keyof ArticleDraft>(key: K, value: ArticleDraft[K]) => {
    onChange((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="meta-form">
      <div className="path-preview-box">
        <div>
          <span className="path-label">記事ファイル</span>
          <code>{getArticlePath(draft)}</code>
        </div>
        <div>
          <span className="path-label">画像フォルダ</span>
          <code>{getImageDir(draft)}/</code>
        </div>
        <div>
          <span className="path-label">生成 tags</span>
          <code>tags: "{buildTagsString(draft)}"</code>
        </div>
      </div>

      <section className="meta-section">
        <h3>基本情報</h3>
        <label className="field">
          <span>記事タイトル（必須）</span>
          <input
            type="text"
            value={draft.title}
            placeholder="例: Ruby でつくる小さな道具のはなし"
            onChange={(e) => setField('title', e.target.value)}
          />
        </label>

        <div className="field-grid-3">
          <label className="field">
            <span>号数（4 桁）</span>
            <input
              type="text"
              value={draft.volume}
              placeholder="0067"
              maxLength={4}
              onChange={(e) => setField('volume', e.target.value)}
            />
          </label>
          <label className="field">
            <span>ファイル日付</span>
            <input
              type="date"
              value={draft.date}
              onChange={(e) => setField('date', e.target.value)}
            />
          </label>
          <label className="field">
            <span>記事スラッグ（英数字）</span>
            <input
              type="text"
              value={draft.slug}
              placeholder="RubySmallTool"
              onChange={(e) => setField('slug', e.target.value)}
            />
          </label>
        </div>

        <div className="field-grid-2">
          <label className="field">
            <span>シリーズ（任意）</span>
            <select
              value={draft.seriesTag}
              onChange={(e) => setField('seriesTag', e.target.value)}
            >
              <option value="">（単発記事・シリーズなし）</option>
              {SERIES_LIST.map((s) => (
                <option key={s.tag} value={s.tag}>
                  {s.title} ({s.tag})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>追加タグ（任意・スペース区切り）</span>
            <input
              type="text"
              value={draft.extraTags}
              placeholder="例: Book"
              onChange={(e) => setField('extraTags', e.target.value)}
            />
          </label>
        </div>

        <label className="field">
          <span>ひとこと紹介 summary（任意・SNS や目次カードに表示）</span>
          <textarea
            rows={2}
            value={draft.summary}
            placeholder="省略すると本文冒頭から自動生成されます"
            onChange={(e) => setField('summary', e.target.value)}
          />
        </label>

        <div className="field-grid-2">
          <label className="field">
            <span>短いタイトル short_title（任意）</span>
            <input
              type="text"
              value={draft.shortTitle}
              placeholder="通常は空欄で構いません"
              onChange={(e) => setField('shortTitle', e.target.value)}
            />
          </label>
          <label className="field">
            <span>難易度（任意）</span>
            <input
              type="text"
              value={draft.difficulty}
              placeholder="例: 初級 / 中級"
              onChange={(e) => setField('difficulty', e.target.value)}
            />
          </label>
        </div>
      </section>

      <PeopleEditor
        title="書いた人（authors・必須）"
        hint="GitHub ID を入れると顔アイコンとリンクが自動で出ます。空欄なら名前の頭文字になります。"
        list={draft.authors}
        showRole={true}
        onUpdate={(next) => setField('authors', next)}
      />

      <PeopleEditor
        title="登場する人（guests・任意）"
        hint="対談・インタビュー記事の語り手を入れる欄です（聞き手は上の authors に role: 聞き手）。"
        list={draft.guests}
        showRole={false}
        onUpdate={(next) => setField('guests', next)}
      />
    </div>
  );
}
