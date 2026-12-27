import { createEnv } from "@t3-oss/env-nextjs";
import { z } from "zod";

export function getServerEnv() {
  return createEnv({
    server: {
      // Same variables and order as .env.example
      DATABASE_URL: z.string().min(1).optional(),
      JWT_SECRET: z.string().min(1).optional(),
      ADMIN_EMAIL: z.email().optional(),
      ADMIN_PASSWORD: z.string().min(1).optional(),
      PORT: z.coerce.number().int().positive().optional(),
      HOSTNAME: z.string().min(1).optional(),
      BALL_MS: z.coerce.number().int().positive().optional(),
      LIVE_AI_COMMENTARY: z.enum(["true", "false"]).optional(),
      GROQ_API_KEY: z.string().min(1).optional(),
      LLM_MODEL: z.string().min(1).optional(),
      GEMINI_API_KEY: z.string().min(1).optional(),
      OPENAI_API_KEY: z.string().min(1).optional(),
      UPSTASH_REDIS_REST_URL: z.url().optional(),
      UPSTASH_REDIS_REST_TOKEN: z.string().min(1).optional(),
      REDIS_URL: z.string().min(1).optional(),
      // Set by the tooling, not in .env
      NODE_ENV: z.enum(["development", "test", "production"]).optional(),
      VITEST: z.string().optional(),
    },
    client: {},
    runtimeEnv: {
      DATABASE_URL: process.env.DATABASE_URL,
      JWT_SECRET: process.env.JWT_SECRET,
      ADMIN_EMAIL: process.env.ADMIN_EMAIL,
      ADMIN_PASSWORD: process.env.ADMIN_PASSWORD,
      PORT: process.env.PORT,
      HOSTNAME: process.env.HOSTNAME,
      BALL_MS: process.env.BALL_MS,
      LIVE_AI_COMMENTARY: process.env.LIVE_AI_COMMENTARY,
      GROQ_API_KEY: process.env.GROQ_API_KEY,
      LLM_MODEL: process.env.LLM_MODEL,
      GEMINI_API_KEY: process.env.GEMINI_API_KEY,
      OPENAI_API_KEY: process.env.OPENAI_API_KEY,
      UPSTASH_REDIS_REST_URL: process.env.UPSTASH_REDIS_REST_URL,
      UPSTASH_REDIS_REST_TOKEN: process.env.UPSTASH_REDIS_REST_TOKEN,
      REDIS_URL: process.env.REDIS_URL,
      NODE_ENV: process.env.NODE_ENV,
      VITEST: process.env.VITEST,
    },
    emptyStringAsUndefined: true,
    skipValidation: Boolean(process.env.VITEST || process.env.SKIP_ENV_VALIDATION),
  });
}
