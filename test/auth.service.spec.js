const test = require("node:test");
const assert = require("node:assert/strict");

const { UnauthorizedException } = require("@nestjs/common");

const { AuthService } = require("../dist/features/auth/auth.service.js");
const { CommonUtility } = require("../dist/core/utils/common.utility.js");

function createConfigService() {
  return {
    getOrThrow(key) {
      const values = {
        "auth.refreshTokenSecret": "refresh-secret",
        "auth.refreshTokenExpiresIn": "7d",
      };

      return values[key];
    },
  };
}

function createJwtService() {
  let refreshCounter = 0;

  return {
    async signAsync(payload, options) {
      if (options?.secret === "refresh-secret") {
        refreshCounter += 1;
        return `refresh:${payload.sub}:${refreshCounter}`;
      }

      return `access:${payload.sub}:${refreshCounter}`;
    },
    async verifyAsync(token, options) {
      if (options?.secret !== "refresh-secret") {
        throw new Error("invalid secret");
      }

      if (token === "expired-token") {
        const error = new Error("expired");
        error.name = "TokenExpiredError";
        throw error;
      }

      const [, sub] = token.split(":");

      return {
        sub,
        username: "passport01",
        exp: Math.floor(Date.now() / 1000) + 3600,
      };
    },
  };
}

function createUserService() {
  const store = {
    "user-1": {
      id: "user-1",
      username: "passport01",
      password: {
        hash: "password-hash",
        salt: "password-salt",
      },
    },
  };

  return {
    store,
    async findUser(filter) {
      if (filter._id) {
        return store[filter._id] ?? null;
      }

      if (filter.username) {
        return Object.values(store).find((user) => user.username === filter.username) ?? null;
      }

      return null;
    },
    async updateRefreshToken(userId, refreshToken) {
      store[userId].refreshToken = refreshToken ?? undefined;
    },
  };
}

test("signIn issues token pair and stores refresh token hash", async () => {
  const configService = createConfigService();
  const jwtService = createJwtService();
  const userService = createUserService();
  const authService = new AuthService(configService, jwtService, userService);

  const tokens = await authService.signIn(userService.store["user-1"]);

  assert.match(tokens.access_token, /^access:user-1:/);
  assert.match(tokens.refresh_token, /^refresh:user-1:/);
  assert.ok(userService.store["user-1"].refreshToken);
  assert.notEqual(
    userService.store["user-1"].refreshToken.hash,
    tokens.refresh_token,
  );
});

test("refreshTokens rotates refresh token and invalidates the previous token", async () => {
  const configService = createConfigService();
  const jwtService = createJwtService();
  const userService = createUserService();
  const authService = new AuthService(configService, jwtService, userService);

  const firstTokens = await authService.signIn(userService.store["user-1"]);
  const secondTokens = await authService.refreshTokens(firstTokens.refresh_token);

  assert.notEqual(secondTokens.refresh_token, firstTokens.refresh_token);

  await assert.rejects(
    () => authService.refreshTokens(firstTokens.refresh_token),
    UnauthorizedException,
  );
});

test("refreshTokens rejects missing, expired, and mismatched refresh tokens", async () => {
  const configService = createConfigService();
  const jwtService = createJwtService();
  const userService = createUserService();
  const authService = new AuthService(configService, jwtService, userService);

  await authService.signIn(userService.store["user-1"]);

  await assert.rejects(
    () => authService.refreshTokens(""),
    UnauthorizedException,
  );

  await assert.rejects(
    () => authService.refreshTokens("expired-token"),
    UnauthorizedException,
  );

  const otherHash = CommonUtility.encryptBySalt(
    "other-token",
    userService.store["user-1"].refreshToken.salt,
  );

  userService.store["user-1"].refreshToken.hash = otherHash.hash;

  await assert.rejects(
    () => authService.refreshTokens("refresh:user-1:1"),
    UnauthorizedException,
  );
});
