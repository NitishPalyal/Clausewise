export type CONFIG = {
  readonly FRONTEND_URL: string;
  readonly SOCKET_PORT: string;
  readonly CLERK_SECRET_KEY: string;
  readonly NEXT_PUBLIC_SOCKET_URL: string;
  readonly DATABASE_URL: string;
  readonly NODE_ENV: string;
  readonly REDIS_HOST: string;
  readonly REDIS_PORT: string;
  readonly B2_BUCKET_NAME: string;
  readonly B2_KEY_ID: string;
  readonly B2_APPLICATION_KEY: string;
  readonly B2_ENDPOINT: string;
  readonly GEMINI_API_KEY: string;
  readonly REDIS_USERNAME: string;
  readonly REDIS_PASSWORD: string;
};
