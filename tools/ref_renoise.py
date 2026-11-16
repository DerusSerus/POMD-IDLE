# -*- coding: utf-8 -*-
r"""
ref_renoise.py — Referência Python do ReNoise do RogueElements (port bit-a-bit)
================================================================================

Fonte canônica (Regra 4):
  https://github.com/audinowho/RogueElements → RogueElements/Rand/Noise/ReNoise.cs
  (submodule "RogueElements" do repo RogueCollab/RogueEssence)

O ReNoise é um hash murmur3 x64 128 com seed = FirstSeed (h1 = h2 = seed).
O PMDO usa ReNoise(randSeed) em MapLayer.CalculateAutotiles / Map.CalculateAutotiles
(seed = rand.FirstSeed do mapa) e sorteia a VARIANTE de cada célula via
noise.Get2DUInt64(x, y) + AutoTileBase.SelectTileVariant (regra 50/25/25).

Detalhe sutil (validado no C#): Get2DUInt64 monta os 16 bytes de entrada como
x e y em BIG-endian (BitConverter.GetBytes + Array.Reverse no little-endian),
mas ToUInt64 do Hash lê cada palavra como LITTLE-endian — logo as duas
palavras do bloco são byteswap64(x) e byteswap64(y).

Uso: python tools/ref_renoise.py [n]   → imprime n vetores (seed, x, y) → h1
      para embutir como golden vectors no tools/test_temas.js.
"""

import struct
import random

M = (1 << 64) - 1
C1 = 0x87C37B91114253D5
C2 = 0x4CF5AD432745937F


def byteswap64(v):
    return struct.unpack("<Q", struct.pack(">Q", v & M))[0]


def rotl(x, k):
    return ((x << k) | (x >> (64 - k))) & M


def fmix(k):
    k ^= k >> 33
    k = (k * 0xFF51AFD7ED558CCD) & M
    k ^= k >> 33
    k = (k * 0xC4CEB9FE1A85EC53) & M
    k ^= k >> 33
    return k


def renoise_get2d(seed, x, y):
    """Réplica exata de ReNoise.Get2DUInt64(x, y) → h1 (Hash(data)[0])."""
    k1 = byteswap64(x)
    k2 = byteswap64(y)
    h1 = seed & M
    h2 = seed & M
    # corpo: 1 bloco de 16 bytes (a cauda de 0 bytes é no-op: k1=k2=0)
    a1 = (k1 * C1) & M
    a1 = (rotl(a1, 31) * C2) & M
    h1 ^= a1
    h1 = (rotl(h1, 27) + h2) & M
    h1 = (h1 * 5 + 0x52DCE729) & M
    a2 = (k2 * C2) & M
    a2 = (rotl(a2, 33) * C1) & M
    h2 ^= a2
    h2 = (rotl(h2, 31) + h1) & M
    h2 = (h2 * 5 + 0x38495AB5) & M
    # finalização (data.Length = 16)
    h1 ^= 16
    h2 ^= 16
    h1 = (h1 + h2) & M
    h2 = (h2 + h1) & M
    h1 = fmix(h1)
    h2 = fmix(h2)
    h1 = (h1 + h2) & M
    h2 = (h2 + h1) & M
    return h1


def select_tile_variant(rand_code, count):
    """Réplica exata de AutoTileBase.SelectTileVariant (regra 50/25/25)."""
    index = 0
    for _ in range(count - 1):
        if rand_code % 2 == 0:
            index += 1
            rand_code >>= 1
        else:
            break
    return index


if __name__ == "__main__":
    import sys
    n = int(sys.argv[1]) if len(sys.argv) > 1 else 6
    rng = random.Random(20261110)
    casos = [(0, 0, 0), (1, 2, 3), (42, 32, 7)]
    for _ in range(max(0, n - len(casos))):
        casos.append((rng.getrandbits(64), rng.getrandbits(31), rng.getrandbits(31)))
    print("# (seed, x, y) → Get2DUInt64 → SelectTileVariant(count=3)")
    for seed, x, y in casos[:n]:
        h = renoise_get2d(seed, x, y)
        print("    [%d, %d, %d, 0x%016Xn],  // variantes(3) = %d"
              % (seed, x, y, h, select_tile_variant(h, 3)))
