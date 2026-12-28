import { put } from "@vercel/blob";

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type VercelResponse = { status: (code: number) => VercelResponse; json: (body: unknown) => void; setHeader: (name: string, value: string) => void };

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
  const adminEmail = (process.env.LUMINA_ADMIN_EMAIL || "").trim().toLowerCase();
  return Boolean(user?.email && user.emailVerified && adminEmail && user.email.toLowerCase() === adminEmail);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader("Cache-Control", "no-store");
  if (req.method !== "POST") { res.setHeader("Allow", "POST"); return res.status(405).json({ error: "Método não permitido." }); }
  try {
    if (!(await verifyAdmin(req))) return res.status(403).json({ error: "Acesso administrativo não autorizado." });
    const body = req.body as { fileName?: string; data?: string } | undefined;
    if (!body || typeof body.data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) {
      return res.status(400).json({ error: "Envie um arquivo PDF válido." });
    }
    const buffer = Buffer.from(body.data, "base64");
    if (buffer.length < 8 || buffer.length > 3 * 1024 * 1024) return res.status(413).json({ error: "O PDF deve ter até 3 MB." });
    if (buffer.subarray(0, 5).toString("ascii") !== "%PDF-") return res.status(400).json({ error: "O arquivo enviado não parece ser um PDF válido." });
    const baseName = (body.fileName || "ebook.pdf").replace(/\\.[^.]+$/, "").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 70) || "ebook";
    const blob = await put(`books/${Date.now()}-${baseName}.pdf`, buffer, {
      access: "private",
      addRandomSuffix: true,
      contentType: "application/pdf",
    });
    return res.status(200).json({ pathname: blob.pathname });
  } catch {
    return res.status(503).json({ error: "Não foi possível armazenar o PDF privado. Verifique a conexão do armazenamento e tente novamente." });
  }
}
