# Inbox Taskizer（仮） / maintenance_inbox

Gmailで「スター」を付けたメールを取り込み、Inbox画面で内容を確認しながら「課題（タスク）」として登録できるシステムです。
業務メールの対応漏れ防止・タスク化の標準化を目的にしています。

---

## 概要

本システムは以下の流れで動きます。

1. **Gmailでスター付与**
2. **Inbox（inbox_messages）に取り込み**
3. **課題化（TaskizeModal）で必要項目を入力**
4. **tasks テーブルへ登録**

### 現在の設計（全体像）

Gmailスター
↓
Inbox（inbox_messages）
↓
課題化（TaskizeModal）
↓
tasks

---

## 機能

- Inbox（スター付きメール一覧）
- メール詳細表示
- 「課題化」モーダルでタスク作成
  - 種別（type）
  - 優先度（priority）
  - 期限（due_date）
  - メモ（memo）
  - プロジェクト選択（projectId）
- tasks への登録

---

## 重要：今回直したポイント（uuid: undefined）

「課題化」ボタン押下時に以下のエラーが出る問題がありました。

- `invalid input syntax for type uuid: "undefined"`

原因は `tasks.project_id (uuid)` に `projectId` が渡っていなかったことです。  
モーダルUI変更により「プロジェクト選択UI」が消えて FormData に projectId が入らず、uuidエラーになっていました。

対応：

- TaskizeModal に project dropdown を追加
- projectId state を持つ
- onConfirm で projectId を渡す

---

## 技術スタック（例）

- Next.js（App Router）
- TypeScript
- Supabase（DB / Auth / Storage）
- OpenAI API（任意：メール内容から補助）
- Vercel（ホスティング）

※実際の構成に合わせて追記してください

---

## セットアップ

### 1. 依存関係インストール

```bash
npm install
# or pnpm install / yarn


---

## 3) 次にやると一気に「運用レベル」になる3点
あなたが書いてくれたおすすめ案の中でも、優先度高い順でいくと：

1. **Inboxで「課題化済み」表示**（二重登録防止・運用が安定）
2. **課題化後に /tasks/[id] へ遷移**（作ったタスクを即確認できる）
3. **AIで type/priority 自動判定（提案）**（入力負荷が下がる）

---

必要なら、あなたのリポジトリ構成（Next.jsか、別にFastAPIも同居か、Cronはどこで動かすか）に合わせて、**Vercel側の環境変数の一覧を「このキー名で」確定**させた README に仕上げます。
いまの `.env.local` の項目名（キーだけでOK）を貼ってくれたら、READMEを“そのまま本番投入できる版”に整えます。



今後の拡張案

課題化後に /tasks/[id] へ遷移

Inboxで「課題化済み」表示

AIでメール→type/priority の自動推定

InboxのKanban化（ステータス別）
```
