> **Substituido em 2026-11-28:** esta spec foi substituida por `docs/superpowers/specs/2026-11-28-cidade-quatro-npcs-design.md`. O prototipo entregue tem os quatro atendentes canonicos (Kecleon, Blaziken, Sableye e Voltorb), sem Juice Shop e sem vendedor de TM.

# Cidade com NPCs de venda e cena de evolucao

## Intencao

Criar um prototipo descartavel de uma cidade jogavel onde ficam os NPCs de venda e que d acesso a uma segunda cena, dentro da cidade, para evoluir aliados. O prototipo serve para decidir fluxo e layout antes de tocar no motor.

## Decisoes do dono do jogo (28/11/2026)

- A cidade e uma cena propria, com entrada pelo lobby e retorno ao lobby.
- Sao dois Kecleon: um de itens e um de sucos (Juice Shop).
- Alem dos Kecleon, entra um vendedor de TM.
- A evolucao acontece em outra cena, dentro da cidade.
- A regra de evolucao deve seguir o canonico do PMDO, sem invencao.

## Destino no motor (para onde a ideia vai, nao e alterada agora)

- `src/world/kecleonCidade.js`: loja da cidade (itens); hoje cria o NPC mas nao o instancia em mapa algum.
- `src/world/shopSystem.js`: loja de dungeon, separada da cidade.
- `src/ui/lobby.js`: sala da equipe, ponto de entrada da cidade.
- `src/ui/menuGround.js`: menu contextual de tile, com espaco reservado para evolucao.
- `src/ui/gerenciadorAliados.js:499`: hoje mostra EVOLUCAO como texto, sem acao.
- `src/data/itensPmdo.js:79-89`: itens `evo_*` existem como dados, sem gatilho.
- Regra: prototipo fica em HTML unico fora de `src/`; o motor nao e modificado.

## Funcionamento canonico (arquivo e linha como prova)

- Loja de itens: `third_party/PMDOSetup/PMDO/Data/Script/origin/ground/base_camp_2/init.lua:651` define `Shop_Action` com Comprar, Vender, Info e Sair; estoque em `SV.base_shop`. Valor de venda = `Price * Amount`, conforme `InvItem.cs:136-146` citado em `kecleonCidade.js:3-5`.
- Juice Shop: `base_camp_2_juice.lua:11` (`Juice_Owner_Action`), `:993` (`Juice_Shop`) e `:98-100` (`boost_tbl`: maçã 100 EXP, maçã grande 300, maçã enorme 2500, maçã perfeita 25000).
- Vendedor de TM: `common_tutor.lua` mapeia cada golpe para `Cost`, `TutorSpecies`, `TutorForm` e `Special`; os golpes usados no protótipo estão em `:19` (bite 3), `:25` (metal_claw 2) e `:278` (swift 5).
- Evolucao: `third_party/PMDC/PMDC/Data/PromoteBranch.cs:16-24` (`EvoLevel`: `character.Level >= Level`) e `:27-80` (`EvoItem`: item equipado ou na bolsa fora de dungeon; `OnPromote` consome o item).
- Local de evolucao: `third_party/PMDOSetup/PMDO/Data/Tile/tile_evo.json:5-16` ("Luminous Site", area que permite evoluir), `:48-58` (`TriggerUnderfootEvent`) e `:60-71` (`AskEvoEvent` com `ExceptionItem: evo_harmony_scarf`).

## Visual minimo proposto

- Canvas 640x480, grade de piso/parede em tiles de 24 px, como as cenas de dungeon do projeto.
- Cidade: tres balcoes identificados por texto e cor (ITENS, SUCAS, TM), um letreiro de entrada para AREA LUMINOSA e um botao de volta ao lobby. Nao ha sprites: os balcoes sao retangulos com rotulo e cor.
- Cada balcao abre uma janela centralizada sobre a cidade, com moldura verde de 9-patch, lista de opcoes e descricao. A janela de itens tem Comprar, Vender e Sair; a de sucos mostra a mistura e o boost; a de TM mostra o golpe e o custo.
- Area Luminosa: segunda cena com o mesmo canvas, um circulo central de evolucao, lista de aliados do time e painel de requisitos (nivel/item). Botao de volta para a cidade.
- Rodape: linha de registro com cada acao e o motivo de uma negativa.

## Caminho interno simplificado

```
entrada (clique no NPC ou no letreiro)
  -> acao (abrir balcao, comprar, vender, misturar, comprar TM, evoluir, voltar)
     -> regra canonica (preco * quantidade, boost_tbl, TUTOR.Cost, EvoLevel/EvoItem, AskEvoEvent)
        -> estado (ouro, bolsa, time, cena atual)
           -> tela (cidade, janela, area luminosa, rodape)
              -> registro (log de cada passo)
```

## Escopo do prototipo

- Inclui: cidade navegavel por clique, tres balcoes, ida e volta da Area Luminosa, evolucao por nivel e por item, mensagens de requisito nao atendido.
- Nao inclui: integracao com `src/`, sprites reais, quest da Juice Shop, furto de loja de dungeon, todos os NPCs do base_camp_2, TimeLimitEvent, persistencia em save.
- Aproximacoes declaradas: a Juice Shop comeca desbloqueada (o canônico exige a quest `QuestBug`); os precos de TM usam `TUTOR.Cost`; os aliados e itens sao dados minimos embutidos no HTML.

## Criterios de aceite

1. A cidade abre com tres balcoes e a entrada da Area Luminosa; nenhum erro aparece no console.
2. Comprar item debita ouro e acrescenta item a bolsa; vender credita `Price * Amount` e remove o item; falta de ouro ou de item nao altera estado e registra o motivo.
3. A mistura na Juice Shop gera o boost da tabela canonica; item fora da tabela e recusado.
4. Comprar TM debita `Cost`; sem ouro, nada muda e o motivo e registrado.
5. Na Area Luminosa, aliado com nivel suficiente evolui; evolucao por item consome o item; requisito faltante mostra o motivo; `evo_harmony_scarf` e tratado como excecao do tile.
6. Voltar da Area Luminosa para a cidade preserva ouro, bolsa e time.
7. Os testes nomeados do plano passam com RED observado antes do GREEN, `git diff --check` limpo e copia sincronizada em `F:\POMD IDLE\`.
