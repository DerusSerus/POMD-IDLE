# -*- coding: utf-8 -*-
r"""
gerar_temas.py — Gerador offline de mini-sheets de tileset por tema (PMDO → POMD IDLE)
=====================================================================================

Fontes canônicas (Regra 4 — tudo validado no código do RogueEssence/RogueElements):
  - RogueEssence/Dungeon/Maps/MapLayer.cs :: CalculateAutotiles
      → polaridade dos bits: bit LIGADO = vizinho é do MESMO terreno
        (fora do mapa = mesmo terreno); seed de variante = rand.FirstSeed do mapa
  - RogueEssence/Dungeon/Tiles/AutoTileAdjacent.cs :: GetTileVariants
      → 48 máscaras canônicas no switch, default → TilexFF (Centro)
      → 0x01=Baixo, 0x02=Esquerda, 0x04=Cima, 0x08=Direita,
        0x10=SO, 0x20=NO, 0x40=NE, 0x80=SE (diagonal só conta com os 2 cardeais)
      → VARIANTE por célula: AutoTileBase.SelectTileVariant(
           ReNoise.Get2DUInt64(x, y), count) — regra 50/25/25 (count=3)
  - RogueElements/Rand/Noise/ReNoise.cs (submodule do RogueEssence)
      → murmur3 x64 128, seed = FirstSeed; port JS bit-a-bit no dungeon.js,
        validado contra tools/ref_renoise.py (vetores golden no test_temas.js)
  - RogueEssence/Dev/ImportHelper.cs :: SaveTileSheet
      → pacote .tile = [int32 TileSize=24][int32 N][N × (int32 X, int32 Y, int64 PosAbs)]
        + registros PNG deduplicados: em cada PosAbs, [int64 Tamanho][stream PNG]
        (validado no arquivo real: int64@20344 = 618 = stream 20352→20970)
  - PMDO Data/AutoTile/<tema>_wall.json e <tema>_floor.json (474 JSONs canônicos)

Regras do projeto:
  - A pasta do PMDO é LIDA e NUNCA ESCRITA (read-only estrito).
  - Escreve apenas em: F:\POMD IDLE\assets\tiles\temas\, F:\POMD IDLE\tools\.
  - Geometria do mini-sheet = IDÊNTICA à extração de src/world/dungeon.js
    (xBase=9, yBase=163, pitch=25, saltoParede=75, saltoChao=300, células 24×24)
    → o runtime lê os temas sem NENHUMA mudança de coordenadas.

Mapeamento papel → mask (bit = vizinho do MESMO terreno):
  Parede (26 papéis — 100% canônico nas máscaras que ocorrem nos mapas):
           N=0x6E  S=0x9B  L=0xCD  O=0x37  Centro=0xFF
           NO=0x26 NE=0x4C SO=0x13 SE=0x89
           QNO=0xDF QNE=0xBF QSO=0xEF QSE=0x7F  ← QUINAS DE PAREDE
           Pilar=0x00 PontaBaixo=0x01 PontaEsq=0x02 PontaCima=0x04 PontaDir=0x08
           FinaV=0x05 FinaH=0x0A              ← PAREDES FINAS (1 SQM de espessura)
           DobraVSO=0x17 DobraVNO=0x27 DobraVNE=0x4D DobraVSE=0x8D
           DobraHNO=0x2E DobraHNE=0x4E         ← JUNÇÕES DE PAREDE FINA
  Chão (13 papéis — simplificações de corredor PERMANECEM acordadas):
           N=0x6E  S=0x9B  L=0xCD  O=0x37  Centro=0xFF
           NO=0x89 NE=0x13 SO=0x4C SE=0x26   ← cantos ESPELHADOS 180°
           BCima=0x9F BBaixo=0x6F BEsq=0xCF BDir=0x3F ← BOCAS DE CORREDOR
  (O papel é relativo à região: parede e chão olham a região de lados opostos.)
  Máscaras fora da tabela → Centro (default canônico TilexFF do GetTileVariants.)

PAREDES FINAS (Tilex05/0A — o bug reportado: parede de 1 SQM perto de
  corredor renderizava faces N/O erradas): FinaV = parede só em cima+baixo
  (0x05), FinaH = só esquerda+direita (0x0A). Juntas com Pilar (0x00),
  pontas (0x01/02/04/08 — 1 cardeal) e dobras (0x17/27/4D/8D/2E/4E —
  junções em L/T de paredes finas), cobrem TODAS as máscaras de parede que
  ocorrem nos mapas (diagnóstico de 500 mapas: 25 máscaras; as 12 raras
  somam 0,04% das células). Cobertura no dataset: 159/159 temas.
QUINAS DE PAREDE (Tilex7F/BF/DF/EF — corrigem o "canto cortado" das salas):
  célula de parede diagonal ao canto da sala — os 4 cardeais são parede e
  EXATAMENTE 1 diagonal é chão (a quina pertence ao canto da sala apontado
  pela diagonal aberta). ~2,7% das células de parede nos mapas reais.
BOCAS DE CORREDOR (Tilex9F/6F/CF/3F — sombras nas "bochechas" da boca):
  célula de chão na boca do corredor — os 4 cardeais são chão e o PAR de
  diagonais de um mesmo lado é parede. ~4,7% das células de chão.
Cobertura verificada: 159/159 temas de parede (quinas + 13 novos) e
155/155 temas de chão com as 4 bocas (zero exceções no dataset do PMDO).

VARIANTES DECORATIVAS (aleatoriedade canônica do PMDO):
  cada máscara pode ter até 3 variantes no JSON (dataset: 1→19577,
  2→1432, 3→1222); a escolha por célula é SelectTileVariant sobre o
  ReNoise do andar (50/25/25). O manifesto registra "var" por tema:
  {"parede": {papel: n}, "chao": {...}} — apenas papéis com n>=2
  (_legado não tem "var"). Fallback canônico: máscara ausente usa a
  lista TilexFF INTEIRA (inclusive a contagem de variantes).

Saídas:
  assets/tiles/temas/_legado.png      (recorte do tileset.png atual — B1F idêntico)
  assets/tiles/temas/<tema>.png       (mini-sheet 433×612 por tema)
  assets/tiles/temas/temas.js         (manifesto p/ o runtime: window.TEMAS_MANIFEST)
  tools/preview_temas.html            (prévia visual p/ revisão humana)
  tools/relatorio_temas.txt           (relatório de validação)
"""

import struct
import zlib
import json
import os
import sys

# -----------------------------------------------------------------------------paths
PMDO = r"C:\Users\Derus\Documents\Codex\2026-10-09\vam\outputs\PMD-Idle-Workspace\PMDOSetup\PMDO"
AUTO = os.path.join(PMDO, "Data", "AutoTile")
TILEDIR = os.path.join(PMDO, "Content", "Tile")
PROJ = r"F:\POMD IDLE"
SAIDA = os.path.join(PROJ, "assets", "tiles", "temas")
TILESET_ATUAL = os.path.join(PROJ, "assets", "tiles", "tileset.png")
VERSAO = "20261110_mascaras_raras_variantes"

# -------------------------------------------------------------------geometria (dungeon.js)
XB, YB, PITCH, TW, TH = 9, 163, 25, 24, 24
SALTO_PAREDE, SALTO_CHAO = 75, 300
LARG = XB + 4 * PITCH + SALTO_CHAO + TW   # 433 (colunas 3-4 = quinas/bocas)
# Mini-sheet v2: grade base 5 colunas × 6 fileiras por tipo; variantes V1/V2
# espelham a base nas fileiras +6 (+150px) e +12 (+300px). Fileira máxima
# usada = 17 (V2 da row 5 de parede) → ALT = 612. O bloco de chão segue
# 3×3 + bocas nas fileiras 0-1 (variantes nas fileiras 6-8/12-14).
ALT = YB + 17 * PITCH + TH                # 612

# Papel → (coluna, linha) no bloco 3×3 — EXATAMENTE o dict tilesParedes do dungeon.js
POS = {"SE": (0, 0), "S": (1, 0), "SO": (2, 0),
       "L": (0, 1), "Centro": (1, 1), "O": (2, 1),
       "NE": (0, 2), "N": (1, 2), "NO": (2, 2)}

# Quinas de parede (máscara 0xDF/BF/EF/7F): colunas 3-4 do bloco de parede,
# seguindo o espelhamento do bloco 3×3 (papéis S-ish na fileira 0, N-ish na
# fileira 1; L-ish na coluna 3, O-ish na coluna 4).
POS_QUINAS = {"QSE": (3, 0), "QSO": (4, 0), "QNE": (3, 1), "QNO": (4, 1)}
# Bocas de corredor de chão (máscara 0x9F/6F/CF/3F): colunas 3-4 do bloco de
# chão — nomeadas pelo lado onde o corredor conecta (BCima = corredor por cima).
POS_BOCAS = {"BCima": (3, 0), "BDir": (4, 0), "BEsq": (3, 1), "BBaixo": (4, 1)}
# 13 papéis de parede fina/ponta/junção — fileiras 2-5 do bloco de parede
# (mesma disposição do dict tilesParedes do dungeon.js):
#   row 2 cols 3-4: FinaH/FinaV | row 3: Pilar + 4 pontas
#   row 4: 4 dobras verticais + DobraHNO | row 5: DobraHNE
POS_RARAS = {"FinaH": (3, 2), "FinaV": (4, 2),
             "Pilar": (0, 3), "PontaBaixo": (1, 3), "PontaEsq": (2, 3),
             "PontaCima": (3, 3), "PontaDir": (4, 3),
             "DobraVSO": (0, 4), "DobraVNO": (1, 4), "DobraVNE": (2, 4),
             "DobraVSE": (3, 4), "DobraHNO": (4, 4),
             "DobraHNE": (0, 5)}

MASK_PAREDE = {"N": 0x6E, "S": 0x9B, "L": 0xCD, "O": 0x37, "Centro": 0xFF,
               "NO": 0x26, "NE": 0x4C, "SO": 0x13, "SE": 0x89,
               "QNO": 0xDF, "QNE": 0xBF, "QSO": 0xEF, "QSE": 0x7F,
               "Pilar": 0x00, "PontaBaixo": 0x01, "PontaEsq": 0x02,
               "PontaCima": 0x04, "PontaDir": 0x08,
               "FinaV": 0x05, "FinaH": 0x0A,
               "DobraVSO": 0x17, "DobraVNO": 0x27, "DobraVNE": 0x4D,
               "DobraVSE": 0x8D, "DobraHNO": 0x2E, "DobraHNE": 0x4E}
MASK_CHAO = {"N": 0x6E, "S": 0x9B, "L": 0xCD, "O": 0x37, "Centro": 0xFF,
             "NO": 0x89, "NE": 0x13, "SO": 0x4C, "SE": 0x26,  # cantos espelhados
             "BCima": 0x9F, "BBaixo": 0x6F, "BEsq": 0xCF, "BDir": 0x3F}


# ------------------------------------------------------------------PNG: decodificador
def png_dec(d):
    """Decodifica PNG 8-bit sem interlace (ct 0/2/3/4/6) → (w, h, rgba bytes)."""
    if d[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError("assinatura PNG ausente")
    pos = 8
    w = h = bd = ct = None
    idat = []
    plte = None
    trns = None
    while pos + 8 <= len(d):
        ln = struct.unpack(">I", d[pos:pos + 4])[0]
        typ = d[pos + 4:pos + 8]
        ch = d[pos + 8:pos + 8 + ln]
        if typ == b"IHDR":
            w, h, bd, ct, _comp, _filt, inter = struct.unpack(">IIBBBBB", ch)
            if inter != 0:
                raise ValueError("PNG entrelaçado não suportado")
        elif typ == b"PLTE":
            plte = ch
        elif typ == b"tRNS":
            trns = ch
        elif typ == b"IDAT":
            idat.append(ch)
        pos += 12 + ln
        if typ == b"IEND":
            break
    if w is None:
        raise ValueError("IHDR ausente")
    if bd != 8:
        raise ValueError("bit depth %d não suportado (esperado 8)" % bd)
    if ct not in (0, 2, 3, 4, 6):
        raise ValueError("color type %d não suportado" % ct)
    if ct == 3 and plte is None:
        raise ValueError("PNG paletizado sem PLTE")

    raw = zlib.decompress(b"".join(idat))
    ncanais = {0: 1, 2: 3, 3: 1, 4: 2, 6: 4}[ct]
    st = w * ncanais
    linhas = []
    prev = bytearray(st)
    p = 0
    for y in range(h):
        ft = raw[p]
        p += 1
        line = bytearray(raw[p:p + st])
        p += st
        if ft == 1:
            for i in range(ncanais, st):
                line[i] = (line[i] + line[i - ncanais]) & 255
        elif ft == 2:
            for i in range(st):
                line[i] = (line[i] + prev[i]) & 255
        elif ft == 3:
            for i in range(st):
                a = line[i - ncanais] if i >= ncanais else 0
                line[i] = (line[i] + ((a + prev[i]) >> 1)) & 255
        elif ft == 4:
            for i in range(st):
                a = line[i - ncanais] if i >= ncanais else 0
                b = prev[i]
                c = prev[i - ncanais] if i >= ncanais else 0
                pa = abs(b - c)
                pb = abs(a - c)
                pc = abs(a + b - 2 * c)
                pr = a if (pa <= pb and pa <= pc) else (b if pb <= pc else c)
                line[i] = (line[i] + pr) & 255
        linhas.append(line)
        prev = line

    rgba = bytearray(w * h * 4)
    for y in range(h):
        line = linhas[y]
        for x in range(w):
            i = x * ncanais
            o = (y * w + x) * 4
            if ct == 6:
                rgba[o:o + 4] = line[i:i + 4]
            elif ct == 2:
                rgba[o:o + 3] = line[i:i + 3]
                rgba[o + 3] = 255
            elif ct == 0:
                g = line[i]
                rgba[o:o + 3] = bytes((g, g, g))
                rgba[o + 3] = 255
            elif ct == 4:
                g = line[i]
                rgba[o:o + 3] = bytes((g, g, g))
                rgba[o + 3] = line[i + 1]
            elif ct == 3:
                idx = line[i]
                rgba[o:o + 3] = plte[idx * 3:idx * 3 + 3]
                rgba[o + 3] = trns[idx] if (trns is not None and idx < len(trns)) else 255
    return w, h, bytes(rgba)


# ---------------------------------------------------------------------PNG: codificador
def png_enc(w, h, rgba):
    """Codifica RGBA 8-bit → PNG (filtro 0, zlib nível 9)."""
    def chunk(t, data):
        c = struct.pack(">I", len(data)) + t + data
        return c + struct.pack(">I", zlib.crc32(t + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)
    st = w * 4
    raw = bytearray()
    for y in range(h):
        raw.append(0)
        raw += rgba[y * st:(y + 1) * st]
    return (b"\x89PNG\r\n\x1a\n"
            + chunk(b"IHDR", ihdr)
            + chunk(b"IDAT", zlib.compress(bytes(raw), 9))
            + chunk(b"IEND", b""))


# ------------------------------------------------------------------pacote .tile do PMDO
class PacoteTile(object):
    """Leitor read-only de Content/Tile/<nome>.tile (formato ImportHelper.SaveTileSheet)."""

    def __init__(self, caminho):
        with open(caminho, "rb") as f:
            self.d = f.read()
        self.tilesize, self.n = struct.unpack_from("<ii", self.d, 0)
        self.guia = {}
        off = 8
        for _ in range(self.n):
            x, y, pos = struct.unpack_from("<iiq", self.d, off)
            self.guia[(x, y)] = pos
            off += 16
        self._cache = {}

    def png_em(self, x, y):
        """RGBA 24×24 do TexLoc (x, y); None se o TexLoc não existir no guide."""
        pos = self.guia.get((x, y))
        if pos is None:
            return None
        if pos in self._cache:
            return self._cache[pos]
        # Em PosAbs: [int64 TamanhoPNG][stream PNG de TamanhoPNG bytes]
        ln = struct.unpack_from("<q", self.d, pos)[0]
        stream = self.d[pos + 8:pos + 8 + ln]
        w, h, rgba = png_dec(stream)
        if w != TW or h != TH:
            raise ValueError("tile %dx%d inesperado (esperado 24x24)" % (w, h))
        self._cache[pos] = rgba
        return rgba


_PACOTES = {}


def pacote(sheet):
    if sheet not in _PACOTES:
        caminho = os.path.join(TILEDIR, sheet + ".tile")
        if not os.path.exists(caminho):
            return None
        _PACOTES[sheet] = PacoteTile(caminho)
    return _PACOTES[sheet]


# -----------------------------------------------------------------composição de pixels
def colar(folha, rgba, dx, dy):
    """Compõe rgba 24×24 sobre a folha RGBA (alpha blending)."""
    for yy in range(TH):
        for xx in range(TW):
            si = (yy * TW + xx) * 4
            sa = rgba[si + 3]
            if sa == 0:
                continue
            di = ((dy + yy) * LARG + dx + xx) * 4
            if sa == 255:
                folha[di:di + 4] = rgba[si:si + 4]
            else:
                da = folha[di + 3]
                oa = sa + da * (255 - sa) // 255
                if oa == 0:
                    continue
                for c in range(3):
                    sc = rgba[si + c]
                    dc = folha[di + c]
                    folha[di + c] = (sc * sa + dc * da * (255 - sa) // 255) // oa
                folha[di + 3] = oa


def vazia(rgba):
    return not any(rgba[3::4])


# ----------------------------------------------------------------JSONs de AutoTile
def ler_autotile(caminho):
    with open(caminho, encoding="utf-8-sig") as f:
        d = json.load(f)
    obj = d["Object"]
    nome = (obj.get("Name") or {}).get("DefaultText", "") or ""
    tiles = obj["Tiles"]
    masks = {}
    for k, v in tiles.items():
        if k.startswith("Tilex"):
            try:
                masks[int(k[5:], 16)] = v
            except ValueError:
                pass
    return nome, masks


def resolver_variacoes(masks, mask):
    """mask → lista de variantes; cada variante = [(sheet, x, y), ...] das
    camadas. Fallback canônico do GetTileVariants: máscara ausente usa a
    lista TilexFF INTEIRA (inclusive a contagem de variantes)."""
    for m in (mask, 0xFF):
        if m in masks and masks[m]:
            variacoes = []
            for var in masks[m]:
                camadas = []
                for layer in var:
                    fr = layer["Frames"][0]
                    camadas.append((fr["Sheet"], fr["TexLoc"]["X"], fr["TexLoc"]["Y"]))
                if camadas:
                    variacoes.append(camadas)
            if variacoes:
                return variacoes, (m != mask)
    return None, True


# ------------------------------------------------------------------tema → mini-sheet
def compor_tema(tema):
    _nome_w, w_masks = ler_autotile(os.path.join(AUTO, tema + "_wall.json"))
    _nome_f, f_masks = ler_autotile(os.path.join(AUTO, tema + "_floor.json"))
    folha = bytearray(LARG * ALT * 4)
    avisos = []
    varinfo = {"parede": {}, "chao": {}}
    # (posições, masks do JSON, tabela papel→mask, salto, rótulo):
    # quinas e 13 papéis raros só existem no bloco de parede; bocas só no
    # bloco de chão.
    jobs = [(POS, w_masks, MASK_PAREDE, SALTO_PAREDE, "parede"),
            (POS, f_masks, MASK_CHAO, SALTO_CHAO, "chao"),
            (POS_QUINAS, w_masks, MASK_PAREDE, SALTO_PAREDE, "parede"),
            (POS_BOCAS, f_masks, MASK_CHAO, SALTO_CHAO, "chao"),
            (POS_RARAS, w_masks, MASK_PAREDE, SALTO_PAREDE, "parede")]
    for posicoes, masks, tabela, salto, tipo in jobs:
        for papel, (col, row) in posicoes.items():
            alvo = tabela[papel]
            variacoes, usou_fallback = resolver_variacoes(masks, alvo)
            if variacoes is None:
                avisos.append("%s %s: mask 0x%02X irrecuperável" % (tipo, papel, alvo))
                continue
            if usou_fallback:
                avisos.append("%s %s: mask 0x%02X ausente → fallback TilexFF" % (tipo, papel, alvo))
            if len(variacoes) > 3:
                # dataset canônico: máx 3 variantes por máscara — não deveria ocorrer
                avisos.append("%s %s: %d variantes (>3!) — extras descartadas" % (tipo, papel, len(variacoes)))
                variacoes = variacoes[:3]
            dx = XB + col * PITCH + salto
            ok = True
            for vi, camadas in enumerate(variacoes):
                # V1 = fileira base +6 (+150px), V2 = +12 (+300px)
                dy = YB + (row + 6 * vi) * PITCH
                for sheet, tx, ty in camadas:
                    pac = pacote(sheet)
                    rgba = pac.png_em(tx, ty) if pac else None
                    if rgba is None:
                        ok = False
                        avisos.append("%s %s v%d: PNG %s(%d,%d) indisponível" % (tipo, papel, vi, sheet, tx, ty))
                        continue
                    colar(folha, rgba, dx, dy)
            if not ok:
                return None, avisos, None
            if len(variacoes) >= 2:
                varinfo[tipo][papel] = len(variacoes)
    return bytes(folha), avisos, varinfo


def nome_bonito(tema, nome_wall):
    nome = nome_wall.strip()
    if nome.endswith(" Wall") and len(nome) > 5:
        nome = nome[:-5].strip()
    if not nome:
        nome = tema.replace("_", " ").title()
    return nome


# -------------------------------------------------------------------------tema legado
def compor_legado():
    """Recorta as células do tileset.png atual para o formato dos mini-sheets."""
    with open(TILESET_ATUAL, "rb") as f:
        w, h, px = png_dec(f.read())
    folha = bytearray(LARG * ALT * 4)

    def corta(sx, sy):
        o = bytearray(TW * TH * 4)
        for yy in range(TH):
            o[yy * TW * 4:(yy + 1) * TW * 4] = px[(sy + yy) * w * 4 + sx * 4:(sy + yy) * w * 4 + (sx + TW) * 4]
        return bytes(o)

    # Especificação de todas as células do mini-sheet: papéis clássicos ×
    # {parede, chão} + quinas (só parede) + bocas (só chão) + 13 papéis de
    # parede fina/ponta/junção (só parede).
    spec = []
    for papel, (col, row) in POS.items():
        spec.append(("parede", papel, col, row, SALTO_PAREDE))
        spec.append(("chao", papel, col, row, SALTO_CHAO))
    for papel, (col, row) in POS_QUINAS.items():
        spec.append(("parede", papel, col, row, SALTO_PAREDE))
    for papel, (col, row) in POS_BOCAS.items():
        spec.append(("chao", papel, col, row, SALTO_CHAO))
    for papel, (col, row) in POS_RARAS.items():
        spec.append(("parede", papel, col, row, SALTO_PAREDE))

    celulas = {}
    avisos = []
    for tipo, papel, col, row, salto in spec:
        celulas[(tipo, papel)] = corta(XB + col * PITCH + salto, YB + row * PITCH)

    # Cantos de chão vazios no tileset antigo (nunca usados pelo jogo até hoje)
    # recebem o Centro do mesmo tipo — sem lixo visual na nova lógica de cantos.
    for tipo in ("parede", "chao"):
        for papel in ("NO", "NE", "SO", "SE"):
            if vazia(celulas[(tipo, papel)]):
                celulas[(tipo, papel)] = celulas[(tipo, "Centro")]
                avisos.append("legado: canto %s de %s vazio → substituído pelo Centro" % (papel, tipo))

    # Quinas de parede e bocas de corredor não existem no tileset clássico:
    # recebem o Centro do mesmo tipo — o B1F mantém exatamente o visual de
    # sempre (rocha maciça nas quinas, piso liso nas bocas).
    for papel in POS_QUINAS:
        celulas[("parede", papel)] = celulas[("parede", "Centro")]
    for papel in POS_BOCAS:
        celulas[("chao", papel)] = celulas[("chao", "Centro")]
    # Os 13 papéis de parede fina/ponta/junção também não existem no tileset
    # clássico (as células novas do sheet 1038x770 seriam lixo visual):
    # recebem o Centro de parede — parede fina vira rocha maciça no B1F.
    # Variantes V1/V2 do legado ficam vazias (o manifesto não tem "var").
    for papel in POS_RARAS:
        celulas[("parede", papel)] = celulas[("parede", "Centro")]

    for tipo, papel, col, row, salto in spec:
        cel = celulas[(tipo, papel)]
        if vazia(cel) and papel == "Centro":
            avisos.append("legado: Centro de %s vazio no tileset.png!" % tipo)
        colar(folha, cel, XB + col * PITCH + salto, YB + row * PITCH)
    return bytes(folha), avisos


# ------------------------------------------------------------------------prévia HTML
HTML = """<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<title>Prévia dos Temas — POMD IDLE</title>
<style>
 body{background:#141713;color:#dfe6d8;font-family:system-ui,Segoe UI,sans-serif;padding:18px}
 h1{font-size:18px;margin:0 0 4px}
 sub-info,.sub{color:#93a58f;font-size:12px;margin-bottom:14px;display:block}
 .grade{display:flex;flex-wrap:wrap;gap:14px}
 .card{background:#1d231c;border:1px solid #3a4a38;border-radius:8px;padding:10px;width:560px}
 .card h2{font-size:13px;margin:2px 0 8px}
 .card .id{color:#8aa886;font-size:11px;font-weight:normal}
 canvas{image-rendering:pixelated;display:block;background:#000;border-radius:4px}
 .blocos{display:flex;gap:10px;margin-top:8px}
 .blocos div{font-size:10px;color:#9a9;text-align:center}
 #status{position:fixed;top:8px;right:12px;background:#000a;padding:4px 10px;border-radius:6px;font-size:12px}
</style>
</head>
<body>
<h1>Prévia dos temas gerados (26 papéis de parede + variantes 50/25/25)</h1>
<span class="sub">Renderização 100% fiel às regras de autotiling do jogo (mesma lógica do dungeon.js).
MOCK = salas/corredores (quinas QNO/QNE/QSO/QSE e bocas BCima/BBaixo/BEsq/BDir);
MOCK2 = o caso do bug do usuário (parede fina de 1 SQM: FinaH/FinaV, Pilar, PontaBaixo).
Variantes sorteadas pelo ReNoise canônico (murmur3 x64 128, seed fixa de prévia).
Abra este arquivo pelo navegador; as imagens vêm de ../assets/tiles/temas/.</span>
<div id="status">…</div>
<div class="grade" id="grade"></div>
<script>
const TEMAS = __TEMAS__;
// Mock 16x12: sala A (topo esq.) → corredor vertical → sala B (meio, larga);
// abaixo, sala D → corredor horizontal → sala C. Os 4 cantos de sala produzem
// as quinas QSE/QSO/QNO/QNE; as 4 conexões de corredor produzem BB/BCima/BDir/BEsq.
const MOCK = [
 [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
 [1,1,0,0,0,0,0,0,1,1,1,1,1,1,1,1],
 [1,1,0,0,0,0,0,0,1,1,1,1,1,1,1,1],
 [1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1],
 [1,1,1,1,1,0,1,1,1,1,1,1,1,1,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
 [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
 [1,1,0,0,0,0,1,1,1,1,0,0,0,0,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
 [1,1,0,0,0,0,1,1,1,1,0,0,0,0,1,1],
 [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];
// Mock2 16x8 — o caso do bug do usuário: parede de 1 SQM de espessura.
// Sala em cima (rows 1-4), parede fina horizontal (row 5, FinaH), corredor
// abaixo (row 6); pilar isolado (4,3) e parede fina vertical (11,3)-(11,4)
// com PontaBaixo no topo (11,3). A junção (11,5) = máscara 0x0E, fora da
// tabela → Centro (= default canônico TilexFF do GetTileVariants).
const MOCK2 = [
 [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
 [1,1,0,0,1,0,0,0,0,0,0,1,0,0,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,1,0,0,1,1],
 [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
 [1,1,0,0,0,0,0,0,0,0,0,0,0,0,1,1],
 [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];
const POS = {SE:[0,0],S:[1,0],SO:[2,0],L:[0,1],Centro:[1,1],O:[2,1],NE:[0,2],N:[1,2],NO:[2,2]};
const POSQ = {QSE:[3,0],QSO:[4,0],QNE:[3,1],QNO:[4,1]};      // quinas de parede
const POSB = {BCima:[3,0],BDir:[4,0],BEsq:[3,1],BBaixo:[4,1]}; // bocas de corredor (chão)
// 13 papéis de parede fina/ponta/junção — fileiras 2-5 do bloco de parede
// (idem dict tilesParedes do dungeon.js e POS_RARAS do gerar_temas.py).
const POSR = {FinaH:[3,2],FinaV:[4,2],Pilar:[0,3],PontaBaixo:[1,3],PontaEsq:[2,3],
 PontaCima:[3,3],PontaDir:[4,3],DobraVSO:[0,4],DobraVNO:[1,4],
 DobraVNE:[2,4],DobraVSE:[3,4],DobraHNO:[4,4],DobraHNE:[0,5]};
// Tabela máscara→papel (26 papéis). Bits (AutoTileAdjacent): 0x01=Baixo
// 0x02=Esq 0x04=Cima 0x08=Dir 0x10=SO 0x20=NO 0x40=NE 0x80=SE — bit LIGADO
// = vizinho é do MESMO terreno (parede; fora do mapa = parede). Máscara fora
// da tabela → Centro (default canônico TilexFF do GetTileVariants).
const PAPEL_PAREDE = {0xFF:'Centro',0x6E:'N',0x9B:'S',0xCD:'L',0x37:'O',
 0x26:'NO',0x4C:'NE',0x13:'SO',0x89:'SE',
 0xDF:'QNO',0xBF:'QNE',0xEF:'QSO',0x7F:'QSE',
 0x00:'Pilar',0x01:'PontaBaixo',0x02:'PontaEsq',0x04:'PontaCima',0x08:'PontaDir',
 0x05:'FinaV',0x0A:'FinaH',
 0x17:'DobraVSO',0x27:'DobraVNO',0x4D:'DobraVNE',0x8D:'DobraVSE',
 0x2E:'DobraHNO',0x4E:'DobraHNE'};
const XB=9,YB=163,PITCH=25,SALTO_P=75,SALTO_C=300;
function ehChao(m,x,y){return y>=0&&y<m.length&&x>=0&&x<m[0].length&&m[y][x]===0;}
// Máscara canônica da camada de parede (MapLayer.CalculateAutotiles): bit
// LIGADO = vizinho é do MESMO terreno; fora do mapa = parede. Diagonal só
// conta quando os 2 cardeais adjacentes E a diagonal são do mesmo terreno.
function mascaraParede(m,x,y){
 const p=(xx,yy)=>!ehChao(m,xx,yy);
 let k=0;
 if(p(x,y+1))k|=0x01;
 if(p(x-1,y))k|=0x02;
 if(p(x,y-1))k|=0x04;
 if(p(x+1,y))k|=0x08;
 if((k&0x03)===0x03&&p(x-1,y+1))k|=0x10;
 if((k&0x06)===0x06&&p(x-1,y-1))k|=0x20;
 if((k&0x0C)===0x0C&&p(x+1,y-1))k|=0x40;
 if((k&0x09)===0x09&&p(x+1,y+1))k|=0x80;
 return k;
}
function chaveParede(m,x,y){return PAPEL_PAREDE[mascaraParede(m,x,y)]||'Centro';}
function chaveChao(m,x,y){
 const pC=!ehChao(m,x,y-1),pB=!ehChao(m,x,y+1),pE=!ehChao(m,x-1,y),pD=!ehChao(m,x+1,y);
 if(pC&&pE&&!pB&&!pD)return"NO"; if(pC&&pD&&!pB&&!pE)return"NE";
 if(pB&&pE&&!pC&&!pD)return"SO"; if(pB&&pD&&!pC&&!pE)return"SE";
 if(pC&&!pB)return"S"; if(pB&&!pC)return"N"; if(pE&&!pD)return"L"; if(pD&&!pE)return"O";
 // Boca de corredor: os 4 cardeais são chão (máscara 0x9F/6F/CF/3F — nunca
 // 0x05/0x0A de corredor 1-largura) + exatamente o par de diagonais parede do
 // mesmo lado (as "bochechas" da boca). Casos raros fora disso → Centro
 // (= default canônico TilexFF).
 const pNO=!ehChao(m,x-1,y-1),pNE=!ehChao(m,x+1,y-1),pSO=!ehChao(m,x-1,y+1),pSE=!ehChao(m,x+1,y+1);
 if(!pC&&!pB&&!pE&&!pD){
  if(pNO&&pNE&&!pSO&&!pSE)return"BCima";
  if(pSO&&pSE&&!pNO&&!pNE)return"BBaixo";
  if(pNO&&pSO&&!pNE&&!pSE)return"BEsq";
  if(pNE&&pSE&&!pNO&&!pSO)return"BDir";
 }
 return"Centro";
}
// ReNoise canônico (RogueElements Rand/Noise/ReNoise.cs — murmur3 x64 128),
// port JS BigInt bit-a-bit validado contra tools/ref_renoise.py. No jogo a
// seed é a FirstSeed do andar; na prévia, uma seed fixa p/ reproducibilidade.
const M64=(1n<<64n)-1n;
const rotl64=(v,k)=>((v<<k)|(v>>(64n-k)))&M64;
const fmix64=k=>{k^=k>>33n;k=(k*0xFF51AFD7ED558CCDn)&M64;k^=k>>33n;k=(k*0xC4CEB9FE1A85EC53n)&M64;k^=k>>33n;return k;};
const bswap64=v=>{let r=0n;for(let i=0n;i<8n;i++)r|=((v>>(i*8n))&0xFFn)<<(56n-i*8n);return r;};
function renoiseGet2D(seed,x,y){
 const C1=0x87C37B91114253D5n,C2=0x4CF5AD432745937Fn;
 const k1=bswap64(BigInt.asUintN(64,BigInt(x)));
 const k2=bswap64(BigInt.asUintN(64,BigInt(y)));
 let h1=seed&M64,h2=seed&M64;
 let a1=(k1*C1)&M64;a1=(rotl64(a1,31n)*C2)&M64;h1^=a1;
 h1=(((rotl64(h1,27n)+h2)&M64)*5n+0x52DCE729n)&M64;
 let a2=(k2*C2)&M64;a2=(rotl64(a2,33n)*C1)&M64;h2^=a2;
 h2=(((rotl64(h2,31n)+h1)&M64)*5n+0x38495AB5n)&M64;
 h1^=16n;h2^=16n;
 h1=(h1+h2)&M64;h2=(h2+h1)&M64;
 h1=fmix64(h1);h2=fmix64(h2);
 h1=(h1+h2)&M64;h2=(h2+h1)&M64;
 return h1;
}
const SEED_PREVIA=20261110n;
// AutoTileBase.SelectTileVariant canônico: cada variante é metade tão
// provável quanto a anterior (50/25/25 para count=3; bit 1 encerra o loop).
function varianteDe(x,y,n){
 if(n<2)return 0;
 let r=renoiseGet2D(SEED_PREVIA,x,y),v=0;
 for(let i=0;i<n-1;i++){
  if(r%2n===0n){v++;r>>=1n;}
  else break;
 }
 return v;
}
// Nº de variantes do papel no tema (manifesto "var"; só papéis com n>=2 —
// ausente = 1). _legado não tem "var" (V1/V2 ficam vazias no sheet).
function nVariantes(t,tipo,papel){return (t.var&&t.var[tipo]&&t.var[tipo][papel])||1;}
function src(papel,tipo,v){const c=POS[papel]||POSQ[papel]||POSB[papel]||POSR[papel];return [XB+c[0]*PITCH+(tipo==='parede'?SALTO_P:SALTO_C),YB+(c[1]+6*v)*PITCH];}
function desenhaMock(img,t,canvas,mock){
 const ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=false;
 for(let y=0;y<mock.length;y++)for(let x=0;x<mock[0].length;x++){
  if(mock[y][x]===0){const papel=chaveChao(mock,x,y);const s=src(papel,'chao',varianteDe(x,y,nVariantes(t,'chao',papel)));ctx.drawImage(img,s[0],s[1],24,24,x*24,y*24,24,24);}
  else{const papel=chaveParede(mock,x,y);const s=src(papel,'parede',varianteDe(x,y,nVariantes(t,'parede',papel)));ctx.drawImage(img,s[0],s[1],24,24,x*24,y*24,24,24);}
 }
}
const grade=document.getElementById('grade');
let ok=0,falha=0;
function atualiza(){document.getElementById('status').textContent='carregados '+ok+'/'+TEMAS.length+' | falhas '+falha;}
TEMAS.forEach(function(t){
 const card=document.createElement('div');card.className='card';
 const h=document.createElement('h2');
 h.innerHTML=t.nome+' <span class="id">('+t.id+')</span>';
 card.appendChild(h);
 const mock=document.createElement('canvas');mock.width=384;mock.height=288;
 mock.style.width='384px';mock.style.height='288px';
 card.appendChild(mock);
 const mock2=document.createElement('canvas');mock2.width=384;mock2.height=192;
 mock2.style.width='384px';mock2.style.height='192px';
 card.appendChild(mock2);
 const blocos=document.createElement('div');blocos.className='blocos';
 card.appendChild(blocos);
 grade.appendChild(card);
 const img=new Image();
 img.onload=function(){
  desenhaMock(img,t,mock,MOCK);
  desenhaMock(img,t,mock2,MOCK2);
  [[SALTO_P,0,149,'paredes base (3x3 + quinas + finas)'],
   [SALTO_P,150,149,'paredes variante V1 (fileira +6)'],
   [SALTO_P,300,149,'paredes variante V2 (fileira +12)'],
   [SALTO_C,0,74,'chao base (3x3 + bocas)'],
   [SALTO_C,150,74,'chao variante V1 (fileira +6)'],
   [SALTO_C,300,74,'chao variante V2 (fileira +12)']].forEach(function(b){
   const wrap=document.createElement('div');
   const cv=document.createElement('canvas');cv.width=124;cv.height=b[2];
   cv.style.width='248px';cv.style.height=(b[2]*2)+'px';
   const c2=cv.getContext('2d');c2.imageSmoothingEnabled=false;
   c2.drawImage(img,XB+b[0],YB+b[1],124,b[2],0,0,124,b[2]);
   wrap.appendChild(cv);
   const leg=document.createElement('div');leg.textContent=b[3];
   wrap.appendChild(leg);
   blocos.appendChild(wrap);
  });
  ok++;atualiza();
 };
 img.onerror=function(){
  const p=document.createElement('p');p.style.color='#f88';
  p.textContent='ERRO ao carregar '+t.id+'.png';
  card.appendChild(p);falha++;atualiza();
 };
 img.src='../assets/tiles/temas/'+t.id+'.png';
});
atualiza();
</script>
</body>
</html>
"""


# ------------------------------------------------------------------------------main
def main():
    os.makedirs(SAIDA, exist_ok=True)

    # 1) pares wall+floor canônicos
    walls = {f[:-10] for f in os.listdir(AUTO) if f.endswith("_wall.json")}
    pares = [t for t in sorted(walls)
             if os.path.exists(os.path.join(AUTO, t + "_floor.json"))]
    print("[gerar_temas] pares wall+floor encontrados:", len(pares))

    temas = [{"id": "_legado", "nome": "Legado (atual)"}]
    relatorio = []
    gerados = 0
    pulados = 0
    temas_com_var = 0
    var_papeis = {"parede": 0, "chao": 0}

    # 2) tema legado (recorte do tileset.png atual)
    folha, avisos = compor_legado()
    with open(os.path.join(SAIDA, "_legado.png"), "wb") as f:
        f.write(png_enc(LARG, ALT, folha))
    gerados += 1
    relatorio.append("[_legado] ok" + ("".join(" | " + a for a in avisos)))

    # 3) temas do PMDO
    for i, tema in enumerate(pares):
        try:
            folha, avisos, varinfo = compor_tema(tema)
        except Exception as e:  # temaproblemático não derruba o lote
            folha, avisos, varinfo = None, ["exceção: %s" % e], None
        if folha is None:
            pulados += 1
            relatorio.append("[%s] PULADO | %s" % (tema, " | ".join(avisos)))
            continue
        with open(os.path.join(SAIDA, tema + ".png"), "wb") as f:
            f.write(png_enc(LARG, ALT, folha))
        gerados += 1
        nome_w, _ = ler_autotile(os.path.join(AUTO, tema + "_wall.json"))
        temas.append({"id": tema, "nome": nome_bonito(tema, nome_w), "var": varinfo})
        if varinfo["parede"] or varinfo["chao"]:
            temas_com_var += 1
        var_papeis["parede"] += len(varinfo["parede"])
        var_papeis["chao"] += len(varinfo["chao"])
        relatorio.append("[%s] ok%s" % (tema, "".join(" | " + a for a in avisos)))
        if (i + 1) % 25 == 0:
            print("  ... %d/%d temas compostos" % (i + 1, len(pares)))

    # 4) manifesto temas.js (script tag — funciona via file:// sem fetch/CORS)
    manifesto = {"versao": VERSAO, "total": len(temas), "temas": temas}
    js = ("// Gerado por tools/gerar_temas.py — NÃO editar à mão.\n"
          "// Fonte: PMDO Data/AutoTile (474 JSONs) + Content/Tile (*.tile).\n"
          "// Um mini-sheet 433x612 por tema (3x3 + quinas de parede + bocas de\n"
          "// corredor + 13 papéis de parede fina/ponta/junção), com variantes\n"
          "// decorativas V1/V2 nas fileiras +6/+12 de cada papel; \"var\" registra\n"
          "// o nº de variantes por papel (só papéis com n>=2; _legado não tem).\n"
          "window.TEMAS_MANIFEST = ")
    js += json.dumps(manifesto, ensure_ascii=False, separators=(",", ":")) + ";\n"
    with open(os.path.join(SAIDA, "temas.js"), "w", encoding="utf-8") as f:
        f.write(js)

    # 5) prévia HTML
    with open(os.path.join(PROJ, "tools", "preview_temas.html"), "w", encoding="utf-8") as f:
        f.write(HTML.replace("__TEMAS__", json.dumps(temas, ensure_ascii=False)))

    # 6) relatório
    with open(os.path.join(PROJ, "tools", "relatorio_temas.txt"), "w", encoding="utf-8") as f:
        f.write("RELATÓRIO DE GERAÇÃO DE TEMAS — gerar_temas.py\n")
        f.write("fonte PMDO (read-only): %s\n" % PMDO)
        f.write("geometria: %dx%d px, xBase=%d yBase=%d pitch=%d saltos %d/%d\n\n"
                % (LARG, ALT, XB, YB, PITCH, SALTO_PAREDE, SALTO_CHAO))
        f.write("pares wall+floor: %d | gerados: %d | pulados: %d\n"
                % (len(pares), gerados, pulados))
        f.write("temas com variantes V1/V2: %d/%d | papéis multi-variante: parede %d, chão %d\n\n"
                % (temas_com_var, len(pares), var_papeis["parede"], var_papeis["chao"]))
        f.write("\n".join(relatorio))
        f.write("\n")

    print("[gerar_temas] temas no manifesto: %d (legado + %d PMDO) | pulados: %d"
          % (len(temas), len(temas) - 1, pulados))
    print("[gerar_temas] variantes: %d/%d temas com V1/V2 | papéis multi-variante: parede %d, chão %d"
          % (temas_com_var, len(pares), var_papeis["parede"], var_papeis["chao"]))
    print("[gerar_temas] saídas em: %s" % SAIDA)
    print("[gerar_temas] prévia: tools/preview_temas.html | relatório: tools/relatorio_temas.txt")
    if pulados:
        print("[gerar_temas] ⚠️ temas pulados — ver relatório")
        sys.exit(1)


if __name__ == "__main__":
    main()
