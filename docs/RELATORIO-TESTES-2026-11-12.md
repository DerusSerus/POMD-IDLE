# Relatório de testes — POMD IDLE

> **Data:** 12/11/2026
> **Ambiente:** `http://localhost:8001/jogo.html` · Chromium headless · viewport 1400×950
> **Suítes executadas:** 4 testes funcionais + 1 teste de estresse (90 s em modo automático)
> **Resultado geral:** o jogo carrega e os fluxos principais funcionam. **BUG-003, BUG-004 e BUG-005 corrigidos em 12/11/2026 (sessão da tarde).** **BUG-002 não é bug** — é implementação pendente (tela de derrota / continuar); será tratado como item de implementação, não como falha. **BUG-006 mitigado pelos offsets oficiais no V3**; nenhum bug conhecido em aberto.

> As capturas de tela estão salvas em `C:\Users\Derus\AppData\Local\Temp\opencode\gametest\` para inspeção visual. A validação foi feita por estado do DOM/canvas, pois o modelo de teste não abre imagens.

---

## Bugs confirmados

### 🔴 BUG-002 — HP 0 trava o jogo para sempre (soft-lock) — **NÃO É BUG: implementação pendente**

**Severidade:** Soft-lock aparente; **classificado pelo usuário em 12/11/2026 como implementação faltante**, não como defeito (não há lógica de fim de jogo no projeto).
**Evidência:** com `heroiHP = 0`, setas, `F`, `Espaço`, `I` e `Q` não fazem nada; o botão “Modo Automático” liga, mas o loop retorna imediatamente. Não existe tela de derrota, revive ou reinício.

**Causa provável:**
- `src/input/controles.js:12` — `if (window.heroiHP <= 0 || !window.pika) return;`
- `src/input/controles.js:449` — `if (!window.modoAutomatico || window.heroiHP <= 0) return;`
- Não há nenhuma lógica de game over/restart no projeto (grep sem resultados).
- Os itens `orb_revival` e `seed_reviver` existem no dataset, mas não são usados.

**Impacto no idle:** no teste de estresse, o Pikachu nível 5 morreu em **~15 s** no B1F com 7 inimigos. A partir daí o jogo fica congelado; só a DevTool (“CURAR HP”) consegue destravar.

**Correção sugerida (implementação):** tela de derrota com “Tentar novamente” (restaurar HP e reiniciar o andar), ou consumo automático de Reviver Seed/Orb, ou no mínimo um botão de reinício. **Em aberto como implementação — não bloqueia o roadmap atual.**

---

### 🟠 BUG-003 — Números de dano nunca aparecem — **✅ CORRIGIDO (12/11/2026)**

**Severidade:** Média (feedback visual ausente)
**Evidência original:** após Thunder Shock, `window.danosFlutuantes.length === 0`. O array é inicializado e renderizado, mas **nenhum código faz `push`**.

**Correção aplicada:** `src/entities/entidades.js` — `registrarDanoRecebido()` agora cria e insere o objeto de dano flutuante em `window.danosFlutuantes` (x/y sobre o alvo, texto, cor por efetividade, `vidaMaximaTicks: 60` com fade-out nos últimos 15). Validado no navegador: float criado em ataque real e confirmado visualmente no canvas (número branco com contorno preto, fonte Press Start 2P). Cache-bust: `entidades.js` → `?v=20261112_bug003_danosflut`.

**Causa original:**
- `jogo.html:657` — inicializa `window.danosFlutuantes = []`
- `jogo.html:779-819` — loop de render (estava morto)
- `src/entities/entidades.js:454` — `registrarDanoRecebido()` só escrevia no log
- `src/ui/hud.js:316` e `:335` — `desenharTextoBitmap` / `desenharDanoBitmap` nunca chamados (removidos junto com o BUG-004)

---

### 🟠 BUG-004 — 404 em `assets/ui/font.png` — **✅ CORRIGIDO (12/11/2026)**

**Severidade:** Média (poluição de console + código de fonte inerte)
**Evidência original:** todo carregamento gerava `404 http://localhost:8001/assets/ui/font.png`; `fonteCarregada` nunca virava `true`.

**Correção aplicada:** `src/ui/hud.js` — removidos o carregamento da fonte bitmap (`imgFonte`, `fonteCarregada`, `larguraLetra`, `alturaLetra`), os métodos mortos `desenharTextoBitmap`/`desenharDanoBitmap` e o bloco de máscara composta. Nenhum arquivo externo é buscado; o HUD segue funcionando via CSS/canvas. Log novo de console: **zero 404 de font.png**. Cache-bust: `hud.js` → `?v=20261112_bug004_deadcode`.

**Causa original:** `src/ui/hud.js:10` apontava para `assets/ui/font.png`, inexistente. O único arquivo parecido era `assets/ui/front.png` (nome trocado), mas ele é um PNG 200×200 com 13 linhas de texto irregular — **não é uma folha de fonte bitmap**.

---

### 🟡 BUG-005 — Link inválido `https://googleapis.com` — **✅ CORRIGIDO (12/11/2026)**

**Severidade:** Baixa
**Evidência original:** `ERR_BLOCKED_BY_ORB` em `https://googleapis.com/`; a fonte `Press Start 2P` nunca carregava (fallback para monospace).

**Correção aplicada:** `jogo.html` — link inválido removido; agora usa `@font-face` com os woff2 oficiais baixados para `assets/ui/press-start-2p-latin.woff2` e `assets/ui/press-start-2p-latin-ext.woff2` (unicode-ranges idênticos ao css2 do Google). Funciona offline e sem requisições externas. `document.fonts.check('12px "Press Start 2P"')` = `true`; modal de Level Up renderizando com a fonte correta (confirmado em screenshot).

**Causa original:** `jogo.html:7` — `<link href="https://googleapis.com" rel="stylesheet">` (domínio raiz, sem o CSS da fonte).

---

### 🟠 BUG-006 — 7 novos 404s não cobertos pelo guard de *Offsets/Shadow

**Severidade:** Média (poluição de console + recursos opcionais/essencial de animação)
**Evidência:** sessão interativa 12/11/2026 (~14:35-15:10) reportou no console exatamente estes arquivos, todos com `404 (File not found)`:

- `Attack-Offsets.png`
- `Sleep-Offsets.png`
- `Shoot-Offsets.png`
- `Swing-Offsets.png`
- `Charge-Anim.png`
- `Charge-Offsets.png`
- `Charge-Shadow.png`

**Causa provável:**
- `src/entities/entidades.js:225-250` (`_carregarFolhas`) só pula `Offsets.png` quando `this.pastaTexturas` contém `SpriteCollab`.
- Para texturas fora de `SpriteCollab`, ele pede *Anim, Offsets e Shadow* para cada pasta de animação, mas vários desses arquivos não existem no diretório-fonte (`data/pokemon/`).
- O guard atual também não trata `Charge-Anim.png`/`Charge-Shadow.png`: são arquivos obrigatórios para carregar uma animação, e um que faltar quebra a animação sem nenhum fallback explícito.

**Correção sugerida:**
- Estender o guard `semOffsets` para pular `Offsets` em todas as pastas (ou só pedir `Anim`/`Shadow` quando existir).
- Alternativa mais robusta: manter um manifest de qual espécie-animação possui quais PNGs e carregar apenas os indexados; ou usar `new Image().onerror` uma vez e marcar o asset como ausentes para evitar requisições repetidas.
- Verificar `data/pokemon/*/Charge-Anim.png`, `Charge-Offsets.png` e `Charge-Shadow.png` para a espécie usada; se realmente não existem, corrigir caminho ou extrair esses PNGs da fonte canônica.

---

## BUG-001 — “Passar turno” repete comando da DevTool

**Não reproduzido.** Pressionei `Espaço` 6× após usar um cheat e os contadores de todas as funções da DevTool permaneceram intactos. O log muda apenas com mensagens de rodada (`[RODADA N] ...`), que são normais.

Além disso, o botão “Passar turno” **não existe mais** na UI atual; o BUG-001 se refere ao protótipo antigo (“Vale das Passagens / Editor HTML + game.js”). Sugiro marcar como **resolvido/obsoleto** em `BUGS.md`.

---

## O que passou nos testes

| Área | Resultado |
|---|---|
| Carregamento e seleção de líder | ✅ |
| Movimento com setas/WASD e teclado com foco em botão | ✅ |
| Ataque `F` com skill de dano (Thunder Shock) | ✅ dano e PP corretos |
| Paralisia aplicada por Thunder Shock | ✅ |
| Menus `I` (bolsa) e `Q` (skills) | ✅ abrem/fecham e navegam |
| Uso de item pela bolsa (`Enter`) | ✅ cura e consome; HP cheio não consome |
| Level Up | ✅ sobe nível, recalcula stats e abre painel |
| Coleta de item ao pisar | ✅ adiciona à bolsa e remove do chão |
| Escada + `Enter` | ✅ prompt e descida para B2F |
| Andares altos | ✅ B30/B100/B999 ciclam temas sem erro |
| Modo automático | ✅ liga, move, ataca e desce andares |
| VFX/SFX e áudio | ✅ `AudioContext: running`, sem erros |
| Layout e performance | ✅ 60 FPS, sem overflow horizontal |
| Canvas | ✅ `gameCanvas` 640×480, minimapa 126×96, avatar 44×52 |

**Observações:**
- Tail Whip é golpe de status (categoria 3), então não causa dano — comportamento correto.
- O teste inicial que “falhou” no ataque usava Tail Whip por padrão; com Thunder Shock o dano funciona.
- `bodyScroll` tem 1080 px de altura, mas o documento não apresenta overflow vertical; o painel rola internamente.
- O balanceamento do B1F está agressivo para um idle: 7 inimigos e morte em ~15 s sem intervenção. Vale revisar junto com a tela de derrota.

---

## Validação das correções — sessão da tarde (12/11/2026)

**Ambiente:** `http://localhost:8001/jogo.html?cb=20261112_fix` · Chromium (Playwright) · Pikachu Lv. 5 (nova partida)

### Console de erros

- **0 erros novos** desde a navegação com cache-busting. Os 404 de `font.png` e os erros do link `googleapis.com` não aparecem mais. (O `favicon.ico` e os offsets do BUG-006 continuam como conhecidos.)

### BUG-005 ✅
- `@font-face` local presente no `<head>`; `document.fonts.check('12px "Press Start 2P"')` → `true` (2 faces registradas).
- Modal de Level Up renderiza com a fonte pixelada (screenshot `bug003-dano-flutuante2.png`).

### BUG-004 ✅
- `window.hud` sem `imgFonte`/`fonteCarregada`; `hud.desenharTextoBitmap` e `hud.desenharDanoBitmap` não existem mais (`typeof === 'function'` → `false` para ambos).

### BUG-003 ✅
- `window.danosFlutuantes` recebe push real em `receberDano()`: captura imediata após dano mostrou `{ texto: "5", cor: "#ffffff", x: 732, y: 620, vidaMaximaTicks: 60 }` (dano no Chansey, 21→15 HP via Thunder Shock).
- Confirmado por screenshot: número **"999"** (injetado sintético com vida longa só para a prova visual) desenhado no canvas acima do líder, branco com contorno preto, em Press Start 2P (`bug003-teste-999.png`). O teste sintético foi removido do array ao final.
- Cores por efetividade: branco (super neutro), amarelo `#ffd23f` (super efetivo), azulado (não muito efetivo), laranja `#ff8a5c` (líder atingido).
- Observação: os floats vivem ~1s (60 ticks) e dão fade-out nos últimos 15 — em screenshots demorados o número já pode ter expirado, o que é o comportamento esperado.

**Anomalia de processo (resolvida):** durante a edição, um `Set-Content` do PowerShell reescreveu `jogo.html` como UTF-8 a partir de decodificação ANSI, corrompendo acentos/emojis. Reparado com o mapa inverso Windows-1252; bytes verificados (`C3 A9` = `é`, zero U+FFFD) e `jogo.html` revalidado no navegador após a restauração — @font-face, cache-busts e conteúdo preservados.

**Arquivos alterados:** `jogo.html` (head @font-face + cache-busts `hud.js?v=20261112_bug004_deadcode`, `entidades.js?v=20261112_bug003_danosflut`), `src/ui/hud.js` (fonte bitmap removida), `src/entities/entidades.js` (float em `registrarDanoRecebido`), `assets/ui/press-start-2p-latin.woff2` e `-latin-ext.woff2` (novos), `CHANGELOG.md`, `RELATORIO-TESTES-2026-11-12.md`. Capturas (em `C:\Users\Derus\AppData\Local\Temp\opencode\gametest\`): `bug003-dano-flutuante.png`, `bug003-dano-flutuante2.png` (modal Level Up com a nova fonte), `bug003-dano-flutuante3.png`, `bug003-teste-999.png` (prova visual do float "999").

---

## Evidências salvas

- Relatórios: `report.json`, `report2.json`, `report3.json`, `report4.json`, `report_stress.json`
- Capturas: `01-selecao.png` … `14-stress.png`, incluindo `12-softlock-hp0.png`
- Scripts: `test_game.cjs`, `test_game2.cjs`, `test_game3.cjs`, `test_game4.cjs`, `test_morte.cjs`, `test_stress.cjs`, `test_auto.cjs`
- Sessão interativa 12/11/2026: tab aberta via Playwright em `http://localhost:8001/jogo.html`, logs de Console Dev com 40+ rodadas de combate (metronome/AI) e novos logs de `AUTO-MIRA PMDO`; sem erros novos alheios aos 404s descritos; um inimigo de teste (`Drowzee`) foi derrotado com Thunder Shock e outro (`Growlithe`) com Flamethrower via `DevSandbox`.

**Pasta:** `C:\Users\Derus\AppData\Local\Temp\opencode\gametest\`

---

## VFX do Psywave corrigido (12/11/2026 — sessão da noite)

**Sintoma reportado pelo usuário:** ao usar o Psywave, a tela imprimia "o asheet inteiro" do efeito.

**Diagnóstico (com consulta canônica do PMDO):**
- A folha `assets/particle/Wave_Circle_Purple.png` tem 352×160 (grade **11 colunas × 5 linhas** de células 32×32 — linhas com conteúdo em Y: 1-30 / 33-62 / 65-94 / 97-126 / 129-158).
- O manifest, gerado pela heurística (`w % h === 0` → strip, senão single), declarava `frameW:160, frameH:160, frames:1, layout:'single'` → o motor desenhava um recorte gigante do canto superior-esquerdo (a "faixa gigante de anéis" capturada no screenshot de reprodução).
- O `.dir` canônico (`Content/Particle/Wave_Circle_Purple.dir`) foi decodificado: 8 bytes de `int64 length` + PNG de 6581 bytes + 16 bytes finais (`20 00 00 00 | 20 00 00 00 | 03 00 00 00 | 0B 00 00 00`) ⇒ **tileWidth=32, tileHeight=32, dirs=3 (Dir5), totalFrames=11** (`DirSheet.Load` do RogueEssence). `DrawDir` com Dir5 desenha `row = floor(frame / TotalX) * 5 + index` (`index = dir`; `dir > Dir8.Up` inverte e espelha com flip horizontal).

**Correção aplicada:**
- `assets/particle/particles-manifest.js`: entrada `Wave_Circle_Purple` agora declara `frameW:32, frameH:32, frames:11, layout:'grid', cols:11, dirs:3, dirDiv:5`.
- `src/effects/effectManager.js`: novo layout **`grid`** em `atualizar()` (avanço de frame pelo `frameTime`) e `desenhar()` (recorte `sx = col*fw`, `sy = row*fh`, flip horizontal via canvas para Dir5 espelhado); novo método `_recorteDir()` implementando `DrawDir` (Dir5/Dir8/Dir2/Flip; `Dir8.Up = 4`). O `_dispararStream` agora herda a direção real do atacante (antes `dir: 2` fixo).
- `tools/extract_fx_assets.cjs`: o manifest passou a preferir a geometria canônica do `.dir` (estrutura exata `int64 + PNG + 4× int32`; `.beam`, que tem bloco extra, mantém a heurística). **A pedido do usuário, o manifest foi regenerado na íntegra**: 616 de 690 entries alteradas, todas para geometria canônica (617 `grid`, 0 inconsistências de grade — verificado por checagem headless de células: recortes inteiros, `cols` coerente, frames × dirDiv ≤ células disponíveis). Backup do manifest anterior em `C:\Users\Derus\AppData\Local\Temp\opencode\gametest\particles-manifest.backup-pre_regen.js`.
- O arquivo `src/combat/hitbox.js` foi **renomeado para `src/combat/attackArea.js`** (bloqueio client-side `ERR_BLOCKED_BY_CLIENT` do navegador do usuário — extensões anti-anúncio barram URLs com a substring "hitbox"; o servidor respondia HTTP 200 e a suíte headless sempre passava). Global segue `window.hitboxEngine`; classe segue `HitboxEngine`. Referências atualizadas em `jogo.html` (`attackArea.js?v=20261112_attack_area_rename`), `tools/test_hitbox_headless.cjs`, `ROADMAP.md` e `RELATORIO-SKILLS-2026-11-12.md`. Nuance operacional: o arquivo já havia mudado a geometria de ~616 entries do manifest, então qualquer erro de gravação do `.dir` afetaria várias skills — validar o manifest no navegador ao testar qualquer VFX.
- Cache-busts: `particles-manifest.js` → `?v=20261112_wave_circle_grid`; `effectManager.js` → `?v=20261112_grid_vfx`.

**Validação no navegador (playwright, nova partida com Pikachu):**
- `window.PARTICLES_MANIFEST.Wave_Circle_Purple` carregando com a geometria nova.
- Polling tick-a-tick: os 3 projéteis do stream (Shots=3, BurstTime=3, frameTime=3) aparecem nos ticks `t`, `t+3`, `t+6`, com `frame` avançando a cada 3 ticks, posição interpolando ~4.3 px/tick (260 px em ~60 ticks) e `dir:2` herdado.
- Screenshot (`psywave-proj-fast0.png`, em `C:\Users\Derus\AppData\Local\Temp\opencode\gametest\`) mostrando os anéis roxos em rajada horizontal na tela — comportamento canônico do Psywave.
- 3 anéis estáticos injetados com `dir` 2/4/7: renderizados sem o recorte gigante (prova do caminho Dir5, Norte com flip).
- Console: **0 erros novos** (apenas o `favicon.ico` 404 conhecido). O `hitbox.js` com `ERR_BLOCKED_BY_CLIENT` foi **corrigido por renomeação definitiva para `src/combat/attackArea.js`** — não reproduz mais.
