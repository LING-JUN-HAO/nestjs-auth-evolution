import { ConflictException, Injectable } from "@nestjs/common";
import { InjectModel } from "@nestjs/mongoose";
import { FilterQuery, Model } from "mongoose";

import { UserDocument, USER_MODEL_TOKEN } from "../../common/models/user.model";
import { CommonUtility } from "../../core/utils/common.utility";
import { CreateUserDto } from "./dto/create-user.dto";

@Injectable()
export class UserService {
  constructor(
    @InjectModel(USER_MODEL_TOKEN)
    private readonly userModel: Model<UserDocument>,
  ) {}

  async createUser(user: CreateUserDto) {
    const duplicatedUser = await this.userModel
      .findOne({
        $or: [{ username: user.username }, { email: user.email }],
      })
      .lean()
      .exec();

    if (duplicatedUser) {
      throw new ConflictException("username or email already exists");
    }

    const { username, email } = user;
    const password = CommonUtility.encryptBySalt(user.password);

    const createdUser = await this.userModel.create({
      username,
      email,
      password,
    });

    return {
      id: createdUser.id,
      username: createdUser.username,
      email: createdUser.email,
    };
  }

  findUser(filter: FilterQuery<UserDocument>) {
    return this.userModel.findOne(filter).exec();
  }

  async updateRefreshToken(
    userId: string,
    refreshToken: {
      hash: string;
      salt: string;
      expiresAt: Date;
    } | null,
  ) {
    await this.userModel
      .updateOne(
        { _id: userId },
        refreshToken ? { $set: { refreshToken } } : { $unset: { refreshToken: "" } },
      )
      .exec();
  }
}
