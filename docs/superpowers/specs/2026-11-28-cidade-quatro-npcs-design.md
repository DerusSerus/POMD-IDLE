# Cidade com quatro NPCs canonicos e cena de evolucao

## Intencao

Ajustar o prototipo descartavel da cidade para espelhar os quatro atendentes da primeira cidade do PMDO, substituindo os tres balcoes da versao anterior. A evolucao continua em uma segunda cena dentro da cidade. Nenhum arquivo de `src/` e alterado.

Esta spec substitui `2026-11-28-cidade-npcs-evolucao-design.md`, que previa dois Kecleon e um vendedor de TM generico.

A secao do Blaziken foi parcialmente substituida por `2026-11-28-blaziken-so-tutor-design.md`: o tutor agora apenas adiciona golpes.

## Decisoes do dono do jogo (28/11/2026)

- A primeira cidade tem quatro atendentes: um Kecleon, um Blaziken, um Sableye e um Voltorb.
- Abordagem escolhida: quatro atendentes canonicos, cada um com sua regra tirada do script; a Juice Shop sai do prototipo.
- A cidade e uma cena propria, com entrada pelo lobby e retorno ao lobby.
- A evolucao acontece na Area Luminosa, segunda cena dentro da cidade.
- Prototipo em HTML unico, descartavel, sem alterar o motor.

## Identidade dos quatro NPCs (prova no mapa canônico)

Arquivo: `third_party/PMDOSetup/PMDO/Data/Ground/base_camp_2.rsground`.

| EntName | Especie | Funcao |
| --- | --- | --- |
| `Shop_Owner` | kecleon | loja de itens |
| `Tutor_Owner` | blaziken | ensinar golpes (relembrar e esquecer substituidos na rodada 3) |
| `Swap_Owner` | sableye | Troca de Tesouro |
| `Appraisal_Owner` | voltorb | avaliacao de caixas |

A Juice Shop e outro personagem (`Juice_Owner`, shuckle), fora do quarteto citado pelo dono, e por isso nao entra nesta versao.

## Destino no motor (para onde a ideia vai, nao e alterada agora)

- `src/world/kecleonCidade.js`: loja da cidade (itens); hoje cria o NPC mas nao o instancia em mapa algum.
- `src/ui/lobby.js`: sala da equipe, ponto de entrada da cidade.
- `src/ui/menuGround.js`: menu contextual de tile, com espaco reservado para evolucao.
- `src/ui/gerenciadorAliados.js:499`: hoje mostra EVOLUCAO como texto, sem acao.
- `src/data/itensPmdo.js:79-89`: itens `evo_*` existem como dados, sem gatilho.
- Futuros modulos de tutor, troca e avaliacao seriam criados em `src/world/`; nesta rodada nada disso e escrito.
- Regra: prototipo fica em HTML unico fora de `src/`.

## Funcionamento canonico (arquivo e linha como prova)

### Kecleon - loja

- `base_camp_2/init.lua:651` define `Shop_Action` com Comprar, Vender, Info e Sair.
- Precos de compra em `src/data/precosItensPmdo.js`; valor de venda = `Price * Amount`, conforme `InvItem.cs:136-146` citado em `kecleonCidade.js:3-5`.

### Blaziken - tutor

- `base_camp_2/init.lua:1427` delega a `base_camp_2/base_camp_2_tutor.lua:203-288`.
- Historico da rodada 2, substituido na rodada 3: relembrar custava 250 de ouro (`:206` e `:86-89`); no prototipo `FreeRelearn` ficou falso, entao o preco era sempre 250.
- Historico da rodada 2, substituido na rodada 3: esquecer nao cobrava nada (`:103-142`).
- Ensinar consome `COMMON.TUTOR[move].Cost` unidades de `loot_heart_scale` (`:178-190`), nao ouro.
- Custos usados no prototipo: `common_tutor.lua:19` (bite 3), `:25` (metal_claw 2), `:278` (swift 5).

### Sableye - Troca de Tesouro

- `base_camp_2/init.lua:1097` define `Swap_Action`; catalogo em `:1042-1095`.
- Receita elementar: gem exige silk + dust; globe exige silk + dust + gem (`:1045-1080`).
- Precos `{ 1000, 5000, 25000 }` em `:1114`, aplicados por `itemEntry.Rarity` em `:1203-1204`.
- Raridade conferida nos JSONs: silk e dust = 1, gem = 2, globe = 3.
- Os tributos sao removidos da bolsa ou do item equipado antes de cobrar o ouro (`:1211-1224`).

### Voltorb - avaliacao

- `base_camp_2/init.lua:828` define `Appraisal_Action`; preco unitario 150 em `:834`.
- Total = quantidade de itens no carrinho vezes 150 (`:879`); sem ouro, nada e consumido (`:881-883`).
- O item e retirado da bolsa ou do equipado (`:909-918`) e o conteudo `HiddenValue` entra na bolsa (`:920-931`).
- Caixas prontas para avaliacao usam `box_deluxe` com `HiddenValue == "empty"` em `common.lua:751-753`; o conteudo e gravado no campo oculto.

### Evolucao

- `third_party/PMDC/PMDC/Data/PromoteBranch.cs:16-24` (`EvoLevel`: `character.Level >= Level`).
- `PromoteBranch.cs:27-80` (`EvoItem`: item equipado ou na bolsa fora de dungeon; `OnPromote` consome o equipado primeiro).
- `base_camp_2/init.lua:920-931` reforca que itens equipados tambem podem ser entregues em servicos da cidade.
- Local: `Tile/tile_evo.json:5-16` (Luminous Site), `:48-58` (`TriggerUnderfootEvent`) e `:60-71` (`AskEvoEvent`, com excecao `evo_harmony_scarf`).

## Visual minimo proposto

- Canvas 640x480, grade de piso/parede em tiles de 24 px, como as cenas de dungeon do projeto.
- Cidade: quatro balcoes identificados por texto e cor (KECLEON, BLAZIKEN, SABLEYE, VOLTORB), letreiro de AREA LUMINOSA e botao de volta ao lobby. Sem sprites: retangulos com rotulo e cor.
- Cada balcao abre uma janela centralizada sobre a cidade, com moldura verde de 9-patch, lista de opcoes e descricao. Janelas bloqueiam os cliques da cena.
- Area Luminosa: mesma cena de antes, com circulo central, aliados, requisitos e botao de volta.
- Rodape: linha de registro com cada acao e o motivo de uma negativa.

## Caminho interno simplificado

```
entrada (clique no NPC ou no letreiro)
  -> acao (comprar, vender, ensinar, trocar, avaliar, evoluir, voltar)
     -> regra canonica (Price * Amount, Cost em Heart Scale, ReqItem e Rarity, 150 por caixa, EvoLevel/EvoItem)
        -> estado (ouro, bolsa, equipados, golpes, time, cena atual)
           -> tela (cidade, janela, area luminosa, rodape)
              -> registro (log de cada passo)
```

## Escopo do prototipo

- Inclui: cidade navegavel por clique com quatro balcoes, ida e volta da Area Luminosa, evolucao por nivel e por item, mensagens de requisito nao atendido.
- Nao inclui: integracao com `src/`, sprites reais, Juice Shop, quests, todos os NPCs do `base_camp_2`, armazenamento (storage), RNG de tesouro, TimeLimitEvent, persistencia em save.
- Aproximacoes declaradas: catalogo de troca reduzido a fogo e agua; conteudo das caixas embutido no HTML (`box_deluxe` com gem de fogo ou de agua) em vez de gerado por mapa; tres golpes de tutor disponiveis desde o inicio; `FreeRelearn` falso (historico: relembrar/esquecer sairam na rodada 3); bolsa e equipados apenas.

## Criterios de aceite

1. A cidade abre com quatro balcoes e a entrada da Area Luminosa; nenhuma janela de suco aparece.
2. Kecleon: comprar debita ouro e acrescenta item; vender credita `Price * Amount` e remove o item; item fora do catalogo e recusado sem corromper o ouro.
3. Blaziken: ensinar consome `Cost` escalas de coracao e respeita o limite de quatro golpes; golpe ja conhecido, sem espaco ou sem escalas e recusado e o motivo e registrado. Criterio historico da rodada 2: relembrar custava 250 e esquecer era gratuito, substituido na rodada 3.
4. Sableye: troca exige todos os itens da receita e cobra 1000, 5000 ou 25000 conforme a raridade do item recebido; faltando item ou ouro, nada muda.
5. Voltorb: avaliar custa 150 por caixa, consome a caixa da bolsa ou do equipado e entrega o conteudo; sem caixa ou sem ouro, nada muda.
6. Na Area Luminosa, aliado com nivel suficiente evolui; evolucao por item consome o equipado primeiro e depois a bolsa; requisito faltante mostra o motivo; `evo_harmony_scarf` e excecao do tile.
7. Janelas bloqueiam cliques da cena; botao de volta da area preserva ouro, bolsa, equipados e time.
8. Testes nomeados com RED observado antes do GREEN, `git diff --check` limpo, `node --check` limpo, suite completa verde, copia de conferencia com SHA-256 identico e nenhum arquivo de `src/` alterado.
