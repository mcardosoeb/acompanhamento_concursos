import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseJcConcursos, textoLimpo } from '../src/providers/jcconcursos.ts';

const URL_PAGINA = 'https://jcconcursos.com.br/concurso/concurso-pm-sc-80734';
const html = readFileSync(new URL('./fixtures/jc-pm-sc.html', import.meta.url), 'utf8');

test('lê editais, notícias e agenda da página do JC Concursos', () => {
  const pubs = parseJcConcursos(html, URL_PAGINA);
  const anexos = pubs.filter((p) => p.chave.startsWith('anexo:'));
  const noticias = pubs.filter((p) => p.chave.startsWith('noticia:'));
  const agenda = pubs.filter((p) => p.chave.startsWith('agenda:'));
  assert.equal(anexos.length, 2);
  assert.equal(noticias.length, 4, 'não pega links de ofertas fora do bloco de notícias');
  assert.equal(agenda.length, 4);

  const retif = anexos.find((p) => /retifica/i.test(p.url))!;
  assert.equal(retif.url, 'https://jcconcursos.com.br/media/uploads/anexos/concurso-pm-sc-edital-2-2026-retificacao-1.pdf');
  assert.equal(retif.titulo, '📄 Retificação: Edital nº 02/2026 (retificação I) (26/10/2026)');
  assert.equal(retif.data, '26/10/2026');

  assert.ok(noticias.some((p) => p.titulo === '📰 Notícia: Concurso da PM SC: últimas horas de inscrição para 500 vagas de soldado'));
  assert.ok(agenda.some((p) => p.titulo === '📅 Agenda: Prova — 13/12/2026'));
});

test('ordena do mais recente para o mais antigo, com a agenda no fim', () => {
  const pubs = parseJcConcursos(html, URL_PAGINA);
  assert.equal(pubs[0].data, '16/11/2026');
  assert.ok(pubs.at(-1)!.chave.startsWith('agenda:'));
});

test('data da agenda alterada vira uma nova chave', () => {
  const a = parseJcConcursos(html, URL_PAGINA);
  const b = parseJcConcursos(html.replace('13/12/2026', '20/12/2026'), URL_PAGINA);
  const novas = b.filter((p) => !a.some((x) => x.chave === p.chave));
  assert.deepEqual(novas.map((p) => p.titulo), ['📅 Agenda: Prova — 20/12/2026']);
});

test('decodifica entidades HTML', () => {
  assert.equal(textoLimpo('Publicado &agrave;s 08h34 &amp; n&ordm; 2'), 'Publicado às 08h34 & nº 2');
});

test('erro claro se a página mudar', () => {
  assert.throws(() => parseJcConcursos('<html></html>', URL_PAGINA), /JC Concursos/);
});
