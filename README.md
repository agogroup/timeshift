# TimeShift - シフト管理システム

従業員とアルバイトのシフト管理システムです。固定シフト機能と、OpenAI Whisperを活用したAI文字起こし機能を提供します。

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

- **AI文字起こし（新機能）**
  - OpenAI Whisper APIによる高精度文字起こし（95%以上）
  - 音声前処理（ノイズ除去・音量正規化）で精度向上
  - 複数フォーマット対応（TXT、JSON、SRT、VTT）
  - タイムスタンプ付きセグメント取得
  - プロンプトによる専門用語の認識向上

## セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. 環境変数の設定

`.env.local`ファイルをプロジェクトルートに作成し、以下を設定：

```bash
# データベース接続URL
DATABASE_URL="postgresql://user:password@localhost:5432/timeshift"

# OpenAI APIキー（文字起こし機能用）
OPENAI_API_KEY="sk-..."
```

OpenAI APIキーは https://platform.openai.com/api-keys から取得できます。

### 3. データベースのセットアップ

```bash
npm run db:push
```

### 4. 初期データの投入

```bash
npm run db:seed
```

### 5. 開発サーバーの起動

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

#### AI文字起こし
- **文字起こしページ**: http://localhost:3000/transcribe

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

### AI文字起こしの使い方

1. **ファイルアップロード**
   - 音声ファイルをドラッグ&ドロップ、またはクリックして選択
   - 対応形式: MP3, MP4, WAV, M4A, WebM（最大25MB）

2. **オプション設定**
   - **言語**: 日本語、英語、または自動検出を選択
   - **出力フォーマット**: TXT、JSON、SRT、VTTから選択
   - **プロンプト**: 専門用語や文脈のヒントを入力（オプション）
   - **音声前処理**: ノイズ除去と音量正規化を有効化（推奨）
   - **ノイズ除去レベル**: スライダーで調整（0-30dB）

3. **文字起こし実行**
   - 「文字起こしを開始」ボタンをクリック
   - 処理完了まで待つ（音声長により数秒〜数分）

4. **結果の確認とダウンロード**
   - テキスト全文の表示
   - タイムスタンプ付きセグメントの確認
   - 各種フォーマットでダウンロード可能

#### 精度向上のコツ

- **音声前処理を有効化**: ノイズ除去と音量正規化で認識精度が大幅に向上
- **プロンプトの活用**: 専門用語や話題のキーワードを入力すると、文脈を理解して正確に認識
- **言語を明示**: 日本語音声の場合は「日本語」を選択すると精度向上
- **クリアな音声**: 可能な限り背景ノイズの少ない音声を使用
- **適切なノイズ除去レベル**: 通常は10dB、ノイズが多い場合は15-20dBに調整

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
   - Name: `OPENAI_API_KEY`
   - Value: OpenAI APIキー（文字起こし機能を使う場合）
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
- **AI文字起こし**: OpenAI Whisper API
- **音声処理**: FFmpeg (fluent-ffmpeg)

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
│   │   │   ├── transcribe/   # 文字起こしAPI
│   │   │   ├── shifts/       # シフトAPI
│   │   │   └── users/        # ユーザーAPI
│   │   ├── transcribe/       # 文字起こしページ
│   │   ├── shift/[token]/    # 従業員ページ
│   │   └── admin/[token]/    # 管理者ページ
│   ├── components/           # Reactコンポーネント
│   ├── lib/                  # ユーティリティ関数
│   │   ├── audioProcessor.ts       # 音声前処理
│   │   └── whisperTranscriber.ts   # Whisper API統合
│   └── types/                # TypeScript型定義
├── prisma/
│   ├── schema.prisma         # データベーススキーマ
│   └── seed.ts              # 初期データ
└── package.json
```

## AI文字起こしの仕組み

### 音声前処理（精度向上）

文字起こし前に以下の前処理を実行することで、認識精度を大幅に向上させています：

1. **ノイズ除去**: FFmpegのafftdn（FFT Denoiser）フィルターで背景ノイズを除去
2. **ハイパス/ローパスフィルター**: 不要な低周波・高周波ノイズをカット
3. **音量正規化**: EBU R128標準に基づくラウドネス正規化
4. **最適化**: モノラル変換、16kHzサンプルレート（Whisper最適値）

### Whisper API統合

- **モデル**: whisper-1（最新版）
- **言語サポート**: 日本語、英語、その他多言語対応
- **プロンプト機能**: 専門用語や文脈をヒントとして提供
- **タイムスタンプ**: セグメント単位での正確なタイミング情報
- **複数フォーマット**: テキスト、JSON、字幕形式（SRT/VTT）に対応

### セキュリティとプライバシー

- アップロードされたファイルは処理後に自動削除
- 一時ファイルは`/tmp`ディレクトリに保存
- ファイルサイズ制限: 25MB（Whisper APIの制限）

## ライセンス

MIT
