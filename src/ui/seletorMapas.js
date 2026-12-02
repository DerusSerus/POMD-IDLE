// =================================================================================
// SELETOR DE JORNADA - lista a esquerda e preview do tema a direita.
// Implementacao jogavel do prototipo docs/prototipo-mapas-2-lista-preview.html.
// Fonte dos dados: window.zoneLoader.listarDungeonsSelecionaveis(), o mesmo
// usado anteriormente pela grade de botoes em jogo.html.
// Moldura verde canonica: MenuBorder.png variante (0,0), 9-patch de 8 px,
// por cima de MenuBG.png com opacidade 0.78 (menuBolsa.js/menuPausa.js).
// Nenhuma regra de dungeon e alterada: a escolha continua chamando
// window.organizacaoEquipe.abrir(id, origem).
// =================================================================================
(function () {
  'use strict';

  const canvas = document.getElementById('dungeon-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const POR_PAGINA = 8;
  const CORES = {
    verde: '#21A521',
    verdeEscuro: '#187B18',
    verdeTexto: '#e7ffe9',
    selecao: 'rgba(0, 255, 255, 0.14)',
    fundo: '#0d1728',
    palido: '#FFCEFF',
    azul: '#8484FF',
    dourado: '#ffe6a8',
    cinza: '#9fc8d8'
  };

  const CAMINHOS = {
    borda: 'assets/ui/pmdo/MenuBorder.png',
    fundo: 'assets/ui/pmdo/MenuBG.png'
  };
  const imagens = {};
  const cachePortraits = {};

  let dungeons = [];
  let origem = 'lider';
  let pagina = 0;
  let selecionado = 0;
  let dungeonAtualId = null;
  const areas = { linhas: [], anterior: null, proxima: null, entrar: null, jornada: null, voltar: null };

  for (const chave of Object.keys(CAMINHOS)) {
    const img = new Image();
    img.onload = () => { imagens[chave] = img; desenhar(); };
    img.src = CAMINHOS[chave];
  }

  function novePatch(img, x, y, w, h, sx, sy, sw, sh) {
    const t = 8;
    ctx.drawImage(img, sx, sy, t, t, x, y, t, t);
    ctx.drawImage(img, sx + sw - t, sy, t, t, x + w - t, y, t, t);
    ctx.drawImage(img, sx, sy + sh - t, t, t, x, y + h - t, t, t);
    ctx.drawImage(img, sx + sw - t, sy + sh - t, t, t, x + w - t, y + h - t, t, t);
    ctx.drawImage(img, sx + t, sy, sw - 2 * t, t, x + t, y, w - 2 * t, t);
    ctx.drawImage(img, sx + t, sy + sh - t, sw - 2 * t, t, x + t, y + h - t, w - 2 * t, t);
    ctx.drawImage(img, sx, sy + t, t, sh - 2 * t, x, y + t, t, h - 2 * t);
    ctx.drawImage(img, sx + sw - t, sy + t, t, sh - 2 * t, x + w - t, y + t, t, h - 2 * t);
    ctx.drawImage(img, sx + t, sy + t, sw - 2 * t, sh - 2 * t, x + t, y + t, w - 2 * t, h - 2 * t);
  }

  function painel(x, y, w, h, ativo) {
    ctx.save();
    if (imagens.fundo) {
      ctx.globalAlpha = 0.78;
      novePatch(imagens.fundo, x, y, w, h, 0, 0, 24, 24);
      ctx.globalAlpha = 1;
    } else {
      ctx.fillStyle = 'rgba(32,32,32,0.78)';
      ctx.fillRect(x, y, w, h);
    }
    if (ativo) {
      ctx.fillStyle = CORES.selecao;
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
    }
    if (imagens.borda) {
      const refBorda = (typeof window !== 'undefined' && window.menuBolsa) ? window.menuBolsa : null;
      const ox = (Math.max(0, Math.min(4, Math.trunc(Number(refBorda && refBorda.bordaEstilo) || 0)))) * 24;
      const oy = (Math.max(0, Math.min(2, Math.trunc(Number(refBorda && refBorda.bordaFlash) || 0)))) * 24;
      novePatch(imagens.borda, x, y, w, h, ox, oy, 24, 24);
    } else {
      ctx.strokeStyle = '#2fa84f';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
    ctx.restore();
  }

  function texto(valor, x, y, tamanho, cor, alinhamento, baseline) {
    ctx.save();
    ctx.font = (tamanho || 7) + "px 'Press Start 2P', monospace";
    ctx.textAlign = alinhamento || 'left';
    ctx.textBaseline = baseline || 'top';
    ctx.fillStyle = cor || CORES.verdeTexto;
    ctx.fillText(String(valor), x, y);
    ctx.restore();
  }

  function quebrar(valor, larguraMaxima, tamanho) {
    ctx.save();
    ctx.font = (tamanho || 7) + "px 'Press Start 2P', monospace";
    const palavras = String(valor).split(/\s+/);
    const linhas = [];
    let atual = '';
    for (const palavra of palavras) {
      const tentativa = atual ? atual + ' ' + palavra : palavra;
      if (ctx.measureText(tentativa).width > larguraMaxima && atual) {
        linhas.push(atual);
        atual = palavra;
      } else {
        atual = tentativa;
      }
    }
    if (atual) linhas.push(atual);
    ctx.restore();
    return linhas;
  }

  function balao(x, y, w, h, linhas, opcoes) {
    const cfg = opcoes || {};
    const listaLinhas = Array.isArray(linhas) ? linhas : [String(linhas)];
    painel(x, y, w, h, cfg.selecionado);
    const tamanho = cfg.tamanho || 7;
    const passo = tamanho + 6;
    const inicio = Math.max(6, Math.floor((h - listaLinhas.length * passo) / 2));
    for (let i = 0; i < listaLinhas.length; i++) {
      texto(listaLinhas[i], x + 10, y + inicio + i * passo, tamanho,
        i === 0 && cfg.selecionado ? CORES.dourado : (cfg.cor || CORES.verdeTexto));
    }
  }

  function botao(x, y, w, h, rotulo, ativo) {
    areas[rotulo === 'ANTERIOR' ? 'anterior' : rotulo === 'PROXIMA' ? 'proxima' : rotulo === 'ENTRAR' ? 'entrar' : rotulo === 'JORNADA' ? 'jornada' : 'voltar'] = { x, y, w, h };
    painel(x, y, w, h, !!ativo);
    texto(rotulo, x + w / 2, y + Math.max(5, Math.floor((h - 7) / 2)), 7,
      ativo ? CORES.dourado : CORES.verdeTexto, 'center');
  }

  // ===========================================================================
  // PREVIA COM OS TILES REAIS DO TEMA.
  // Porta exata da logica canonica de tools/preview_temas.html, que por sua
  // vez replica o dungeon.js: autotiling da camada de parede/chao sobre um
  // mock pequeno, variantes decorativas escolhidas pelo ReNoise e recorte
  // do mini-sheet assets/tiles/temas/<id>.png (433x612, pitch 25, tiles 24).
  // A dungeon ja fornece temaId (B1F) em listarDungeonsSelecionaveis().
  // ===========================================================================
  const MANIFESTO = window.TEMAS_MANIFEST;
  const TEMAS = (MANIFESTO && Array.isArray(MANIFESTO.temas)) ? MANIFESTO.temas : [];
  const VERSAO_TEMAS = encodeURIComponent(MANIFESTO?.versao || '1');
  const cacheTemas = {};
  let temaPreviaAtual = null;

  const POS = { SE: [0, 0], S: [1, 0], SO: [2, 0], L: [0, 1], Centro: [1, 1], O: [2, 1], NE: [0, 2], N: [1, 2], NO: [2, 2] };
  const POSQ = { QSE: [3, 0], QSO: [4, 0], QNE: [3, 1], QNO: [4, 1] };
  const POSB = { BCima: [3, 0], BDir: [4, 0], BEsq: [3, 1], BBaixo: [4, 1] };
  const POSR = {
    FinaH: [3, 2], FinaV: [4, 2], Pilar: [0, 3], PontaBaixo: [1, 3], PontaEsq: [2, 3],
    PontaCima: [3, 3], PontaDir: [4, 3], DobraVSO: [0, 4], DobraVNO: [1, 4],
    DobraVNE: [2, 4], DobraVSE: [3, 4], DobraHNO: [4, 4], DobraHNE: [0, 5]
  };
  const PAPEL_PAREDE = {
    0xFF: 'Centro', 0x6E: 'N', 0x9B: 'S', 0xCD: 'L', 0x37: 'O',
    0x26: 'NO', 0x4C: 'NE', 0x13: 'SO', 0x89: 'SE',
    0xDF: 'QNO', 0xBF: 'QNE', 0xEF: 'QSO', 0x7F: 'QSE',
    0x00: 'Pilar', 0x01: 'PontaBaixo', 0x02: 'PontaEsq', 0x04: 'PontaCima', 0x08: 'PontaDir',
    0x05: 'FinaV', 0x0A: 'FinaH',
    0x17: 'DobraVSO', 0x27: 'DobraVNO', 0x4D: 'DobraVNE', 0x8D: 'DobraVSE',
    0x2E: 'DobraHNO', 0x4E: 'DobraHNE'
  };
  const XB = 9, YB = 163, PITCH = 25, SALTO_P = 75, SALTO_C = 300;
  // Recorte 12x5 do MOCK canonico: sala com quinas e corredor vertical.
  const MOCK_PREVIA = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
    [1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 1, 0, 1, 1, 1, 1, 1, 1]
  ];

  const ehChao = (m, x, y) => y >= 0 && y < m.length && x >= 0 && x < m[0].length && m[y][x] === 0;
  function mascaraParede(m, x, y) {
    const p = (xx, yy) => !ehChao(m, xx, yy);
    let k = 0;
    if (p(x, y + 1)) k |= 0x01;
    if (p(x - 1, y)) k |= 0x02;
    if (p(x, y - 1)) k |= 0x04;
    if (p(x + 1, y)) k |= 0x08;
    if ((k & 0x03) === 0x03 && p(x - 1, y + 1)) k |= 0x10;
    if ((k & 0x06) === 0x06 && p(x - 1, y - 1)) k |= 0x20;
    if ((k & 0x0C) === 0x0C && p(x + 1, y - 1)) k |= 0x40;
    if ((k & 0x09) === 0x09 && p(x + 1, y + 1)) k |= 0x80;
    return k;
  }
  function chaveParede(m, x, y) {
    return PAPEL_PAREDE[mascaraParede(m, x, y)] || 'Centro';
  }
  function chaveChao(m, x, y) {
    const pC = !ehChao(m, x, y - 1), pB = !ehChao(m, x, y + 1);
    const pE = !ehChao(m, x - 1, y), pD = !ehChao(m, x + 1, y);
    if (pC && pE && !pB && !pD) return 'NO';
    if (pC && pD && !pB && !pE) return 'NE';
    if (pB && pE && !pC && !pD) return 'SO';
    if (pB && pD && !pC && !pE) return 'SE';
    if (pC && !pB) return 'S';
    if (pB && !pC) return 'N';
    if (pE && !pD) return 'L';
    if (pD && !pE) return 'O';
    const pNO = !ehChao(m, x - 1, y - 1), pNE = !ehChao(m, x + 1, y - 1);
    const pSO = !ehChao(m, x - 1, y + 1), pSE = !ehChao(m, x + 1, y + 1);
    if (!pC && !pB && !pE && !pD) {
      if (pNO && pNE && !pSO && !pSE) return 'BCima';
      if (pSO && pSE && !pNO && !pNE) return 'BBaixo';
      if (pNO && pSO && !pNE && !pSE) return 'BEsq';
      if (pNE && pSE && !pNO && !pSO) return 'BDir';
    }
    return 'Centro';
  }

  // ReNoise canônico do RogueEssence (murmur3 x64 128), seed fixa de previa.
  const M64 = (1n << 64n) - 1n;
  const rotl64 = (v, k) => ((v << k) | (v >> (64n - k))) & M64;
  const fmix64 = k => {
    k ^= k >> 33n;
    k = (k * 0xFF51AFD7ED558CCDn) & M64;
    k ^= k >> 33n;
    k = (k * 0xC4CEB9FE1A85EC53n) & M64;
    k ^= k >> 33n;
    return k;
  };
  const bswap64 = v => {
    let r = 0n;
    for (let i = 0n; i < 8n; i++) r |= ((v >> (i * 8n)) & 0xFFn) << (56n - i * 8n);
    return r;
  };
  function renoiseGet2D(seed, x, y) {
    const C1 = 0x87C37B91114253D5n, C2 = 0x4CF5AD432745937Fn;
    const k1 = bswap64(BigInt.asUintN(64, BigInt(x)));
    const k2 = bswap64(BigInt.asUintN(64, BigInt(y)));
    let h1 = seed & M64, h2 = seed & M64;
    let a1 = (k1 * C1) & M64;
    a1 = (rotl64(a1, 31n) * C2) & M64;
    h1 ^= a1;
    h1 = (((rotl64(h1, 27n) + h2) & M64) * 5n + 0x52DCE729n) & M64;
    let a2 = (k2 * C2) & M64;
    a2 = (rotl64(a2, 33n) * C1) & M64;
    h2 ^= a2;
    h2 = (((rotl64(h2, 31n) + h1) & M64) * 5n + 0x38495AB5n) & M64;
    h1 ^= 16n; h2 ^= 16n;
    h1 = (h1 + h2) & M64; h2 = (h2 + h1) & M64;
    h1 = fmix64(h1); h2 = fmix64(h2);
    h1 = (h1 + h2) & M64; h2 = (h2 + h1) & M64;
    return h1;
  }
  const SEED_PREVIA = 20261110n;
  function varianteDe(x, y, n) {
    if (n < 2) return 0;
    let r = renoiseGet2D(SEED_PREVIA, x, y), v = 0;
    for (let i = 0; i < n - 1; i++) {
      if (r % 2n === 0n) { v++; r >>= 1n; } else break;
    }
    return v;
  }
  const nVariantes = (tema, tipo, papel) =>
    (tema?.var && tema.var[tipo] && tema.var[tipo][papel]) || 1;
  function src(papel, tipo, v) {
    const c = POS[papel] || POSQ[papel] || POSB[papel] || POSR[papel];
    return [XB + c[0] * PITCH + (tipo === 'parede' ? SALTO_P : SALTO_C), YB + (c[1] + 6 * v) * PITCH];
  }

  function desenharTilesTema(img, tema, x0, y0) {
    for (let y = 0; y < MOCK_PREVIA.length; y++) {
      for (let x = 0; x < MOCK_PREVIA[y].length; x++) {
        const chao = MOCK_PREVIA[y][x] === 0;
        const papel = chao ? chaveChao(MOCK_PREVIA, x, y) : chaveParede(MOCK_PREVIA, x, y);
        const tipo = chao ? 'chao' : 'parede';
        const s = src(papel, tipo, varianteDe(x, y, nVariantes(tema, tipo, papel)));
        ctx.drawImage(img, s[0], s[1], 24, 24, x0 + x * 24, y0 + y * 24, 24, 24);
      }
    }
  }

  function previa(d) {
    const x = 314, y = 266, w = 314, h = 148;
    painel(x, y, w, h);
    const id = String(d.temaId || d.tema || '');
    const tema = TEMAS.find(t => t.id === id) || null;
    temaPreviaAtual = id;
    const x0 = x + 8 + Math.floor((w - 16 - 288) / 2);
    const y0 = y + 8 + Math.floor((h - 16 - 120) / 2);
    const registro = cacheTemas[id];

    if (registro?.estado === 'ok') {
      desenharTilesTema(registro.img, tema, x0, y0);
    } else if (registro?.estado === 'erro' || !tema) {
      texto('PREVIA INDISPONIVEL', x0 + 60, y0 + 48, 6, CORES.cinza);
    } else {
      texto('CARREGANDO TEMA...', x0 + 58, y0 + 48, 6, CORES.cinza);
      if (!registro) {
        const img = new Image();
        cacheTemas[id] = { img, estado: 'carregando' };
        img.onload = () => {
          cacheTemas[id].estado = 'ok';
          if (temaPreviaAtual === id) desenhar();
        };
        img.onerror = () => {
          cacheTemas[id].estado = 'erro';
          if (temaPreviaAtual === id) desenhar();
        };
        img.src = 'assets/tiles/temas/' + encodeURIComponent(id) + '.png?v=' + VERSAO_TEMAS;
      }
    }
  }

  // Especies ativas da dungeon na ordem do zone_spawns.json: a equipe da zona
  // filtrada por GERACOES_ATIVAS, a mesma regra usada por
  // listarDungeonsSelecionaveis() para contar totalEspecies. Duplicatas sao
  // removidas porque a mesma especie pode aparecer em varios pisos.
  function pokemonsDaDungeon(d) {
    const zona = window.zoneLoader?.obterZonaPorId?.(d?.id);
    const gens = window.zoneLoader?.GERACOES_ATIVAS || [];
    const vistos = new Set();
    const lista = [];
    for (const e of (zona?.equipe || [])) {
      if (!gens.includes(e.gen) || !e.chave) continue;
      const nome = String(e.nome || e.especie || '');
      if (!nome || vistos.has(nome)) continue;
      vistos.add(nome);
      lista.push({ nome, dex: Number(e.dex) || 0 });
    }
    return lista;
  }

  // Portrait canonico do SpriteCollab: SpriteCollab/portrait/<dex 4 digitos>/Normal.png
  // (40x40 RGBA). Carga unica por dex e redesenho somente se a dungeon aberta
  // ainda for a mesma; sem arquivo, mostra um quadrado de reserva.
  function desenharPortrait(p, x, y) {
    const dex = String(p.dex).padStart(4, '0');
    const registro = cachePortraits[dex];
    if (registro?.estado === 'ok') {
      ctx.drawImage(registro.img, x, y, 30, 30);
      return;
    }
    ctx.fillStyle = '#1d3326';
    ctx.fillRect(x, y, 30, 30);
    ctx.strokeStyle = CORES.cinza;
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, 29, 29);
    if (!registro) {
      const img = new Image();
      const dungeonNoPedido = dungeonAtualId;
      cachePortraits[dex] = { img, estado: 'carregando' };
      const concluir = estado => {
        cachePortraits[dex].estado = estado;
        if (dungeonAtualId === dungeonNoPedido) desenhar();
      };
      img.onload = () => concluir('ok');
      img.onerror = () => concluir('erro');
      img.src = 'SpriteCollab/portrait/' + dex + '/Normal.png';
    }
  }

  function selecionar(indice) {
    if (indice < 0 || indice >= dungeons.length) return;
    selecionado = indice;
    desenhar();
  }

  function desenhar() {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    texto('SELECAO DE JORNADA', 248, 19, 9, CORES.dourado, 'center', 'middle');
    texto('A BASE DA CASA', 8, 464, 6, CORES.cinza);

    painel(12, 32, 292, 382);
    areas.linhas = [];
    const inicio = pagina * POR_PAGINA;
    const visiveis = dungeons.slice(inicio, inicio + POR_PAGINA);
    for (let i = 0; i < visiveis.length; i++) {
      const d = visiveis[i];
      const indice = inicio + i;
      const r = { x: 20, y: 40 + i * 45, w: 276, h: 44 };
      areas.linhas.push({ ...r, indice });
      balao(r.x, r.y, r.w, r.h, [
        String(d.nome).toUpperCase(),
        'LV ' + (Number(d.nivelPMDO) || 0)
      ], { tamanho: 6, selecionado: selecionado === indice });
    }

    const atual = dungeons[selecionado] || dungeons[inicio] || null;
    dungeonAtualId = atual?.id || null;
    if (atual) {
      painel(314, 32, 314, 230);
      balao(326, 44, 290, 34, [String(atual.nome).toUpperCase()],
        { tamanho: 7, selecionado: true });
      texto('NIVEL RECOMENDADO  ' + (Number(atual.nivelPMDO) || 0), 326, 84, 7, CORES.verdeTexto);
      texto('ANDARES            ' + (Number(atual.maxAndar) || 1), 326, 98, 7, CORES.verdeTexto);
      texto('POKEMON DO MAPA', 326, 114, 6, CORES.dourado);
      const pokes = pokemonsDaDungeon(atual);
      const limite = 8;
      for (let i = 0; i < Math.min(pokes.length, limite); i++) {
        const col = i % 3;
        const lin = Math.floor(i / 3);
        const cx = 326 + col * 96;
        const cy = 124 + lin * 33;
        desenharPortrait(pokes[i], cx, cy);
        texto(pokes[i].nome.toUpperCase().slice(0, 11), cx + 33, cy + 11, 5, CORES.verdeTexto);
      }
      if (pokes.length > limite) {
        texto('+ ' + (pokes.length - limite) + ' OUTROS', 551, 224, 6, CORES.cinza);
      } else if (!pokes.length) {
        texto('NENHUM ATIVO', 326, 124, 6, CORES.cinza);
      }
      previa(atual);
    }

    const totalPaginas = Math.max(1, Math.ceil(dungeons.length / POR_PAGINA));
    areas.anterior = { x: 20, y: 424, w: 130, h: 32 };
    areas.proxima = { x: 162, y: 424, w: 130, h: 32 };
    areas.entrar = { x: 420, y: 424, w: 200, h: 32 };
    areas.jornada = { x: 486, y: 8, w: 68, h: 22 };
    areas.voltar = { x: 560, y: 8, w: 68, h: 22 };
    painel(areas.anterior.x, areas.anterior.y, areas.anterior.w, areas.anterior.h);
    texto('ANTERIOR', 85, 440, 7, pagina === 0 ? CORES.cinza : CORES.verdeTexto, 'center', 'middle');
    painel(areas.proxima.x, areas.proxima.y, areas.proxima.w, areas.proxima.h);
    texto('PROXIMA', 227, 440, 7, pagina >= totalPaginas - 1 ? CORES.cinza : CORES.verdeTexto, 'center', 'middle');
    painel(areas.entrar.x, areas.entrar.y, areas.entrar.w, areas.entrar.h, !!atual);
    texto('ENTRAR', 520, 440, 7, atual ? CORES.dourado : CORES.cinza, 'center', 'middle');
    painel(areas.jornada.x, areas.jornada.y, areas.jornada.w, areas.jornada.h);
    texto('JORNADA', 520, 19, 6, CORES.verdeTexto, 'center', 'middle');
    painel(areas.voltar.x, areas.voltar.y, areas.voltar.w, areas.voltar.h);
    texto('VOLTAR', 594, 19, 6, CORES.verdeTexto, 'center', 'middle');
    texto('PAGINA ' + (pagina + 1) + '/' + totalPaginas, 320, 464, 6, CORES.cinza, 'center');
  }

  function dentro(x, y, r) {
    return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  }

  function abrir(lista, origemSelecao) {
    dungeons = Array.isArray(lista) ? lista : [];
    origem = origemSelecao === 'lobby' ? 'lobby' : 'lider';
    pagina = 0;
    selecionado = dungeons.length ? 0 : -1;
    const titulo = document.querySelector('#tela-selecao > h2');
    if (titulo) titulo.style.display = 'none';
    desenhar();
  }

  canvas.addEventListener('click', function (evento) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const x = Math.round((evento.clientX - r.left) * canvas.width / r.width);
    const y = Math.round((evento.clientY - r.top) * canvas.height / r.height);

    if (dentro(x, y, areas.voltar)) {
      window.voltarSelecaoLider?.();
      return;
    }
    if (dentro(x, y, areas.jornada)) {
      window.organizacaoEquipe?.abrir?.(null, origem);
      return;
    }
    const totalPaginas = Math.max(1, Math.ceil(dungeons.length / POR_PAGINA));
    if (dentro(x, y, areas.anterior) && pagina > 0) {
      pagina--;
      selecionar(pagina * POR_PAGINA);
      return;
    }
    if (dentro(x, y, areas.proxima) && pagina < totalPaginas - 1) {
      pagina++;
      selecionar(pagina * POR_PAGINA);
      return;
    }
    if (dentro(x, y, areas.entrar)) {
      const d = dungeons[selecionado];
      if (d) window.organizacaoEquipe?.abrir?.(d.id, origem);
      return;
    }
    for (const area of areas.linhas) {
      if (dentro(x, y, area)) {
        selecionar(area.indice);
        return;
      }
    }
  });

  window.seletorMapas = {
    abrir,
    desenhar,
    selecionar,
    obterEstado: () => ({ pagina, selecionado, total: dungeons.length, origem, id: dungeons[selecionado]?.id || null })
  };

  if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenhar);
})();
