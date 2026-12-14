import type { Concurso, Provedor, Publicacao } from './types.ts';
import type { Estado } from './state.ts';
import { esc } from './telegram.ts';

export interface Dependencias {
  provedores: Record<string, Provedor>;
  enviar: (html: string) => Promise<boolean>;
  agora?: () => Date;
  /** Na 1ª verificação de um concurso, quantas publicações recentes enviar (padrão 1). */
  enviarNaPrimeira?: number;
}

export interface Resultado {
  concurso: string;
  novas: number;
  enviadas: number;
  erro?: string;
}

export function formatarPublicacao(c: Concurso, p: Publicacao): string {
  return [
    `🆕 <b>Nova publicação — ${esc(c.nome)}</b>`,
    '',
    `📄 <a href="${esc(p.url).replace(/"/g, '&quot;')}">${esc(p.titulo)}</a>`,
    '',
    `🔗 <a href="${esc(c.url).replace(/"/g, '&quot;')}">Página do concurso</a>`,
  ].join('\n');
}

export function formatarInicio(c: Concurso, total: number): string {
  return [
    `👀 <b>Monitoramento iniciado — ${esc(c.nome)}</b>`,
    `Encontrei ${total} publicação(ões) já existentes. A partir de agora aviso aqui cada novidade.`,
    `🔗 <a href="${esc(c.url).replace(/"/g, '&quot;')}">Página do concurso</a>`,
  ].join('\n');
}

/**
 * Verifica um concurso: busca as publicações, compara com o estado e envia as novas.
 * Uma publicação só é marcada como vista depois que o Telegram aceitou a mensagem,
 * então uma falha de envio é repetida na próxima execução.
 */
export async function verificarConcurso(c: Concurso, estado: Estado, deps: Dependencias): Promise<Resultado> {
  const provedor = deps.provedores[c.tipo];
  if (!provedor) return { concurso: c.id, novas: 0, enviadas: 0, erro: `Tipo desconhecido: "${c.tipo}"` };

  let pubs: Publicacao[];
  try {
    pubs = await provedor(c);
  } catch (e) {
    return { concurso: c.id, novas: 0, enviadas: 0, erro: e instanceof Error ? e.message : String(e) };
  }

  const agora = (deps.agora ?? (() => new Date()))().toISOString();
  const primeira = !estado[c.id];
  const st = (estado[c.id] ??= { vistas: [], iniciadoEm: agora });
  st.ultimaVerificacao = agora;
  const vistas = new Set(st.vistas);
  // O site lista da mais nova para a mais antiga; enviamos em ordem cronológica.
  const novas = pubs.filter((p) => !vistas.has(p.chave)).reverse();

  let enviadas = 0;
  if (primeira) {
    // Não inunda o chat com o histórico: avisa o início e manda só as mais recentes.
    const n = Math.max(0, deps.enviarNaPrimeira ?? 1);
    const recentes = n ? novas.slice(-n) : [];
    const antigas = n ? novas.slice(0, -n) : novas;
    if (!(await deps.enviar(formatarInicio(c, pubs.length)))) {
      delete estado[c.id];
      return { concurso: c.id, novas: novas.length, enviadas: 0, erro: 'Falha ao enviar para o Telegram' };
    }
    for (const p of antigas) st.vistas.push(p.chave);
    for (const p of recentes) {
      if (!(await deps.enviar(formatarPublicacao(c, p)))) break;
      st.vistas.push(p.chave);
      enviadas++;
    }
    return { concurso: c.id, novas: novas.length, enviadas };
  }

  for (const p of novas) {
    if (!(await deps.enviar(formatarPublicacao(c, p)))) {
      return { concurso: c.id, novas: novas.length, enviadas, erro: 'Falha ao enviar para o Telegram' };
    }
    st.vistas.push(p.chave);
    enviadas++;
  }
  return { concurso: c.id, novas: novas.length, enviadas };
}
