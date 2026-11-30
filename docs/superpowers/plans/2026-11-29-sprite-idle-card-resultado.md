# Sprite idle no card da tela de resultado - Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Desenhar o retrato idle dos cards da aba EQUIPE sem torcao e sem corte, cabendo em ate 40x40 e preservando a proporcao do quadro do AnimData.

**Architecture:** O helper `desenharRetrato` em `src/ui/telaResultadoDungeon.js` deixa de passar pelo canvas 44x52 do `PortraitRend` e recorta o quadro direto na folha Idle com `drawImage` de nove argumentos. A entidade continuara sendo resolvida pela logica da R2 3.5 (`lobbyCena.atores`, `player`, `listAliados`); a escala e uniforme e o destino e centralizado nos 48x48 do card.

**Tech Stack:** JavaScript ES6 modular no navegador, canvas 2D, testes headless em Node (`tools/test_*_headless.cjs`).

**Spec:** `docs/superpowers/specs/2026-11-29-sprite-idle-card-resultado-design.md`

## Global Constraints

- Todas as mensagens, comentarios e documentacao em portugues do Brasil, sem emojis ou simbolos decorativos.
- `fw`, `fh` e `frames` vem de `config.Idle` (`AnimData.xml` canonico), com fallback para `personagem.fw/fh` e depois 24/32. Nao inventar regra canonica.
- Nao alterar `src/ui/PortraitRend.js`, o HUD do lobby, os cards da cidade, o limite de quatro membros ou `src/core/snapshotDungeon.js`.
- Nao tocar nos arquivos em edicao do dono; conferir `git diff --cached --name-only` antes de cada commit.
- Cache-busting novo somente em `src/ui/telaResultadoDungeon.js`, com entrada correspondente no CHANGELOG e no teste de integracao.
- Nenhuma exclusao definitiva; nada sera movido ou apagado.

## Review Focus

- Onix com Idle 96x104: uma pessoa espera ver a cabeca inteira; o teste fixa `dh === 40`, `dw === 37` e `sy = linha * 104` dentro da folha.
- Sprite larga (96x40): uma pessoa espera proporcao preservada; o teste fixa `dw <= 40`, `dh <= 40` e `dw / dh === 96 / 40`.
- Folha nao pronta (`complete === false`): uma pessoa espera o cartao de texto, nao um buraco; o teste fixa a inicial e nenhum `drawImage` da folha.
- Coluna ou linha fora da folha: uma pessoa espera um frame valido; o teste fixa coluna voltando a 0 quando `>= frames` e linha limitada as linhas disponiveis.
- Cache antigo da tela: uma pessoa espera ver a correcao sem limpar o navegador manualmente; o teste de integracao fixa a versao nova na unica tag de script.

---

### Task 1: Recorte e escala uniforme no card

**Files:**
- Modify: `src/ui/telaResultadoDungeon.js:53-71` (helper `desenharRetrato`)
- Modify: `tools/test_tela_resultado_paginas_headless.cjs` (secao "retratos com folha Idle")
- Modify: `jogo.html` (URL com cache-busting)
- Modify: `tools/test_integracao_resultado_dungeon_headless.cjs` (contrato de versao)
- Modify: `CHANGELOG.md`

**Interfaces:**
- Consumes: `resolverEntidadeRetrato(membro, indice)` (ja definida no mesmo arquivo na R2 3.5), `inteiro(valor)`, `retangulo(ctx, x, y, w, h, cor)`, `texto(ctx, conteudo, x, y, tamanho, cor)`.
- Produces: `desenharRetrato(ctx, membro, x, y, indice)` passa a desenhar no `ctx` principal; nao retorna valor. Nenhum outro modulo consome essa funcao.

- [ ] **Step 1: Escrever o teste que falha**

Em `tools/test_tela_resultado_paginas_headless.cjs`, trocar o mock de `window.portraitRend` por um que apenas registra chamadas, e acrescentar uma secao com tres configuracoes de folha. O `ctx` do teste ja registra `drawImage` em `eventos` com `src` e `args`.

```js
const folha = (w, h, completa = true) => ({
    complete: completa, naturalWidth: w * 4, naturalHeight: h * 8, src: 'assets/idle.png'
});
const entidade = (nome, fw, fh, frames = 2) => ({
    nome,
    config: { Idle: { width: fw, height: fh, frames } },
    animationSheets: { Idle: folha(fw, fh) },
    fw, fh,
    acaoAtual: 'Idle',
    coluna: 0,
    linha: 0
});
```

Com `window.lobbyCena = { atores: [...] }`, abrir o relatorio padrao, ir para a aba EQUIPE e conferir:
- Mewtwo (`fw=32`, `fh=64`): ultimo `drawImage` da folha com 9 argumentos, src 4 e 5 iguais a 32 e 64, args 7 e 8 iguais a 20 e 40, args 5 e 6 centralizados em `x + 14` e `y + 4` (usando `x=40`, `y=126`).
- Onix (`fw=96`, `fh=104`): args 7 e 8 iguais a 37 e 40; `sy` (args 2) igual a 0; nenhum argumento de origem negativo.
- Sprite larga (`fw=96`, `fh=40`): args 7 e 8 iguais a 40 e 17, e `40 / 17` igual a `96 / 40` com arredondamento.

Acrescentar tambem:
- sem folha pronta (`complete: false`), nenhum `drawImage` de `assets/idle.png` e a inicial do nome desenhada;
- com `coluna: 99` e `frames: 2`, `sx` igual a 0; com `linha: 99` e folha 256x512, `sy` igual a 448.

- [ ] **Step 2: Rodar o teste e confirmar que falha**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: pelo menos uma linha `FALHOU:` nos novos casos de proporcao; os casos antigos continuam passando.

- [ ] **Step 3: Substituir o helper `desenharRetrato`**

Em `src/ui/telaResultadoDungeon.js`, assinatura `function desenharRetrato(ctx, membro, x, y, indice)`. Resolver a entidade com `resolverEntidadeRetrato(membro, indice)`. Selecionar a folha em `animationSheets.Idle || Walk || Attack || sheetAtual`; se ausente, incompleta ou com `naturalWidth === 0`, manter o fundo `#16263d` e a inicial atuais. Caso contrario:

```js
const fw = Math.max(1, inteiro(cfg.width) || inteiro(entidade.fw) || 24);
const fh = Math.max(1, inteiro(cfg.height) || inteiro(entidade.fh) || 32);
const escala = Math.min(40 / fw, 40 / fh);
const largura = Math.max(1, Math.round(fw * escala));
const altura = Math.max(1, Math.round(fh * escala));
const colunas = Math.max(1, Math.floor(folha.naturalWidth / fw));
const linhas = Math.max(1, Math.floor(folha.naturalHeight / fh));
let coluna = (entidade.acaoAtual === 'Idle' && entidade.sheetAtual === folha)
    ? inteiro(entidade.coluna) : 0;
const frames = Math.max(1, inteiro(cfg.frames) || 1);
if (coluna >= frames) coluna = 0;
coluna = Math.max(0, Math.min(coluna, colunas - 1));
let linha = Number.isFinite(entidade.linha) ? Math.trunc(entidade.linha) : 0;
linha = Math.max(0, Math.min(linha, linhas - 1));
retangulo(ctx, x, y, 48, 48, '#16263d');
ctx.drawImage(
    folha, coluna * fw, linha * fh, fw, fh,
    Math.floor(x + (48 - largura) / 2),
    Math.floor(y + (48 - altura) / 2),
    largura, altura
);
```

Nao usar `document.createElement` nem `window.portraitRend.desenharRetrato` neste helper.

- [ ] **Step 4: Rodar o teste e confirmar que passa**

Run: `node tools/test_tela_resultado_paginas_headless.cjs`
Expected: todas as linhas `OK:`, sem `FALHOU:`.

- [ ] **Step 5: Integrar versao e documentacao**

Trocar apenas a URL de `src/ui/telaResultadoDungeon.js` em `jogo.html` e a entrada correspondente em `tools/test_integracao_resultado_dungeon_headless.cjs` de `?v=20261129_r2_3_5_retratos` para `?v=20261129_r2_3_6_sprite40`. Acrescentar entrada R2 3.6 no `CHANGELOG.md` com o recorte direto, o limite 40x40 e o cache-busting.

- [ ] **Step 6: Rodar a suite completa e validar no navegador**

Run: todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js`.
Expected: `0 falhas`.

Em `http://127.0.0.1:8001/jogo.html`, recarregar com `Ctrl+F5`, entrar na cidade, terminar uma dungeon e abrir EQUIPE. Conferir que os retratos nao estao esticados e que, com Onix na equipe, a cabeca aparece. Console sem erros.

- [ ] **Step 7: Commit**

```bash
git add src/ui/telaResultadoDungeon.js tools/test_tela_resultado_paginas_headless.cjs jogo.html tools/test_integracao_resultado_dungeon_headless.cjs CHANGELOG.md
git commit -m "fix: sprite idle sem torcao e corte na tela de resultado"
```

Conferir `git diff --cached --name-only` contra a lista acima antes de confirmar. Depois perguntar ao dono se consegue testar no navegador e publicar com `git push`.

## Self-Review

- Spec coberta: recorte direto, escala uniforme, limite 40x40, coluna/linha limitadas, fallback sem folha, cache-busting e testes.
- Os cinco itens de Review Focus tem teste no Step 1.
- Tipos e nomes consistentes: `desenharRetrato(ctx, membro, x, y, indice)`, `resolverEntidadeRetrato`, `inteiro`, `retangulo`, `texto`.
- Plano curto em relacao a spec, sem transcrever o arquivo inteiro.
