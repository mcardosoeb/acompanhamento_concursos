import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verificarConcurso } from '../src/check.ts';
import type { Concurso, Publicacao } from '../src/types.ts';
import type { Estado } from '../src/state.ts';

const c: Concurso = { id: 'x', nome: 'Concurso <X> & Cia', tipo: 'fake', url: 'https://ex.com/c?a=1&b=2' };
const pub = (n: number): Publicacao => ({ chave: `u${n}`, titulo: `0${n}/12/2026 - Edital ${n}`, url: `https://ex.com/${n}.pdf` });

function cenario(lista: () => Publicacao[], falharEnvio = () => false) {
  const enviadas: string[] = [];
  const deps = {
    provedores: { fake: async () => lista() },
    enviar: async (html: string) => (falharEnvio() ? false : (enviadas.push(html), true)),
  };
  return { enviadas, deps };
}

test('1ª verificação: avisa o início e envia só a mais recente', async () => {
  const estado: Estado = {};
  const { enviadas, deps } = cenario(() => [pub(3), pub(2), pub(1)]);
  const r = await verificarConcurso(c, estado, deps);
  assert.equal(enviadas.length, 2);
  assert.match(enviadas[0], /Monitoramento iniciado/);
  assert.match(enviadas[0], /Concurso &lt;X&gt; &amp; Cia/);
  assert.match(enviadas[1], /Edital 3/);
  assert.deepEqual(estado.x.vistas.sort(), ['u1', 'u2', 'u3']);
  assert.equal(r.enviadas, 1);
});

test('envia apenas o que é novo, em ordem cronológica', async () => {
  const estado: Estado = { x: { vistas: ['u1', 'u2'], iniciadoEm: '' } };
  const { enviadas, deps } = cenario(() => [pub(4), pub(3), pub(2), pub(1)]);
  await verificarConcurso(c, estado, deps);
  assert.equal(enviadas.length, 2);
  assert.match(enviadas[0], /Edital 3/);
  assert.match(enviadas[1], /Edital 4/);
  assert.match(enviadas[0], /href="https:\/\/ex.com\/3.pdf"/);

  enviadas.length = 0;
  await verificarConcurso(c, estado, deps);
  assert.equal(enviadas.length, 0, 'não repete');
});

test('se o Telegram falhar, a publicação é tentada de novo depois', async () => {
  const estado: Estado = { x: { vistas: ['u1'], iniciadoEm: '' } };
  let falhar = true;
  const { enviadas, deps } = cenario(() => [pub(2), pub(1)], () => falhar);
  const r = await verificarConcurso(c, estado, deps);
  assert.ok(r.erro);
  assert.deepEqual(estado.x.vistas, ['u1']);
  falhar = false;
  await verificarConcurso(c, estado, deps);
  assert.equal(enviadas.length, 1);
  assert.deepEqual(estado.x.vistas, ['u1', 'u2']);
});

test('erro no site não altera o estado', async () => {
  const estado: Estado = { x: { vistas: ['u1'], iniciadoEm: '' } };
  const deps = { provedores: { fake: async () => { throw new Error('HTTP 503'); } }, enviar: async () => true };
  const r = await verificarConcurso(c, estado, deps);
  assert.equal(r.erro, 'HTTP 503');
  assert.deepEqual(estado.x.vistas, ['u1']);
});
