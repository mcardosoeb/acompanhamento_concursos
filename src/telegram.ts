const env = process.env;
const config = {
  telegramToken: (env.TELEGRAM_BOT_TOKEN || '').trim(),
  telegramChatId: (env.TELEGRAM_CHAT_ID || '').trim(),
  telegramApi: env.TELEGRAM_API_BASE || 'https://api.telegram.org',
};

export const telegramConfigured = () => Boolean(config.telegramToken && config.telegramChatId);

/** O chat ID é um número (ex.: 123456789; grupos são negativos) — nunca o @usuario do bot. */
export const chatIdLooksValid = () => /^-?\d{5,20}$/.test(config.telegramChatId.trim());

export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** Último erro devolvido pelo Telegram (para mostrar uma mensagem útil). */
export let lastTelegramError = '';

/** Explica em português o motivo mais provável de uma falha de envio. */
export function telegramHint(): string {
  if (!config.telegramToken || !config.telegramChatId) return 'Defina TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID nas variáveis de ambiente.';
  if (!chatIdLooksValid())
    return `TELEGRAM_CHAT_ID deve ser o SEU número de usuário do Telegram (ex.: 123456789), não o nome do bot ("${config.telegramChatId}"). Envie qualquer mensagem ao @userinfobot para descobrir o seu.`;
  const e = lastTelegramError.toLowerCase();
  if (e.includes('unauthorized'))
    return 'TELEGRAM_BOT_TOKEN inválido. Copie o token novamente do @BotFather.';
  if (e.includes('chat not found'))
    return 'Chat não encontrado: confira o TELEGRAM_CHAT_ID e envie /start para o seu bot no Telegram.';
  if (e.includes('blocked') || e.includes("can't initiate") || e.includes('forbidden'))
    return 'O bot não pode falar com você ainda: abra o seu bot no Telegram e envie /start.';
  return `Não consegui enviar pelo Telegram${lastTelegramError ? ` (${lastTelegramError})` : ''}. Verifique TELEGRAM_BOT_TOKEN e TELEGRAM_CHAT_ID.`;
}

/** Envia uma mensagem (HTML) para o seu chat. Retorna true se o Telegram aceitou. */
export async function sendTelegram(html: string): Promise<boolean> {
  if (!telegramConfigured()) {
    console.warn('[telegram] não configurado — mensagem não enviada:\n' + html);
    return false;
  }
  try {
    const res = await fetch(`${config.telegramApi}/bot${config.telegramToken}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: config.telegramChatId.trim(), text: html, parse_mode: 'HTML', disable_web_page_preview: true }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({} as { description?: string }));
      lastTelegramError = body.description || `HTTP ${res.status}`;
      console.error('[telegram] erro', res.status, lastTelegramError, '→', telegramHint());
    } else {
      lastTelegramError = '';
    }
    return res.ok;
  } catch (e) {
    lastTelegramError = e instanceof Error ? e.message : String(e);
    console.error('[telegram] falha', e);
    return false;
  }
}

/**
 * Ajuda a configurar: lista nos logs quem mandou mensagem ao bot recentemente,
 * com o chat ID de cada um. Só registra no log (visível apenas para você no Railway);
 * nunca adota um chat automaticamente.
 */
export async function logChatIdHelp() {
  if (!config.telegramToken || chatIdLooksValid()) return;
  try {
    const res = await fetch(`${config.telegramApi}/bot${config.telegramToken}/getUpdates`, { signal: AbortSignal.timeout(10000) });
    const body = (await res.json()) as { ok: boolean; description?: string; result?: { message?: { chat: { id: number; first_name?: string; username?: string } } }[] };
    if (!body.ok) return console.warn('[telegram] token inválido?', body.description);
    const chats = new Map<number, string>();
    for (const u of body.result ?? []) {
      const c = u.message?.chat;
      if (c) chats.set(c.id, [c.first_name, c.username && `@${c.username}`].filter(Boolean).join(' '));
    }
    if (!chats.size) {
      console.warn('[telegram] TELEGRAM_CHAT_ID inválido. Envie /start para o seu bot no Telegram e reinicie o serviço para ver o seu chat ID aqui.');
    } else {
      for (const [id, name] of chats) console.warn(`[telegram] Pessoa que falou com o bot: ${name} → use TELEGRAM_CHAT_ID=${id}`);
    }
  } catch (e) {
    console.warn('[telegram] não consegui consultar getUpdates', e);
  }
}
