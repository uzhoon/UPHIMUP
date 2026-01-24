CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE IF NOT EXISTS "kb_files" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "bucket" text NOT NULL,
  "path" text NOT NULL UNIQUE,
  "file_type" text NOT NULL,
  "status" text NOT NULL DEFAULT 'PENDING',
  "chunk_policy_version" text NOT NULL DEFAULT 'v1',
  "chunk_count" integer NOT NULL DEFAULT 0,
  "error_message" text,
  "created_at" timestamptz NOT NULL DEFAULT now(),
  "processed_at" timestamptz
);

CREATE TABLE IF NOT EXISTS "kb_chunks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  "file_id" uuid NOT NULL REFERENCES "kb_files"("id") ON DELETE CASCADE,
  "chunk_index" integer NOT NULL,
  "content" text NOT NULL,
  "embedding" vector(768) NOT NULL,
  "metadata" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "created_at" timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS "kb_chunks_file_index_idx"
  ON "kb_chunks" ("file_id", "chunk_index");

CREATE INDEX IF NOT EXISTS "kb_chunks_embedding_idx"
  ON "kb_chunks"
  USING ivfflat ("embedding" vector_cosine_ops)
  WITH (lists = 100);
