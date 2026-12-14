import type { Concurso, Publicacao } from '../types.ts';

/**
 * JC Concursos (jcconcursos.com.br) — página de um concurso, ex.:
 * https://jcconcursos.com.br/concurso/concurso-pm-sc-80734
 *
 * A página é HTML comum (sem JavaScript) e o robots.txt do site permite leitura
 * automática. Lemos três blocos:
 *  - "Edital e Anexos": editais, retificações e outros PDFs;
 *  - "Notícias do concurso": reportagens sobre o concurso;
 *  - "Agenda": datas (inscrição, prova, gabarito...). Data nova ou alterada vira aviso.
 */

const ENTIDADES: Record<string, string> = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  aacute: 'á', agrave: 'à', acirc: 'â', atilde: 'ã', eacute: 'é', ecirc: 'ê', iacute: 'í',
  oacute: 'ó', ocirc: 'ô', otilde: 'õ', uacute: 'ú', ccedil: 'ç', ordm: 'º', ordf: 'ª', ndash: '–', mdash: '—',
};

export function textoLimpo(html: string): string {
  return html
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCodePoint(parseInt(n, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTIDADES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, ' ')
    .trim();
}

/** Trecho do HTML entre o marcador `inicio` e o primeiro `fim` depois dele. */
function bloco(html: string, inicio: RegExp, fim: RegExp): string {
  const i = html.search(inicio);
  if (i < 0) return '';
  const resto = html.slice(i);
  const j = resto.slice(1).search(fim);
  return j < 0 ? resto : resto.slice(0, j + 1);
}

/** dd/mm/aaaa → número aaaammdd (para ordenar). */
const ordem = (d?: string) => (d ? Number(d.split('/').reverse().join('')) : 0);

export function parseJcConcursos(html: string, pageUrl: string): Publicacao[] {
  const abs = (href: string) => new URL(href, pageUrl).toString();
  const datadas: Publicacao[] = [];

  // Edital e Anexos
  const anexos = bloco(html, /id="anexos_content"/, /id="bloco_provas"|id="noticias_concursos"/);
  for (const linha of anexos.split(/<div class="row pt-2">/).slice(1)) {
    const href = linha.match(/<a href="([^"]+)"[^>]*\bdownload\b/)?.[1] ?? linha.match(/<a href="(\/media\/[^"]+)"/)?.[1];
    const desc = linha.match(/<div class="col[^"]*">([\s\S]*?)<\/div>/)?.[1];
    if (!href || !desc) continue;
    const texto = textoLimpo(desc); // "Retificação (26/10/2026) Edital nº 02/2026 (retificação I)"
    const data = texto.match(/\((\d{2}\/\d{2}\/\d{4})\)/)?.[1];
    const titulo = '📄 ' + texto.replace(/\s*\((\d{2}\/\d{2}\/\d{4})\)\s*/, ' — ').replace(/^(.+?) — (.+)$/, `$1: $2`) + (data ? ` (${data})` : '');
    const url = abs(href);
    datadas.push({ chave: `anexo:${url}`, titulo, url, data });
  }

  // Notícias do concurso
  const noticias = bloco(html, /id="noticias_concursos"/, /<!-- Paginator|class="container-fluid"|<footer/);
  for (const m of noticias.matchAll(/<a href="(\/noticia\/[^"]+)"[^>]*>\s*<h4>([\s\S]*?)<\/h4>[\s\S]*?Publicado em (\d{2}\/\d{2}\/\d{4})/g)) {
    const url = abs(m[1]);
    datadas.push({ chave: `noticia:${url}`, titulo: `📰 Notícia: ${textoLimpo(m[2])}`, url, data: m[3] });
  }

  // Mais recente primeiro (mesmo formato dos outros provedores).
  datadas.sort((a, b) => ordem(b.data) - ordem(a.data));

  // Agenda: a chave inclui a data, então uma data alterada aparece como novidade.
  const agenda: Publicacao[] = [];
  const tabela = bloco(html, /id="agenda"/, /<\/table>/);
  for (const m of tabela.matchAll(/<tr>\s*<td>([\s\S]*?)<\/td>\s*<td[^>]*>([\s\S]*?)<\/td>\s*<\/tr>/g)) {
    const evento = textoLimpo(m[1]);
    const quando = textoLimpo(m[2]);
    if (!evento || !quando) continue;
    agenda.push({ chave: `agenda:${evento}:${quando}`, titulo: `📅 Agenda: ${evento} — ${quando}`, url: `${pageUrl.split('#')[0]}#agenda` });
  }

  const todas = [...datadas, ...agenda];
  if (!todas.length) throw new Error('Não encontrei editais, notícias nem agenda na página do JC Concursos (o site pode ter mudado).');
  return todas;
}

export async function jcconcursos(concurso: Concurso): Promise<Publicacao[]> {
  const res = await fetch(concurso.url, {
    headers: {
      accept: 'text/html',
      'user-agent': 'Mozilla/5.0 (compatible; acompanhamento-concursos/1.0; uso pessoal)',
    },
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) throw new Error(`JC Concursos respondeu HTTP ${res.status} para ${concurso.url}`);
  return parseJcConcursos(await res.text(), concurso.url);
}
