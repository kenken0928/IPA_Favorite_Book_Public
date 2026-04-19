# IPA Favorite Book

IPA を記録し、公開図鑑として閲覧し、ランダムガチャで 1 本を引ける Web アプリです。  
公開ページは一般ユーザー向け、管理ページは Cloudflare Access により保護された運用者向けです。

---

## リポジトリの役割

このリポジトリは、以下をまとめて管理するためのものです。

- 公開ページのフロントエンド
- 管理ページのフロントエンド
- Cloudflare Pages Functions による API
- D1 用の SQL スキーマ
- R2 連携
- Cloudflare Pages / Functions 前提のデプロイ構成
- GitHub によるソース管理

---

## 全体構成

このアプリは、Cloudflare のマネージド機能を組み合わせた構成です。

- **公開フロント**  
  `public/` 配下の HTML / CSS / JavaScript を Cloudflare Pages で配信します。

- **管理フロント**  
  `public/admin/` 配下の画面を Cloudflare Access で保護して利用します。

- **API**  
  `functions/api/` 配下に Cloudflare Pages Functions を配置し、公開 API と管理 API を提供します。

- **画像保存**  
  IPA 画像は R2 に保存します。

- **画像配信**  
  `/api/images/[key]` 経由で R2 の画像を配信します。

- **データ保存**  
  IPA のメタデータは D1 に保存します。

- **認証**  
  `/admin/*` は Cloudflare Access のメール OTP 認証で保護します。

---

## 技術スタック

- **Hosting / Frontend Delivery**
  - Cloudflare Pages

- **Backend / API**
  - Cloudflare Pages Functions
  - Vanilla JavaScript

- **Database**
  - Cloudflare D1

- **Object Storage**
  - Cloudflare R2

- **Authentication / Access Control**
  - Cloudflare Access
  - One-time PIN（メール認証）

- **Frontend**
  - HTML
  - CSS
  - Vanilla JavaScript

- **Source Control**
  - GitHub

---

## ディレクトリ構成

```text
IPA_Favorite_Book/
├─ public/
│  ├─ index.html
│  ├─ beers/
│  │  └─ index.html
│  ├─ gacha/
│  │  └─ index.html
│  ├─ admin/
│  │  ├─ index.html
│  │  └─ beers/
│  │     ├─ index.html
│  │     └─ new/
│  │        └─ index.html
│  ├─ css/
│  │  └─ style.css
│  └─ js/
│     ├─ common.js
│     ├─ beers.js
│     ├─ gacha.js
│     ├─ admin.js
│     └─ admin-edit.js
├─ functions/
│  ├─ _lib/
│  │  ├─ http.js
│  │  ├─ db.js
│  │  └─ html.js
│  ├─ beers/
│  │  └─ [id].js
│  ├─ admin/
│  │  └─ beers/
│  │     └─ [id]/
│  │        └─ edit.js
│  └─ api/
│     ├─ beers/
│     │  ├─ index.js
│     │  └─ [id].js
│     ├─ gacha.js
│     ├─ images/
│     │  └─ [key].js
│     └─ admin/
│        ├─ upload.js
│        └─ storage/
│           └─ cleanup.js
│        └─ beers/
│           ├─ index.js
│           └─ [id].js
├─ db/
│  ├─ schema.sql
│  └─ seed.sql
├─ README.md
└─ wrangler.jsonc
```

---

## wrangler.jsonc の役割（重要）

このファイルは **Cloudflare Pages の設定をコードで上書きするためのファイル**です。

本リポジトリでは、以下の目的で使用します。

### 目的

- R2 binding の不整合（invalid jurisdiction エラー）を防ぐ
- Cloudflare Dashboard の内部状態に依存しないようにする
- デプロイ設定をコードで固定化する
- wrangler.jsoncを用意しているため、D1SQLに対する記述も必要（詳細は後述参照）

---

### 背景（重要）

Cloudflare Pages では、Dashboard 上で設定した R2 binding が壊れると、以下のエラーが発生することがあります。

```text
binding R2_BUCKET of type r2_bucket contains an invalid jurisdiction
```

この状態は以下の特徴があります。

- バケット自体は正常
- コードも正常
- Dashboard 上も正しく見える
- それでもデプロイが失敗する

👉 原因は **Pages 側に保存された binding メタデータの不整合**

---

### 解決方法

`wrangler.jsonc` に R2 binding を明示することで、  
Dashboard の設定を上書きし、この問題を回避します。

---

### 記載内容（最小構成）

```jsonc
{
  "name": "あなたのアプリの名前",
  "pages_build_output_dir": "public",
  "d1_databases": [
    {
      "binding": "D1_DATABASE",
      "database_name": "対象のD1SQL",
      "database_id": "あたなのD1SQLのID"
    }
  ],
  "r2_buckets": [
    {
      "binding": "R2_BUCKET",
      "bucket_name": "対象のR2"
    }
  ]
}
```

---

### 注意点

- `jurisdiction` は **絶対に書かない**
- `compatibility_date` は **不要（書かない）**
- D1 や vars は **必要になるまで書かない**

👉 最小構成にすることでトラブルを防ぐ

---

### D1 binding について（重要）

本アプリでは、IPA のメタデータを Cloudflare D1 に保存しています。  
そのため、`wrangler.jsonc` に D1 binding を明示的に定義する必要があります。

---

### なぜ必要か

Cloudflare Pages では、Dashboard 上で D1 binding を設定しても、

- 環境ごとに差異が出る
- Binding が未設定のままデプロイされる
- `context.env.D1_DATABASE` が `undefined` になる

といった問題が発生することがあります。

この状態になると、以下のようなエラーになります。

```text
Internal server error
```

👉 原因は「D1 が存在しない」のではなく  
👉 **Functions から D1 に接続できていないこと**

---

### 解決方法

`wrangler.jsonc` に D1 binding を定義することで、  
Functions 側で確実に `context.env.D1_DATABASE` を利用できるようになります。

---

### 記載例

```jsonc
{
  "name": "あなたのアプリの名前",
  "pages_build_output_dir": "public",
  "d1_databases": [
    {
      "binding": "D1_DATABASE",
      "database_name": "対象のD1SQL",
      "database_id": "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
    }
  ],
  "r2_buckets": [
    {
      "binding": "R2_BUCKET",
      "bucket_name": "対象のR2"
    }
  ]
}
```

---

### 注意点

- `binding` 名は **必ず `D1_DATABASE` にする**
- `database_id` は Cloudflare の D1 画面から取得する
- `database_name` は任意だが、Dashboard の名前と合わせると分かりやすい

---

### よくあるミス

#### 1. D1 binding を書いていない

→ 保存時に `Internal server error` になる

---

#### 2. binding 名が違う

```jsonc
❌ NG
"binding": "DB"
```

```jsonc
✅ OK
"binding": "D1_DATABASE"
```

---

#### 3. schema.sql を流していない

→ テーブルが存在せず INSERT で失敗する

---

### まとめ

- R2 だけでなく **D1 も wrangler.jsonc で管理する**
- Functions が参照する binding 名と一致させる
- Dashboard の設定だけに依存しない

---




## セットアップ手順

### 1. GitHub にリポジトリを配置する

このリポジトリを GitHub に push します。

---

### 2. Cloudflare Pages プロジェクトを作成する

Cloudflare Dashboard で Pages プロジェクトを作成し、GitHub リポジトリを接続します。

設定の基本方針は以下です。

- Framework preset: なし
- Build command: 空欄
- Build output directory: `public`

このリポジトリは npm 前提ではなく、静的ファイル + Pages Functions で動作する構成です。

---

### 3. D1 データベースを作成する

Cloudflare Dashboard で D1 データベースを作成します。

作成後、`db/schema.sql` の内容を D1 コンソールで実行してください。  
必要に応じて、動作確認用に `db/seed.sql` も実行します。

---

### 4. R2 バケットを作成する

Cloudflare Dashboard で R2 バケットを作成します。

用途は以下です。

- 一覧用サムネイル画像
- 詳細表示用画像

保存対象は圧縮済みの WebP 画像です。

---

### 5. Pages に D1 と R2 の Binding を設定する

Cloudflare Pages プロジェクトの **Settings > Bindings** で、以下を追加します。

- D1 binding
- R2 binding

Binding 名は README 下部の「環境変数の説明」に記載している名前に合わせてください。

---

## 6. Cloudflare Access を設定する（最新版UIに合わせた詳細手順）

この設定では、管理画面 `/admin/*` にアクセスした人に対して Cloudflare Access の認証を必須にする。  
認証に成功した人だけが管理画面を閲覧できるようになる。  
公開ページ `/` や `/beers/` などはそのまま公開し、`/admin/*` だけを保護する。

---

## 6-1. 画面の構造を理解する

この画面は以下の4ブロックで構成されている：

1. Destinations（どのURLを保護するか）
2. Access policies（誰を通すか）
3. Authentication（ログイン方法）
4. Details（名前など）

👉 この4つを正しく設定すれば完了

---

## 6-2. Destinations（最重要）

管理画面を保護するための設定

### 操作

1. Cloudflare にログインする
2. 左メニューの **Zero Trust** をクリックする
3. Zero Trust のホーム画面に入る
4. 左メニュー → `Access controls`
5. → `Applications`

「Add public hostname」をクリック

---

### 入力内容

#### Subdomain
空欄でOK

#### Domain
自分のサイトのドメインを選択

例：
********.pages.dev

#### Path
/admin/*
/api/admin/*

---

### 重要ポイント

- 必ず `/admin/*` にする
- `/admin/` はダメ
- `*` を付けないと配下ページが保護されない

- 必ず、`/api/admin/*` も設定する

---

## 6-3. Access policies（誰を通すか）

中央の「No policies added」部分

### 操作

「Create new policy」をクリック

---

### 設定内容

#### Policy name
admin-only

#### Action
Allow

---

### Include（許可するユーザー）

1. Add include をクリック
2. Emails を選択
3. 自分のメールアドレスを入力

例：
your-email@gmail.com

---

### Exclude
空でOK

### Require
空でOK

---

保存する

---

## 6-4. Authentication（ログイン方法）

このセクションに以下が表示されている：

Accept all available identity providers

👉 ONのままでOK

---

### 重要ポイント

- One-time PIN を探して設定する必要はない
- デフォルトでメール認証（OTP）が使われる

---

## 6-5. Details（最下部）

### Name
ipa-favorite-book-admin

### Session Duration
24 hours

---

## 6-6. 作成

右下の「Create」をクリック

---

## 6-7. 動作確認

シークレットモードでアクセス：

https://あなたのドメイン/admin/

---

### 正常な動作

- 管理画面が直接開かれない
- ログイン画面が表示される
- メールアドレス入力を求められる
- PINが送られる
- 認証後に管理画面が表示される

---

## 6-8. よくあるミス

### ミス1
Path を `/admin/` にしている  
→ 必ず `/admin/*`

---

### ミス2
Policy を作っていない  
→ 誰も入れない or 全員入れる状態になる

---

### ミス3
Domain が違う  
→ Pages のドメインと一致させる

---

## まとめ

1. Domain を選択
2. Path を `/admin/*`
3. Policy で自分のメールを許可
4. Create を押す

これで管理画面にログイン制限がかかる

---

### 7. デプロイを実行する

GitHub に push すると、Cloudflare Pages が自動デプロイします。  
デプロイ後、以下を確認します。

- 公開トップページが表示できる
- 図鑑一覧が表示できる
- ガチャページが表示できる
- `/admin/` が Cloudflare Access により保護されている
- 管理画面から登録・編集・削除ができる

---

## 環境変数の説明

このリポジトリでは、Cloudflare Pages / Functions の Binding と Variables を使用します。

### Binding

#### `D1_DATABASE`

- 種別: D1 Binding
- 用途: IPA メタデータを保存する D1 データベース接続
- 参照箇所: Functions 内の `context.env.D1_DATABASE`

---

#### `R2_BUCKET`

- 種別: R2 Binding
- 用途: IPA 画像を保存する R2 バケット接続
- 参照箇所: Functions 内の `context.env.R2_BUCKET`


---

### 重要な注意（必読）

Cloudflare Pages の R2 binding は、内部状態が壊れることがあります。

その場合、以下のエラーが発生します。

```text
binding R2_BUCKET of type r2_bucket contains an invalid jurisdiction
```

---

### 再発防止策

このリポジトリでは、以下を必須ルールとします。

#### 1. wrangler.jsonc を必ず使用する

👉 Dashboard の binding は信用しない

---

#### 2. R2_BUCKET は wrangler で定義する

```jsonc
"r2_buckets": [
  {
    "binding": "R2_BUCKET",
    "bucket_name": "対象のR2"
  }
]
```

---

#### 3. jurisdiction は書かない

```jsonc
❌ NG
"jurisdiction": "default"
```

👉 これを書くと再びエラーになる可能性がある

---

#### 4. Dashboard の binding は補助扱い

- 表示が正しくても信用しない
- 実際の挙動は wrangler が優先される

---

## 補足

今回の問題は以下でした。

- Pages の R2 binding が内部的に壊れていた
- Dashboard では正常に見えていた
- wrangler.jsonc によって解決

---

## 運用ルール（重要）

今後は以下を徹底すること。

- R2 を使う場合は必ず wrangler.jsonc を使う
- 最小構成を維持する
- 不要な設定を追加しない


---

### Variables

#### `APP_BASE_URL`

- 種別: Environment Variable
- 用途: アプリの公開ベース URL
- 例:
  - `https://example.pages.dev`
  - `https://example.com`

---

#### `ADMIN_ALLOWED_EMAILS`

- 種別: Environment Variable
- 用途: 管理画面や管理 API を利用できるメールアドレスの補助制限
- 形式: カンマ区切り
- 例:
  - `your-email@example.com`
  - `user1@example.com,user2@example.com`

---

#### `MAX_UPLOAD_MB`

- 種別: Environment Variable
- 用途: アップロード可能な画像サイズ上限（MB）
- 例:
  - `10`

---

#### `IMAGE_MAIN_MAX_PX`

- 種別: Environment Variable
- 用途: 詳細画像の長辺最大ピクセル数
- 例:
  - `1400`

---

#### `IMAGE_THUMB_MAX_PX`

- 種別: Environment Variable
- 用途: 一覧画像の長辺最大ピクセル数
- 例:
  - `600`

---

#### `IMAGE_WEBP_QUALITY`

- 種別: Environment Variable
- 用途: WebP 圧縮品質
- 例:
  - `0.78`

---

## 補足

### 公開ページ

- `/`
- `/beers/`
- `/beers/:id`
- `/gacha/`

一般ユーザー向けの閲覧ページです。

---

### 管理ページ

- `/admin/`
- `/admin/beers/`
- `/admin/beers/new/`
- `/admin/beers/:id/edit`

Cloudflare Access により保護される前提です。

---

### 主な API

#### 公開 API

- `GET /api/beers`
- `GET /api/beers/:id`
- `GET /api/gacha`
- `GET /api/images/:key`

#### 管理 API

- `POST /api/admin/upload`
- `GET /api/admin/beers`
- `POST /api/admin/beers`
- `GET /api/admin/beers/:id`
- `PUT /api/admin/beers/:id`
- `DELETE /api/admin/beers/:id`

---

## 運用上の前提

- 画像は原本を保存せず、圧縮済み画像のみを保存する
- 管理画面は Cloudflare Access で保護する
- 管理 API は Access 通過後の利用を前提とする
- 本番環境と preview 環境で D1 / R2 を分離することを推奨する

---

## 開発方針

- npm 依存を前提にしない
- Vanilla JavaScript 中心で構成する
- Cloudflare Pages / Functions で完結する構成を優先する
- GitHub と Cloudflare Dashboard 中心で運用できる形を重視する

