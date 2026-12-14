import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aocpApiUrl, parseAocp } from '../src/providers/aocp.ts';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/aocp-proseleta-3.json', import.meta.url), 'utf8'));

test('converte a URL da página na URL da API', () => {
  assert.equal(aocpApiUrl('https://www.institutoaocp.org.br/concursos/proseleta-3'), 'https://www.institutoaocp.org.br/api/concursos/proseleta/3');
  assert.equal(aocpApiUrl('https://www.institutoaocp.org.br/concursos/pref-sao-jose-12/'), 'https://www.institutoaocp.org.br/api/concursos/pref-sao-jose/12');
  assert.throws(() => aocpApiUrl('https://www.institutoaocp.org.br/concursos'));
});

test('lê as publicações da resposta da API', () => {
  const pubs = parseAocp(fixture);
  assert.equal(pubs.length, 3);
  assert.equal(pubs[0].data, '11/12/2026');
  assert.match(pubs[0].titulo, /^📄 11\/12\/2026 - Edital De Cumprimento De Liminar/);
  assert.equal(pubs[0].chave, pubs[0].url);
  assert.match(pubs[0].url, /\.pdf$/);
});

test('falha com mensagem clara se o formato mudar', () => {
  assert.throws(() => parseAocp([{ nome: 'x' }]), /publicacoes/);
});
