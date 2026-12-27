type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined> };
type VercelResponse = {
  status: (code: number) => VercelResponse;
  json: (body: unknown) => void;
  setHeader: (name: string, value: string) => void;
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const authorization = req.headers.authorization;
  const idToken = typeof authorization === "string" && authorization.startsWith("Bearer ")
    ? authorization.slice(7).trim()
    : "";

  if (!idToken) return res.status(401).json({ error: "Autenticação necessária." });

  const apiKey = process.env.EXPO_PUBLIC_FIREBASE_API_KEY || "AIzaSyDNdjkcFR3QIGKik5DPmjCJGugyKhlV1Us";

  try {
    const verification = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      },
    );

    if (!verification.ok) return res.status(401).json({ error: "Sessão inválida ou expirada." });

    const payload = await verification.json() as {
      users?: Array<{ localId?: string; email?: string; displayName?: string; emailVerified?: boolean }>;
    };
    const user = payload.users?.[0];
    if (!user?.localId || !user.email) {
      return res.status(401).json({ error: "Não foi possível validar esta conta." });
    }

    const adminEmail = (process.env.LUMINA_ADMIN_EMAIL || process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const isAdmin = Boolean(adminEmail && user.email.toLowerCase() === adminEmail && user.emailVerified);

    return res.status(200).json({
      user: {
        id: user.localId,
        email: user.email,
        name: user.displayName || null,
        role: isAdmin ? "admin" : "user",
      },
    });
  } catch {
    return res.status(503).json({ error: "Serviço de autenticação temporariamente indisponível." });
  }
}
