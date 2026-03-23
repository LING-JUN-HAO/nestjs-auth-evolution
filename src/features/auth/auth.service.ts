import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { JwtService, type JwtSignOptions } from "@nestjs/jwt";

import { CommonUtility } from "../../core/utils/common.utility";
import { UserDocument } from "../../common/models/user.model";
import { UserService } from "../user";
import { AuthTokenResponse } from "./interfaces/auth-token-response.interface";

@Injectable()
export class AuthService {
  constructor(
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
    private readonly userService: UserService,
  ) {}

  async validateUser(username: string, password: string) {
    const user = await this.userService.findUser({ username });

    if (!user) {
      return null;
    }

    const { hash } = CommonUtility.encryptBySalt(password, user.password.salt);

    if (hash !== user.password.hash) {
      return null;
    }

    return user;
  }

  async signIn(user: UserDocument): Promise<AuthTokenResponse> {
    return this.issueTokenPair(user);
  }

  async refreshTokens(refreshToken: string): Promise<AuthTokenResponse> {
    if (!refreshToken) {
      throw new UnauthorizedException("refresh token is required");
    }

    const payload = await this.verifyRefreshToken(refreshToken);
    const user = await this.userService.findUser({ _id: payload.sub });

    if (!user?.refreshToken) {
      throw new UnauthorizedException("invalid refresh token");
    }

    if (user.refreshToken.expiresAt.getTime() <= Date.now()) {
      await this.userService.updateRefreshToken(user.id, null);
      throw new UnauthorizedException("refresh token expired");
    }

    const { hash } = CommonUtility.encryptBySalt(
      refreshToken,
      user.refreshToken.salt,
    );

    if (hash !== user.refreshToken.hash) {
      throw new UnauthorizedException("invalid refresh token");
    }

    return this.issueTokenPair(user);
  }

  private async issueTokenPair(user: UserDocument): Promise<AuthTokenResponse> {
    const payload = {
      sub: user.id, // 依照 JWT 規範，識別使用者應使用標準欄位 sub，而非自定義的 id
      username: user.username,
    };

    const accessToken = await this.jwtService.signAsync(payload);
    const refreshTokenExpiresIn = this.configService.getOrThrow<string>(
      "auth.refreshTokenExpiresIn",
    ) as JwtSignOptions["expiresIn"];
    const refreshToken = await this.jwtService.signAsync(payload, {
      secret: this.configService.getOrThrow<string>("auth.refreshTokenSecret"),
      expiresIn: refreshTokenExpiresIn,
    });
    const refreshPayload = await this.verifyRefreshToken(refreshToken);
    const refreshTokenHash = CommonUtility.encryptBySalt(refreshToken);

    await this.userService.updateRefreshToken(user.id, {
      hash: refreshTokenHash.hash,
      salt: refreshTokenHash.salt,
      expiresAt: new Date(refreshPayload.exp * 1000),
    });

    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  private async verifyRefreshToken(refreshToken: string) {
    try {
      return await this.jwtService.verifyAsync<{
        sub: string;
        username: string;
        exp: number;
      }>(refreshToken, {
        secret: this.configService.getOrThrow<string>("auth.refreshTokenSecret"),
      });
    } catch {
      throw new UnauthorizedException("invalid refresh token");
    }
  }
}
