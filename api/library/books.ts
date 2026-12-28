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

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "GET") { res.setHeader("Allow", "GET"); return res.status(405).json({ error: "Método não permitido." }); }
  try {
    const user = await getUser(req);
    if (!user) return res.status(401).json({ error: "Entre na sua conta para acessar a biblioteca." });
    const sql = getSql();
    const rows = await sql`
      SELECT e.book_id AS id, e.provider, e.granted_at,
        book.value->>'title' AS title, book.value->>'author' AS author, book.value->>'description' AS description,
        book.value->>'coverUrl' AS "coverUrl", (book.value->>'pdfPathname') IS NOT NULL AS "hasPdf"
      FROM public.lumina_entitlements e
      JOIN public.lumina_site_content c ON c.content_key = 'main'
      CROSS JOIN LATERAL jsonb_array_elements(c.payload->'books') AS book(value)
      WHERE e.active = true
        AND (e.buyer_uid = ${user.uid} OR lower(e.buyer_email) = ${user.email})
        AND book.value->>'id' = e.book_id
      ORDER BY e.granted_at DESC
    `;
    return res.status(200).json({ books: rows });
  } catch { return res.status(503).json({ error: "Não foi possível carregar sua biblioteca." }); }
}
