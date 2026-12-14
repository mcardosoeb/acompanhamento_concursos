/** Um concurso a ser monitorado (definido em concursos.json). */
export interface Concurso {
  /** Identificador único e estável (usado para guardar o estado). */
  id: string;
  /** Nome amigável que aparece nas mensagens do Telegram. */
  nome: string;
  /** Qual provedor sabe ler o site (ex.: "aocp"). */
  tipo: string;
  /** Página pública do concurso. */
  url: string;
  /** false para pausar o monitoramento sem apagar a configuração. */
  ativo?: boolean;
}

/** Uma publicação (edital, retificação, resultado...). */
export interface Publicacao {
  /** Chave única dentro do concurso (normalmente a URL do arquivo). */
  chave: string;
  titulo: string;
  url: string;
  /** Data no formato dd/mm/aaaa, quando o título a informa. */
  data?: string;
}

/** Um provedor sabe buscar as publicações de um tipo de site. */
export type Provedor = (concurso: Concurso) => Promise<Publicacao[]>;
