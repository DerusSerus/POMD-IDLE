# Botao I e bolsa sob demanda Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) ou superpowers:executing-plans para implementar este plano tarefa a tarefa. Passos usam checkbox (`- [ ]`).

**Goal:** Fazer a bolsa do prototipo abrir so sob acao do I, em janela centralizada, e corrigir a quantidade zero que permite duplicar held.

**Architecture:** HTML/CSS/JS estatico, sem ligacao com o motor. Um unico estado `bolsaAberta` controla a visibilidade do painel `#bolsa` e o rotulo de `#btnBolsa`; `render()` continua sendo o unico ponto de redesenho. O submenu de destinatarios passa a viver dentro da janela da bolsa, como o submenu `Dar` do jogo.

**Tech Stack:** HTML5, CSS, JavaScript ES6, canvas 2D; testes via `tools.browser.evaluate` no Code Mode do OpenCode.

**Spec:** `docs/superpowers/specs/2026-11-27-botao-i-bolsa-design.md`

## Global Constraints

- Nao alterar arquivos em `src/` nem regras do backend.
- Texto em pt-BR, sem emojis ou simbolos decorativos Unicode.
- Copia final tambem em `F:\\POMD IDLE\\prototipo-held-equipar.html`.
- Validar com `git diff --check` e suites headless existentes; sem erros de console.

## Review Focus

- Quantidade zero: `held_black_belt` (x0, ja no Cyndaquil) nao pode ser equipado em outro membro nem gerar x-1. Teste: clicar no item e no destino 1; o slot do Pikachu continua vazio e o log registra bloqueio.
- Bolsa fechada por padrao: teste no carregamento, `#bolsa.hidden === true` e `#btnBolsa` presente.
- Tecla I e ESC: teste com eventos `KeyboardEvent` no documento; I abre, I fecha, ESC fecha, ESC no submenu volta para a lista de itens sem fechar a bolsa.
- Clicks bloqueados com a bolsa aberta: teste clicar em `[data-membro="2"]` e no canvas da teia com a bolsa aberta; nenhum estado muda e nada entra no log.
- MoveLock e Orbe continuam funcionando apos a mudanca de janela: teste rapido de selecionar membro com a bolsa fechada, registrar golpe e usar o Orbe, sem regressao.

---

### Task 1: Botao I, janela centralizada e correcao da quantidade

**Files:**
- Modify: `prototipo-held-equipar.html`
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: seletores `#timeMembros [data-membro]`, `#bolsaItens [data-bolsa]`, `#escolhaDestino [data-destino]`, `#mapaDungeon`, `#golpes [data-slot]`, `#estado`, `#log`, funcao `render()` e `equipar(indice, id)` da cena atual.
- Produces: estado `bolsaAberta`, botao `#btnBolsa`, painel `#bolsa` com atributo `hidden`, submenu `#escolhaDestino` dentro de `#bolsa`.

- [ ] **Step 1: Escrever o teste de failing (RED)**

No Code Mode, recarregar a aba com `ignoreCache: true` e executar:

```javascript
const bolsaEscondida = document.getElementById('bolsa').hidden === true;
const temBotaoI = !!document.getElementById('btnBolsa');
document.getElementById('btnBolsa').click();
const abriu = document.getElementById('bolsa').hidden === false;
document.dispatchEvent(new KeyboardEvent('keydown', { key: 'i', code: 'KeyI', bubbles: true }));
const fechouComI = document.getElementById('bolsa').hidden === true;
return { bolsaEscondida, temBotaoI, abriu, fechouComI };
```

- [ ] **Step 2: Verificar RED**

Esperado: `bolsaEscondida === false` e `temBotaoI === false` (painel visivel no canto, sem botao).

- [ ] **Step 3: Implementar o estado e o botao**

Adicionar `var bolsaAberta = false;`. Mover o painel `#bolsa` do canto para o centro da area `#cenario` (largura proxima de 384 px, `hidden` quando fechado), com o submenu `#escolhaDestino` dentro dele. Acrescentar `#btnBolsa` no topo do `#cenario`. `renderBolsa()` aplica `hidden` e troca o rotulo entre `I - BOLSA` e `FECHAR`. `document.onkeydown`: I alterna; ESC no submenu volta para a lista, senao fecha. Clique no item só abre o submenu quando a bolsa estiver aberta; clique no destinatario chama `equipar()` e fecha. Handlers de membro, teia e golpes retornam cedo quando `bolsaAberta`.

- [ ] **Step 4: Corrigir a quantidade zero**

Em `equipar(indice, id)`, antes de qualquer atribuicao, calcular a quantidade disponivel como em `renderBolsa()` (1 menos os portadores atuais, zero para Orbe consumido). Se `<= 0`, registrar `Bloqueado: <nome> nao esta na bolsa.` e retornar sem mudar o slot.

- [ ] **Step 5: Verificar GREEN e regressoes**

Repetir o evaluate do Step 1 e exigir os quatro valores `true`. Depois verificar, no mesmo evaluate: ESC fecha; I abre; clique em item mostra 4 destinatarios dentro de `#bolsa`; clique em destino com item x0 nao equipa; clique em membro e teia com bolsa aberta nao muda estado; Orbe e MoveLock continuam funcionando. Sem erros de console. Rodar suites headless e `git diff --check`.

- [ ] **Step 6: Sincronizar, documentar e commitar**

Copiar o HTML para `F:\\POMD IDLE\\prototipo-held-equipar.html`, atualizar `CHANGELOG.md` com a mudanca e a correcao, recarregar a aba com `ignoreCache: true` e commitar:

```bash
git add prototipo-held-equipar.html CHANGELOG.md docs/superpowers/specs/2026-11-27-botao-i-bolsa-design.md docs/superpowers/plans/2026-11-27-botao-i-bolsa.md
git commit -m "feat(prototipo): abrir bolsa com o botao I e bloquear item esgotado"
```
