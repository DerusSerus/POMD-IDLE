# Design: Blaziken apenas Move Tutor

Data: 2026-11-28. Substitui, na parte do tutor, a spec `2026-11-28-cidade-quatro-npcs-design.md`.
Parcialmente substituida em 2026-11-28 pela spec `2026-11-28-tutor-cards-por-especie-design.md`: a janela passou a mostrar cards de aliados a esquerda e opcoes filtradas pela learnset a direita. Os custos em escalas, as recusas e o limite de quatro golpes continuam vigentes.

## Intento e motivo

No POMD Idle as skills podem ser tiradas e postas a qualquer momento. O dono decidiu que o Blaziken do prototipo deve apenas adicionar golpes. Relembrar por 250 de ouro e esquecer gratuitamente saem do prototipo, mas continuam sendo regra do PMDO canonico; nada disso e transposto para o motor nesta rodada.

## Objetivos

- Manter os quatro atendentes. Somente o Blaziken muda.
- `regraEnsinar` continua cobrando 3, 2 ou 5 escalas de coracao (`bite`, `metal_claw`, `swift`) e respeitando o limite de quatro golpes.
- Historico substituido: a janela mostrava um botao por golpe do catalogo para cada aliado, com recusa por golpe conhecido ou sem escalas. A janela vigente mostra cards de aliados e somente os golpes da learnset da especie selecionada.
- Sair da API, do estado e da tela: `regraRelembrar`, `regraEsquecer`, `PRECO_RELEMBRAR` e `time[].esquecidos`.

## Nao objetivos

- Nao alterar Kecleon, Sableye, Voltorb, Area Luminosa, `src/` ou sprites.
- Nao levar nenhuma regra para o motor nesta rodada.

## Anti-objetivos

- Nao transformar o tutor em um gerenciador livre, sem custo e sem limite. Isso apagaria a procedencia canonica das escalas e dos quatro slots, que o dono nao pediu para mudar.

## Restricoes

- Prototipo HTML unico e descartavel; validacao headless, sem smoke no navegador nesta rodada.
- Textos em PT-BR, zero emojis ou simbolos decorativos.
- TDD: RED observado antes de cada GREEN, com asserções nomeadas.
- Sem push; `git add` nominal; preservar as alterações pre-existentes em `src/`.
- Fontes canonicas: `common_tutor.lua:19` (bite 3), `:25` (metal_claw 2), `:278` (swift 5), `common.lua:480` e `ScriptGameCharacters.cs:92-100` (quatro slots).

## Abordagens

- A (escolhida pelo dono): tutor so adiciona, com custo e limite canonicos, e um botao por golpe disponivel na tela.
- B (recusada): ensinar livre, sem custo nem limite. Mais coerente com a gestao livre de skills, mas perde a procedencia canonica que orientara a futura transposicao.
- C (recusada): manter as tres regras na API e esconder duas apenas na tela. Deixaria codigo morto e a spec continuaria descrevendo um NPC que o dono nao quer.

## Decidido

- O catalogo do tutor continua com exatamente tres golpes.
- O aliado continua sem poder aprender um golpe que ja sabe, sem espaco quando tem quatro e sem escalas suficientes; a recusa nao altera ouro, bolsa, time ou caixas e e registrada.
- O botao SAIR continua fechando a janela sem registrar acao; isso era minor adiado e nao faz parte desta rodada.

## A cargo do implementador

Reescrever a Task 2 do plano, as asserções do tutor, a secao do tutor na spec anterior, o CHANGELOG e a copia de conferencia. Atualizar os ledgers das duas worktrees e commitar nominalmente, sem push.
