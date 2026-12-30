# Painel Renda Digital

Painel local para aplicar e acompanhar as 5 melhores ideias de renda digital: passo a passo, métricas, situação de cada ideia e registro de lucro.
As ideias vêm do vault Obsidian (`Empreendedorismo/Renda Digital`, pastas "Pode Gerar Lucro").

## Rodar
Duplo clique em `iniciar.bat`, ou no Git Bash:

    ./iniciar.sh          # http://localhost:3200

ou, direto:

    node server.js

Requer Node 18+. Sem dependências, não precisa de `npm install`. A porta 3200 não conflita com os outros painéis (3000, 3001, 3100). Para mudar: `PORT=3300 ./iniciar.sh`.

## As 5 ideias (escaláveis, sem prestar serviço)
1. Kits e templates de código prontos
2. Produto digital de nicho com pré-venda
3. Curso ou comunidade para devs
4. Micro-SaaS: ferramenta própria por assinatura
5. Canal de conteúdo com afiliados (teste de 90 dias)

## Onde ficam os dados
| Caminho | O que guarda |
|---|---|
| `data/painel.json` | Seu progresso: passos marcados, situação, métricas, anotações e todos os lançamentos de lucro. |
| `data/painel-AAAA-MM-DD.bak.json` | Cópia de segurança, uma por dia (a primeira gravação do dia). |

Faça backup copiando a pasta `data/`. Para zerar o painel, apague `data/painel.json`.

## Editar as ideias e os passos
Os textos (ideias, passos, fila, descartadas) ficam no começo do `<script>` em `public/index.html`, nas constantes `IDEIAS`, `FILA` e `LIXO`.
Pode editar o texto dos passos à vontade, mas **não reordene nem remova passos de uma ideia que já tem progresso**: os passos marcados são guardados pela posição. Para acrescentar, coloque o novo passo no fim da ideia.

## API (usada pela página)
| Método | Rota | O que faz |
|---|---|---|
| GET | `/api/estado` | Devolve ideias e lucros |
| PUT | `/api/ideias/:id` | Grava o estado de uma ideia (`kits`, `produto`, `curso`, `saas`, `canal`) |
| POST | `/api/lucros` | Cria um lançamento `{ideaId, date, amount, note}` |
| DELETE | `/api/lucros/:id` | Exclui um lançamento |

O servidor escuta só em `127.0.0.1`: não fica acessível para outros aparelhos da rede.
