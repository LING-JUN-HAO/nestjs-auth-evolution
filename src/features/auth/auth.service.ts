import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";

import { CommonUtility } from "../../core/utils/common.utility";
import { UserDocument } from "../../common/models/user.model";
import { UserService } from "../user";

@Injectable()
export class AuthService {
  constructor(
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

  generateJwt(user: UserDocument) {
    const payload = {
      sub: user.id, // 依照 JWT 規範，識別使用者應使用標準欄位 sub，而非自定義的 id
      username: user.username,
    };

    return {
      access_token: this.jwtService.sign(payload),
    };
  }
}
