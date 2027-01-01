import configKeys from "@/config/config.keys";

export const connection = {
  host: configKeys.REDIS_HOST,
  port: Number(configKeys.REDIS_PORT || "6379"),
  ...(configKeys.REDIS_PASSWORD
    ? {
        username: configKeys.REDIS_USERNAME,
        password: configKeys.REDIS_PASSWORD,
        tls: {},
      }
    : {}),
};
