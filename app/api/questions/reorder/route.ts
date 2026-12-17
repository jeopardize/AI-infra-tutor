import { reorderQuestionFile } from "@/lib/questions/store";
import { repoFromRequest } from "@/lib/docs/repos";

export const runtime = "nodejs";
export const maxDuration = 60;

interface ReorderBody {
  file?: string;
  orderedIds?: string[];
  repo?: string | null;
}

export async function POST(req: Request) {
  let body: ReorderBody;
  try {
    body = (await req.json()) as ReorderBody;
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  if (!body.file || !Array.isArray(body.orderedIds)) {
    return Response.json({ error: "file and orderedIds required" }, { status: 400 });
  }
  const repo = await repoFromRequest(req, body.repo);
  if (!repo) return Response.json({ error: "unknown_repo" }, { status: 404 });
  try {
    const ok = await reorderQuestionFile(body.file, body.orderedIds, repo.id);
    return Response.json({ ok });
  } catch (err) {
    console.error("[api/questions/reorder] POST failed:", err);
    return Response.json({ error: (err as Error).message }, { status: 400 });
  }
}
