import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL environment variable is not set");
}

const connectionString = process.env.DATABASE_URL;

// 연결 옵션 설정
const client = postgres(connectionString, {
  max: 1, // 연결 풀 크기
  idle_timeout: 20,
  connect_timeout: 10,
});

export const db = drizzle(client, { schema });
