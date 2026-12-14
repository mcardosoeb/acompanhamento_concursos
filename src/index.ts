import { readFileSync } from 'node:fs';
import { provedores } from './providers/index.ts';
import { carregarEstado, salvarEstado } from './state.ts';
import { verificarConcurso } from './check.ts';
import { esc, logChatIdHelp, sendTelegram, telegramConfigured, telegramHint } from './telegram.ts';
import type { Concurso } from './types.ts';

const CONFIG = process.env.CONCURSOS_FILE || 'concursos.json';
const carregarConcursos = () =>
  (JSON.parse(readFileSync(CONFIG, 'utf8')) as Concurso[]).filter((c) => c.ativo !== false);

async function check() {
  if (!telegramConfigured()) {
    console.error(telegramHint());
    process.exit(1);
  }
  console.log(`--- ${new Date().toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo' })}`);
  await logChatIdHelp();
  const estado = carregarEstado();
  let falhas = 0;
  for (const c of carregarConcursos()) {
    const r = await verificarConcurso(c, estado, { provedores, enviar: sendTelegram });
    salvarEstado(estado); // salva a cada concurso para não perder o que já foi enviado
    if (r.erro) {
      falhas++;
      console.error(`✗ ${c.id}: ${r.erro}${r.erro.includes('Telegram') ? ' → ' + telegramHint() : ''}`);
    } else {
      console.log(`✓ ${c.id}: ${r.novas} nova(s), ${r.enviadas} enviada(s)`);
    }
  }
  if (falhas) process.exit(1);
}

async function list() {
  for (const c of carregarConcursos()) {
    const pubs = await provedores[c.tipo](c);
    console.log(`\n${c.nome} (${pubs.length} publicações)`);
    for (const p of pubs) console.log(`  - ${p.titulo}\n    ${p.url}`);
  }
}

async function testTelegram() {
  const ok = await sendTelegram(`✅ <b>Teste</b> do bot de acompanhamento de concursos.\nConcursos monitorados: ${carregarConcursos().map((c) => esc(c.nome)).join(', ')}`);
  console.log(ok ? 'Mensagem de teste enviada.' : telegramHint());
  if (!ok) process.exit(1);
}

const cmd = process.argv[2] ?? 'check';
const acoes: Record<string, () => Promise<void>> = { check, list, 'test-telegram': testTelegram };
if (!acoes[cmd]) {
  console.error(`Comando desconhecido: ${cmd}. Use: ${Object.keys(acoes).join(', ')}`);
  process.exit(1);
}
await acoes[cmd]();
