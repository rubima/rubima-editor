# るびまエディタ (`rubima-editor`)

Rubyist Magazine（るびま）の記事を、本番と同じ見た目でリアルタイムプレビューしながら執筆できる静的 Web エディタです。

## 主な機能（Phase 1）

- **本家デザインそのままのリアルタイムプレビュー**: 本家の `css/renewal.css` を iframe に直接読み込むため、デザイン変更に自動追随します（ライト／ダーク「夜の書斎」切替・PC 広幅／タブレット／スマホ幅切替対応）。
- **記事テンプレート＆安全な frontmatter 自動生成**: 通常記事・地域 Ruby 会議レポート・インタビュー（Hotlinks）・書評の 4 種を用意。`tags: "0067 ..."` のクォート忘れや YAML 構文ミスを防ぎます。
- **リアルタイム・ルールチェック＆ワンクリック自動修正**:
  - `script/checker.rb` 相当（CI 必須チェック）
  - `editing_tools/rubima-lint.rb` 相当（表記統一指針チェック＋`-a` 相当の自動修正）
  - `tools/profile_lint.rb` / `doc/writing_process.md` 相当（著者紹介崩れ・`# H1` 禁止・ベア URL 等）
- **画像のドラッグ＆ドロップ＋自動最適化**: ブラウザ内 Canvas でリサイズ・JPEG/WebP 圧縮・EXIF（位置情報等）の自動除去を行い、Markdown を自動挿入します。
- **下書き自動保存＆書き出し導線**: IndexedDB に本文と画像を自動保存。本家リポジトリ構成そのままの ZIP 一括ダウンロードや、GitHub 新規ファイル作成画面への導線を備えます。

## 開発

```bash
npm install
npm run dev
npm test
npm run build
```

## デプロイ

`main` ブランチへ push すると `.github/workflows/deploy.yml` により GitHub Pages へ自動デプロイされます。
