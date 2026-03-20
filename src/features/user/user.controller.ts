import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
} from "@nestjs/common";
import { isValidObjectId } from "mongoose";

import { UserService } from "./user.service";

@Controller("users")
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get(":id")
  async getUser(@Param("id") id: string): Promise<Record<string, unknown>> {
    if (!isValidObjectId(id)) {
      throw new BadRequestException("invalid id format");
    }

    const user = await this.userService.findUser({ _id: id });

    if (!user) {
      throw new NotFoundException("user not found");
    }

    const { password, ...others } = user.toJSON();
    return others;
  }
}
