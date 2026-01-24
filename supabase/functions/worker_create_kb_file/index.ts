import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

type StorageEventRecord = {
  bucket_id: string;
  name: string;
};

type KbFileRow = {
  id: string;
  status: "PENDING" | "PROCESSING" | "READY" | "FAILED";
};

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SUPABASE_SERVICE_ROLE_KEY =
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const jsonResponse = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

function getFileType(path: string) {
  const lower = path.toLowerCase();
  if (lower.endsWith(".pdf")) return "pdf";
  if (lower.endsWith(".txt")) return "txt";
  if (lower.endsWith(".md")) return "md";
  return null;
}

Deno.serve(async (req) => {
  if (req.method !== "POST") {
    return jsonResponse(405, { error: "Method not allowed" });
  }

  try {
    const payload = await req.json();
    const record = payload?.record as StorageEventRecord | undefined;

    if (!record?.bucket_id || !record?.name) {
      return jsonResponse(400, { error: "Invalid storage payload" });
    }

    const fileType = getFileType(record.name);
    if (!fileType) {
      return jsonResponse(200, { status: "skipped", reason: "unsupported" });
    }

    const { data: existingFile } = await supabase
      .from("kb_files")
      .select("id,status")
      .eq("path", record.name)
      .single();

    let fileId = existingFile?.id as string | undefined;

    if (!fileId) {
      const { data: newFile, error } = await supabase
        .from("kb_files")
        .insert({
          bucket: record.bucket_id,
          path: record.name,
          file_type: fileType,
          status: "PENDING",
          chunk_count: 0,
        })
        .select("id,status")
        .single();

      if (error || !newFile) {
        return jsonResponse(500, { error: "Failed to create kb_files" });
      }

      fileId = newFile.id as string;
    } else {
      const status = (existingFile as KbFileRow).status;
      if (status === "PROCESSING" || status === "PENDING") {
        return jsonResponse(200, { status: "skipped", reason: status });
      }
    }

    const force = existingFile?.status === "READY";

    if (!force && existingFile?.status === "FAILED") {
      await supabase
        .from("kb_files")
        .update({
          status: "PENDING",
          error_message: null,
          chunk_count: 0,
          processed_at: null,
        })
        .eq("id", fileId);
    }

    const { error: invokeError } = await supabase.functions.invoke(
      "worker_ingest",
      {
        body: { file_id: fileId, force },
      }
    );

    if (invokeError) {
      return jsonResponse(500, { error: invokeError.message });
    }

    return jsonResponse(200, { status: "queued", file_id: fileId });
  } catch (error) {
    console.error("worker_create_kb_file error:", error);
    return jsonResponse(500, { error: "Internal error" });
  }
});
