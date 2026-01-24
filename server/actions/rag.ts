"use server";

import { db } from "@/lib/db";
import { generateEmbedding } from "@/lib/ai/memory";
import { classifySensitiveTopic } from "@/lib/ai/guardrails";
import { sql } from "drizzle-orm";

type RagResult = {
  chunkId: string;
  fileId: string;
  content: string;
  metadata: unknown;
  path: string;
  bucket: string;
  distance: number;
};

export async function searchKbChunks(query: string, limit = 5): Promise<RagResult[]> {
  const embedding = await generateEmbedding(query);
  const embeddingLiteral = `[${embedding.join(",")}]`;

  const result = await db.execute<RagResult>(sql`
    select
      c.id as "chunkId",
      c.file_id as "fileId",
      c.content as "content",
      c.metadata as "metadata",
      f.path as "path",
      f.bucket as "bucket",
      (c.embedding <=> ${embeddingLiteral}::vector) as "distance"
    from kb_chunks c
    join kb_files f on f.id = c.file_id
    where f.status = 'READY'
    order by c.embedding <=> ${embeddingLiteral}::vector
    limit ${limit}
  `);

  return result as RagResult[];
}

export async function classifySensitive(message: string) {
  return classifySensitiveTopic(message);
}
