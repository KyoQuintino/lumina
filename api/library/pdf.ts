import { neon } from "@neondatabase/serverless";

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; query?: Record<string, string | string[] | undefined> };
type VercelResponse = { status: (code: number) => VercelResponse; json: (body: unknown) => void; setHeader: (name: string, value: string) => void; send?: (body: unknown) => void; end?: () => void };
function getSql() { const uri = process.env.DATABASE_URL; if (!uri) throw new Error("DATABASE_URL não configurada."); return neon(uri); }
async function getUser(req: VercelRequest) {
  const auth = req.headers.authorization;
  const token = typeof auth === "string" && auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";
  if (!token) return null;
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyDNdjkcFR3QIGKik5DPmjCJGugyKhlV1Us";
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }) });
  if (!response.ok) return null;
  const data = await response.json() as { users?: Array<{ localId?: string; email?: string }> };
  const user = data.users?.[0];
  return user?.localId && user.email ? { uid: user.localId, email: user.email.toLowerCase() } : null;
}
import { get } from "@vercel/blob";
import { Readable } from "node:stream";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "private, no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ error: "Método não permitido." }); }
  try {
    const user = await getUser(req);
    if (!user) return res.status(401).json({ error: "Entre na sua conta para acessar este PDF." });
    const rawId = req.query?.bookId;
    const bookId = typeof rawId === "string" ? rawId : "";
    if (!bookId || bookId.length > 120) return res.status(400).json({ error: "E-book inválido." });
    const sql = getSql();
    const access = await sql`
      SELECT book.value->>'pdfPathname' AS pathname, book.value->>'title' AS title
      FROM public.lumina_entitlements e
      JOIN public.lumina_site_content c ON c.content_key = 'main'
      CROSS JOIN LATERAL jsonb_array_elements(c.payload->'books') AS book(value)
      WHERE e.active = true
        AND (e.buyer_uid = ${user.uid} OR lower(e.buyer_email) = ${user.email})
        AND e.book_id = ${bookId} AND book.value->>'id' = e.book_id
      LIMIT 1
    `;
    const item = access[0] as { pathname?: string; title?: string } | undefined;
    if (!item?.pathname || !item.pathname.startsWith("books/")) return res.status(404).json({ error: "PDF não disponível para esta conta." });
    const blob = await get(item.pathname, { access: "private" });
    if (!blob) return res.status(404).json({ error: "Arquivo não encontrado." });
    const download = req.query?.download === "1";
    const safeTitle = (item.title || "ebook").replace(/[^a-zA-Z0-9 _-]/g, "").slice(0, 100) || "ebook";
    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `${download ? "attachment" : "inline"}; filename="${safeTitle}.pdf"`);
    res.setHeader("X-Content-Type-Options", "nosniff");
    Readable.fromWeb(blob.stream as import("node:stream/web").ReadableStream).pipe(res as never);
    return;
  } catch { return res.status(503).json({ error: "Não foi possível abrir o PDF." }); }
}
