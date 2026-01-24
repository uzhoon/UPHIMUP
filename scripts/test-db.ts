/**
 * 데이터베이스 연결 테스트 스크립트
 */
import { config } from "dotenv";
import { db } from "../lib/db";
import { users } from "../lib/db/schema";
import { sql } from "drizzle-orm";

config({ path: ".env.local" });

async function testConnection() {
  try {
    console.log("Testing database connection...");
    
    // 간단한 쿼리로 연결 테스트
    const result = await db.execute(sql`SELECT 1 as test`);
    console.log("✅ Database connection successful:", result);
    
    // users 테이블 존재 확인
    try {
      const userCount = await db.select().from(users).limit(1);
      console.log("✅ Users table exists");
    } catch (error: any) {
      if (error?.code === "42P01" || error?.message?.includes("does not exist")) {
        console.error("❌ Users table does not exist!");
        console.error("Please run the migration SQL in Supabase SQL Editor");
      } else {
        throw error;
      }
    }
  } catch (error) {
    console.error("❌ Database connection failed:", error);
    process.exit(1);
  }
}

testConnection();
