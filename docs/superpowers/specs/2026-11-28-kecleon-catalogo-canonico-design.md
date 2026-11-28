# Catalogo canonico da Buy do Kecleon - Design

Status: aprovada pelo dono em 2026-11-28 (o dono pediu para seguir e implementar sem novas perguntas)

## Intencao

A aba Buy do prototipo mostra hoje cinco itens fixos, escolhidos para a rodada anterior. O dono pediu que ela passe a seguir o catalogo do PMDO: uma selecao sorteada, com os mesmos grupos, precos e quantidades do jogo original. A mudanca e sobre fidelidade ao catálogo da loja, nao sobre a aba Sell.

## Fonte canonica

- `Data/Script/origin/common_shop.lua:6-91`: tabelas `COMMON.ESSENTIALS`, `COMMON.UTILITIES`, `COMMON.AMMO`, `COMMON.ORBS` e `COMMON.SPECIAL`, com `Index`, `Amount` e `Price` de cada entrada.
- `Data/Script/origin/common.lua:1327-1370`: `COMMON.EndDayCycle()` zera `SV.base_shop` e insere 2 essenciais, 1-2 municoes, 3-4 utilitarios, 1-2 orbes e 2 especiais, sorteados com `math.random(1, #tabela)` apos `math.randomseed(GAME:GetDailySeed())`. Total: 9 a 12 linhas.
- `Data/Script/origin/ground/base_camp_2/init.lua:658-662`: o catalogo da janela e exatamente `SV.base_shop`.
- `Data/Script/origin/ground/base_camp_2/init.lua:740-759`: a compra cobra `Price` da linha, entrega `Amount` unidades com `GivePlayerItem` e remove a linha comprada de `catalog` e de `SV.base_shop`.
- `third_party/PMDC/RogueEssence/RogueEssence/Lua/ScriptGameInventory.cs:145-153`: `GivePlayerItem` aplica `count = Math.Max(1, count)`, entao `Amount = 0` entrega uma unidade e `Amount = 9` entrega nove.
- `Data/Script/origin/scriptvars.lua:58-64`: os cinco itens iniciais sao apenas o valor antes do primeiro `EndDayCycle`.

## Goals

- Substituir os cinco itens fixos por um catalogo gerado das cinco tabelas canonicas, com 9 a 12 linhas.
- Manter `Price` e `Amount` de cada linha iguais aos de `common_shop.lua`, inclusive duplicatas (`apricorn_plain` e `orb_escape` aparecem duas vezes nas tabelas e podem gerar duas linhas). Na entrega, `Amount = 0` vira uma unidade e `Amount = 9` vira nove, conforme `ScriptGameInventory.cs:147`.
- Fazer a compra cobrar o `Price` da linha, creditar `Amount` unidades e remover a linha do catalogo ate a proxima geracao.
- Manter a janela abrindo na aba Buy e a aba Sell intocada.
- Deixar a geracao deterministica e injetavel por semente, para teste.

## Nao-goals

- Nao alterar a aba Sell, `PRECO_VENDA` nem `regraVenderItem`.
- Nao reproduzir o gerador de numeros aleatorios da VM do Lua: o prototipo usa um PRNG proprio e deterministico; as contagens, tabelas, precos, quantidades e regras de remocao sao as canonicas, a sequencia de sorteados nao e idêntica.
- Nao adicionar `fetch`, `import`, `require` nem dependencias externas ao HTML.
- Nao alterar `src/`.

## Anti-goals

- Catalogo fixo com mais itens: pareceria canonico, mas nao tem o sorteio diario nem a remocao apos compra.
- Buscar os dados do PMDO em runtime: quebraria a restricao de HTML unico e tornaria o teste dependente de arquivo externo.

## Decisoes do dono e decisoes assumidas

- Escolha do dono: seguir o catalogo canonico em vez dos cinco itens fixos.
- Escolha do dono: seguir o plano e implementar sem novas perguntas.
- Decisao assumida: o prototipo nao tem ciclo de dia, entao o catalogo e gerado uma vez ao criar o estado, com semente padrao derivada da data local (`AAAAMMDD`). Abrir e fechar a janela nao regera a lista; recarregar a pagina gera a lista do dia.
- Decisao assumida: `criarEstado(semente)` aceita uma semente opcional, usada pela suite para fixar o catalogo nos testes. Sem argumento, usa a data local.
- Decisao assumida: o catalogo vive em `estado.catalogo` como array de linhas `{ id, quantidade, preco, categoria }`; a compra identifica a linha pelo indice, porque o mesmo `id` pode aparecer em duas linhas.
- Decisao assumida: a Buy mostra `id`, `Amount` e `Price` em duas colunas, como a Sell, para acomodar ate 12 linhas.
- Decisao assumida: itens comprados que nao estao em `PRECO_VENDA` continuam sem venda neste prototipo; ampliar a Sell e outra rodada.

## Abordagens consideradas

1. Ampliar a lista fixa para todos os itens de `common_shop.lua`. Descartada: nao tem sorteio, nem contagem por categoria, nem remocao apos compra.
2. Gerar o catalogo a partir das cinco tabelas canonicas, com semente por dia e remocao da linha comprada. Escolhida: preserva a regra relevante do PMDO dentro de um HTML unico e e testavel com semente fixa.
3. Carregar os JSONs do PMDO em runtime. Descartada: quebra a restricao de prototipo descartavel e adiciona dependencia externa.

## Tamanho

Mudanca media em um unico arquivo HTML e na suite nomeada. Spec curta; plano com tres tarefas, cada uma com RED e GREEN.
