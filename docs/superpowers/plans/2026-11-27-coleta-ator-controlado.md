# Coleta de item pelo ator controlado - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fazer o membro controlado pelo jogador coletar itens do chao ao pisar, sem mudar o comportamento do lider nem dos aliados NPC.

**Architecture:** A chegada ao tile ja e processada em `Personagem._atualizarMovimento()`; hoje so `window.player` chama `tentarColetarNo()`. A correcao troca a comparacao por `window.obterAtorControlado?.() || window.player` e passa um opts indicando que o ator nao e o lider. `tentarColetarNo()` ganha uma opcao para nao coletar item de loja, mantendo o prompt exclusivo do lider. A bolsa continua sendo `window.inventarioJogador`.

**Tech Stack:** JavaScript ES6 modular (scripts carregados por `jogo.html`), testes headless em Node com stubs de navegador.

**Spec:** `docs/superpowers/specs/2026-11-27-coleta-ator-controlado-design.md`

## Global Constraints

- Idioma de respostas, comentarios e documentacao: PT-BR.
- Zero emojis ou simbolos decorativos em codigo, logs, UI e documentacao.
- Nao alterar checkpoint, DTO, `window.player`, taticas, arremessos, menu GROUND nem IA de aliados.
- Regra canonica ja consultada: `ArriveOnTile`/`PickupItem` em `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneMap.cs:207-275`.
- Linha de base da suite: 17 de 18 arquivos verdes; `tools/test_temas.js` ja falha antes da mudanca.
- Worktree isolado em `C:\Users\Derus\.local\share\opencode\worktree\288cf4\held-card-visual`, branch `held-card-visual`, base `e032fe98`.
- Nao usar `git add -A` no checkout `F:\POMD IDLE`; neste plano sempre informar caminhos explicitos.

## Review Focus

- Aliado controlado pisa em item comum: entra em `window.inventarioJogador` e sai do chao. Teste: `aliado controlado coleta item comum para a bolsa`.
- Lider continua coletando e continua chamando `shopSystem.onLiderMove()`: teste `lider continua coletando e avisando a loja`.
- Operacao desligada: `obterAtorControlado()` cai no lider e nada muda; teste `sem ator controlado explicito so o lider coleta`.
- Item de loja sob aliado controlado: permanece no chao, sem prompt e sem carrinho; teste `aliado controlado nao pega item de loja`.
- Dinheiro no chao continua coletado pelo aliado controlado; teste `aliado controlado coleta dinheiro sem exigir bolsa`.
- Aliado NPC com `podePegarItens` continua equipando o item; teste `NPC com item_finder continua equipando`.
- Bolsa cheia com aliado controlado: sem prompt e item permanece no chao; teste `bolsa cheia com aliado controlado nao abre prompt`.

---

### Task 1: Coleta pelo ator controlado

**Files:**
- Create: `tools/test_coleta_ator_controlado_headless.cjs`
- Modify: `src/entities/entidades.js:1123-1127`
- Modify: `src/world/itensChao.js:399-422`

**Interfaces:**
- Consumes: `window.obterAtorControlado()` (fallback `window.player`), definido em `src/turns/turnos.js:1204`; `window.itensChaoManager.tentarColetarNo(x, y, opts)`, `coletarItemNoChao(x, y)` e `possuiDinheiroNo(x, y)`; `Personagem._atualizarMovimento()` em `src/entities/entidades.js:1002`.
- Produces: `tentarColetarNo(x, y, { naoAbrirMenu, naoColetarDaLoja })`; com `naoColetarDaLoja: true`, itens de loja nao sao coletados e nenhum prompt e aberto. Nenhuma outra assinatura muda.

- [ ] **Step 1: Escrever o teste headless que falha**

Crie `tools/test_coleta_ator_controlado_headless.cjs` com stubs minimos de navegador (`window = globalThis`, `hud.enviarMensagemLog`, `Image`, `requestAnimationFrame`, `setTimeout`, `setInterval`, `document`), carregando apenas `src/entities/entidades.js` e `src/world/itensChao.js` via `(0, eval)`. Use `global.Personagem` com `xmlConfig = { Idle: { width: 24, height: 32, frames: 2, durations: [8, 8] } }`.

Helper `pisar(ator)`: define `ator.estaAndando = true`, `ator.destinoPixelX = ator.pixelX`, `ator.destinoPixelY = ator.pixelY`, `ator.acaoAtual = 'Idle'` e chama `ator._atualizarMovimento()`.

Mundo de teste: `window.inventarioJogador = []`, `window.listaAliados`, `window.listaInimigos = []`, `window.dungeon = { ehEscada: () => false, obterAtorEm: () => null }`, `window.ITENS_PMDO = { berry_oran: { id: 'berry_oran', sprite: 'x' } }`. Registre mensagens de log e aberturas de `menuGround` em arrays para conferir prompts.

Escreva estas assercoes, com o padrao `assert(condicao, mensagem)` que marca `process.exitCode = 1`:

1. `aliado controlado coleta item comum para a bolsa`: `window.obterAtorControlado = () => aliado`; item `berry_oran` em `(2,2)`; apos `pisar(aliado)`, `inventarioJogador.some(it => it.id === 'berry_oran')` e `itens.length === 0`.
2. `lider continua coletando e avisando a loja`: `window.obterAtorControlado = () => lider`; `shopSystem.onLiderMove` conta chamadas; item em `(1,1)`; apos `pisar(lider)`, item entra na bolsa e contador incrementa.
3. `sem ator controlado explicito so o lider coleta`: `window.obterAtorControlado = undefined`; item em `(2,2)` com o aliado; apos `pisar(aliado)`, item permanece no chao e bolsa vazia; depois item em `(1,1)`, `pisar(lider)` coleta.
4. `aliado controlado nao pega item de loja`: `shopSystem.obterItemLoja = (x, y) => (x === 2 && y === 2 ? { id: 'berry_oran' } : null)`; item com `price: 50` em `(2,2)`; `window.obterAtorControlado = () => aliado`; apos `pisar(aliado)`, item permanece no chao, bolsa vazia, `menuGround.abrir` nao chamado e `registrarCarrinhoItem` nao chamado.
5. `aliado controlado coleta dinheiro sem exigir bolsa`: item `{ isMoney: true, amount: 7 }` em `(2,2)`; `window.ouro = 0`; apos `pisar(aliado)`, `window.ouro === 7` e item sai do chao.
6. `NPC com item_finder continua equipando`: `window.obterAtorControlado = () => lider`; aliado com `podePegarItens = true`, `equipadoItem = null`, item comum em `(2,2)`; apos `pisar(aliado)`, `aliado.equipadoItem === 'berry_oran'`, bolsa vazia e item sai do chao.
7. `bolsa cheia com aliado controlado nao abre prompt`: preencher `window.inventarioJogador` com ids unicos ate `obterCapacidadeBolsa()`; item comum em `(2,2)`; `window.obterAtorControlado = () => aliado`; apos `pisar(aliado)`, item permanece no chao e `menuGround.abrir` nao chamado.

No final, imprimir `*** TESTE DE COLETA PELO ATOR CONTROLADO PASSOU ***` somente se `process.exitCode` nao estiver definido.

- [ ] **Step 2: Rodar o teste e confirmar a falha esperada**

Run: `node tools/test_coleta_ator_controlado_headless.cjs` no worktree
Expected:falha em `aliado controlado coleta item comum para a bolsa`; bolsa vazia e item ainda no chao.

- [ ] **Step 3: Implementar a coleta pelo ator controlado**

Em `src/entities/entidades.js`, substitua o bloco `if (typeof window !== 'undefined' && this === window.player && ...)` das linhas 1123-1127 por um bloco que:
- comece com `typeof window !== 'undefined'` antes de qualquer acesso a `window`;
- compare `this` com `window.obterAtorControlado?.() || window.player`;
- chame `window.itensChaoManager.tentarColetarNo(this.gridX, this.gridY, ehLider ? undefined : { naoAbrirMenu: true, naoColetarDaLoja: true })`, onde `ehLider` e `this === window.player`;
- chame `window.shopSystem?.onLiderMove?.(this.gridX, this.gridY)` somente quando `ehLider`;
- mantenha os `try/catch` existentes e os dois ramos `else if` (dinheiro e NPC) sem alteracao.

Em `src/world/itensChao.js`, dentro de `tentarColetarNo(x, y, opts = {})`, acrescente imediatamente apos calcular `precoLoja`: `if (precoLoja > 0 && opts.naoColetarDaLoja) return false;`. Deixe o `if (precoLoja > 0 && !opts.naoAbrirMenu)` seguinte intacto.

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `node tools/test_coleta_ator_controlado_headless.cjs` no worktree
Expected:todas as sete assercoes `OK:` e a mensagem final de sucesso, sem `FALHOU:`.

- [ ] **Step 5: Rodar os testes de itens existentes**

Run: `node tools/test_itens_headless.cjs` e `node tools/test_itens_canonicos_headless.cjs` no worktree
Expected:exit 0 nos dois, sem novos `FALHOU:`.

- [ ] **Step 6: Commit**

```bash
git add tools/test_coleta_ator_controlado_headless.cjs src/entities/entidades.js src/world/itensChao.js
git commit -m "fix: ator controlado coleta item do chao ao pisar"
```

### Task 2: Documentacao, cache-busting e verificacao final

**Files:**
- Modify: `jogo.html` (tags de `src/entities/entidades.js` e `src/world/itensChao.js`)
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: Task 1, arquivos de runtime ja alterados.
- Produces: versao nova de cache para os dois scripts; nenhuma API nova.

- [ ] **Step 1: Atualizar o cache-busting**

Em `jogo.html`, troque apenas o sufixo `?v=20261127_equipe_v1` das tags de `src/entities/entidades.js` e `src/world/itensChao.js` para `?v=20261127_coleta_ator_v1`. Nao altere as outras sete tags.

- [ ] **Step 2: Registrar no CHANGELOG**

Adicione uma entrada curta em `CHANGELOG.md` sob a secao existente `[Nao Lancado] - 2026-11-27`, em PT-BR e sem emojis, dizendo que o ator controlado pela opcao `CONTROLAR EQUIPE` coleta ao pisar, que o item vai para a bolsa da equipe, que bolsa cheia e loja nao abrem prompt para aliado e que o lider e os aliados NPC permanecem inalterados.

- [ ] **Step 3: Rodar a suite completa**

Run: todos os 19 arquivos em `tools/test_*` no worktree, com `node <arquivo>` e timeout de 90 s por arquivo.
Expected:18 verdes; unico vermelho `tools/test_temas.js` (linha de base).

- [ ] **Step 4: Commit**

```bash
git add jogo.html CHANGELOG.md
git commit -m "docs: registra coleta pelo ator controlado e atualiza cache"
```
