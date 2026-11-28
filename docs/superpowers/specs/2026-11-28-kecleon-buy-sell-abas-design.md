# Kecleon com abas Buy e Sell no prototipo da cidade

Status: aprovada pelo dono em 2026-11-28

## Intencao e motivo

O dono pediu para separar a janela do Kecleon em duas abas. Hoje a janela unica mostra os cinco itens do catalogo com dois botoes por linha, COMPRAR e VENDER, o que mistura as duas operacoes. A aba Buy deve mostrar apenas o que o Kecleon vende, com o preco de cada item ao lado; a aba Sell deve mostrar os itens da bolsa que tem preco setado, tambem com o preco ao lado. O motivo declarado e clareza de apresentacao.

## Goals

- Abrir a janela do Kecleon com duas abas distintas, Buy e Sell, com Buy como aba inicial.
- Manter a Buy exatamente como e: os cinco itens de `PRECOS`, quantidade na bolsa, preco e botao COMPRAR.
- Fazer a Sell listar os itens da bolsa que tenham preco no dado canonico do PMDO, com quantidade, preco e botao VENDER por linha.
- Vender uma unidade por clique, creditando o preco cheio do item.

## Nao-goals

- Nao alterar `regraComprarItem`, o catalogo da Buy, o estoque do Kecleon nem as regras de ouro da compra.
- Nao adicionar a opcao Info do balcao canonico; Sair ja existe e continua como esta.
- Nao criar loja em `src/`; o prototipo e descartavel e autocontido.
- Nao ler JSONs em tempo de execucao: os precos entao embutidos no HTML, como os demais dados do prototipo.

## Anti-goals

- Inventar preco para item que nao tem `Price` no dado canonico.
- Fazer a Sell vender item sem preco setado ou sem quantidade na bolsa.
- Fazer a Buy passar a vender escala de coracao, gemas ou materiais de troca; isso mudaria o catalogo do Kecleon sem pedido.

## Restricoes

- Projeto em PT-BR, sem emojis ou simbolos decorativos.
- HTML unico em `F:\POMD IDLE\prototipo-cidade.html`, sem dependencias externas, sem `fetch` e sem alteracao em `src/`.
- Copia de conferencia em `.superpowers/sdd/2026-11-28-cidade-npcs-evolucao/prototipo-cidade.html` com SHA-256 identico.
- TDD com RED observado antes de cada GREEN, exceto em prosa documental.
- Commits nominais, sem `git push` sem pedido explicito; alteracoes pre-existentes no checkout devem ser preservadas.

## Abordagens consideradas

1. **Tabelas separadas (escolhida)**: `PRECOS` permanece com os cinco itens da Buy; uma tabela nova de precos de venda reune os itens que tem `Price` no dado do PMDO. A Sell consulta essa tabela e a bolsa. Nenhuma regra de compra muda. Custo: dois conjuntos de precos para manter, mas cada um com uma funcao clara.
2. **Uma tabela só**: ampliar `PRECOS` e usar a mesma lista nas duas abas. Menos codigo, mas o Kecleon passaria a vender escala e materiais na Buy, contrariando o pedido.
3. **Ler os JSONs em runtime**: descartada porque quebra a exigencia de HTML autocontido.

## Decisoes do dono

- A Sell mostra todos os itens da bolsa que tenham preco setado.
- Por "preco setado", considera-se o `Price` do item no dado canonico do PMDO, nao apenas a tabela atual do prototipo.
- Tabelas separadas: a Buy nao ganha novos itens.
- Cada item aparece com seu preco ao lado nas duas abas.

## Decisoes do implementador

- A aba inicial e Buy; os botoes das abas ficam no topo da janela, abaixo do titulo, e o botao SAIR permanece onde esta.
- A Sell lista apenas itens com quantidade maior que zero na bolsa e preco na tabela de venda; a ordem segue a tabela de venda.
- Clique em VENDER vende uma unidade, credita o preco e registra a acao; sem quantidade ou sem preco, recusa sem alterar ouro, bolsa, time ou caixas.
- Nomes de itens seguem os IDs usados no prototipo; rotulos de interface usam texto simples, sem decoracao Unicode.

## Precos de venda embutidos

Origem: `Data/Item/<id>.json`, campo `Price`, conferido em `F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data\Item\`.

| Item | Price |
| --- | ---: |
| food_apple | 10 |
| food_apple_big | 30 |
| berry_oran | 50 |
| evo_fire_stone | 1000 |
| evo_harmony_scarf | 2500 |
| loot_heart_scale | 100 |
| xcl_element_fire_silk | 800 |
| xcl_element_fire_dust | 800 |
| xcl_element_water_silk | 800 |
| xcl_element_water_dust | 800 |
| xcl_element_fire_gem | 1600 |
| xcl_element_water_gem | 1600 |

`xcl_element_fire_globe`, `xcl_element_water_globe` e `box_deluxe` tem `Price` no dado, mas neste prototipo aparecem dentro de caixas, nunca como item solto na bolsa; ficam fora da tabela de venda. Se passarem a entrar na bolsa, a tabela deve ser ampliada com seus precos canonicos.

## Comportamento esperado na tela

```text
LOJA DO KECLEON                 [ BUY ] [ SELL ]
Ouro: 5000

BUY
food_apple       x2    10      [COMPRAR]
food_apple_big   x1    30      [COMPRAR]
berry_oran       x1    50      [COMPRAR]
evo_fire_stone   x0  1000      [COMPRAR]
evo_harmony_scarf x0 2500      [COMPRAR]

SELL
food_apple       x2    10      [VENDER]
food_apple_big   x1    30      [VENDER]
berry_oran       x1    50      [VENDER]
loot_heart_scale x10  100      [VENDER]
xcl_element_fire_silk x1 800   [VENDER]
xcl_element_water_silk x1 800  [VENDER]
```

## Criterios de aceite

- Teste nomeado em `tools/test_cidade_prototipo.cjs` cobre: abas presentes, Buy sem botao VENDER e sem itens fora do catalogo, Sell com os itens da bolsa que tem preco, ausencia de itens sem preco, venda creditando o preco e decrementando a quantidade, recusa sem item sem alterar estado, alternancia das abas, clique na moldura sem atravessar e botao SAIR fechando a janela.
- RED observado antes do GREEN da implementacao; a suite completa de `tools/test_*` continua verde.
- `node --check`, `git diff --check`, SHA-256 identico entre HTML e copia de conferencia e `src/` intacto.
- `CHANGELOG.md` atualizado; sem push.
