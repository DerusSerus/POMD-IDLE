# Emoticons de Buff/Debuff e a Falta de `*-Offsets.png` (2026-11-12)

> Objetivo: documentar (1) como o PMDO **de verdade** ancora os ícones de buff/debuff e de status na sprite, (2) por que o POMD IDLE não tem `*-Offsets.png` para vários conjuntos de sprites, e (3) caminhos concretos para resolver isso no projeto.
> Fontes verificadas nesta sessão: RogueEssence (master e commit pinado `82e1e301906fbf5549c18ed29b056ac1af20fe6d`, tag/PMDC 0.8.12), dados e art do PMDO instalado (`Content/Chara`, `Content/Icon`, `Data/Status`), e o código do próprio projeto (`src/world/renderer.js`, `src/ui/statusIcons.js`, `src/entities/entidades.js`, `src/data/AnimDataLoader.js`, `AnimData.xml` locais).

---

## 1. Como o PMDO ancora os ícones de buff/debuff (canônico)

### 1.1 A âncora é o ponto `Head` do frame atual — não o tile, nem o topo do frame

Cadeia de chamadas (dungeon): `Character.Draw` → `currentCharAction.GetActionPoint(sheet, ActionPointType.Head)` → `CharAnimation.GetActionPoint` → `CharSheet.GetActionPoint`.

A fórmula canônica (CharSheet.GetActionPoint, mesmo código no master e no pinado 0.8.12 — hashes idênticos):

```
cellIndex = frame.Frame.Y * TotalX + frame.Frame.X
head = MapLoc + (TileSize / 2)   // centro do tile na tela
     + drawOffset                // deslocamento da ação em curso (pulo, recuo, tremble…)
     + frame.Offset              // ajuste fino por frame, vindo do .chara
     + OffsetData[cellIndex].Head   // relativo ao CENTRO de cada imagem do .chara
// frame.Flip  → usa HeadFlip = (-Head.X - 1, Head.Y)  em vez de Head
```

`OffsetData` (Center, Head, LeftHand, RightHand) é gravado **por célula de animação** e é **relativo ao centro de cada imagem** do spritesheet. `frame.Offset`, `frame.Flip`, `Duration` e `ShadowOffset` vêm do `AnimData` do próprio `.chara` (por frame).

### 1.2 Ícone persistente de status (a "seta" que fica acima da cabeça)

Em `Character.Draw`, depois de desenhar o corpo (linhas ~2713–2745 de `Character.cs`):

```csharp
Loc head = currentCharAction.GetActionPoint(sheet, ActionPointType.Head);
Loc frontDraw = head - offset
              - new Loc(0, GraphicsManager.TEX_SIZE * 2)     // TEX_SIZE = 8 → 16 px acima da cabeça
              - new Loc(iconSheet.TileWidth / 2, iconSheet.TileHeight / 2);   // centraliza no eixo X
iconSheet.DrawDir(spriteBatch, frontDraw.ToVector2(), currentFrame);
```

Traduzindo: **ponto da cabeça + 16 px de altura fixa** (não proporcional ao frame!), ícone 16×16 centralizado horizontalmente em `Head.X`. O ícone vem de `Content/Icon/*.dir` (ex.: `Arrow_Up_Red.dir`: 16×16, dirs=0, **11 frames**, 724 bytes).

**Escolha entre seta ↑ (buff) e seta ↓ (debuff)** — mesmo ponto, mesma altura; a decisão é pelo sinal do `StackState`:

```csharp
emote = (stack != null && stack.Stack < 0) ? entry.DropEmoticon : entry.Emoticon;
```

Mapeamento em `Data/Status/mod_*.json` (verificado no PMDO instalado):

| Status        | Emoticon (↑)    | DropEmoticon (↓)  |
|---------------|-----------------|-------------------|
| mod_attack    | Arrow_Up_Red    | Arrow_Down_Red    |
| mod_defense   | Arrow_Up_Green  | Arrow_Down_Green  |
| mod_special_attack  | Arrow_Up_Purple  | Arrow_Down_Purple |
| mod_special_defense | Arrow_Up_White   | Arrow_Down_White  |
| mod_accuracy  | Arrow_Up_Pink    | Arrow_Down_Pink   |
| mod_evasion   | Arrow_Up_Yellow  | Arrow_Down_Yellow |
| mod_speed     | *(vazio — sem emoticon)* | *(vazio)* |

### 1.3 Ciclo de animação do ícone persistente

- `const int STATUS_FRAME_LENGTH = 5` (`Character.cs:2465` e `GroundChar.cs:68`) — 5 ticks por frame do ícone.
- **1 status com emoticon**: o frame cicla com `framesPerIcon = TotalFrames` do ícone (ex.: 11).
- **Múltiplos status com emoticon**: `framesPerIcon = 24`; o código calcula `frameTotal = TotalFrameTick / 5 % (qtd * framesPerIcon)` e **mostra um ícone por vez**, revezando-os em roda enquanto a duração do status corre.
- Se há um `currentEmote` (burst) ativo, os persistentes **não** são desenhados (ramo `else`).

### 1.4 Burst no instante da aplicação ("pop" do ↑)

`DSceneAction.ProcessEmoteFX` → `user.StartEmote(new Emote(fx.Anim, fx.LocHeight, 1))`. O burst é ancorado no **mesmo ponto da cabeça** (`offset - head - drawOffset`), subindo `LocHeight` pixels acima dela e centralizado horizontalmente. `EmoteData`/`EmoteFX` definem o `LocHeight`.

### 1.5 Outros âncoras relacionados

- **FreeEmote**: ancorado no **centro do tile** (`MapLoc - Tile/2`), não na cabeça.
- **Ground/vilarejo** (`GroundChar.Draw`): mesmo anchor de cabeça, com `+ heightOffset` (altura do pulo no eixo Y); **sem** ícones persistentes — só o burst.
- **DrawDebug** do RogueEssence desenha marcadores no mesmo sistema (verde=center, vermelho=leftHand, azul=rightHand, preto=head) — útil para validar extração.

### 1.6 O formato `.chara` (onde tudo isso vive)

Ordem de leitura/escrita (`BaseSheet.Save` → `TileSheet.Save` → `CharSheet.Save`; master ≡ 0.8.12, hash `48746DBC…`):

```
int64  pngLength | bytes PNG | int32 tileW | int32 tileH | int32 shadowSize
(int32 offsetCount) seguido de offsetCount × OffsetData  // Center(x,y), Head(x,y), LeftHand(x,y), RightHand(x,y)
int32 animGroupCount × AnimData(frameType → grupos: frames/direções/Frame→CellPos, Duration acumulada, Flip,
                                 Offset, ShadowOffset; seqs por direção)
```

- OffsetData é **relativa ao centro de cada imagem** — não ao canto superior esquerdo.
- `cellIndex = frame.Frame.Y * TotalX + frame.Frame.X` indexa `OffsetData`.
- **Índice da espécie**: `Content/Chara/index.idx` é uma árvore `CharaIndexNode` recursiva: `int64 Position | int32 count | (int32 id + subnó) × count`. Validado localmente: `root.Position = 0`, 948 subnodes na raiz, espécie 4 → `pos = 44`. O `.chara` instalado neste PC **não** começa com `int64 pngLength` em 0 (int64@0 = 44; PNG acha-se em `[52, 84496)`) — a localização canônica por espécie se dá via `index.idx`, não pelos bytes iniciais do arquivo.
- ⚠️ O re-walk recursivo do `index.idx` no script local quebrou (`ArgumentOutOfRangeException` após a raiz) nesta sessão; a leitura do nó da espécie 4 funcionou via leitura manual dos 4 primeiros bytes. Suficiente para documentar o formato; para extração real (Opção A) o parser precisa ser refeito com as galhas corretas.

### 1.7 Icons persistentes: o `DrawDir` e o `TotalFrames`

`iconSheet.DrawDir(...)` usa `DirSheet` com `dirs=0` (não direcional) e `currentFrame = TotalFrameTick / STATUS_FRAME_LENGTH % TotalFrames`. Ou seja, o ícone é uma animação 16×16 comum, sem direção.

---

## 2. O que o POMD IDLE tem hoje (medido, não suposto)

### 2.1 renderer.js já lê e **calcula** os marcadores — mas nunca consome

`_obterDadosQuadro` (linhas ~184–201 de `src/world/renderer.js`):

```js
const offsets = this._recortarImagem(offsetsSheet, …);
const marcadores = offsets ? {
  centroCorpo: this._acharMarcador(..., "centroCorpo"),  // verde puro (g>0, r=b=0); fallback g>0
  maoEsquerda: this._acharMarcador(..., "maoEsquerda"),  // vermelho puro (r>0, g=b=0); fallback r>0
  maoDireita:  this._acharMarcador(..., "maoDireita"),   // azul puro (b>0, r=g=0); fallback b>0
  cabeca:      this._acharMarcador(..., "cabeca")        // preto (0,0,0) exato
} : {};
const ancoraSombra = sombras ? this._acharMarcador(..., "ancoraSombra") : null; // branco exato
```

- `_acharMarcador` varre a célula em coordenadas canto-superior-esquerdo e retorna `{x, y}` do **primeiro** pixel compatível.
- `_obterGeometria` (linhas ~212–246): centraliza o frame no tile 24×24 (`offsetX=(largura-24)/2`, `offsetY=(altura-24)/2`, **não** alinha pela base), e usa **apenas** `ancoraSombra` de fato (sombra). `marcadores` (incluindo `cabeca`) é calculado e guardado em cache — **e nunca lido em nenhum outro lugar** (verificado por grep em `src/`: só `renderer.js` e o comentário-guard em `entidades.js`).
- Comentário canônico no código: *"Os Offsets identificam partes do corpo para efeitos; não deslocam o desenho."*

### 2.2 statusIcons.js ancora por constante, não pela cabeça real

`src/ui/statusIcons.js` já implementa o pipeline PMDO (estágios ↑/↓ por cor, ícone major acima da cabeça, pisca no "bump", `STATUS_FRAME_TICKS = 6` ≈ 83 ms). Mas as posições são **fixas relativas a `pixelY`** (o topo do tile 24×24), não relativas ao ponto da cabeça:

- Setas de estágio: `dy = Math.round(actor.pixelY - 32 - 4)` (linha ~107)
- Ícone de status: `dy = Math.round(actor.pixelY - def.tileH - 2)` (linha ~142)

Ou seja: a altura está correta apenas para frames de ~40 px com a cabeça no topo; frames altos/baixos (Attack 64×64, animações com flash) dessincronizam do corpo — exatamente o defeito que o canônico evita usando `frame.Offset + OffsetData[cell].Head − (0, 16)`.

Ponto positivo: o mapeamento estático (`STAGE_ICONS` → atk Red, def Green, spAtk Purple, spDef White, acc Pink, eva Yellow, `mod_speed` sem emoticon; Skull/Burn/Sleep/Freeze etc.) **já bate** com o do PMDO.

### 2.3 Por que faltam `*-Offsets.png`

O SpriteCollab (formato de fato usado pelo IDLE) **distribui apenas** `<Anim>-Anim.png`, `<Anim>-Shadow.png` e `AnimData.xml` — a comunidade não publica `*-Offsets.png`. A única origem dos marcadores são os PNGs em `data/pokemon/<Nome>/`, que estão **incompletos**:

| Pasta (`data/pokemon/`) | PNGs faltando (de `Anim/Shadow/Offsets` por animação do `AnimData.xml`) |
|---|---|
| Bulbasaur | 6 |
| Charmander | 3 (Shoot-Anim/Offsets/Shadow) |
| Cyndaquil | **77** |
| Pikachu | 0 |
| Squirtle | 3 |

- **Cyndaquil** (Gen 2): não existe em `SpriteCollab/sprite/0001..0151` (0001–0151 = Gen 1); é a **única** fonte (carregada via `data/pokemon/Cyndaquil`), e ~77 arquivos não existem lá — origem efetiva dos 404s.
- O guard `semOffsets` em `entidades.js` (linhas ~225–250) só se aplica a caminhos que contêm `"SpriteCollab"`; `data/pokemon/` passa direto → **404s no console** e sprites sem âncora.
- Charizard etc.: todas as outras espécies do Gen 1 funcionam via SpriteCollab sem `Offsets` (o pipeline tolera `offsets = null` — `marcadores = {}` — mas o cabeçalho do corpo fica sem ancoragem precisa).
- `marcadores` calculados mas não consumidos → mesmo quando o `*-Offsets.png` existe, a cabeça precisa ser usada para ancorar os ícones de status (hoje não é).

### 2.4 O que a pesquisa validou no PMDO instalado (para citar sem reler)

- `Arrow_Up_Red.dir`: int64 pngLength=724, PNG, int32 `tileW=16 tileH=16 dirs=0 totalFrames=11`.
- `mod_*.json`: mesmos nomes `Arrow_Up_*`/`Arrow_Down_*` (Red/Green/Purple/White/Pink/Yellow) + `mod_speed` vazio.
- `TEX_SIZE = 8` (`GraphicsManager.cs:116`) → persistente = cabeça − 16 px.
- `STATUS_FRAME_LENGTH = 5` (`Character.cs:2465`, `GroundChar.cs:68`).
- `StackState.Stack < 0 → DropEmoticon` (mesmo ponto de cabeça, mesmo deslocamento −16 px).
- `.chara` (ex.: 4.chara): `OffsetData` por célula; Center/Head/Hands **relativos ao centro da imagem**; `HeadFlip = (-Head.X - 1, Head.Y)` com `Flip`.

---

## 3. Como resolver no projeto — opções

### Opção A — Extrair `OffsetData` do `.chara` e gerar `offsets.json` (recomendada)

Converter o `.chara` local (ou os `Monster`/`Chara` do PMDO instalado) em um JSON por espécie/animação:

```json
{
  "species": 4,
  "frames": { "Walk": [ { "cell": 0, "head": [x, y], "center": [x, y], "leftHand": [x, y], "rightHand": [x, y], "flip": false, "offset": [x, y], "duration": n }, … ] }
}
```

Passos:
1. Ler `index.idx` (árvore `CharaIndexNode`) para posicionar o `.chara` de cada espécie.
2. Ler `.chara` com o layout canônico (`BaseSheet`→`TileSheet`→`CharSheet`): PNG → `tileW/tileH/shadowSize` → `OffsetData[]` por célula → grupos de `AnimData` (por animação, por direção).
3. Emitir `data/offsets/<SpeciesName>.json` (ou por espécie/animação) com `OffsetData` + `frame.Offset` + `Flip`.
4. No `renderer.js`: ao carregar o sheet, casar `frame → célula` e usar `head = (centro do tile + drawOffset + frame.Offset + OffsetData[cell].Head)` como âncora. No `statusIcons.js`: trocar as constantes (`pixelY - 32 - 4`, `pixelY - tileH - 2`) por `head.y - 16 - tileH/2` e centralizar X em `head.x` (canônico ± 8 px).

Vantagens: dados **canônicos** (fórmulas do ROM/PMDO), precisão por frame (inclusive Attack/hit das animações altas), sem inventar marcadores; desbloqueia de quebra a correção do BUG-006 (âncoras de sprite).
Desvantagens: precisa reescrever o parser do `index.idx` (a versão local quebrou no re-walk) e tratar corretamente o cabeçalho não-trivial do `.chara` deste PC; ~948 espécies possíveis (começamos com Bulbasaur/Charmander/Squirtle/Cyndaquil/Pikachu — as que o IDLE usa).

### Opção B — Gerar `*-Offsets.png` no formato atual a partir do `.chara`

Manter o pipeline PNG (verdes/vermelhos/azuis/preto/branco) e gerar os PNGs ausentes a partir dos `OffsetData`:

```
Para cada frame: criar canvas fw×fh; pintar 1 px:
  preto  em (centerFrame + OffsetData[cell].Head)     // cabeca
  verde  em (centerFrame + OffsetData[cell].Center)   // centroCorpo
  vermelho em (centerFrame + OffsetData[cell].LeftHand)
  azul     em (centerFrame + OffsetData[cell].RightHand)
```

Vantagens: **zero mudança de pipeline** (renderer/entidades continuam lendo `*-Offsets.png`); corrige Cyndaquil/Charmander-Shoot/Bulbasaur/Squirtle de imediato.
Desvantagens: o `.chara` traz headers/offsets **relativos ao centro** e o renderer assume coords canto-superior-esquerdo → precisa re-centralizar (`x + fw/2, y + fh/2`) com o `frame.Offset` separado do `OffsetData`; perde-se a info por-direção e o `ShadowOffset`; a escala/âncora fica amarrada ao formato de 1-pixel-por-marcador (e o marcador de cabeça do SpriteCollab, quando existe, é **único por frame** — igual).
Observação: `Shadow.png` já é bem servido pela SpriteCollab; o problema real de âncora é o Head — B resolve o 404 e entrega a âncora de cabeça, mas **não** sozinho o alinhamento de corpo do BUG-006.

### Opção C — Fallback geométrico no `statusIcons.js` (paliativo, sem dados)

Estimar `head ≈ topo do frame + ~10–15% da altura` (ou usar o 1º marcador escuro) e ancorar aí.

Vantagens: 15 minutos; zero assets; elimina o "ícone fora do lugar" de frames baixos.
Desvantagens: impreciso (não resolve Attack/hit nem Cyndaquil); nenhum dado novo; não endereça 404s nem BUG-006. Só deve existir enquanto A/B não chegam.

### Recomendação

**A + C curto prazo** (A como plano de fundo; C como imediatamente utilizável se quiser feedback rápido), **B só se preferir não mexer no renderer**. A única fonte que contém simultaneamente Center/Head/Hands + frame.Offset + ShadowOffset por frame é o `.chara`; tudo mais é aproximação.

Ordem sugerida do piloto (baixo risco, cobre o que o IDLE usa):
1. `data/pokemon/Charmander` (Shoot faltando) e `Cyndaquil` (77 faltando) → PoC do parser → `offsets.json`.
2. `statusIcons.js`: ancorar em `head` quando existir (fallback no `pixelY` atual).
3. `renderer.js`: consumir `marcadores.cabeca` onde fizer sentido (efeitos/partículas de acerto na cabeça).
4. Medir antes/depois com um frame de Attack (64×64) e um de Idle (32×40).

---

## 4. Fora de escopo / decisões pendentes

- BUG-002 (soft-lock HP 0) e o restante do BUG-006 (alinhamento geral de sprites) seguem com correção à parte.
- Implementar ícones de status/buff no IDLE acima da cabeça exige o passo 2; se A for adotado, os ícones passam a usar o Head real imediatamente.
- `data/pokemon/*-Offsets.png` ausentes **não** são "bug de 3 arquivos" — são o efeito de uma fonte que não distribui esses dados; qualquer correção definitiva passa por `.chara` (A/B) ou aceita aproximação (C).
- Render de `?` no lugar de `!` (fonte de diálogo PMDO) e demais achados da sessão observacional não são tratados aqui.

## 6. Status da implementação (atualizado 2026-11-13)

- **V1** (implementada na sessão): âncora pela silhueta absoluta (`topoY` = primeiro pixel opaco) + folga fixa de 8 px entre o fundo do ícone e a cabeça. Funcionou, mas para sprites “blob” (Bulbasaur) o ícone ficava flutuante demais.
- **V2** (após feedback do jogador de que o ícone do Bulbasaur ficava muito acima da cabeça):
  - `_obterAncoraCabeca` passou a contar os pixels opacos **por linha** e a ancorar na primeira linha com **≥60% da largura máxima** da própria silhueta (o “joelho” onde a massa começa). Bulbasaur Idle (32×40): âncora 6→9; Charmander (32×40): 4→7. Fallback no topo absoluto se nada atingir o limiar.
  - Folga fixa do ícone reduzida de 8 px para **2 px** (constante `FOLGA_ICONES_STATUS` em `src/ui/statusIcons.js`) — o ícone fica praticamente colado no topo da cabeça. O canônico PMDO usa ~8 px (frontDraw = head − 16 px); o projeto opta conscientemente pelo respiro mínimo.
  - Verificado (headless): entrada como Bulbasaur + QUEIMADURA → ícone aparece colado ao topo da cabeça; HP tickou 18→15 corretamente; nenhum erro novo no console.
- **V3** (2026-11-13, com os `*-Offsets.png` baixados do raw oficial PMDCollab/SpriteCollab — 1.565 arquivos, 151 pastas Gen 1, nenhuma existente sobrescrita, assinatura verificada):
  - `entidades.js`: guard `semOffsets` removido — Gen 1 carrega os Offsets normalmente; Gen 2+ ainda requer baixar as pastas antes.
  - `getHeadAnchor` passou a ser **híbrido**: X vem do **marcador oficial de cabeça** (preto; canônico “black = head, used for status effect icons”; acompanha a direção do frame), Y do **joelho da silhueta (V2)**.
  - Medição decisiva no Idle do Bulbasaur (24 células): o Y oficial oscila de **4 a 23** entre frames (up=9/4/8; down=23/15/21; laterais x=4-8 ou 22-26) e, em sprites blob, fica sobre o corpo; com V3 literal (oficial puro), o ícone **cobriu o personagem inteiro** (verificado em screenshot). Por isso Y fica com a silhueta e X fica oficial.
  - Verificado (headless): Bulbasaur + QUEIMADURA (direção up) → ícone acima da cabeça, colado; Squirtle lê marcadores corretamente (cabeca=(15,10)); console sem erros novos.
  - **Folga ajustada após feedback do jogador** (ícone "muito pairando" acima da cabeça): `FOLGA_ICONES_STATUS` de 2 → **−4** (fundo do ícone sobrepõe ~4px da "tampa" da sprite; o rosto permanece visível). Cache-bust: `statusIcons.js?v=20261112_offsets_oficial_v2`. Validado em screenshot: ícone sentado na cabeça.
- Cache-busts atuais: `renderer.js?v=20261112_offsets_oficial`, `statusIcons.js?v=20261112_offsets_oficial`, `entidades.js?v=20261112_offsets_oficial`.
- Ainda em aberto: exatidão 1:1 (Opção A, `.chara`), Cyndaquil (Gen 2 sem Offsets locais — mapeado para `data/pokemon/Cyndaquil`, 77 PNGs faltando), e BUG-002/BUG-006.

## 5. Referências (verificadas nesta sessão ou na anterior)

- RogueEssence sources: `Content/TileSheet.cs`, `Content/BaseSheet.cs`, `Content/Indices/CharaIndex.cs`, `Content/Animation/Emote.cs`, `Dungeon/DSceneAction.cs` (`ProcessEmoteFX`), `Dungeon/Characters/Character.cs` (draw de ícones ~2713–2745 e ~2465), `Dungeon/Characters/CharAnimation.cs`, `Ground/GroundChar.cs`, `Content/CharSheet.cs` (4101 linhas; master ≡ commit 0.8.12 `82e1e30…`, hash `48746DBC…`).
- PMDO instalado: `Data/Status/mod_*.json` (Arrow_Up/Down por cor), `Content/Icon/Arrow_*.dir` (16×16, 11 frames), `Content/Chara/index.idx` (56956 bytes; espécie 4 em pos=44).
- Projeto: `src/world/renderer.js` (`_acharMarcador` L26–48, `_obterDadosQuadro` L146–201, `_obterGeometria` L212–246), `src/ui/statusIcons.js` (anchors L107/L142), `src/entities/entidades.js` (carregamento com Offsets ativado), `src/data/AnimDataLoader.js`, `SpriteCollab/sprite/0001–0151` (com `*-Offsets.png` completos — baixados 2026-11-12), `data/pokemon/<Nome>` (faltantes: Bulbasaur 6, Charmander 3, Cyndaquil 77, Squirtle 3).
- Para mapa geral de referências, ver `docs/MAPA-DE-REFERENCIAS.md`.
