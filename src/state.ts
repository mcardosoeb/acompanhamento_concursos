import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export interface EstadoConcurso {
  /** Chaves das publicações já vistas/enviadas. */
  vistas: string[];
  iniciadoEm: string;
  ultimaVerificacao?: string;
}
export type Estado = Record<string, EstadoConcurso>;

export const STATE_FILE = process.env.STATE_FILE || 'data/state.json';

export function carregarEstado(arquivo = STATE_FILE): Estado {
  if (!existsSync(arquivo)) return {};
  return JSON.parse(readFileSync(arquivo, 'utf8')) as Estado;
}

export function salvarEstado(estado: Estado, arquivo = STATE_FILE) {
  mkdirSync(dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, JSON.stringify(estado, null, 2) + '\n');
}
