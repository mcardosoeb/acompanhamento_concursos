import type { Concurso, Publicacao } from '../types.ts';

/**
 * Instituto AOCP (institutoaocp.org.br).
 *
 * A página do concurso (ex.: /concursos/proseleta-3) é montada no navegador a partir
 * da API JSON /api/concursos/<slug>/<id>, que devolve o campo "publicacoes".
 * Lemos direto da API: é mais rápido e não quebra se o visual da página mudar.
 */
export function aocpApiUrl(pageUrl: string): string {
  const u = new URL(pageUrl);
  const m = u.pathname.match(/\/concursos\/([a-z0-9-]+?)-(\d+)\/?$/i);
  if (!m) throw new Error(`URL do AOCP não reconhecida: ${pageUrl} (esperado .../concursos/<nome>-<número>)`);
  return `${u.origin}/api/concursos/${m[1]}/${m[2]}`;
}

interface AocpResposta {
  nome?: string;
  publicacoes?: { id: number; nome: string; url: string }[];
}

export function parseAocp(json: unknown): Publicacao[] {
  const item = (Array.isArray(json) ? json[0] : json) as AocpResposta | undefined;
  if (!item || !Array.isArray(item.publicacoes)) {
    throw new Error('Resposta da API do AOCP sem o campo "publicacoes" (o site pode ter mudado).');
  }
  return item.publicacoes
    .filter((p) => p && p.nome && p.url)
    .map((p) => {
      const titulo = String(p.nome).replace(/\s+/g, ' ').trim();
      const data = titulo.match(/^(\d{2}\/\d{2}\/\d{4})/)?.[1];
      return { chave: String(p.url).trim(), titulo: `📄 ${titulo}`, url: String(p.url).trim(), data };
    });
}

export async function aocp(concurso: Concurso): Promise<Publicacao[]> {
  const res = await fetch(aocpApiUrl(concurso.url), {
    headers: {
      accept: 'application/json',
      'user-agent': 'Mozilla/5.0 (compatible; acompanhamento-concursos/1.0)',
      referer: concurso.url,
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`AOCP respondeu HTTP ${res.status} para ${concurso.url}`);
  return parseAocp(await res.json());
}
