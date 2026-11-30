# Aba EQUIPE com retrato HUD e linhas enxutas - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar a sprite Idle dos cards da aba EQUIPE pelo retrato canonico `SpriteCollab/portrait/<dex>/Normal.png` com fundo amarelo de HUD, enxugar nivel/EXP, remover Supply Analysis e usar `Press Start 2P` no nome.

**Architecture:** O helper `desenharRetrato` em `src/ui/telaResultadoDungeon.js` deixa de recortar a folha Idle e passa a carregar o retrato de 40x40 da pasta canonica, com cache local por dex e redesenho no `onload`. O dex vem do `animDataLoader`, o mesmo usado pela cidade e pelo gerenciador de aliados. Um helper `textoHud` isola a fonte `Press Start 2P` sem alterar o `texto()` usado pelo restante da tela.

**Tech Stack:** JavaScript ES6 modular, canvas 2D, imagem PNG estatica 40x40, testes headless em Node.

**Spec:** `docs/superpowers/specs/2026-11-29-resultado-equipe-retrato-hud-design.md`

## Global Constraints

- Todas as mensagens, comentarios e documentacao em portugues do Brasil, sem emojis ou simbolos decorativos.
- Retrato canonico: `SpriteCollab/portrait/<dex 4 digitos>/Normal.png`, 40x40, sem esticamento.
- Dex resolvido por `window.animDataLoader.obterCaminho(nome)` com fallback para `window.__animDataLoader` e regex `/(\d{4,})$/`; nunca inventar tabela de nomes.
- Nivel aparece sempre como `NIVEL: 27`; o sufixo ` -> 28` so e acrescentado quando `nivelDepois > nivelAntes` (corrigido em R2 3.8).
- EXP aparece somente como `EXP: +<delta>`, inclusive `EXP: +0`.
- Nenhuma linha ou retangulo de `SUPPLY ANALYSIS - EM PREPARACAO`.
- Nome do Pokemon do card em `'Press Start 2P', monospace`, igual ao HUD da esquerda.
- Nao alterar snapshot, AnimDataLoader, PortraitRend, HUD, cidade, organizacao de equipe nem o limite de quatro membros.
- Nao tocar nos arquivos em edicao do dono; conferir `git diff --cached --name-only` antes de cada commit.
- Cache-busting novo somente em `src/ui/telaResultadoDungeon.js`, com entrada no CHANGELOG e no teste de integracao.
- Nenhuma exclusao definitiva; temporarios vao para a lixeira com aprovacao nominal.

## Review Focus

- Onix: uma pessoa espera ver o retrato `0095/Normal.png` inteiro em 40x40; o teste fixa `src` e os quatro argumentos de destino.
- Sem dex resolvido: uma pessoa espera o cartao de texto com a inicial, nao um buraco; o teste fixed nenhum `drawImage` do retrato e a inicial desenhada.
- Sem progresso de nivel: uma pessoa espera `NIVEL: 27` sem seta; o teste fixa presenca do numero e ausencia de `->` quando antes e depois sao iguais.
- Sem EXP ganha: uma pessoa espera `EXP: +0` e nenhum `EXP ANTES`/`EXP FINAL`; o teste fixa as tres condicoes.
- Fonte do nome: uma pessoa espera o mesmo visual do retrato da esquerda; o teste fixa `ctx.font` com `Press Start 2P` no `fillText` do nome.

---

### Task 1: Retrato canonico, linhas enxutas e fonte do HUD

**Files:**
- Modify: `src/ui/telaResultadoDungeon.js` (helpers `texto`, `desenharRetrato`, `_desenharEquipe`)
- Modify: `tools/test_tela_resultado_paginas_headless.cjs` (secao "retratos com folha Idle")
- Modify: `jogo.html` (URL com cache-busting)
- Modify: `tools/test_integracao_resultado_dungeon_headless.cjs` (contrato de versao)
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: `inteiro(valor)`, `sinal(valor)`, `retangulo(ctx, x, y, w, h, cor)`, `COR_DESTAQUE`, `COR_TEXTO`; `window.animDataLoader`/`window.__animDataLoader` com `obterCaminho(nome)`.
- Produces: `desenharRetrato(ctx, membro, x, y, indice)` desenha no ctx principal; `textoHud(ctx, conteudo, x, y, tamanho, cor)` encapsula a fonte; `imagemRetrato(nome)` devolve `Image` pronta ou `null`. Nenhum outro modulo consome essas funcoes.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_tela_resultado_paginas_headless.cjs`, substituir a secao "retratos com folha Idle" por uma secao "retratos canonico da pasta". Manter o mock de `window.portraitRend` registrando chamadas (deve continuar sem uso). Acrescentar:

```js
const loader = { obterCaminho: nome => ({ Mewtwo: 'SpriteCollab/sprite/0150', Onix: 'SpriteCollab/sprite/0095' })[nome] || null };
window.animDataLoader = loader;
const ctxFontes = [];
// no mock do ctx, fillText passa a registrar: ctxFontes.push({ texto: String(t), fonte: this.font });
```

Com `window.lobbyCena = { atores: [...] }` e um relatorio com quatro membros (Mewtwo, Onix, Spearow, Pikachu), abrir a tela e ir para a aba EQUIPE. Conferir:

- Exatamente dois desenhos de retrato com `src` terminando em `/0150/Normal.png` e `/0095/Normal.png`, cada um com `drawImage` de 4 argumentos `[x + 4, y + 4, 40, 40]`; Spearow e Pikachu sem dex caem no cartao de texto.
- Nenhum evento de imagem com `Idle-Anim.png`.
- Nenhum texto contendo `SUPPLY ANALYSIS` e nenhum retangulo na area `y = 422`.
- Com `nivelAntes === nivelDepois`, exatamente um texto `NIVEL: 27` e nenhum `NIVEL: 27 ->`.
- Com `nivelAntes = 27` e `nivelDepois = 28`, exatamente um texto `NIVEL: 27 -> 28`.
- Com `deltaExp = 0`, exatamente um texto `EXP: +0` e nenhum texto `EXP ANTES` ou `EXP FINAL`.
- O `fillText` do nome `Mewtwo` registrado com `fonte` contendo `Press Start 2P`.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: falhas nos novos casos de retrato, nivel, EXP e fonte; casos antigos de navegacao continuam passando.

- [ ] **Step 3: Implementar o retrato canonico e o texto do HUD**

Em `src/ui/telaResultadoDungeon.js`:

- Acrescentar `const retratosCache = new Map();` no escopo do IIFE.
- `function dexPorRetrato(nome)`: obter `window.animDataLoader || window.__animDataLoader`, chamar `obterCaminho(nome)`, extrair `/(\d{4,})$/`; descartar `0000`.
- `function imagemRetrato(nome)`: usar `dexPorRetrato`, criar e cachear `new Image()` por dex, atribuir `src = 'SpriteCollab/portrait/' + dex + '/Normal.png'`, registrar `onload` que chama `window.telaResultadoDungeon.desenhar()` quando `rodando`; devolver a imagem somente se `complete !== false` e `naturalWidth > 0`.
- `function desenharRetrato(ctx, membro, x, y, indice)`: desenhar gradiente linear `#ffebaa` a `#ffb84d` em `x, y, 48, 48`; se `imagemRetrato(membro.nome)` devolver imagem, `ctx.drawImage(img, x + 4, y + 4, 40, 40)`; senao fundo `#16263d` e inicial com `texto()`; fechar com `strokeRect(x + 1, y + 1, 46, 46)` em `#f8e0a0`, `lineWidth = 2`.
- `function textoHud(ctx, conteudo, x, y, tamanho, cor)`: igual a `texto()`, mas `ctx.font = tamanho + "px 'Press Start 2P', monospace"`.

- [ ] **Step 4: Ajustar as linhas do card**

Em `_desenharEquipe`, dentro do `forEach`:

- Nome: chamar `textoHud(...)` no lugar de `texto(...)`.
- Substituir as quatro linhas de nivel/EXP por: sempre `texto(ctx, 'NIVEL: ' + antes + (depois > antes ? ' -> ' + depois : ''), x + 64, y + 46, 12, COR_TEXTO)`; sempre `texto(ctx, 'EXP: ' + sinalExp(deltaExp), x + 64, y + 66, 12, COR_DESTAQUE)`.
- Remover as duas linhas do rodapé de Supply Analysis (`retangulo` em `32, 422` e `texto`).

- [ ] **Step 5: Rodar o teste e confirmar que passa**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: todas as linhas `OK:`, sem `FALHOU:`.

- [ ] **Step 6: Integrar versao e documentacao**

Trocar apenas a URL de `src/ui/telaResultadoDungeon.js` em `jogo.html` e a entrada correspondente em `tools/test_integracao_resultado_dungeon_headless.cjs` de `?v=20261129_r2_3_6_sprite40` para `?v=20261129_r2_3_7_retrato_hud`. Acrescentar entrada R2 3.7 no `CHANGELOG.md` com retrato canonico 40x40 com HUD amarela, nivel condicional, EXP unica, remocao de Supply Analysis, fonte `Press Start 2P` e cache-busting.

- [ ] **Step 7: Rodar a suite completa e validar no navegador**

Run: todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
Expected: `0 falhas`.

Em `http://127.0.0.1:8001/jogo.html`, recarregar com `Ctrl+F5`, abrir a tela de resultado e a aba EQUIPE. Conferir que os retratos aparecem com fundo amarelo, que Onix esta inteiro, que o nivel so aparece quando subiu, que so ha uma linha de EXP, que Supply Analysis sumiu e que os nomes usam a fonte do HUD. Console sem erros novos.

- [ ] **Step 8: Commit**

```bash
git add src/ui/telaResultadoDungeon.js tools/test_tela_resultado_paginas_headless.cjs jogo.html tools/test_integracao_resultado_dungeon_headless.cjs CHANGELOG.md
git commit -m "feat: retrato HUD e linhas enxutas na aba EQUIPE"
```

Conferir `git diff --cached --name-only` contra a lista acima antes de confirmar. Depois perguntar ao dono se consegue testar no navegador e publicar com `git push`.

## Self-Review

- Spec coberta: retrato canonico, HUD amarela, nivel condicional, EXP unica, remocao de Supply Analysis, fonte do HUD, fallback sem dex, cache e testes.
- Os cinco itens de Review Focus tem teste no Step 1.
- Tipos e nomes consistentes: `imagemRetrato(nome)`, `dexPorRetrato(nome)`, `textoHud(ctx, conteudo, x, y, tamanho, cor)`, `desenharRetrato(ctx, membro, x, y, indice)`.
- Plano curto em relacao a spec, sem transcrever o arquivo inteiro.
