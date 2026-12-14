# Acompanhamento de concursos

Verifica automaticamente as publicações (editais, retificações, resultados) dos concursos
listados em `concursos.json` e envia cada novidade para um bot do Telegram.

Hoje monitora:

| Concurso | Página |
| --- | --- |
| PMSC - Soldado (CFP) - Concurso 002/CCP/2026 | https://www.institutoaocp.org.br/concursos/proseleta-3 |

## Como funciona

1. O GitHub Actions roda `npm run check` a cada 30 minutos (`.github/workflows/verificar.yml`).
2. Para cada concurso ativo, o provedor da banca busca a lista de publicações.
   No Instituto AOCP a página é montada a partir da API `/api/concursos/<nome>/<número>`,
   então lemos direto dela (mais estável que raspar o HTML).
3. As publicações ainda não vistas são enviadas ao Telegram, da mais antiga para a mais nova.
4. As já enviadas ficam registradas em `data/state.json`, que o workflow salva no repositório.
   Se o Telegram falhar, a publicação não é marcada e é reenviada na próxima execução.

Na primeira verificação de um concurso, o bot manda uma mensagem "Monitoramento iniciado"
e só a publicação mais recente, para não inundar o chat com o histórico.

## Configuração do Telegram

Segue a skill `telegram-bot` do projeto Finanças Cardoso (`src/telegram.ts` é o template dela).

1. No Telegram, fale com **@BotFather** → `/newbot` e copie o **token**.
2. Abra o seu bot e envie **/start**.
3. Descubra o seu **chat ID** (um número) mandando uma mensagem ao **@userinfobot**.
4. No GitHub: **Settings → Secrets and variables → Actions → New repository secret**:
   - `TELEGRAM_BOT_TOKEN`
   - `TELEGRAM_CHAT_ID`
5. Em **Actions → Verificar publicações → Run workflow**, escolha `test-telegram` para
   conferir, e depois `check` para a primeira verificação.

## Adicionar outro concurso

Inclua um item em `concursos.json`:

```json
{ "id": "identificador-unico", "nome": "Nome que aparece no Telegram", "tipo": "aocp", "url": "https://www.institutoaocp.org.br/concursos/<nome>-<numero>" }
```

Para outra banca, crie `src/providers/<banca>.ts` com uma função que devolve a lista de
publicações e registre em `src/providers/index.ts`.

## Rodar localmente

```bash
npm install
cp .env.example .env   # preencha token e chat ID
npx tsx --env-file=.env src/index.ts list           # mostra as publicações
npx tsx --env-file=.env src/index.ts test-telegram  # mensagem de teste
npx tsx --env-file=.env src/index.ts check          # verifica e envia
npm test
```
