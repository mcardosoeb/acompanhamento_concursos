# Acompanhamento de concursos

Verifica automaticamente as publicações (editais, retificações, resultados) dos concursos
listados em `concursos.json` e envia cada novidade para um bot do Telegram.

Hoje monitora:

| Concurso | Página |
| --- | --- |
| PMSC - Soldado (CFP) - Concurso 002/CCP/2026 | https://jcconcursos.com.br/concurso/concurso-pm-sc-80734 |

## Onde roda

No **seu computador Windows**, pelo Agendador de Tarefas: a cada 1 hora e logo depois que
você entra no Windows. Se o PC estava desligado, a verificação roda sozinha quando ele
voltar; não é preciso fazer nada.

> **Fonte das informações:** o site da banca (Instituto AOCP) recusa qualquer acesso
> automático (HTTP 403), então o monitor lê a página do concurso no **JC Concursos**, que é
> HTML comum e permite leitura automática (robots.txt). Ela traz os editais e retificações,
> as notícias do concurso e a agenda (inscrição, prova, gabarito). Publicações menores da
> banca (ex.: editais de liminar, deferimentos) podem não aparecer lá; confira o site da
> banca de vez em quando.

## Instalação (uma vez só)

1. Instale o **Node.js LTS** em https://nodejs.org (versão 22.9 ou mais nova).
2. Baixe o projeto: no GitHub, **Code → Download ZIP**, e extraia numa pasta fixa,
   por exemplo `C:\Concursos\acompanhamento_concursos`. (Ou use `git clone`.)
3. Abra essa pasta no Explorador, clique na barra de endereço, digite `powershell` e Enter.
4. Rode `npm ci` para instalar as dependências.
5. Copie `.env.example` para `.env` e preencha (abra com o Bloco de Notas):
   ```
   TELEGRAM_BOT_TOKEN=token que o @BotFather mandou
   TELEGRAM_CHAT_ID=seu número do @userinfobot
   ```
6. Teste:
   - `npm run list` mostra os editais, notícias e agenda do concurso;
   - `npm run test-telegram` manda uma mensagem de teste para o bot.
7. Ative o agendamento: `npm run agendar`.

Na primeira verificação o bot manda "👀 Monitoramento iniciado" e a novidade mais
recente. Depois, só as novidades.

## Dia a dia

- Histórico das verificações: `logs\verificar.log`.
- Verificar agora, na mão: `npm run check`.
- Parar o monitoramento: `npm run desagendar`.
- A tarefa aparece no **Agendador de Tarefas** do Windows como "Acompanhamento de Concursos".
- Não mova a pasta depois de agendar. Se mover, rode `npm run agendar` de novo.

## Como funciona

1. Para cada concurso ativo em `concursos.json`, o provedor da fonte busca a lista de
   publicações (no JC Concursos: "Edital e Anexos", "Notícias do concurso" e "Agenda";
   uma data da agenda nova ou alterada também gera aviso).
2. As publicações ainda não vistas são enviadas ao Telegram, da mais antiga para a mais nova.
3. As já enviadas ficam em `data/state.json` (só no seu computador). Se o Telegram falhar,
   a publicação é reenviada na próxima verificação.

O envio ao Telegram segue a skill `telegram-bot` do projeto Finanças Cardoso
(`src/telegram.ts` é o template dela).

## Adicionar outro concurso

Inclua um item em `concursos.json`:

```json
{ "id": "identificador-unico", "nome": "Nome que aparece no Telegram", "tipo": "jcconcursos", "url": "https://jcconcursos.com.br/concurso/<pagina-do-concurso>" }
```

Ache a página do concurso pesquisando no jcconcursos.com.br. Para outra fonte, crie `src/providers/<banca>.ts` com uma função que devolve a lista de
publicações e registre em `src/providers/index.ts`.

## Desenvolvimento

```bash
npm run typecheck
npm test
```
