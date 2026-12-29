import { issueSignedToken } from "@vercel/blob";
import { handleUploadPresigned, type HandleUploadPresignedBody } from "@vercel/blob/client";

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
    const body = req.body as HandleUploadPresignedBody;
    const request = new Request("https://lumina-theta-seven-19.vercel.app/api/admin/upload-pdf", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const jsonResponse = await handleUploadPresigned({
      body,
      request,
      getSignedToken: async (pathname) => {
        if (!pathname.startsWith("books/") || !pathname.toLowerCase().endsWith(".pdf")) throw new Error("Caminho de PDF inválido.");
        const token = await issueSignedToken({
          pathname, operations: ["put"], allowedContentTypes: ["application/pdf"],
          maximumSizeInBytes: 10 * 1024 * 1024, validUntil: Date.now() + 15 * 60 * 1000,
        });
        return { token, urlOptions: {
          allowedContentTypes: ["application/pdf"], maximumSizeInBytes: 10 * 1024 * 1024,
          addRandomSuffix: true, validUntil: Date.now() + 10 * 60 * 1000,
        }};
      },
    });
    return res.status(200).json(jsonResponse);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro desconhecido";
    console.error("[admin/upload-pdf]", message);
    return res.status(400).json({ error: "Não foi possível autorizar o envio do PDF privado. " + message });
  }
}
