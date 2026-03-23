## Context

目前這個 NestJS auth module 在 `POST /auth/signin` 只會簽發單一 access token，使用單一 secret，且 expiry 固定為短時間的 `60s`。當 access token 過期後，使用者只能再次走 local authentication，重新提交 username 與 password。這次變更會同時影響 auth controller、auth service、JWT configuration、user persistence model 與 API 文件，因此需要先明確定義設計。

## Goals / Non-Goals

**Goals:**
- 在 sign-in 成功時，同步簽發 access token 與 refresh token。
- 提供 refresh endpoint，讓 client 在 access token 過期後，不必重新走 username/password 驗證即可取得新 token。
- 每次 refresh 成功後都輪替 refresh token，避免舊 token 可被重複使用。
- 在 server 端保存足夠的 refresh token 驗證資料，以支援失效與重放保護。
- 將 refresh token 的 signing configuration 與 access token 分離。

**Non-Goals:**
- 第一版不支援每個 user 同時存在多組 refresh token session 或多裝置 session。
- 不導入 OAuth、第三方 identity provider，或 cookie-based session。
- 不在這一批一併加入完整的 logout-all-devices 流程，只處理單一已儲存 refresh token 的失效。

## Decisions

### 1. 在 sign-in response 中同時回傳 access token 與 refresh token

`POST /auth/signin` 將回傳 `access_token` 與 `refresh_token`。這個做法延續目前以 JSON body 回傳 bearer token 的 API 風格，不需要另外引入 cookie 或額外 transport 規則。

Alternatives considered:
- 維持原本 sign-in response，只額外新增一個發 refresh token 的 endpoint。捨棄原因是它只會增加一次 request/response 往返，沒有實質安全收益。
- 把 refresh token 放進 HTTP-only cookie。這一版先不採用，因為現有專案完全以 body/header 為主，暫時沒有 browser-specific transport 需求。

### 2. 在 user record 中儲存 refresh token 的 hash 與 metadata

user document 將新增 `refreshToken` 相關欄位，至少包含單向 hash 與像 `expiresAt` 這類 metadata。當 sign-in 或 refresh 成功時，raw refresh token 只回傳給 client 一次；server 只保存 hash。之後收到 refresh request 時，系統會把傳入的 token 做同樣處理，再與已儲存的值比對。

Alternatives considered:
- 直接儲存 raw refresh token。捨棄原因是資料庫外洩時，攻擊者可直接取得可用的 session secret。
- 另外建立 refresh token collection。第一版範圍只需要每個 user 保留一組有效 refresh token，放在現有 user document 複雜度較低。
- 完全使用 stateless refresh token，不做 server-side persistence。捨棄原因是這會削弱 rotation 與 revocation 能力。

### 3. 使用獨立的 refresh token secret 與較長 expiry

access token 與 refresh token 將使用不同的 secret 與 expiry。access token 維持短效；refresh token 使用較長效設定，並用專用 secret 驗證，再搭配 server-side hash 比對完成最終驗證。

Alternatives considered:
- 直接重用 access token secret。捨棄原因是 secret 分離可以降低單一 secret 洩漏的影響範圍，也方便獨立 rotation。
- 讓 refresh token 變成 opaque random string 而不是 JWT。這一版先不採用，因為專案已經具備 JWT tooling，沿用 JWT 能更直接處理 payload 與 expiry。

### 4. 每次 refresh 成功都輪替 refresh token

`POST /auth/refresh` 成功後，系統會用新 refresh token 的 hash 覆蓋原本儲存的值，讓先前那組 refresh token 立即失效。如果舊 token 在輪替後被重放，hash 比對就會失敗，request 也會被拒絕。

Alternatives considered:
- 同一組 refresh token 一直用到 expiry 才失效。捨棄原因是 token 一旦外洩，重放風險太高。
- 允許每個 user 同時保留多組有效 refresh token。這超出第一版範圍，且會增加 persistence model 複雜度。

### 5. 用獨立的 auth service flow 處理 refresh request

refresh endpoint 不沿用現有 bearer JWT guard，而是直接在 auth service 中接收 request body 內的 refresh token，先用 refresh secret 驗證 JWT，再依 payload 取得 user，最後比對已儲存的 hash，通過後再重新簽發 token pair。

Alternatives considered:
- 先實作一個 Passport refresh strategy。這一版先不採用，因為目前流程足夠單純，直接放在 auth service 可讀性更高。
- 讓 refresh token 走 `Authorization` header。捨棄原因是這會與現有 access token bearer 語意混淆，也不利於 client 明確區分兩種 token。

## Risks / Trade-offs

- [每個 user 只保留一組有效 refresh token] -> 新的 sign-in 會使前一個 refresh token 失效。Mitigation: 在文件中明確說明此行為，並維持第一版資料模型簡單。
- [refresh token 外洩仍然具有高風險] -> Mitigation: server 僅儲存 hash、使用獨立 secret，且每次 refresh 後立即輪替。
- [既有 user schema 需要兼容更新] -> Mitigation: 新增的 `refreshToken` subdocument 保持 optional，讓舊資料在下一次 sign-in 前仍可正常存在。
- [expiry 與時間偏差處理不一致] -> Mitigation: 以 JWT 內建 expiry 驗證為主，`expiresAt` 主要作為防禦性檢查與除錯資訊。

## Migration Plan

1. 新增 refresh token 的 secret 與 expiry 設定，並擴充 environment validation。
2. 擴充 user schema，加入 optional 的 refresh token metadata。
3. 更新 auth service 與 controller，讓 sign-in 會簽發 token pair，並新增 `POST /auth/refresh`。
4. 更新 `README.md`，補上 sign-in 與 refresh token 的使用範例。
5. 部署前先補齊新的 environment variables；既有 user 會在下一次成功 sign-in 時產生 refresh token 狀態。

Rollback strategy:
- 回退新增的 endpoint 與 sign-in response 變更。
- 保留 user record 中 optional 的 `refreshToken` 欄位即可，不需要做破壞性資料回滾。

## Open Questions

- refresh token 的 expiry 是否只需要作為 JWT signing 設定，或也要在 response 中顯式回傳。這版先不把 expiry 暴露給 client。
- 是否要在同一次 implementation 中順手補上 logout endpoint。這版先維持不納入範圍。
