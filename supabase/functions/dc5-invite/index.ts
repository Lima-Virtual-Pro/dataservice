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
 *
 * Ação deleteMember: remove a associação e, somente para convite pendente
 * criado por esta função (metadado dataservice_workspace_id), sem outra
 * associação e sem login social, apaga também a conta Auth — projeto é
 * compartilhado (SWIRI), então membro ativo ou conta de outra origem nunca
 * tem a conta Auth apagada por aqui. Conta órfã de convite já cancelado é
 * limpa no reconvite, com os mesmos critérios, antes de gerar novo link.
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
    "Condutor Enterprise. Para confirmar o convite e definir sua senha,",
    "abra o link abaixo e toque em “Confirmar convite e criar senha”:",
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

async function membershipsOfUser(userId: string): Promise<any[]> {
  const q = new URLSearchParams({ user_id: "eq." + userId, select: "workspace_id,role,active,invitation_pending", limit: "100" });
  const rows = await adminApi("/rest/v1/dc5_members?" + q.toString());
  return Array.isArray(rows) ? rows : [];
}

async function authUserById(userId: string): Promise<any | null> {
  try {
    return await adminApi("/auth/v1/admin/users/" + encodeURIComponent(userId));
  } catch (error) {
    if (Number((error as any)?.status || 0) === 404) return null;
    throw error;
  }
}

async function findAuthUserByEmail(email: string): Promise<any | null> {
  for (let page = 1; page <= 10; page++) {
    const data = await adminApi("/auth/v1/admin/users?page=" + page + "&per_page=1000");
    const users = Array.isArray(data?.users) ? data.users : [];
    const found = users.find((u: any) => String(u?.email || "").trim().toLowerCase() === email);
    if (found) return found;
    if (users.length < 1000) return null;
  }
  return null;
}

/* Retorna o motivo que impede apagar a conta Auth, ou null se for seguro.
   pendingWorkspaceId: organização do convite pendente sendo cancelado;
   null = conta órfã (nenhuma associação pode existir). */
async function authDeletionBlocker(authUser: any, pendingWorkspaceId: string | null): Promise<string | null> {
  const provenance = String(authUser?.user_metadata?.dataservice_workspace_id || "");
  /* Contas de convite anteriores ao metadado de proveniência: invited_at
     presente e e-mail nunca confirmado provam origem em convite não
     concluído, com o mesmo nível de segurança para exclusão. */
  const legacyInviteOrphan = Boolean(authUser?.invited_at) && !authUser?.email_confirmed_at;
  if (!validUuid(provenance) && !legacyInviteOrphan)
    return "a conta não foi criada por um convite do Dataservice e pode ser usada em outro sistema do mesmo projeto";
  const providers = (Array.isArray(authUser?.identities) ? authUser.identities : [])
    .map((i: any) => String(i?.provider || ""));
  if (providers.some((p: string) => p && p !== "email"))
    return "a conta usa login social e pode ser usada em outro sistema";
  const memberships = await membershipsOfUser(String(authUser.id));
  const others = memberships.filter((m: any) =>
    !(pendingWorkspaceId && m.workspace_id === pendingWorkspaceId && m.invitation_pending && !m.active));
  if (others.length)
    return "a conta tem acesso ou convite em outra organização";
  const q = new URLSearchParams({ created_by: "eq." + String(authUser.id), select: "id", limit: "1" });
  const owned = await adminApi("/rest/v1/dc5_workspaces?" + q.toString());
  if (Array.isArray(owned) && owned.length)
    return "a conta é criadora de uma organização";
  return null;
}

async function deleteAuthUser(userId: string): Promise<void> {
  await adminApi("/auth/v1/admin/users/" + encodeURIComponent(userId), { method: "DELETE" });
}

async function deleteMembershipRow(workspaceId: string, userId: string): Promise<void> {
  const q = new URLSearchParams({ workspace_id: "eq." + workspaceId, user_id: "eq." + userId });
  await adminApi("/rest/v1/dc5_members?" + q.toString(), {
    method: "DELETE",
    headers: { Prefer: "return=minimal" }
  });
}

async function audit(workspaceId: string, action: string, actorEmail: string, detail: string, itemId: string): Promise<void> {
  try {
    await adminApi("/rest/v1/dc5_audit", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify({ workspace_id: workspaceId, action, actor: actorEmail, detail, item_id: itemId })
    });
  } catch {
    console.error("Audit insert failed for", action);
  }
}

/* Conta antiga de convite já confirmado (clicou no link, mas nunca criou
   senha): não apagar — pode ter senha em outro sistema. O caminho seguro é
   enviar link de criação de senha e gravar a associação pendente. */
async function orphanRecoveryEligible(authUser: any): Promise<boolean> {
  if (!authUser?.invited_at || !authUser?.email_confirmed_at) return false;
  const providers = (Array.isArray(authUser?.identities) ? authUser.identities : [])
    .map((i: any) => String(i?.provider || ""));
  if (providers.some((p: string) => p && p !== "email")) return false;
  const memberships = await membershipsOfUser(String(authUser.id));
  if (memberships.length) return false;
  const q = new URLSearchParams({ created_by: "eq." + String(authUser.id), select: "id", limit: "1" });
  const owned = await adminApi("/rest/v1/dc5_workspaces?" + q.toString());
  return !(Array.isArray(owned) && owned.length);
}

async function handleDeleteMember(body: any, origin: string | null, actorUser: { id: string; email: string }): Promise<Response> {
  const workspaceId = String(body?.workspaceId || "").trim().toLowerCase();
  const targetUserId = String(body?.userId || "").trim().toLowerCase();
  if (!validUuid(workspaceId) || !validUuid(targetUserId))
    return reply(400, { error: "Organização ou membro inválido." }, origin);
  if (targetUserId === actorUser.id)
    return reply(409, { error: "Você não pode remover a própria conta por esta tela." }, origin);

  const actorRole = await memberRole(workspaceId, actorUser.id);
  if (!["owner", "admin"].includes(actorRole || ""))
    return reply(403, { error: "Somente proprietário ou administrador pode remover membros." }, origin);

  const target = await existingMembership(workspaceId, targetUserId);
  if (!target) return reply(404, { error: "Este membro não consta mais na equipe. Atualize a lista." }, origin);
  if (target.role === "owner")
    return reply(403, { error: "O proprietário não pode ser removido por esta tela." }, origin);
  if (actorRole === "admin" && !["editor", "viewer"].includes(String(target.role || "")))
    return reply(403, { error: "Administradores podem remover apenas editores e visualizadores." }, origin);

  const pending = Boolean(target.invitation_pending) && !target.active;
  const authUser = await authUserById(targetUserId);
  const targetEmail = String(authUser?.email || "").trim().toLowerCase();

  /* Membro ativo ou bloqueado: só a associação sai. A conta Auth pode ser
     usada em outra organização ou em outro sistema do projeto compartilhado. */
  if (!pending) {
    await deleteMembershipRow(workspaceId, targetUserId);
    await audit(workspaceId, "member_removed", actorUser.email,
      "Acesso removido da organização: " + (targetEmail || targetUserId) + ". Conta de autenticação mantida.", targetUserId);
    return reply(200, {
      removed: true, authDeleted: false,
      message: "Acesso removido desta organização. A conta de login foi mantida, pois pode ser usada em outra organização ou sistema. Para voltar, use “Associar conta existente”."
    }, origin);
  }

  if (!authUser) {
    await deleteMembershipRow(workspaceId, targetUserId);
    await audit(workspaceId, "invite_cancelled", actorUser.email,
      "Convite cancelado; conta de autenticação já não existia: " + targetUserId, targetUserId);
    return reply(200, {
      removed: true, authDeleted: true,
      message: "Convite cancelado. A conta de login já não existia; o e-mail pode ser convidado novamente."
    }, origin);
  }

  const blocker = await authDeletionBlocker(authUser, workspaceId);
  if (blocker) {
    await deleteMembershipRow(workspaceId, targetUserId);
    await audit(workspaceId, "invite_cancelled", actorUser.email,
      "Convite cancelado sem apagar a conta (" + blocker + "): " + (targetEmail || targetUserId), targetUserId);
    return reply(200, {
      removed: true, authDeleted: false,
      message: "Convite cancelado, mas a conta de login foi mantida porque " + blocker +
        ". Para dar acesso de novo, use “Associar conta existente” se o e-mail estiver confirmado, ou peça à pessoa para usar “Esqueci minha senha”."
    }, origin);
  }

  /* Elegível: tenta apagar a conta; se uma chave estrangeira segurar,
     remove a associação primeiro e tenta de novo. */
  let authDeleted = false;
  try {
    await deleteAuthUser(targetUserId);
    authDeleted = true;
  } catch {
    try {
      await deleteMembershipRow(workspaceId, targetUserId);
      await deleteAuthUser(targetUserId);
      authDeleted = true;
    } catch (error) {
      console.error("Auth user delete failed", Number((error as any)?.status || 0) || "unknown");
    }
  }
  if (authDeleted) {
    try { await deleteMembershipRow(workspaceId, targetUserId); } catch { /* cascata já removeu */ }
    await audit(workspaceId, "invite_cancelled_auth_deleted", actorUser.email,
      "Convite cancelado e conta de autenticação excluída: " + (targetEmail || targetUserId), targetUserId);
    return reply(200, {
      removed: true, authDeleted: true,
      message: "Convite cancelado e conta de login excluída. O e-mail pode ser convidado novamente do zero."
    }, origin);
  }
  await audit(workspaceId, "invite_cancelled", actorUser.email,
    "Convite cancelado; exclusão da conta de autenticação falhou: " + (targetEmail || targetUserId), targetUserId);
  return reply(200, {
    removed: true, authDeleted: false,
    message: "Convite cancelado, mas não foi possível excluir a conta de login agora. Tente convidar o e-mail novamente; se ele constar como existente, o sistema tentará limpar a conta órfã, ou use “Associar conta existente”."
  }, origin);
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
    if (String(body?.action || "") === "deleteMember") return await handleDeleteMember(body, origin, user);
    if (!smtpConfigured()) return reply(503, { error: "Envio de e-mail do convite não configurado no servidor. Nenhum convite foi criado." }, origin);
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
    const generateInviteLink = () => adminApi("/auth/v1/admin/generate_link", {
      method: "POST",
      body: JSON.stringify({
        type: "invite",
        email,
        data: { dataservice_workspace_id: workspaceId },
        redirect_to: siteUrl
      })
    });
    let generated: any;
    try {
      generated = await generateInviteLink();
    } catch (error) {
      const status = Number((error as any)?.status || 0);
      const message = String((error as Error)?.message || "");
      if (status === 422 || /already registered|already exists|user exists|already been registered/i.test(message)) {
        /* Conta órfã de convite cancelado (associação já removida): se foi
           criada por convite do Dataservice, não tem nenhuma associação e
           não usa login social, apaga e gera o convite do zero. Qualquer
           outro caso mantém a conta e orienta o caminho manual. */
        let cleaned = false;
        try {
          const orphan = await findAuthUserByEmail(email);
          if (orphan?.id && String(orphan.id) !== user.id &&
              (await authDeletionBlocker(orphan, null)) === null) {
            await deleteAuthUser(String(orphan.id));
            await audit(workspaceId, "orphan_invite_account_deleted", user.email,
              "Conta órfã de convite anterior excluída para reconvidar: " + email, String(orphan.id));
            cleaned = true;
          }
        } catch (cleanupError) {
          console.error("Orphan invite cleanup failed", Number((cleanupError as any)?.status || 0) || "unknown");
        }
        if (!cleaned) {
          /* Conta antiga de convite confirmado, sem nenhuma associação:
             envia link de criação de senha (mesma página de confirmação,
             token só consumido no clique) e grava a associação pendente. */
          try {
            const orphan = await findAuthUserByEmail(email);
            if (orphan?.id && String(orphan.id) !== user.id && await orphanRecoveryEligible(orphan)) {
              const recovery = await adminApi("/auth/v1/admin/generate_link", {
                method: "POST",
                body: JSON.stringify({ type: "recovery", email, redirect_to: siteUrl })
              });
              let recoveryToken = String(recovery?.hashed_token || recovery?.properties?.hashed_token || "");
              const recoveryAction = String(recovery?.action_link || recovery?.properties?.action_link || "");
              if (!recoveryToken && recoveryAction) {
                try { recoveryToken = new URL(recoveryAction).searchParams.get("token") || ""; } catch { recoveryToken = ""; }
              }
              if (!recoveryToken) throw new Error("generate_link recovery sem token");
              const recoveryLink = siteUrl + "?invite_token=" + encodeURIComponent(recoveryToken) +
                "&invite_type=recovery&invite_workspace=" + encodeURIComponent(workspaceId);
              await sendInviteEmail(email, recoveryLink);
              const insert = await fetch(base + "/rest/v1/dc5_members?select=user_id", {
                method: "POST",
                headers: { ...adminHeaders(), Prefer: "return=representation" },
                body: JSON.stringify({
                  workspace_id: workspaceId, user_id: String(orphan.id), role,
                  active: false, invitation_pending: true,
                  invite_sent_at: new Date().toISOString(), invited_by: user.id
                }),
                cache: "no-store"
              });
              if (!insert.ok) console.error("Recovery invite email sent but membership insert failed", insert.status);
              await audit(workspaceId, "orphan_invite_recovery_sent", user.email,
                "Conta antiga de convite sem associação: link de criação de senha enviado para " + email, String(orphan.id));
              return reply(200, {
                invited: true, resent: true, email, role, status: "pending",
                message: "Esta conta já existia de um convite anterior. Enviamos um link para a pessoa criar a senha e ativar o acesso."
              }, origin);
            }
          } catch (recoveryError) {
            console.error("Orphan recovery invite failed", Number((recoveryError as any)?.status || 0) || "unknown");
          }
          return reply(409, { error: "Esta conta já existe. Se o e-mail estiver confirmado, use “Associar conta existente”; se a pessoa esqueceu ou nunca criou a senha, peça para usar “Esqueci minha senha” no login." }, origin);
        }
        try {
          generated = await generateInviteLink();
        } catch (retryError) {
          console.error("Auth generate_link retry after cleanup failed", Number((retryError as any)?.status || 0) || "unknown");
          return reply(502, { error: "A conta anterior foi limpa, mas não foi possível gerar o novo convite. Tente convidar novamente." }, origin);
        }
      } else {
      if (status === 429) return reply(429, { error: "Limite temporário de convites atingido. Aguarde antes de tentar novamente." }, origin);
      console.error("Auth generate_link failed", status || "unknown");
      return reply(502, { error: "Não foi possível gerar o convite. Tente novamente em alguns minutos." }, origin);
      }
    }

    const invitedUserId = String(generated?.id || generated?.user?.id || "");
    const actionLink = String(generated?.action_link || generated?.properties?.action_link || "");
    /* O e-mail NÃO leva o link direto de verificação do Auth: gateways de
       e-mail corporativo (antivírus/Safe Links) abrem links automaticamente
       e consumiriam o token de uso único antes do clique da pessoa. O link
       enviado abre a página de confirmação do Dataservice; o token só é
       consumido no clique do botão (POST /auth/v1/verify com token_hash). */
    let hashedToken = String(generated?.hashed_token || generated?.properties?.hashed_token || "");
    if (!hashedToken && actionLink) {
      try { hashedToken = new URL(actionLink).searchParams.get("token") || ""; } catch { hashedToken = ""; }
    }
    const inviteLink = hashedToken
      ? siteUrl + "?invite_token=" + encodeURIComponent(hashedToken)
      : actionLink;
    if (!hashedToken) console.error("Auth generate_link returned no hashed_token; falling back to action_link");
    if (!validUuid(invitedUserId) || !/^https:\/\//.test(inviteLink)) {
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
      await sendInviteEmail(email, inviteLink);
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
