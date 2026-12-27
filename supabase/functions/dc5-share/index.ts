/* Dataservice Condutor Enterprise 6.2.0 — compartilhamento com OTP por e-mail.
 *
 * Ações administrativas (create, list, revoke) validam o JWT e o papel do
 * usuário dentro da função. As ações públicas (requestOtp, consume) exigem o
 * token do link + o e-mail autorizado + código de 6 dígitos enviado a esse
 * e-mail, comprovando posse da caixa postal. O código vale 10 minutos, é de
 * uso único, aceita no máximo 5 tentativas e só é gravado como HMAC-SHA256.
 *
 * verify_jwt=false é intencional (rota pública do destinatário); não alterar
 * sem revisar o fluxo. Segredos vivem apenas nas variáveis da função:
 *   Envio opção A (SMTP): DC5_SMTP_HOST, DC5_SMTP_PORT (465 ou 587),
 *     DC5_SMTP_USER, DC5_SMTP_PASS e DC5_MAIL_FROM.
 *   Envio opção B (Resend): RESEND_API_KEY e DC5_MAIL_FROM.
 * Sem transporte configurado, requestOtp responde 503 e nenhum download é
 * liberado (falha fechada). Nunca coloque segredo no front-end ou no repo.
 */

const deno: any = (globalThis as any).Deno;

function env(name: string): string {
  const fromDeno = deno?.env?.get?.(name);
  if (typeof fromDeno === "string" && fromDeno) return fromDeno;
  const proc = (globalThis as any).process;
  const fromProcess = proc?.env?.[name];
  return typeof fromProcess === "string" ? fromProcess : "";
}

function namedKey(envName: string): string {
  try {
    const value = JSON.parse(env(envName) || "{}");
    return typeof value?.default === "string" ? value.default : "";
  } catch {
    return "";
  }
}

const BUCKET = "dataservice-condutor-enterprise";
const allowedOrigins = ["https://dataservice.limavirtual.com.br", "https://lima-virtual-pro.github.io"];
const GENERIC_OTP_MESSAGE =
  "Se o e-mail informado for o autorizado para este link, enviamos um código de 6 dígitos. Ele vale por 10 minutos.";
const INVALID_CODE_MESSAGE =
  "Código inválido ou expirado. Confira o código mais recente enviado ao e-mail autorizado ou solicite um novo código.";

/* ---------- helpers puros (testáveis isoladamente) ---------- */

export function normalizeEmail(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export function validEmail(email: string): boolean {
  return email.length >= 6 && email.length <= 254 &&
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function validToken(token: string): boolean {
  return /^[a-f0-9]{64}$/.test(token);
}

export function validUuid(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i
    .test(value);
}

export function generateCode(
  random: (bytes: Uint8Array) => void = (bytes) =>
    crypto.getRandomValues(bytes),
): string {
  // Rejeição de viés de módulo: aceita apenas valores < 4_294_000_000
  // (maior múltiplo de 1_000_000 abaixo de 2^32).
  const buf = new Uint32Array(1);
  const view = new Uint8Array(buf.buffer);
  do {
    random(view);
  } while (buf[0] >= 4294000000);
  return String(buf[0] % 1000000).padStart(6, "0");
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(text),
  );
  return toHex(new Uint8Array(digest));
}

/* Hash do código vinculado ao link (hash do token) e ao e-mail autorizado,
 * com chave secreta do servidor: vazar a tabela não permite testar os
 * 1 milhão de códigos fora do servidor. */
export async function codeHash(
  secretKey: string,
  tokenHash: string,
  email: string,
  code: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secretKey),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(tokenHash + "|" + email + "|" + code),
  );
  return toHex(new Uint8Array(signature));
}

export function buildOtpEmail(code: string): { subject: string; text: string } {
  return {
    subject: "Seu código de acesso ao documento compartilhado",
    text: [
      "Olá,",
      "",
      "Use o código abaixo para baixar o documento compartilhado com você",
      "no Dataservice Condutor Enterprise:",
      "",
      "    " + code,
      "",
      "O código vale por 10 minutos, pode ser usado uma única vez e só",
      "funciona junto com o link que você recebeu. Não compartilhe o código",
      "com ninguém: quem tiver o link e o código poderá baixar o documento.",
      "",
      "Se você não solicitou este código, ignore esta mensagem.",
      "",
      "Lima Virtual — Dataservice Condutor Enterprise",
    ].join("\n"),
  };
}

export function extractEmailAddress(from: string): string {
  const match = String(from || "").match(/<([^<>\s]+@[^<>\s]+)>/);
  return (match ? match[1] : String(from || "").trim()).toLowerCase();
}

export function base64Utf8(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 8192) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
  }
  return btoa(binary);
}

export function buildSmtpMessage(options: {
  from: string;
  to: string;
  subject: string;
  text: string;
  date?: Date;
  messageId?: string;
}): string {
  const fromEmail = extractEmailAddress(options.from);
  const domain = fromEmail.split("@")[1] || "localhost";
  const subject = "=?UTF-8?B?" + base64Utf8(options.subject) + "?=";
  const body = base64Utf8(options.text).replace(/(.{76})/g, "$1\r\n");
  const headers = [
    "From: " + options.from,
    "To: " + options.to,
    "Subject: " + subject,
    "Date: " + (options.date || new Date()).toUTCString(),
    "Message-ID: <" +
    (options.messageId || crypto.randomUUID()) + "@" + domain + ">",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=utf-8",
    "Content-Transfer-Encoding: base64",
  ];
  return headers.join("\r\n") + "\r\n\r\n" + body + "\r\n";
}

export function smtpFinalCode(buffer: string): number | null {
  for (const line of buffer.split("\r\n")) {
    const match = line.match(/^(\d{3}) /);
    if (match) return Number(match[1]);
  }
  return null;
}

/* ---------- configuração e transporte de e-mail ---------- */

function config() {
  const base = env("SUPABASE_URL").replace(/\/$/, "");
  const secret = namedKey("SUPABASE_SECRET_KEYS") ||
    env("SUPABASE_SERVICE_ROLE_KEY");
  const publicKey = namedKey("SUPABASE_PUBLISHABLE_KEYS") ||
    env("SUPABASE_ANON_KEY");
  return { base, secret, publicKey };
}

function mailFrom(): string {
  return env("DC5_MAIL_FROM").trim();
}

export function mailTransport(): "resend" | "smtp" | null {
  if (env("RESEND_API_KEY") && mailFrom()) return "resend";
  if (
    env("DC5_SMTP_HOST") && env("DC5_SMTP_USER") && env("DC5_SMTP_PASS") &&
    mailFrom()
  ) return "smtp";
  return null;
}

async function sendViaResend(
  to: string,
  subject: string,
  text: string,
): Promise<void> {
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: "Bearer " + env("RESEND_API_KEY"),
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from: mailFrom(), to: [to], subject, text }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) {
    const detail = (await response.text()).slice(0, 180);
    throw new Error("Resend recusou o envio (" + response.status + "): " + detail);
  }
}

async function sendViaSmtp(
  to: string,
  subject: string,
  text: string,
): Promise<void> {
  if (!deno?.connectTls || !deno?.connect) {
    throw new Error("Transporte SMTP indisponível neste ambiente.");
  }
  const host = env("DC5_SMTP_HOST").trim();
  const port = Number(env("DC5_SMTP_PORT") || "465");
  const user = env("DC5_SMTP_USER").trim();
  const pass = env("DC5_SMTP_PASS");
  const from = mailFrom();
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

async function sendMail(to: string, subject: string, text: string): Promise<void> {
  const transport = mailTransport();
  if (transport === "resend") return sendViaResend(to, subject, text);
  if (transport === "smtp") {
    return Promise.race([
      sendViaSmtp(to, subject, text),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Tempo esgotado no envio SMTP.")), 20000)
      ),
    ]);
  }
  throw new Error("Envio de e-mail não configurado no servidor.");
}

/* ---------- Supabase (service_role apenas no servidor) ---------- */

function responseHeaders(origin: string | null): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "no-referrer",
    "Vary": "Origin",
  };
  if (origin && allowedOrigins.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "authorization, apikey, content-type";
    headers["Access-Control-Max-Age"] = "600";
    headers["Access-Control-Expose-Headers"] = "Content-Disposition";
  }
  return headers;
}

function reply(status: number, body: unknown, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: responseHeaders(origin),
  });
}

function adminHeaders(): Record<string, string> {
  const { secret } = config();
  return {
    apikey: secret,
    ...(secret.startsWith("eyJ") ? { Authorization: "Bearer " + secret } : {}),
    "Content-Type": "application/json",
  };
}

async function readJson(response: Response): Promise<any> {
  const raw = await response.text();
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return { message: raw.slice(0, 180) };
  }
}

async function rest(path: string, init: RequestInit = {}): Promise<any> {
  const { base } = config();
  const response = await fetch(base + path, {
    ...init,
    headers: { ...adminHeaders(), ...(init.headers || {}) },
    cache: "no-store",
  });
  const data = await readJson(response);
  if (!response.ok) {
    const error = new Error(
      String(
        data?.message || data?.msg || data?.error_description || data?.error ||
          "Falha no banco de dados",
      ),
    );
    (error as any).status = response.status;
    throw error;
  }
  return data;
}

function rpc(name: string, params: Record<string, unknown>): Promise<any> {
  return rest("/rest/v1/rpc/" + name, {
    method: "POST",
    body: JSON.stringify(params),
  });
}

async function actor(req: Request): Promise<{ id: string; email: string }> {
  const { base, publicKey } = config();
  const bearer = req.headers.get("Authorization") || "";
  if (!/^Bearer\s+\S+$/.test(bearer)) throw new Error("Sessão ausente.");
  const response = await fetch(base + "/auth/v1/user", {
    headers: { apikey: publicKey, Authorization: bearer },
    cache: "no-store",
  });
  const user = await readJson(response);
  if (!response.ok || !user?.id) throw new Error("Sessão inválida.");
  return { id: String(user.id), email: String(user.email || "") };
}

async function memberRole(
  workspaceId: string,
  userId: string,
): Promise<string | null> {
  const query = new URLSearchParams({
    workspace_id: "eq." + workspaceId,
    user_id: "eq." + userId,
    active: "eq.true",
    select: "role",
    limit: "1",
  });
  const rows = await rest("/rest/v1/dc5_members?" + query.toString());
  return Array.isArray(rows) ? (rows[0]?.role || null) : null;
}

async function audit(
  workspaceId: string,
  actorId: string | null,
  action: string,
  itemId: string,
  detail: string,
): Promise<void> {
  await rest("/rest/v1/dc5_audit", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      workspace_id: workspaceId,
      actor: actorId,
      action,
      item_id: itemId,
      detail,
    }),
  });
}

function editableRole(role: string | null): boolean {
  return role === "owner" || role === "admin" || role === "editor";
}

/* ---------- ações administrativas ---------- */

async function createShare(body: any, user: { id: string }, origin: string | null) {
  const fileId = String(body?.fileId || "").trim().toLowerCase();
  const recipientEmail = normalizeEmail(body?.recipientEmail);
  const hours = Number(body?.hours);
  const maxDownloads = Number(body?.maxDownloads);
  if (!validUuid(fileId)) return reply(400, { error: "Arquivo inválido." }, origin);
  if (!validEmail(recipientEmail)) {
    return reply(400, { error: "Informe um e-mail válido para o destinatário." }, origin);
  }
  if (!Number.isInteger(hours) || hours < 1 || hours > 168) {
    return reply(400, { error: "Validade deve ser de 1 a 168 horas." }, origin);
  }
  if (!Number.isInteger(maxDownloads) || maxDownloads < 1 || maxDownloads > 25) {
    return reply(400, { error: "Limite deve ser de 1 a 25 downloads." }, origin);
  }

  const files = await rest(
    "/rest/v1/dc5_files?id=eq." + fileId +
      "&select=id,workspace_id,status&limit=1",
  );
  const file = Array.isArray(files) ? files[0] : null;
  if (!file || file.status !== "active") {
    return reply(404, { error: "Arquivo não encontrado ou indisponível." }, origin);
  }
  const role = await memberRole(String(file.workspace_id), user.id);
  if (!editableRole(role)) {
    return reply(403, { error: "Seu papel não permite compartilhar arquivos." }, origin);
  }

  const tokenBytes = new Uint8Array(32);
  crypto.getRandomValues(tokenBytes);
  const token = toHex(tokenBytes);
  const expiresAt = new Date(Date.now() + hours * 3600000).toISOString();
  const inserted = await rest("/rest/v1/dc5_shares?select=id,expires_at", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      workspace_id: file.workspace_id,
      file_id: file.id,
      created_by: user.id,
      token_hash: await sha256Hex(token),
      recipient_email: recipientEmail,
      expires_at: expiresAt,
      max_downloads: maxDownloads,
      used_downloads: 0,
    }),
  });
  const share = Array.isArray(inserted) ? inserted[0] : null;
  if (!share?.id) throw new Error("O servidor não confirmou o compartilhamento.");
  await audit(
    String(file.workspace_id),
    user.id,
    "share.created",
    String(file.id),
    String(share.id),
  );
  return reply(201, {
    token,
    shareId: share.id,
    expiresAt: share.expires_at,
    recipientEmail,
  }, origin);
}

async function listShares(body: any, user: { id: string }, origin: string | null) {
  const workspaceId = String(body?.workspaceId || "").trim().toLowerCase();
  if (!validUuid(workspaceId)) {
    return reply(400, { error: "Organização inválida." }, origin);
  }
  const role = await memberRole(workspaceId, user.id);
  if (!editableRole(role)) {
    return reply(403, { error: "Seu papel não permite gerenciar compartilhamentos." }, origin);
  }
  const query = new URLSearchParams({
    workspace_id: "eq." + workspaceId,
    select:
      "id,file_id,recipient_email,expires_at,max_downloads,used_downloads,revoked_at,created_at",
    order: "created_at.desc",
    limit: "200",
  });
  if (role === "editor") query.set("created_by", "eq." + user.id);
  const rows = await rest("/rest/v1/dc5_shares?" + query.toString());
  return reply(200, { shares: Array.isArray(rows) ? rows : [] }, origin);
}

async function revokeShare(body: any, user: { id: string }, origin: string | null) {
  const id = String(body?.id || "").trim().toLowerCase();
  const workspaceId = String(body?.workspaceId || "").trim().toLowerCase();
  if (!validUuid(id) || !validUuid(workspaceId)) {
    return reply(400, { error: "Compartilhamento inválido." }, origin);
  }
  const role = await memberRole(workspaceId, user.id);
  if (!editableRole(role)) {
    return reply(403, { error: "Seu papel não permite revogar compartilhamentos." }, origin);
  }
  const query = new URLSearchParams({
    id: "eq." + id,
    workspace_id: "eq." + workspaceId,
    revoked_at: "is.null",
    select: "id,file_id",
  });
  if (role === "editor") query.set("created_by", "eq." + user.id);
  const updated = await rest("/rest/v1/dc5_shares?" + query.toString(), {
    method: "PATCH",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({ revoked_at: new Date().toISOString() }),
  });
  const share = Array.isArray(updated) ? updated[0] : null;
  if (!share?.id) {
    return reply(404, { error: "Compartilhamento não encontrado ou já revogado." }, origin);
  }
  await audit(workspaceId, user.id, "share.revoked", String(share.file_id), id);
  return reply(200, { revoked: true }, origin);
}

/* ---------- ações públicas com OTP ---------- */

function otpSecretKey(): string {
  return env("DC5_OTP_PEPPER") || config().secret;
}

async function requestOtp(body: any, origin: string | null) {
  const token = String(body?.token || "").trim().toLowerCase();
  const email = normalizeEmail(body?.email);
  if (!mailTransport()) {
    return reply(503, {
      error:
        "O envio do código por e-mail ainda não foi configurado no servidor. Avise quem compartilhou o documento.",
    }, origin);
  }
  const generic = () =>
    reply(200, {
      ok: true,
      message: GENERIC_OTP_MESSAGE,
      expiresInMinutes: 10,
      resendAfterSeconds: 60,
    }, origin);
  if (!validToken(token) || !validEmail(email)) return generic();

  const tokenHash = await sha256Hex(token);
  const code = generateCode();
  const hash = await codeHash(otpSecretKey(), tokenHash, email, code);
  const rows = await rpc("dc5_request_share_otp", {
    p_token_hash: tokenHash,
    p_email: email,
    p_code_hash: hash,
  });
  const result = Array.isArray(rows) ? rows[0] : null;
  if (result?.status !== "ok" || !result?.otp_id) return generic();

  try {
    const message = buildOtpEmail(code);
    await sendMail(email, message.subject, message.text);
  } catch (error) {
    console.error(
      "Falha ao enviar OTP de compartilhamento:",
      String((error as Error)?.message || error).slice(0, 180),
    );
    try {
      await rpc("dc5_invalidate_share_otp", { p_otp_id: result.otp_id });
    } catch { /* código expira em 10 minutos de qualquer forma */ }
  }
  return generic();
}

async function consumeShare(body: any, origin: string | null) {
  const token = String(body?.token || "").trim().toLowerCase();
  const email = normalizeEmail(body?.email);
  const code = String(body?.code || "").replace(/[\s-]/g, "");
  if (!validToken(token) || !validEmail(email) || !/^\d{6}$/.test(code)) {
    return reply(403, { error: INVALID_CODE_MESSAGE }, origin);
  }
  const tokenHash = await sha256Hex(token);
  const hash = await codeHash(otpSecretKey(), tokenHash, email, code);
  const rows = await rpc("dc5_consume_share", {
    p_hash: tokenHash,
    p_email: email,
    p_code_hash: hash,
  });
  const result = Array.isArray(rows) ? rows[0] : null;
  if (result?.status !== "ok" || !result?.storage_path) {
    return reply(403, { error: INVALID_CODE_MESSAGE }, origin);
  }

  const { base } = config();
  const path = String(result.storage_path).split("/").map(encodeURIComponent)
    .join("/");
  const object = await fetch(
    base + "/storage/v1/object/" + BUCKET + "/" + path,
    { headers: adminHeaders(), cache: "no-store" },
  );
  if (!object.ok || !object.body) {
    console.error("Objeto compartilhado indisponível no Storage:", object.status);
    return reply(502, {
      error:
        "O código foi aceito, mas o arquivo não pôde ser entregue agora. Avise quem compartilhou para gerar um novo link.",
    }, origin);
  }
  const headers = responseHeaders(origin);
  headers["Content-Type"] = object.headers.get("Content-Type") ||
    "application/octet-stream";
  headers["Content-Disposition"] = "attachment; filename*=UTF-8''" +
    encodeURIComponent(String(result.display_name || "arquivo-compartilhado"));
  const length = object.headers.get("Content-Length");
  if (length) headers["Content-Length"] = length;
  return new Response(object.body, { status: 200, headers });
}

/* ---------- handler ---------- */

export async function handler(req: Request): Promise<Response> {
  const origin = req.headers.get("Origin");
  if (origin && !allowedOrigins.includes(origin)) {
    return reply(403, { error: "Origem não autorizada." }, null);
  }
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: responseHeaders(origin) });
  }
  if (req.method !== "POST") {
    return reply(405, { error: "Método não permitido." }, origin);
  }
  const length = Number(req.headers.get("content-length") || 0);
  if (length > 8192) return reply(413, { error: "Requisição muito grande." }, origin);

  const { base, secret, publicKey } = config();
  if (!base || !secret || !publicKey) {
    return reply(503, { error: "Serviço de compartilhamento não configurado no servidor." }, origin);
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return reply(400, { error: "JSON inválido." }, origin);
  }

  try {
    const action = String(body?.action || "");
    if (action === "requestOtp") return await requestOtp(body, origin);
    if (action === "consume") return await consumeShare(body, origin);
    if (action === "create" || action === "list" || action === "revoke") {
      const user = await actor(req);
      if (action === "create") return await createShare(body, user, origin);
      if (action === "list") return await listShares(body, user, origin);
      return await revokeShare(body, user, origin);
    }
    return reply(400, { error: "Ação não reconhecida." }, origin);
  } catch (error) {
    const message = String((error as Error)?.message || "");
    if (/Sessão ausente|Sessão inválida/.test(message)) {
      return reply(401, { error: "Entre novamente para gerenciar compartilhamentos." }, origin);
    }
    console.error("Dataservice share failed:", message.slice(0, 180));
    return reply(500, { error: "Não foi possível concluir a operação. Consulte os logs do servidor." }, origin);
  }
}

if (deno?.serve) {
  deno.serve(handler);
}
