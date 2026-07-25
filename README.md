# Minecraft Material Tracker

Bloxelizer が出力する CSV または TXT の素材リストを読み込み、Minecraft 建築に必要な素材の収集状況を管理する React + Vite + TypeScript アプリです。

## 実装方針

最初はフロントエンドだけで成立するプロトタイプとして実装します。CSV/TXT の読み込み、差分更新、進捗計算、検索・フィルター、担当者・保管場所入力を React のローカル state で扱い、あとから IndexedDB や Supabase に永続化層を差し替えやすい構成にします。

- `src/materials.ts`: Bloxelizer CSV/TXT のパース、素材データの正規化、CSV再インポート時の差分マージを担当します。
- `src/calculations.ts`: 不足数、進捗率、スタック換算、シュルカー換算、ダッシュボード集計など副作用のない計算処理を担当します。
- `src/types.ts`: Material、フィルター、ソートなどアプリ全体で共有する型を定義します。
- `src/App.tsx`: 画面状態、インポート操作、検索・フィルター、素材カード UI をまとめます。

将来的に Supabase / IndexedDB を追加する場合は、`Material` 型を維持したまま repository/service 層を追加し、現在の `useState` 更新部分を保存 API 呼び出しに置き換えるのが安全です。

## 主な機能

- プロジェクト名管理と CSV/TXT インポート
- CSV 再インポート時の差分更新（所持数、担当者、コメント、倉庫、チェスト番号を維持）
- 素材ごとの必要数、所持数、不足数、進捗率、スタック換算、シュルカー換算
- `+1` / `-1` / `+64` / `-64` / 数値直接入力による所持数更新
- 全体進捗、必要素材総数、所持素材総数、不足素材総数、完了/未完了素材数、建築完成率のダッシュボード
- 素材名・Item ID検索、状態・レイヤー・ブロック種類フィルター、名前・必要数・不足数・レイヤー並び替え
- マルチプレイ向け担当者、コメント、倉庫、チェスト番号の記録

## GitHub Pages で使う場合

このアプリは静的な Vite ビルドとして配信できるため、GitHub Pages で利用できます。プロジェクトページ配信時にアセット URL が `/Minecraft-Material-Tracker/` 配下になるよう、`vite.config.ts` で `GITHUB_PAGES=true` のときだけ `base` を切り替えています。

### 自動デプロイ

`.github/workflows/deploy-pages.yml` に GitHub Pages 用の workflow を追加しています。リポジトリの Settings > Pages で Source を **GitHub Actions** に設定すると、`work` ブランチへの push または手動実行で `dist` が Pages に公開されます。

### 手動ビルド

```bash
GITHUB_PAGES=true npm run build
```

生成された `dist/` を GitHub Pages に公開してください。

## 開発

```bash
npm install
npm run dev
```

## ビルド

```bash
npm run build
```
