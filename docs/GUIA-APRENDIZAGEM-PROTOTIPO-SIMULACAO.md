# Guia de aprendizagem - recriar uma simulacao do jogo em prototipo

Arquivo: `docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md`.

Prototipo e descartavel. Ele simula uma situacao real do jogo para decidir fluxo e layout, e nunca substitui o motor. Vive em um unico HTML em `F:\POMD IDLE\`, fora de `src/`. Se algo nao for sabido ou gerar duvida sobre o destino, a regra do jogo ou o visual minimo, pergunte ao dono do jogo antes de prosseguir. Nunca invente regra canonica.

## Caminho obrigatorio

### 1. Destino: onde a implementacao vai se postar?

**O que fazer:** identificar em qual subsistema do jogo a ideia vai encaixar antes de abrir qualquer editor. Procurar em `src/` e, quando precisar da regra original, em `third_party/`. No ultimo prototipo, a mudanca era em equipes/held, entao o ponto de partida foi `src/items/heldSystem.js`, `src/ui/menuBolsa.js` e `src/ui/organizacaoEquipe.js`.

**Como provar:** conseguir namedo tres arquivos do motor que participam da ideia e dizer qual deles guarda a regra e qual desenha a tela.

### 2. Funcionamento: como essa parte funciona no jogo?

**O que fazer:** ler codigo e dados antes de propor qualquer coisa. Descobrir como a area abre, quais teclas usa, onde a janela fica e qual estado muda. No exemplo da bolsa: `src/input/controles.js` abre com I e fecha com ESC, `src/ui/menuBolsa.js` centraliza a janela no canvas, e `Character.EquippedItem` e um slot unico por membro.

**Como provar:** citar o arquivo e a linha que provam cada afirmacao sobre o comportamento.

### 3. Visual minimo: o que da tela do jogo e necessario?

**O que fazer:** escolher apenas os elementos precisos para simular a cena, e reproduzir disposicao e fluxo, nao sprites. No exemplo: quatro retratos do time a esquerda, dungeon ao centro em tiles de 24 px, bolsa como janela central. Se o dono do jogo nao tiver descrito a cena, perguntar quem esta nela, o que o jogador faz e o que deve aparecer.

**Como provar:** desenhar a cena em poucas linhas de texto e confirma-la com o dono do jogo antes de implementar.

### 4. Simulacao: montar o caminho interno simplificado

**O que fazer:** representar sempre, nesta ordem, entrada (tecla/clique), acao, regra canonica, estado, tela e registro. Adaptar as cinco pecas ao subsistema, sem pular etapas. A regra canonica vai no meio, nunca no fim: primeiro se decide o que o jogo permite, depois se desenha o resultado.

**Como provar:** apontar, no HTML, qual funcao faz cada parte do caminho e conferir que nenhuma etapa foi substituida por um desenho direto.

### 5. Validacao: provar antes de entregar

**O que fazer:** escrever spec curta e plano com testes nomeados. Rodar o teste antes da implementacao e observar o RED. Implementar o minimo. Rodar o GREEN com assercoes nomeadas e console limpo. Fazer revisao final com contexto fresco sobre os pontos que os testes nao cobrem e corrigir achados.

**Como provar:** RED registrado antes do GREEN, `git diff --check` limpo e nenhum erro de console no navegador.

### 6. Entrega: deixar pronto para uso

**O que fazer:** sincronizar a copia executavel em `F:\POMD IDLE\`, atualizar o `CHANGELOG.md`, commitar e perguntar ao dono do jogo se ele consegue testar no navegador.

**Como provar:** SHA-256 igual entre o HTML do worktree e a copia local, commit feito e teste solicitado.

## Mapa de destino

| Se a implementacao e sobre | Procurar em | Visual minimo provavel |
|---|---|---|
| Equipes e held | `src/items/heldSystem.js`, `src/ui/menuBolsa.js`, `src/ui/organizacaoEquipe.js` | 4 retratos a esquerda, dungeon ao centro, janela da bolsa |
| Golpes e combate | `src/combat/SkillLogic.js`, `src/combat/battleEventHandlers.js`, `src/ui/skillWheel.js` | Roda de golpes, alvo no mapa, log de dano |
| Dungeon e mapa | `src/world/dungeon.js`, `src/world/mapGenerator.js`, `src/ui/hud.js`, `src/ui/minimap.js` | Grade de tiles, sala visivel, minimapa |
| Itens no chao e loja | `src/world/itensChao.js`, `src/world/shopSystem.js`, `src/world/kecleonCidade.js`, `src/ui/menuGround.js` | Itens no chao, baloes de fala, lista de compra |
| Status e turnos | `src/combat/statusEngine.js`, `src/turns/turnos.js`, `src/ui/statusIcons.js` | Icones de status no HUD, ordem de turno, log |

## Caminho interno simplificado

```
entrada (tecla/clique)
  -> acao
     -> regra canonica
        -> estado
           -> tela
              -> registro
```

No prototipo de held, o mapeamento concreto e:

- Entrada: `btnBolsa.onclick` e `document.onkeydown`.
- Acao: `alternarBolsa()` e `equipar()`.
- Regra canonica: item preso bloqueia troca, quantidade zero nao equipa, MoveLock so registro apos o primeiro golpe.
- Estado: `TIME[]`, com `held`, `cursed`, `slot` e a quantidade da bolsa.
- Tela: `render()` atualiza retratos, mapa, janela da bolsa e rodape.
- Registro: `log()` explica cada passo para quem estiver testando.

Para um prototipo novo, trocar as pecas pelo subsistema correspondente, mas manter a ordem. Se alguma peca nao fizer sentido, perguntar antes de pula-la.

## Armadilhas aprendidas

- Vitrine de mecanicas nao e cena de jogo. O dono do jogo pediu uma situacao real; a redistribuicao em paineis foi descartada.
- Bolsa fixa no canto nao simula o menu. A janela passou a abrir sob o I e ficou centralizada, como `menuBolsa.js` faz no canvas.
- Item com quantidade zero pode ser dado duas vezes se a quantidade so for usada para mostrar `x0` na bolsa. Validar antes de mudar o estado.
- Teste com sequencia errada parece defeito de codigo. Um check falhou porque o clique no item aconteceu com a bolsa fechada; a correcao foi no teste, nao na implementacao.
- ESC tem dois niveis: dentro da lista de destinatarios ele volta para os itens; na lista de itens ele fecha a janela.
- Tecla repetida ao segurar I alterna a bolsa varias vezes. Ignorar `e.repeat`.

## Checklist final

- [ ] Identifiquei em qual subsistema do jogo a implementacao vai se postar.
- [ ] Li como essa parte funciona no jogo, com arquivo e linha como prova.
- [ ] Defini o visual minimo com o dono do jogo, sem reproduzir sprites.
- [ ] Montei a simulacao na ordem entrada, acao, regra, estado, tela, registro.
- [ ] Escrevi spec, plano e teste; observei o RED antes do GREEN.
- [ ] Fiz revisao final e corrigi achados.
- [ ] Sincronizei a copia, atualizei o CHANGELOG, comitei e pedi teste no navegador.
- [ ] Perguntei ao dono do jogo tudo que nao era sabido ou gerou duvida.

## Exemplo concreto desta sessao

- Spec da cena de dungeon: `docs/superpowers/specs/2026-11-27-prototipo-cena-dungeon-design.md`.
- Plano da cena de dungeon: `docs/superpowers/plans/2026-11-27-prototipo-cena-dungeon.md`.
- Spec do botao I: `docs/superpowers/specs/2026-11-27-botao-i-bolsa-design.md`.
- Plano do botao I: `docs/superpowers/plans/2026-11-27-botao-i-bolsa.md`.
- Prototipo: `prototipo-held-equipar.html`.
- Registro das mudancas: `CHANGELOG.md`.
