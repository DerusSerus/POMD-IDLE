# Guia de aprendizagem de prototipo de simulacao - design

## Intencao

Registrar o caminho usado para transformar uma ideia em um prototipo descartavel que simula parte do jogo. O guia deve servir para qualquer prototipo futuro, nao apenas para held/equipes: primeiro descobrir onde a implementacao vai se postar no jogo, depois como essa parte funciona, e so entao reconstruir o visual minimo necessario.

## Publico e uso

- Dono do jogo: consultar antes de pedir um prototipo, sabendo quais perguntas serao feitas e o que sera validado.
- Assistente futuro: seguir o mesmo caminho ao receber um pedido de simulacao, qualquer que seja o subsistema.

## Abordagens

- A (escolhida): guia em `docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md`, na raiz de docs, seguindo o padrao de `GUIA-GIT-BACKUP.md` e `MAPA-DE-REFERENCIAS.md`. Trade-off: mais texto para manter, porem facil de encontrar e reutilizar.
- B: tutorial com exercicios. Descartada porque o pedido foi um caminho de trabalho, nao uma aula pratica.
- C: skill do assistente. Descartada porque ficaria invisivel para o dono do jogo.

## O caminho que o guia ensina (ordem obrigatoria)

1. **Destino:** em que parte do jogo a nova implementacao vai se postar? Levantar o subsistema em `src/` e a referencia canonica em `third_party/`. Exemplo real: a ultima mudanca foi em equipes/held, entao o ponto de partida foi `src/items/heldSystem.js`, `src/ui/menuBolsa.js` e `src/ui/organizacaoEquipe.js`.
2. **Funcionamento:** como essa parte funciona no jogo? Ler o codigo e os dados antes de propor qualquer coisa. No exemplo: a bolsa abre com I (`src/input/controles.js`), a janela e centralizada no canvas (`menuBolsa.js`), e o slot do membro e um unico `equipadoItem`.
3. **Visual minimo:** quais elementos da tela do jogo sao necessarios para simular a cena? No exemplo: quatro retratos do time a esquerda, dungeon ao centro em tiles de 24 px, bolsa como janela central. Nao reproduzir sprites, reproducir a disposicao e o fluxo.
4. **Simulacao:** montar o caminho interno simplificado, sempre na mesma ordem: entrada (tecla/clique) -> acao -> regra canonica -> estado -> tela -> registro. Adaptar as cinco pecas ao subsistema, sem pular etapas.
5. **Validacao:** spec, plano, RED no navegador, implementacao, GREEN, revisao com contexto fresco, correcao de achados.
6. **Entrega:** copia em `F:\\POMD IDLE\\`, CHANGELOG, commit e pedido de teste ao dono do jogo.

## Mapa de destino (exemplos reais do projeto)

| Se a implementacao e sobre | Procurar em | Visual minimo provavel |
|---|---|---|
| Equipes e held | `src/items/heldSystem.js`, `src/ui/menuBolsa.js`, `src/ui/organizacaoEquipe.js` | 4 retratos a esquerda, dungeon ao centro, janela da bolsa |
| Golpes e combate | `src/combat/SkillLogic.js`, `src/combat/battleEventHandlers.js`, `src/ui/skillWheel.js` | Barra/roda de golpes, alvo no mapa, log de dano |
| Dungeon e mapa | `src/world/dungeon.js`, `src/world/mapGenerator.js`, `src/ui/hud.js`, `src/ui/minimap.js` | Grade de tiles, sala visivel, minimapa |
| Itens no chao e loja | `src/world/itensChao.js`, `src/world/shopSystem.js`, `src/world/kecleonCidade.js`, `src/ui/menuGround.js` | Itens no chao, baloes de fala, lista de compra |
| Status e turnos | `src/combat/statusEngine.js`, `src/turns/turnos.js`, `src/ui/statusIcons.js` | Icones de status no HUD, ordem de turno, log |

## Estrutura do guia

- Secao 1: principio geral. Prototipo e descartavel, simula uma situacao real, nunca substitui o motor.
- Secao 2: o caminho de seis passos acima, cada um com "o que fazer" e "como provar".
- Secao 3: mapa de destino com os exemplos reais.
- Secao 4: caminho interno simplificado (entrada -> acao -> regra -> estado -> tela -> registro) com o mapeamento para o prototipo de held e instrucao de adaptar para outros subsistemas.
- Secao 5: armadilhas reais desta sessao (vitrine trocada por cena, bolsa no canto trocada por janela central sob o I, item x0 duplicado, teste com sequencia errada parecendo defeito de codigo, ESC em dois niveis, repeticao de tecla).
- Secao 6: checklist final copiavel, na ordem do caminho.
- Secao 7: links para specs, planos, prototipo e CHANGELOG desta sessao como exemplo concreto.

## Nao objetivos

- Nao e tutorial com exercicios, nem skill, nem catalogo de regras canonicas.
- Nao altera motor, prototipo ou codigo existente; cria apenas um documento e uma entrada no CHANGELOG.

## Restricoes

- Texto em pt-BR, sem emojis ou simbolos decorativos Unicode.
- Convencao do projeto: sem acentos em nomes de arquivos e em texto tecnico gerado.
- Validacao: `git diff --check` e commit em `feat/held-backend-mvp`.

## Pendente para o implementador

- Nenhuma decisao de produto em aberto. Redacao local pode ser ajustada sem nova aprovacao.
