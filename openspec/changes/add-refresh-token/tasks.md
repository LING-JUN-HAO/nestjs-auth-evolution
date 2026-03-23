## 1. Configuration And Persistence

- [x] 1.1 擴充 `src/config/app.config.ts` 與 environment example，加入 refresh token 的 secret 與 expiry 設定。
- [x] 1.2 擴充 user schema 與相關 typing，加入 optional 的 refresh token 儲存欄位。
- [x] 1.3 新增或更新 DTO 與 response typing，支援 refresh token request body 與 token pair response。

## 2. Auth Flow Implementation

- [x] 2.1 更新 auth service，讓 sign-in 會簽發 access token 與 refresh token，並且只儲存 refresh token 的驗證資料。
- [x] 2.2 新增 `POST /auth/refresh`，完成 refresh token 驗證、rotation 與新 token pair 回傳。
- [x] 2.3 補齊 invalid、expired、missing 與 rotated refresh token 的 unauthorized 處理。

## 3. Documentation And Verification

- [x] 3.1 更新 `README.md` 與 auth flow 說明，補上 sign-in 與 refresh token 的使用範例。
- [x] 3.2 新增或更新測試，涵蓋 sign-in 成功、refresh 成功，以及 invalid 或 reused refresh token 被拒絕的情境。
- [x] 3.3 執行相關測試並確認此 change 已可進入 `/opsx:apply` implementation 階段。
