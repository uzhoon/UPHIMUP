CREATE TABLE IF NOT EXISTS "long_term_memories" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL REFERENCES "users"("id"),
  "type" text NOT NULL,
  "content" text NOT NULL,
  "status" text NOT NULL DEFAULT 'active',
  "source_session_id" uuid REFERENCES "sessions"("id"),
  "created_at" timestamp NOT NULL DEFAULT now(),
  "updated_at" timestamp NOT NULL DEFAULT now()
);
