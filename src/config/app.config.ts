import * as Joi from "joi";

const configSchema = Joi.object({
  nodeEnv: Joi.string()
    .valid("development", "test", "production")
    .default("development"),
  app: Joi.object({
    port: Joi.number().port().default(3000),
  }).required(),
  mongo: Joi.object({
    uri: Joi.string().uri().required(),
  }).required(),
  auth: Joi.object({
    jwtSecret: Joi.string().min(1).required(),
    jwtExpiresIn: Joi.string().min(1).default("60s"),
    refreshTokenSecret: Joi.string().min(1).required(),
    refreshTokenExpiresIn: Joi.string().min(1).default("7d"),
  }).required(),
});

export const appConfigFactory = () => {
  const config = {
    nodeEnv: process.env.NODE_ENV,
    app: {
      port: process.env.PORT,
    },
    mongo: {
      uri: process.env.MONGO_URI,
    },
    auth: {
      jwtSecret: process.env.JWT_SECRET,
      jwtExpiresIn: process.env.JWT_EXPIRES_IN,
      refreshTokenSecret: process.env.REFRESH_TOKEN_SECRET,
      refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN,
    },
  };

  const { error, value } = configSchema.validate(config, {
    abortEarly: false,
    convert: true,
  });

  if (error) {
    throw new Error(`Environment validation error: ${error.message}`);
  }

  return value;
};

export default appConfigFactory;
