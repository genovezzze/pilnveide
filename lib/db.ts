import { neon, type NeonQueryFunction } from "@neondatabase/serverless";

let client: NeonQueryFunction<false, false> | undefined;

export function getDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL nav iestatīts. Pievienojiet Neon savienojuma virkni .env.local failā.");
  }

  client ??= neon(connectionString);
  return client;
}

export const isDatabaseConfigured = Boolean(process.env.DATABASE_URL);
