import type { Provedor } from '../types.ts';
import { aocp } from './aocp.ts';

/**
 * Provedores disponíveis. Para monitorar outra banca (Cebraspe, FGV, Vunesp...),
 * crie src/providers/<banca>.ts exportando uma função Provedor e registre aqui.
 */
export const provedores: Record<string, Provedor> = {
  aocp,
};
