import type { HookName } from "../types/detection.js";

/** Segment used to identify node_modules paths in require.cache keys. */
export const NODE_MODULES_SEGMENT = "/node_modules/";

/** Hooks installed during Brakit setup. */
export const INSTALLED_HOOKS: readonly HookName[] = ["fetch", "console", "error"];

/**
 * Known public package names for stack detection.
 * Matched against package.json dependencies and require.cache at runtime.
 * Only public npm package names — no versions, paths, or private scopes.
 */
export const KNOWN_DEPENDENCY_NAMES = [
  // -- Frameworks (meta) --
  "next", "@remix-run/dev", "nuxt", "astro",
  // -- Frameworks (backend) --
  "@nestjs/core", "@adonisjs/core", "sails",
  "express", "fastify", "hono", "koa", "@hapi/hapi",
  "elysia", "h3", "nitro", "@trpc/server",
  // -- Bundlers --
  "vite",
  // -- ORM / query builders --
  "prisma", "@prisma/client", "drizzle-orm", "typeorm", "sequelize",
  "mongoose", "kysely", "knex", "@mikro-orm/core", "objection",
  // -- DB drivers --
  "pg", "mysql2", "mongodb", "better-sqlite3",
  "@libsql/client", "@planetscale/database",
  "ioredis", "redis",
  // -- Auth --
  "lucia", "next-auth", "@auth/core", "passport",
  // -- Queues / messaging --
  "bullmq", "amqplib", "kafkajs",
  // -- Validation --
  "zod", "joi", "yup", "arktype", "valibot",
  // -- HTTP clients --
  "axios", "got", "ky", "undici",
  // -- Realtime --
  "socket.io", "ws",
  // -- CSS / styling --
  "tailwindcss",
  // -- Testing --
  "vitest", "jest", "mocha",
  // -- Runtime indicators --
  "bun-types", "@types/bun",
] as const;

/**
 * Config file paths → tool labels for stack detection.
 * Detection checks file existence only (existsSync), never reads contents.
 */
export const KNOWN_CONFIG_FILES = {
  "next.config.js": "nextjs",
  "next.config.mjs": "nextjs",
  "next.config.ts": "nextjs",
  "nuxt.config.ts": "nuxt",
  "nuxt.config.js": "nuxt",
  "astro.config.mjs": "astro",
  "astro.config.ts": "astro",
  "vite.config.ts": "vite",
  "vite.config.js": "vite",
  "drizzle.config.ts": "drizzle-orm",
  "drizzle.config.js": "drizzle-orm",
  "prisma/schema.prisma": "prisma",
  "knexfile.js": "knex",
  "knexfile.ts": "knex",
  "mikro-orm.config.ts": "@mikro-orm/core",
  "nest-cli.json": "@nestjs/core",
  "tailwind.config.js": "tailwindcss",
  "tailwind.config.ts": "tailwindcss",
} as const;

/** Pre-built Set for O(1) lookups during require.cache scanning. */
export const KNOWN_DEPENDENCY_SET: ReadonlySet<string> = new Set(KNOWN_DEPENDENCY_NAMES);
