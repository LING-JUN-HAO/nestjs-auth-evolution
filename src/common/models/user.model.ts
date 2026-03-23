import {
  ModelDefinition,
  Prop,
  raw,
  Schema,
  SchemaFactory,
} from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";
@Schema({
  timestamps: true,
})
export class User {
  @Prop({
    required: true,
    minlength: 6,
    maxlength: 16,
    unique: true,
    trim: true,
  })
  username: string;

  @Prop({
    required: true,
    unique: true,
    trim: true,
  })
  email: string;

  @Prop({
    type: raw({
      hash: { type: String, required: true },
      salt: { type: String, required: true },
    }),
    _id: false,
    required: true,
  })
  password: {
    hash: string;
    salt: string;
  };

  @Prop({
    type: raw({
      hash: { type: String, required: true },
      salt: { type: String, required: true },
      expiresAt: { type: Date, required: true },
    }),
    _id: false,
    required: false,
  })
  refreshToken?: {
    hash: string;
    salt: string;
    expiresAt: Date;
  };
}

export const UserSchema = SchemaFactory.createForClass(User);

export const USER_MODEL_TOKEN = User.name;

export const UserDefinition: ModelDefinition = {
  name: USER_MODEL_TOKEN,
  schema: UserSchema,
};

export type UserDocument = HydratedDocument<User>;
