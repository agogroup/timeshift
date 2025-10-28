# TimeShift - シフト管理システム

従業員とアルバイトのシフト管理システムです。固定シフト機能を含みます。

## 機能

- **従業員側**
  - 自分専用のURLでシフト入力・確認
  - 固定シフトの設定（毎週同じ曜日・時間）
  - カレンダー形式でシフトを視覚的に表示
  - 確定済みシフトの閲覧

- **管理者側**
  - 全従業員のシフト一覧表示
  - 固定シフトからの自動生成
  - シフトの調整・編集
  - シフトの一括確定

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. データベースのセットアップ

```bash
npm run db:push
```

### 3. 初期データの投入

```bash
npm run db:seed
```

### 4. 開発サーバーの起動

```bash
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

## アクセス方法

### テストユーザー

#### 従業員
- **山田太郎**: http://localhost:3000/shift/employee001
  - 固定シフト: 月・水・金 9:00-17:00
- **佐藤花子**: http://localhost:3000/shift/employee002
  - 固定シフト: 火・木・土 10:00-18:00
- **田中一郎**: http://localhost:3000/shift/employee003
  - 固定シフト: 月〜金 13:00-22:00

#### 管理者
- **管理者**: http://localhost:3000/admin/admin123

## 使い方

### 従業員の操作

1. **シフト入力**
   - カレンダーから日付をクリック
   - 開始時刻と終了時刻を入力
   - 「保存」ボタンをクリック

2. **固定シフト設定**
   - 「固定シフト設定」ボタンをクリック
   - 各曜日の時間を設定
   - 「保存する」ボタンをクリック

3. **休みの設定**
   - 日付をクリック
   - 「この日は休み」にチェック
   - 「保存」ボタンをクリック

### 管理者の操作

1. **シフト自動生成**
   - 「固定シフトから生成」ボタンをクリック
   - 固定シフトが設定されている従業員のシフトが自動生成されます

2. **シフト調整**
   - テーブル上のシフトの「編集」ボタンをクリック
   - 時間を変更して「保存」ボタンをクリック

3. **シフト確定**
   - 「シフトを確定」ボタンをクリック
   - 該当月の全シフトが確定状態になります
   - 確定後は従業員は編集できません

## 本番環境へのデプロイ (Vercel + Supabase)

### 前提条件
- GitHubアカウント
- Supabaseアカウント（無料）
- Vercelアカウント（無料）

### ステップ1: Supabaseのセットアップ

1. https://supabase.com にアクセスしてアカウント作成
2. 「New Project」をクリック
3. プロジェクト情報を入力：
   - Name: `timeshift`
   - Database Password: 強力なパスワードを設定（メモしておく）
   - Region: `Northeast Asia (Tokyo)`
4. 「Create new project」をクリック（2-3分待つ）
5. 左サイドバーの「Settings」→「Database」をクリック
6. 「Connection string」の「URI」をコピー（`[YOUR-PASSWORD]`を実際のパスワードに置き換える）

### ステップ2: Vercelへのデプロイ

1. https://vercel.com にアクセスしてアカウント作成（GitHubでログイン推奨）
2. 「Add New」→「Project」をクリック
3. GitHubリポジトリをインポート
4. 「Environment Variables」セクションで以下を設定：
   - Name: `DATABASE_URL`
   - Value: Supabaseからコピーした接続文字列
5. 「Deploy」をクリック

デプロイが完了すると、VercelからURLが発行されます（例：`https://timeshift-xxx.vercel.app`）

### ステップ3: 初期データの投入

デプロイ後、初期データを投入する必要があります：

1. ローカルで以下のコマンドを実行：

```bash
# Supabaseの接続URLを環境変数に設定
export DATABASE_URL="postgresql://postgres:パスワード@xxx.supabase.co:5432/postgres"

# 初期データを投入
npm run db:seed
```

または、Vercelのダッシュボードから手動でユーザーを追加できます。

## データベース

本番環境ではSupabase（PostgreSQL）を使用します。
ローカル開発では引き続きPostgreSQLまたはSQLiteを使用できます。

## 技術スタック

- **フレームワーク**: Next.js 14 (App Router)
- **言語**: TypeScript
- **データベース**: PostgreSQL (Supabase)
- **ORM**: Prisma
- **スタイリング**: Tailwind CSS
- **ホスティング**: Vercel

## 開発

### データベーススキーマの変更

1. `prisma/schema.prisma` を編集
2. `npm run db:push` を実行

### Prisma Studio (データベースビューア)

```bash
npm run db:studio
```

ブラウザで `http://localhost:5555` が開き、データベースの内容を確認・編集できます。

## プロジェクト構造

```
timeshift/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── api/               # APIルート
│   │   ├── shift/[token]/     # 従業員ページ
│   │   └── admin/[token]/     # 管理者ページ
│   ├── components/            # Reactコンポーネント
│   ├── lib/                   # ユーティリティ関数
│   └── types/                 # TypeScript型定義
├── prisma/
│   ├── schema.prisma          # データベーススキーマ
│   └── seed.ts               # 初期データ
└── package.json
```

## ライセンス

MIT
