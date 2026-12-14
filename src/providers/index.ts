import type { Provedor } from '../types.ts';
import { aocp } from './aocp.ts';
import { jcconcursos } from './jcconcursos.ts';

/**
 * Provedores disponíveis. Para outra fonte, crie src/providers/<fonte>.ts
 * exportando uma função Provedor e registre aqui.
 *
 * Atenção: o "aocp" (site do Instituto AOCP) recusa acessos automáticos (HTTP 403),
 * por isso o concurso da PMSC é acompanhado pelo "jcconcursos".
 */
export const provedores: Record<string, Provedor> = {
  aocp,
  jcconcursos,
};
