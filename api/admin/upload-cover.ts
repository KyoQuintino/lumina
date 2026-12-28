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
    const body = req.body as { fileName?: string; contentType?: string; data?: string } | undefined;
    const allowed = new Set(["image/jpeg", "image/png", "image/webp"]);
    if (!body || !body.contentType || !allowed.has(body.contentType) || typeof body.data !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(body.data)) {
      return res.status(400).json({ error: "Envie uma imagem JPG, PNG ou WEBP válida." });
    }
    const buffer = Buffer.from(body.data, "base64");
    if (!buffer.length || buffer.length > 4 * 1024 * 1024) return res.status(413).json({ error: "A imagem deve ter até 4 MB." });
    const extension = body.contentType === "image/jpeg" ? "jpg" : body.contentType === "image/png" ? "png" : "webp";
    const safeName = (body.fileName || "capa").replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 60) || "capa";
    const token = process.env.BLOB_READ_WRITE_TOKEN;
    if (!token) return res.status(503).json({ error: "Armazenamento de capas ainda não está configurado." });
    const upload = await fetch(`https://blob.vercel-storage.com/lumina-capas/${Date.now()}-${safeName}.${extension}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${token}`, "x-api-version": "7", "x-content-type": body.contentType, "x-allow-overwrite": "false" },
      body: buffer,
    });
    const result = await upload.json() as { url?: string; error?: { message?: string } };
    if (!upload.ok || !result.url) return res.status(502).json({ error: result.error?.message || "Não foi possível enviar a capa." });
    return res.status(200).json({ url: result.url });
  } catch {
    return res.status(500).json({ error: "Falha ao enviar a capa. Tente novamente." });
  }
}
