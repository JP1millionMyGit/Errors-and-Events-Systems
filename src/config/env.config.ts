import 'dotenv/config';
import z from 'zod';

const envsSchema = z.object({
  PORT: z.number(),
  NODE_ENV: z.string(),
  ALLOWED_ORIGINS: z.string(),
  DATABASE_URL: z.string().url(),
});

const { data: ENV, error } = envsSchema.safeParse(process.env);

if (error) {
  throw new Error(`Config validation error${error.message}`);
}

console.log(ENV.PORT);

export const envs = ENV;
