/* Dataservice Condutor Enterprise — isolated workspace invitations.
 * Auth Admin is called only server-side. Caller identity and workspace role are checked here.
 * No project-wide Auth settings are changed by this function.
 *
 * O link de convite é gerado via /auth/v1/admin/generate_link (type=invite)
 * e enviado pela própria função via SMTP (segredos DC5_SMTP_* e DC5_MAIL_FROM,
 * os mesmos do OTP da dc5-share). O e-mail NÃO sai pelo Supabase Auth global
 * (projeto compartilhado com o SWIRI): falha de envio vira erro visível e a
 * associação pendente só é gravada após o SMTP aceitar a mensagem.
 * O link é credencial: nunca registrar em log nem devolver na resposta.
 * verify_jwt=false é intencional (preflight CORS); JWT/papel validados aqui.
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
const allowedOrigins = ["https://dataservice.limavirtual.com.br", "https://lima-virtual-pro.github.io"];
const siteUrl = "https://dataservice.limavirtual.com.br/";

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

/* ---------- envio SMTP próprio (mesmo transporte provado na dc5-share) ---------- */

const deno: any = (globalThis as any).Deno;

function smtpConfigured(): boolean {
  return Boolean(
    (Deno.env.get("DC5_SMTP_HOST") || "").trim() &&
    (Deno.env.get("DC5_SMTP_USER") || "").trim() &&
    Deno.env.get("DC5_SMTP_PASS") &&
    (Deno.env.get("DC5_MAIL_FROM") || "").trim()
  );
}

function extractEmailAddress(from: string): string {
  const match = String(from || "").match(/<([^<>\s]+@[^<>\s]+)>/);
  return (match ? match[1] : String(from || "").trim()).toLowerCase();
}

function base64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

function buildSmtpMessage(options: { from: string; to: string; subject: string; text: string }): string {
  const fromEmail = extractEmailAddress(options.from);
  const domain = fromEmail.split("@")[1] || "localhost";
  const subject = "=?UTF-8?B?" + base64Utf8(options.subject) + "?=";
  const body = base64Utf8(options.text).replace(/(.{76})/g, "$1\r\n");
  const headers = [
    "From: " + options.from,
    "To: " + options.to,
    "Subject: " + subject,
    "Date: " + new Date().toUTCString(),
    "Message-ID: <" + crypto.randomUUID() + "@" + domain + ">",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
  ];
  return headers.join("\r\n") + "\r\n\r\n" + body + "\r\n";
}

function smtpFinalCode(buffer: string): number | null {
  for (const line of buffer.split("\r\n")) {
    const match = line.match(/^(\d{3}) /);
    if (match) return Number(match[1]);
  }
  return null;
}

async function sendViaSmtp(to: string, subject: string, text: string): Promise<void> {
  if (!deno?.connectTls || !deno?.connect) {
    throw new Error("Transporte SMTP indisponível neste ambiente.");
  }
  const host = (Deno.env.get("DC5_SMTP_HOST") || "").trim();
  const port = Number(Deno.env.get("DC5_SMTP_PORT") || "465");
  const user = (Deno.env.get("DC5_SMTP_USER") || "").trim();
  const pass = Deno.env.get("DC5_SMTP_PASS") || "";
  const from = (Deno.env.get("DC5_MAIL_FROM") || "").trim();
  const fromEmail = extractEmailAddress(from);
  const ehloDomain = fromEmail.split("@")[1] || "localhost";
  const message = buildSmtpMessage({ from, to, subject, text });

  let conn: any = port === 465
    ? await deno.connectTls({ hostname: host, port })
    : await deno.connect({ hostname: host, port });
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();
  let buffer = "";

  async function readResponse(): Promise<number> {
    for (;;) {
      const code = smtpFinalCode(buffer);
      if (code !== null) {
        buffer = "";
        return code;
      }
      const chunk = new Uint8Array(4096);
      const read = await conn.read(chunk);
      if (read === null) throw new Error("Servidor SMTP encerrou a conexão.");
      buffer += decoder.decode(chunk.subarray(0, read), { stream: true });
      if (buffer.length > 16384) throw new Error("Resposta SMTP inesperada.");
    }
  }

  async function command(line: string, expected: number[]): Promise<void> {
    await conn.write(encoder.encode(line + "\r\n"));
    const code = await readResponse();
    if (!expected.includes(code)) {
      throw new Error("SMTP recusou comando (código " + code + ").");
    }
  }

  try {
    const greeting = await readResponse();
    if (greeting !== 220) {
      throw new Error("Servidor SMTP indisponível (código " + greeting + ").");
    }
    await command("EHLO " + ehloDomain, [250]);
    if (port !== 465) {
      await command("STARTTLS", [220]);
      conn = await deno.startTls(conn, { hostname: host });
      buffer = "";
      await command("EHLO " + ehloDomain, [250]);
    }
    await command("AUTH LOGIN", [334]);
    await command(base64Utf8(user), [334]);
    await command(base64Utf8(pass), [235]);
    await command("MAIL FROM:<" + fromEmail + ">", [250]);
    await command("RCPT TO:<" + to + ">", [250, 251]);
    await command("DATA", [354]);
    await conn.write(encoder.encode(message + ".\r\n"));
    const accepted = await readResponse();
    if (accepted !== 250) {
      throw new Error("SMTP recusou a mensagem (código " + accepted + ").");
    }
    try {
      await command("QUIT", [221]);
    } catch { /* encerramento é cortesia */ }
  } finally {
    try {
      conn.close();
    } catch { /* já fechada */ }
  }
}

async function sendInviteEmail(to: string, actionLink: string): Promise<void> {
  const subject = "Convite para acessar o Dataservice";
  const text = [
    "Olá,",
    "",
    "Você foi convidado(a) para acessar uma organização no Dataservice",
    "Condutor Enterprise. Para confirmar o e-mail e definir sua senha,",
    "abra o link abaixo:",
    "",
    actionLink,
    "",
    "O link é pessoal e tem validade limitada. Não compartilhe com",
    "ninguém: quem tiver o link poderá concluir o cadastro neste e-mail.",
    "",
    "Se você não esperava este convite, ignore esta mensagem.",
    "",
    "Lima Virtual — Dataservice Condutor Enterprise",
    "Suporte: contato@limavirtual.com.br",
  ].join("\n");
  await Promise.race([
    sendViaSmtp(to, subject, text),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error("Tempo esgotado no envio do e-mail.")), 20000)
    ),
  ]);
}

async function existingMembership(workspaceId: string, userId: string): Promise<any | null> {
  const q = new URLSearchParams({
    workspace_id: "eq." + workspaceId,
    user_id: "eq." + userId,
    select: "role,active,invitation_pending",
    limit: "1"
  });
  const rows = await adminApi("/rest/v1/dc5_members?" + q.toString());
  return Array.isArray(rows) ? (rows[0] || null) : null;
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get("Origin");
  if (origin && !allowedOrigins.includes(origin)) return reply(403, { error: "Origem não autorizada." }, null);
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: responseHeaders(origin) });
  if (req.method !== "POST") return reply(405, { error: "Método não permitido." }, origin);

  const length = Number(req.headers.get("content-length") || 0);
  if (length > 8192) return reply(413, { error: "Requisição muito grande." }, origin);
  if (!base || !secret || !publicKey) return reply(503, { error: "Serviço de convite não configurado no servidor." }, origin);
  if (!smtpConfigured()) return reply(503, { error: "Envio de e-mail do convite não configurado no servidor. Nenhum convite foi criado." }, origin);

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

    /* Gera o link sem enviar e-mail pelo Auth global. O link é credencial:
       nunca logar, nunca devolver na resposta. */
    let generated: any;
    try {
      generated = await adminApi("/auth/v1/admin/generate_link", {
        method: "POST",
        body: JSON.stringify({
          type: "invite",
          email,
          data: { dataservice_workspace_id: workspaceId },
          redirect_to: siteUrl
        })
      });
    } catch (error) {
      const status = Number((error as any)?.status || 0);
      const message = String((error as Error)?.message || "");
      if (status === 422 || /already registered|already exists|user exists|already been registered/i.test(message))
        return reply(409, { error: "Esta conta já existe. Se o e-mail estiver confirmado, use “Associar conta existente”; se ainda não estiver confirmado, peça ao administrador para regularizar o primeiro acesso." }, origin);
      if (status === 429) return reply(429, { error: "Limite temporário de convites atingido. Aguarde antes de tentar novamente." }, origin);
      console.error("Auth generate_link failed", status || "unknown");
      return reply(502, { error: "Não foi possível gerar o convite. Tente novamente em alguns minutos." }, origin);
    }

    const invitedUserId = String(generated?.id || generated?.user?.id || "");
    const actionLink = String(generated?.action_link || generated?.properties?.action_link || "");
    if (!validUuid(invitedUserId) || !/^https:\/\//.test(actionLink)) {
      console.error("Auth generate_link returned no user id or link");
      return reply(502, { error: "O serviço de autenticação não confirmou a criação do convite." }, origin);
    }

    const existing = await existingMembership(workspaceId, invitedUserId);
    if (existing?.active)
      return reply(409, { error: "Esta conta já participa da organização." }, origin);
    const isResend = Boolean(existing?.invitation_pending);

    /* Envia primeiro: associação pendente só é gravada após o SMTP aceitar.
       Falha aqui é erro visível — nada de "concluído" sem e-mail. */
    try {
      await sendInviteEmail(email, actionLink);
    } catch (error) {
      console.error("Invite email send failed", String((error as Error)?.message || "").slice(0, 140));
      return reply(502, { error: "O e-mail de convite não pôde ser enviado. Nenhuma associação foi gravada; tente novamente." }, origin);
    }

    if (isResend) {
      const q = new URLSearchParams({ workspace_id: "eq." + workspaceId, user_id: "eq." + invitedUserId });
      try {
        await adminApi("/rest/v1/dc5_members?" + q.toString(), {
          method: "PATCH",
          headers: { Prefer: "return=minimal" },
          body: JSON.stringify({ role, invite_sent_at: new Date().toISOString(), invited_by: user.id })
        });
      } catch {
        console.error("Invite resent but membership update failed");
      }
      return reply(200, {
        invited: true,
        resent: true,
        email,
        role,
        status: "pending",
        message: "Convite reenviado. O acesso será ativado após a confirmação do e-mail e a definição da senha."
      }, origin);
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
      console.error("Invite email sent but workspace membership insert failed", insert.status);
      return reply(500, {
        error: "O e-mail de convite foi enviado, mas a associação à organização não foi concluída. Não reenvie o convite; peça ao administrador para associar a conta depois da confirmação."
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
