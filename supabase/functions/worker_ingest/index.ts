import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import * as pdfjs from "https://esm.sh/pdfjs-dist@4.4.168/legacy/build/pdf.mjs";

type KbFileRow = {
  id: string;
  bucket: string;
  path: string;
  file_type: "pdf" | "txt" | "md";
  status: "PENDING" | "PROCESSING" | "READY" | "FAILED";
  chunk_policy_version: string;
  chunk_count: number;
  error_message?: string | null;
};

type ChunkMetadata = {
  chunk_index: number;
  char_count: number;
  sentence_count: number;
  source_path: string;
};

const TARGET_CHARS = 1000;
const OVERLAP_CHARS = 200;
const MIN_CHUNK_CHARS = 200;

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY") ?? "";
const GEMINI_EMBEDDING_MODEL =
  Deno.env.get("GEMINI_EMBEDDING_MODEL") ?? "text-embedding-004";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function normalizeText(text: string) {
  return text.replace(/\s+/g, " ").trim();
}

function splitSentences(text: string) {
  const normalized = normalizeText(text);
  if (!normalized) return [];
  const regex = /[^.!?。！？]+[.!?。！？]+|[^.!?。！？]+$/g;
  return normalized.match(regex) ?? [normalized];
}

function buildChunks(sentences: string[], sourcePath: string) {
  const chunks: Array<{ content: string; metadata: ChunkMetadata }> = [];
  let buffer: string[] = [];
  let bufferLength = 0;

  const pushChunk = () => {
    const content = buffer.join(" ").trim();
    if (!content) return;
    chunks.push({
      content,
      metadata: {
        chunk_index: chunks.length,
        char_count: content.length,
        sentence_count: buffer.length,
        source_path: sourcePath,
      },
    });
  };

  const buildOverlap = () => {
    const overlap: string[] = [];
    let overlapLength = 0;
    for (let i = buffer.length - 1; i >= 0; i -= 1) {
      overlap.unshift(buffer[i]);
      overlapLength += buffer[i].length + 1;
      if (overlapLength >= OVERLAP_CHARS) break;
    }
    buffer = overlap;
    bufferLength = overlapLength;
  };

  for (const sentence of sentences) {
    if (
      bufferLength + sentence.length > TARGET_CHARS &&
      bufferLength >= MIN_CHUNK_CHARS
    ) {
      pushChunk();
      buildOverlap();
    }
    buffer.push(sentence);
    bufferLength += sentence.length + 1;
  }

  if (bufferLength > 0) {
    pushChunk();
  }

  return chunks;
}

async function extractPdfText(arrayBuffer: ArrayBuffer) {
  const loadingTask = pdfjs.getDocument({ data: arrayBuffer });
  const pdf = await loadingTask.promise;
  let text = "";
  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum += 1) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const pageText = content.items
      .map((item) => ("str" in item ? item.str : ""))
      .join(" ");
    text += ` ${pageText}`;
  }
  return normalizeText(text);
}

async function embedText(text: string) {
  if (!GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not set");
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_EMBEDDING_MODEL}:embedContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content: { parts: [{ text }] },
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Gemini embedding error: ${errorText}`);
  }

  const data = await response.json();
  return data.embedding?.values as number[] | undefined;
}

async function updateStatus(
  fileId: string,
  status: KbFileRow["status"],
  updates: Record<string, unknown> = {}
) {
  await supabase
    .from("kb_files")
    .update({ status, ...updates })
    .eq("id", fileId);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    const payload = await req.json();
    const fileId = payload?.file_id as string | undefined;
    const force = payload?.force === true;

    if (!fileId) {
      return jsonResponse(400, { error: "file_id is required" });
    }

    const { data: kbFile, error } = await supabase
      .from("kb_files")
      .select("*")
      .eq("id", fileId)
      .single();

    if (error || !kbFile) {
      return jsonResponse(404, { error: "kb_files not found" });
    }

    const file = kbFile as KbFileRow;

    if (file.status !== "PENDING" && !(force && file.status === "READY")) {
      return jsonResponse(200, { status: "skipped", reason: file.status });
    }

    if (force && file.status === "READY") {
      await supabase.from("kb_chunks").delete().eq("file_id", file.id);
    }

    await updateStatus(file.id, "PROCESSING", {
      error_message: null,
    });

    const { data: fileData, error: downloadError } = await supabase.storage
      .from(file.bucket)
      .download(file.path);

    if (downloadError || !fileData) {
      await updateStatus(file.id, "FAILED", {
        error_message: downloadError?.message ?? "Failed to download file",
      });
      return jsonResponse(500, { error: "Failed to download file" });
    }

    const arrayBuffer = await fileData.arrayBuffer();
    let rawText = "";

    if (file.file_type === "pdf") {
      rawText = await extractPdfText(arrayBuffer);
      if (!rawText || rawText.length < MIN_CHUNK_CHARS) {
        await updateStatus(file.id, "FAILED", {
          error_message: "PDF text extraction failed or too short",
        });
        return jsonResponse(422, { error: "PDF text extraction failed" });
      }
    } else {
      rawText = new TextDecoder().decode(arrayBuffer);
    }

    const sentences = splitSentences(rawText);
    const chunks = buildChunks(sentences, file.path);

    if (chunks.length === 0) {
      await updateStatus(file.id, "FAILED", {
        error_message: "No chunks generated from file",
      });
      return jsonResponse(422, { error: "No chunks generated" });
    }

    const rows = [];
    for (const chunk of chunks) {
      const embedding = await embedText(chunk.content);
      if (!embedding) {
        throw new Error("Embedding generation failed");
      }
      rows.push({
        file_id: file.id,
        chunk_index: chunk.metadata.chunk_index,
        content: chunk.content,
        embedding,
        metadata: chunk.metadata,
      });
    }

    const { error: insertError } = await supabase
      .from("kb_chunks")
      .insert(rows);

    if (insertError) {
      await updateStatus(file.id, "FAILED", {
        error_message: insertError.message,
      });
      return jsonResponse(500, { error: "Failed to insert chunks" });
    }

    await updateStatus(file.id, "READY", {
      chunk_count: chunks.length,
      processed_at: new Date().toISOString(),
    });

    return jsonResponse(200, { status: "READY", chunk_count: chunks.length });
  } catch (error) {
    console.error("worker_ingest error:", error);
    return jsonResponse(500, { error: "Internal error" });
  }
});
