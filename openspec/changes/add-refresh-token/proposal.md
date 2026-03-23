## Why

目前的 authentication flow 只會回傳短效的 access token，當 access token 過期後，client 只能重新送出 username 與 password 來完成 sign-in。新增 refresh token 可以讓 client 在不重送帳密的前提下安全地延長登入狀態，因此現在需要補上這個能力。

## What Changes

- 讓 `POST /auth/signin` 同時回傳 `access_token` 與 `refresh_token`。
- 新增 `POST /auth/refresh`，讓 client 可以使用有效的 refresh token 換取新的 access token 與輪替後的 refresh token。
- 新增 refresh token 專用的 secret 與 expiry 設定，避免與 access token 共用同一組設定。
- 在 user 資料中儲存可驗證 refresh token 的資料，讓系統可以安全驗證與輪替 refresh token。
- 更新 API 文件與 request 範例，補齊 refresh token 的使用流程與 token lifecycle 說明。

## Capabilities

### New Capabilities
- `refresh-token-auth`: 提供 refresh token 的簽發、驗證、輪替與失效處理能力。

### Modified Capabilities

## Impact

- 受影響程式碼：`src/features/auth/*`、`src/features/user/*`、`src/common/models/user.model.ts`、`src/config/app.config.ts`、`README.md`。
- API 影響：`POST /auth/signin` 的 response 內容會改變，並新增 `POST /auth/refresh` endpoint。
- 資料影響：user record 需要新增 refresh token 相關的儲存欄位或 hash 驗證資料。
- 環境影響：需要新增 refresh token 專用的 environment variables。
