/* Dataservice Condutor Enterprise 6.1 — isolated workspace invitations.
 * Auth Admin is called only server-side. Caller identity and workspace role are checked here.
 * No project-wide Auth settings are changed by this function.
 */
import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const base = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
function namedKey(envName: string): string {
  try {
    const value = JSON.parse(Deno.env.get(envName) || "{}");
    return typeof value?.default === "string" ? value.default : "";
  } catch { return ""; }
}
const secret = namedKey("SUPABASE_SECRET_KEYS") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const publicKey = namedKey("SUPABASE_PUBLISHABLE_KEYS") || Deno.env.get("SUPABASE_ANON_KEY") || "";
const allowedOrigins = ["https://lima-virtual-pro.github.io"];
const siteUrl = "https://lima-virtual-pro.github.io/dataservice/";

function responseHeaders(origin: string | null): HeadersInit {
  const h: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin"
  };
  if (origin && allowedOrigins.includes(origin)) {
    h["Access-Control-Allow-Origin"] = origin;
    h["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    h["Access-Control-Allow-Headers"] = "authorization, apikey, content-type";
    h["Access-Control-Max-Age"] = "600";
  }
  return h;
}
function reply(status: number, body: unknown, origin: string | null): Response {
  return new Response(JSON.stringify(body), { status, headers: responseHeaders(origin) });
}
function adminHeaders(): Record<string, string> {
  return {
    apikey: secret,
    ...(secret.startsWith("eyJ") ? { Authorization: "Bearer " + secret } : {}),
    "Content-Type": "application/json"
  };
}
async function readJson(response: Response): Promise<any> {
  const raw = await response.text();
  try { return raw ? JSON.parse(raw) : null; } catch { return { message: raw.slice(0, 180) }; }
}
async function adminApi(path: string, init: RequestInit = {}): Promise<any> {
  const r = await fetch(base + path, {
    ...init,
    headers: { ...adminHeaders(), ...(init.headers || {}) },
    cache: "no-store"
  });
  const data = await readJson(r);
  if (!r.ok) {
    const error = new Error(String(data?.msg || data?.message || data?.error_description || data?.error || "Admin API failure"));
    (error as any).status = r.status;
    throw error;
  }
  return data;
}
async function actor(req: Request): Promise<{ id: string; email: string }> {
  const bearer = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+$/.test(bearer)) throw new Error("Sessão ausente.");
  const r = await fetch(base + "/auth/v1/user", {
    headers: { apikey: publicKey, Authorization: bearer },
    cache: "no-store"
  });
  const user = await readJson(r);
  if (!r.ok || !user?.id) throw new Error("Sessão inválida.");
  return { id: String(user.id), email: String(user.email || "") };
}
async function memberRole(workspaceId: string, userId: string): Promise<string | null> {
  const q = new URLSearchParams({
    workspace_id: "eq." + workspaceId,
    user_id: "eq." + userId,
    active: "eq.true",
    select: "role",
    limit: "1"
  });
  const rows = await adminApi("/rest/v1/dc5_members?" + q.toString());
  return Array.isArray(rows) ? (rows[0]?.role || null) : null;
}
function validUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}
Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !allowedOrigins.includes(origin)) return reply(403, { error: "Origem não autorizada." }, null);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: responseHeaders(origin) });
  if (req.method !== "POST") return reply(405, { error: "Método não permitido." }, origin);

  const length = Number(req.headers.get("content-length") || 0);
  if (length > 8192) return reply(413, { error: "Requisição muito grande." }, origin);
  if (!base || !secret || !publicKey) return reply(503, { error: "Serviço de convite não configurado no servidor." }, origin);

  let body: any;
  try { body = await req.json(); } catch { return reply(400, { error: "JSON inválido." }, origin); }

  try {
    const user = await actor(req);
    const workspaceId = String(body?.workspaceId || "").trim().toLowerCase();
    const email = String(body?.email || "").trim().toLowerCase();
    const role = String(body?.role || "").trim().toLowerCase();
    if (!validUuid(workspaceId)) return reply(400, { error: "Organização inválida." }, origin);
    if (email.length < 6 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      return reply(400, { error: "Informe um e-mail válido." }, origin);
    if (!["admin", "editor", "viewer"].includes(role))
      return reply(400, { error: "Papel inválido. O proprietário não pode ser convidado por este fluxo." }, origin);
    if (email === user.email.trim().toLowerCase())
      return reply(409, { error: "Sua conta já está autenticada nesta organização." }, origin);

    const actorRole = await memberRole(workspaceId, user.id);
    if (!["owner", "admin"].includes(actorRole || ""))
      return reply(403, { error: "Somente proprietário ou administrador pode convidar usuários." }, origin);
    if (actorRole === "admin" && !["editor", "viewer"].includes(role))
      return reply(403, { error: "Administradores podem convidar apenas editores e visualizadores." }, origin);

    const redirect = new URL(siteUrl);
    redirect.searchParams.set("invite_workspace", workspaceId);
    let invited: any;
    try {
      invited = await adminApi("/auth/v1/invite?redirect_to=" + encodeURIComponent(redirect.toString()), {
        method: "POST",
        body: JSON.stringify({
          email,
          data: {
            dataservice_workspace_invitation: true,
            dataservice_workspace_id: workspaceId
          }
        })
      });
    } catch (error) {
      const status = Number((error as any)?.status || 0);
      const message = String((error as Error)?.message || "");
      if (status === 422 || /already registered|already exists|user exists|already been registered/i.test(message))
        return reply(409, { error: "Esta conta já existe no Supabase. Use “Associar conta existente” em vez de enviar um novo convite." }, origin);
      if (status === 429) return reply(429, { error: "Limite temporário de convites atingido. Aguarde antes de tentar novamente." }, origin);
      console.error("Auth invite failed", status || "unknown");
      return reply(502, { error: "O Supabase não conseguiu enviar o convite. Verifique o template de convite e o serviço de e-mail." }, origin);
    }

    const invitedUserId = String(invited?.id || invited?.user?.id || "");
    if (!validUuid(invitedUserId)) {
      console.error("Auth invite returned no user id");
      return reply(502, { error: "O serviço de autenticação não confirmou a criação do convite." }, origin);
    }

    const bearer = req.headers.get("Authorization") || "";
    const insert = await fetch(base + "/rest/v1/dc5_members?select=user_id", {
      method: "POST",
      headers: {
        apikey: publicKey,
        Authorization: bearer,
        "Content-Type": "application/json",
        Prefer: "return=representation"
      },
      body: JSON.stringify({
        workspace_id: workspaceId,
        user_id: invitedUserId,
        role,
        active: false,
        invitation_pending: true,
        invite_sent_at: new Date().toISOString(),
        invited_by: user.id
      }),
      cache: "no-store"
    });
    const inserted = await readJson(insert);
    if (!insert.ok || !Array.isArray(inserted) || inserted.length !== 1) {
      console.error("Invite sent but workspace membership insert failed", insert.status);
      return reply(500, {
        error: "O e-mail foi convidado, mas a associação à organização não foi concluída. Não reenvie o convite; peça ao administrador para associar a conta depois da confirmação."
      }, origin);
    }

    return reply(201, {
      invited: true,
      email,
      role,
      status: "pending",
      message: "Convite enviado. O acesso será ativado após a confirmação do e-mail e a definição da senha."
    }, origin);
  } catch (error) {
    const message = String((error as Error)?.message || "");
    if (/Sessão ausente|Sessão inválida/.test(message)) return reply(401, { error: "Entre novamente para convidar usuários." }, origin);
    console.error("Dataservice invite failed", message.slice(0, 140));
    return reply(500, { error: "Não foi possível concluir o convite. Consulte os logs do servidor." }, origin);
  }
});