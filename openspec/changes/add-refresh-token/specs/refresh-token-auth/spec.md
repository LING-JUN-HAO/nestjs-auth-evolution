## ADDED Requirements

### Requirement: Sign-in issues a refresh token
系統在 user 使用有效的 username 與 password 完成 sign-in 時，必須同時回傳 access token 與 refresh token。

#### Scenario: Successful sign-in returns token pair
- **WHEN** client 使用有效 credentials 呼叫 `POST /auth/signin`
- **THEN** response 會包含 `access_token`
- **THEN** response 會包含 `refresh_token`

### Requirement: Refresh tokens are stored as verifiable server-side state
系統必須在 server 端保存 refresh token 的驗證資料，讓後續 refresh request 可以被驗證與輪替，同時不可直接保存 raw refresh token。

#### Scenario: Sign-in stores refresh-token verification data
- **WHEN** 系統在 sign-in 成功後簽發 refresh token
- **THEN** 對應 user record 會儲存該 refresh token 的驗證資料
- **THEN** 儲存的資料不可包含 raw refresh token

### Requirement: Refresh endpoint rotates tokens
系統必須提供 `POST /auth/refresh`，讓 client 可以使用有效的 refresh token 取得新的 access token 與新的 refresh token。

#### Scenario: Valid refresh request returns new token pair
- **WHEN** client 將目前有效的 refresh token 送到 `POST /auth/refresh`
- **THEN** 系統會驗證 token signature 與對應 user
- **THEN** response 會包含新的 `access_token`
- **THEN** response 會包含新的 `refresh_token`

### Requirement: Previous refresh token becomes invalid after rotation
系統在 refresh 成功後，必須讓前一組 refresh token 立即失效。

#### Scenario: Reuse of rotated refresh token is rejected
- **WHEN** client 送出一個已經被新 refresh token 取代的舊 refresh token
- **THEN** 系統會以 unauthorized 拒絕 request

### Requirement: Invalid refresh attempts are rejected
當 refresh token 缺失、格式錯誤、已過期、使用錯誤 secret 簽發，或與 server 端保存的驗證資料不符時，系統必須拒絕 refresh request。

#### Scenario: Missing refresh token is rejected
- **WHEN** client 呼叫 `POST /auth/refresh` 但沒有提供 refresh token
- **THEN** 系統會以 unauthorized 拒絕 request

#### Scenario: Expired refresh token is rejected
- **WHEN** client 將已過期的 refresh token 送到 `POST /auth/refresh`
- **THEN** 系統會以 unauthorized 拒絕 request

#### Scenario: Stored token mismatch is rejected
- **WHEN** client 提交的 refresh token 經過驗證後，與 server 端儲存的驗證資料不相符
- **THEN** 系統會以 unauthorized 拒絕 request

### Requirement: Refresh token configuration is separate from access token configuration
系統必須支援 refresh token 專用的 signing secret 與 expiry 設定，且不得與 access token 設定強制綁定。

#### Scenario: Application validates refresh-token configuration at startup
- **WHEN** application 啟動時缺少必要的 refresh token configuration
- **THEN** application 會因為 configuration validation error 而啟動失敗
