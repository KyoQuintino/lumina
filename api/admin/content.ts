import mysql from "mysql2/promise";

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type VercelResponse = { status: (code: number) => VercelResponse; json: (body: unknown) => void; setHeader: (name: string, value: string) => void };
type EditableBook = { id: string; title: string; author: string; description: string; price: number; category: string; coverUrl?: string };
type SiteContent = { books: EditableBook[]; homepage: { eyebrow?: string; title?: string; description?: string; featuredBookId?: string } };

let pool: mysql.Pool | null = null;
function getPool() {
  const uri = process.env.DATABASE_URL;
  if (!uri) throw new Error("DATABASE_URL não configurada.");
  if (!pool) pool = mysql.createPool(uri);
  return pool;
}
async function ensureTable() {
  await getPool().execute(`CREATE TABLE IF NOT EXISTS lumina_site_content (
    content_key VARCHAR(64) NOT NULL PRIMARY KEY,
    payload LONGTEXT NOT NULL,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
  )`);
}
async function verifyAdmin(req: VercelRequest) {
  const authorization = req.headers.authorization;
  const token = typeof authorization === "string" && authorization.startsWith("Bearer ") ? authorization.slice(7).trim() : "";
  if (!token) return false;
  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyDNdjkcFR3QIGKik5DPmjCJGugyKhlV1Us";
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ idToken: token }),
  });
  if (!response.ok) return false;
  const data = await response.json() as { users?: Array<{ email?: string; emailVerified?: boolean }> };
  const user = data.users?.[0];
  const adminEmail = (process.env.LUMINA_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(user?.email && user.emailVerified && adminEmail && user.email.toLowerCase() === adminEmail);
}
function validContent(value: unknown): value is SiteContent {
  if (!value || typeof value !== "object") return false;
  const data = value as SiteContent;
  if (!Array.isArray(data.books) || data.books.length > 300 || !data.homepage || typeof data.homepage !== "object") return false;
  return data.books.every((book) => book && typeof book.id === "string" && book.id.length <= 120 &&
    typeof book.title === "string" && book.title.length > 0 && book.title.length <= 180 &&
    typeof book.author === "string" && book.author.length <= 180 &&
    typeof book.description === "string" && book.description.length <= 5000 &&
    typeof book.price === "number" && Number.isFinite(book.price) && book.price >= 0 && book.price <= 100000 &&
    typeof book.category === "string" && book.category.length <= 100 &&
    (book.coverUrl === undefined || (typeof book.coverUrl === "string" && book.coverUrl.length <= 2000)));
}
export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method === "GET") {
    try {
      await ensureTable();
      const [rows] = await getPool().query("SELECT payload FROM lumina_site_content WHERE content_key = ?", ["main"]);
      const row = (rows as Array<{ payload: string }>)[0];
      return res.status(200).json({ content: row ? JSON.parse(row.payload) : null });
    } catch { return res.status(503).json({ error: "Não foi possível carregar o conteúdo salvo." }); }
  }
  if (req.method !== "PUT") { res.setHeader("Allow", "GET, PUT"); return res.status(405).json({ error: "Método não permitido." }); }
  try {
    if (!(await verifyAdmin(req))) return res.status(403).json({ error: "Acesso administrativo não autorizado." });
    if (!validContent(req.body)) return res.status(400).json({ error: "Conteúdo inválido. Confira os campos e tente novamente." });
    await ensureTable();
    await getPool().execute("INSERT INTO lumina_site_content (content_key, payload) VALUES (?, ?) ON DUPLICATE KEY UPDATE payload = VALUES(payload)", ["main", JSON.stringify(req.body)]);
    return res.status(200).json({ success: true, updatedAt: new Date().toISOString() });
  } catch { return res.status(503).json({ error: "Não foi possível salvar. Verifique a conexão do banco de dados." }); }
}
