import { config } from "dotenv";
import { drizzle } from "drizzle-orm/postgres-js";
import { sql } from "drizzle-orm";
import postgres from "postgres";

config({ path: ".env.local" });

const runMigrate = async () => {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not defined");
  }

  const connection = postgres(process.env.DATABASE_URL, { max: 1 });
  const db = drizzle(connection);

  console.log("⏳ Running manual migrations...");

  try {
    // 1. Create user_profiles
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "user_profiles" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "nickname" text NOT NULL,
        "age_band" text,
        "locale_country" text DEFAULT 'ko-KR',
        "interests_static" jsonb,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "user_profiles_user_id_unique" UNIQUE("user_id")
      );
    `);
    console.log("✅ user_profiles table created (or exists)");

    // 2. Create user_states
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "user_states" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "mood_state" text,
        "conversation_intent" text,
        "faith_openness" text,
        "recorded_at" timestamp DEFAULT now() NOT NULL,
        "expires_at" timestamp NOT NULL,
        "source" text DEFAULT 'login_checkin'
      );
    `);
    console.log("✅ user_states table created (or exists)");

    // 3. Create mentors
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentors" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "code" text NOT NULL,
        "display_name" text NOT NULL,
        "mbti_type" text NOT NULL,
        "group_name" text NOT NULL,
        "keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
        "intro" text NOT NULL,
        "recommended_for" text NOT NULL,
        "style_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
        "tone_profile" text DEFAULT 'neutral' NOT NULL,
        "contra_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
        "opening_message" text,
        "is_active" boolean DEFAULT true NOT NULL,
        "sort_order" integer DEFAULT 0 NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "mentors_code_unique" UNIQUE("code")
      );
    `);
    console.log("✅ mentors table created (or exists)");

    // 4. Create mentor_matching_logs
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentor_matching_logs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid,
        "conversation_id" text NOT NULL,
        "user_message_count" integer NOT NULL,
        "user_features" jsonb NOT NULL,
        "candidates" jsonb,
        "top3" jsonb NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL
      );
    `);
    console.log("✅ mentor_matching_logs table created (or exists)");

    // 5. Create mentor_conversations
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentor_conversations" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "mentor_id" uuid NOT NULL,
        "status" text DEFAULT 'idle' NOT NULL,
        "last_message_at" timestamp DEFAULT now() NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "mentor_conversations_user_mentor_unique" UNIQUE("user_id", "mentor_id")
      );
    `);
    console.log("✅ mentor_conversations table created (or exists)");

    // 6. Create mentor_messages
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentor_messages" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "conversation_id" uuid NOT NULL,
        "role" text NOT NULL,
        "content" text NOT NULL,
        "client_message_id" uuid NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "mentor_messages_client_message_unique" UNIQUE("client_message_id")
      );
    `);
    console.log("✅ mentor_messages table created (or exists)");

    // 7. Create mentor_message_jobs
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentor_message_jobs" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "conversation_id" uuid NOT NULL,
        "mentor_id" uuid NOT NULL,
        "status" text DEFAULT 'pending' NOT NULL,
        "attempts" integer DEFAULT 0 NOT NULL,
        "last_error" text,
        "run_at" timestamp DEFAULT now() NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL
      );
    `);
    console.log("✅ mentor_message_jobs table created (or exists)");

    // 8. Create mentor_accounts
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentor_accounts" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "mentor_id" uuid,
        "role" text DEFAULT 'mentor' NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "mentor_accounts_user_mentor_unique" UNIQUE("user_id", "mentor_id")
      );
    `);
    console.log("✅ mentor_accounts table created (or exists)");

    // 9. Create mentor_conversation_reads
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS "mentor_conversation_reads" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
        "user_id" uuid NOT NULL,
        "conversation_id" uuid NOT NULL,
        "last_seen_at" timestamp DEFAULT now() NOT NULL,
        "created_at" timestamp DEFAULT now() NOT NULL,
        "updated_at" timestamp DEFAULT now() NOT NULL,
        CONSTRAINT "mentor_conversation_reads_user_conversation_unique" UNIQUE("user_id", "conversation_id")
      );
    `);
    console.log("✅ mentor_conversation_reads table created (or exists)");

    // 5. Add Foreign Keys
    try {
      await db.execute(sql`
        ALTER TABLE "user_profiles" 
        ADD CONSTRAINT "user_profiles_user_id_users_id_fk" 
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") 
        ON DELETE no action ON UPDATE no action;
      `);
      console.log("✅ user_profiles FK added");
    } catch (e: any) {
        if (e.code === '42710') { // duplicate_object
            console.log("ℹ️ user_profiles FK already exists");
        } else {
            console.error("⚠️ Failed to add user_profiles FK:", e.message);
        }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_conversations"
        ADD CONSTRAINT "mentor_conversations_user_id_users_id_fk"
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_conversations user FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_conversations user FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_conversations user FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_conversations"
        ADD CONSTRAINT "mentor_conversations_mentor_id_mentors_id_fk"
        FOREIGN KEY ("mentor_id") REFERENCES "public"."mentors"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_conversations mentor FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_conversations mentor FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_conversations mentor FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_messages"
        ADD CONSTRAINT "mentor_messages_conversation_id_mentor_conversations_id_fk"
        FOREIGN KEY ("conversation_id") REFERENCES "public"."mentor_conversations"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_messages conversation FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_messages conversation FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_messages conversation FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_message_jobs"
        ADD CONSTRAINT "mentor_message_jobs_conversation_id_fk"
        FOREIGN KEY ("conversation_id") REFERENCES "public"."mentor_conversations"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_message_jobs conversation FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_message_jobs conversation FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_message_jobs conversation FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_accounts"
        ADD CONSTRAINT "mentor_accounts_user_id_fk"
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_accounts user FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_accounts user FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_accounts user FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_conversation_reads"
        ADD CONSTRAINT "mentor_conversation_reads_user_id_fk"
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_conversation_reads user FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_conversation_reads user FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_conversation_reads user FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_conversation_reads"
        ADD CONSTRAINT "mentor_conversation_reads_conversation_id_fk"
        FOREIGN KEY ("conversation_id") REFERENCES "public"."mentor_conversations"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_conversation_reads conversation FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_conversation_reads conversation FK already exists");
      } else {
        console.error(
          "⚠️ Failed to add mentor_conversation_reads conversation FK:",
          e.message
        );
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_accounts"
        ADD CONSTRAINT "mentor_accounts_mentor_id_fk"
        FOREIGN KEY ("mentor_id") REFERENCES "public"."mentors"("id")
        ON DELETE set null ON UPDATE no action;
      `);
      console.log("✅ mentor_accounts mentor FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_accounts mentor FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_accounts mentor FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_message_jobs"
        ADD CONSTRAINT "mentor_message_jobs_mentor_id_fk"
        FOREIGN KEY ("mentor_id") REFERENCES "public"."mentors"("id")
        ON DELETE cascade ON UPDATE no action;
      `);
      console.log("✅ mentor_message_jobs mentor FK added");
    } catch (e: any) {
      if (e.code === '42710') {
        console.log("ℹ️ mentor_message_jobs mentor FK already exists");
      } else {
        console.error("⚠️ Failed to add mentor_message_jobs mentor FK:", e.message);
      }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "user_states" 
        ADD CONSTRAINT "user_states_user_id_users_id_fk" 
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") 
        ON DELETE no action ON UPDATE no action;
      `);
      console.log("✅ user_states FK added");
    } catch (e: any) {
        if (e.code === '42710') {
            console.log("ℹ️ user_states FK already exists");
        } else {
            console.error("⚠️ Failed to add user_states FK:", e.message);
        }
    }

    try {
      await db.execute(sql`
        ALTER TABLE "mentor_matching_logs" 
        ADD CONSTRAINT "mentor_matching_logs_user_id_users_id_fk" 
        FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") 
        ON DELETE no action ON UPDATE no action;
      `);
      console.log("✅ mentor_matching_logs FK added");
    } catch (e: any) {
        if (e.code === '42710') {
            console.log("ℹ️ mentor_matching_logs FK already exists");
        } else {
            console.error("⚠️ Failed to add mentor_matching_logs FK:", e.message);
        }
    }

  } catch (err) {
    console.error("❌ Migration failed", err);
    process.exit(1);
  }

  console.log("✅ Manual migrations completed");
  process.exit(0);
};

runMigrate();
