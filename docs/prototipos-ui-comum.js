// Base visual compartilhada dos prototipos de lobby e de selecao de mapas.
// Nao e carregada pelo jogo: serve apenas para os HTMLs de prototipo em docs/.
// Borda verde canonica = MenuBorder.png, variante (0,0) do sheet 120x72
// (BorderStyle=0, BorderFlash=0), com 9-patch de 8 px como em menuBolsa.js.
(function () {
  'use strict';

  const PT = {};

  PT.cores = {
    verde: '#21A521',
    verdeClaro: '#5ACE5A',
    verdeEscuro: '#187B18',
    verdeTexto: '#e7ffe9',
    selecao: '#2f5f3a',
    fundo: '#0a1220',
    palido: '#FFCEFF',
    azul: '#8484FF',
    dourado: '#ffe6a8',
    cinza: '#9fc8d8'
  };

  PT.DUNGEONS = [
    { id: 'secret_garden', nome: 'Secret Garden', nivel: 5, andares: 41, tema: 'western_cave_1', especies: 43 },
    { id: 'tiny_tunnel', nome: 'Tiny Tunnel', nivel: 5, andares: 9, tema: 'tiny_meadow', especies: 3 },
    { id: 'tropical_path', nome: 'Tropical Path', nivel: 5, andares: 5, tema: 'howling_forest_1', especies: 2 },
    { id: 'bramble_woods', nome: 'Bramble Woods', nivel: 10, andares: 11, tema: 'mystifying_forest', especies: 12 },
    { id: 'faded_trail', nome: 'Faded Trail', nivel: 10, andares: 10, tema: 'tiny_meadow', especies: 3 },
    { id: 'faultline_ridge', nome: 'Faultline Ridge', nivel: 15, andares: 11, tema: 'mt_horn', especies: 2 },
    { id: 'fertile_valley', nome: 'Fertile Valley', nivel: 15, andares: 13, tema: 'purity_forest_7', especies: 5 },
    { id: 'flyaway_cliffs', nome: 'Flyaway Cliffs', nivel: 20, andares: 11, tema: 'mt_horn', especies: 3 },
    { id: 'geode_crevice', nome: 'Geode Crevice', nivel: 20, andares: 14, tema: 'lapis_cave', especies: 6 },
    { id: 'lava_floe_island', nome: 'Lava Floe Island', nivel: 20, andares: 26, tema: 'chasm_cave_1', especies: 8 },
    { id: 'overgrown_wilds', nome: 'Overgrown Wilds', nivel: 20, andares: 17, tema: 'mystifying_forest', especies: 4 },
    { id: 'trickster_woods', nome: 'Trickster Woods', nivel: 20, andares: 14, tema: 'pitfall_valley_1', especies: 6 },
    { id: 'wayward_wetlands', nome: 'Wayward Wetlands', nivel: 20, andares: 17, tema: 'waterfall_pond', especies: 9 },
    { id: 'copper_quarry', nome: 'Copper Quarry', nivel: 25, andares: 16, tema: 'rock_maze', especies: 8 },
    { id: 'depleted_basin', nome: 'Depleted Basin', nivel: 25, andares: 14, tema: 'quicksand_cave', especies: 2 },
    { id: 'moonlit_courtyard', nome: 'Moonlit Courtyard', nivel: 25, andares: 21, tema: 'wish_cave_1', especies: 4 },
    { id: 'sickly_hollow', nome: 'Sickly Hollow', nivel: 25, andares: 17, tema: 'howling_forest_2', especies: 7 },
    { id: 'ambush_forest', nome: 'Ambush Forest', nivel: 30, andares: 21, tema: 'deep_dusk_forest_1', especies: 7 },
    { id: 'castaway_cave', nome: 'Castaway Cave', nivel: 30, andares: 13, tema: 'miracle_sea', especies: 4 },
    { id: 'forsaken_desert', nome: 'Forsaken Desert', nivel: 30, andares: 5, tema: 'desert_region', especies: 5 },
    { id: 'sleeping_caldera', nome: 'Sleeping Caldera', nivel: 30, andares: 19, tema: 'steam_cave', especies: 16 },
    { id: 'thunderstruck_pass', nome: 'Thunderstruck Pass', nivel: 30, andares: 18, tema: 'lightning_field', especies: 6 },
    { id: 'relic_tower', nome: 'Relic Tower', nivel: 35, andares: 14, tema: 'temporal_unused', especies: 1 },
    { id: 'veiled_ridge', nome: 'Veiled Ridge', nivel: 35, andares: 23, tema: 'rock_path_tds', especies: 4 },
    { id: 'barren_tundra', nome: 'Barren Tundra', nivel: 40, andares: 31, tema: 'snow_path', especies: 4 },
    { id: 'snowbound_path', nome: 'Snowbound Path', nivel: 40, andares: 24, tema: 'snow_path', especies: 5 },
    { id: 'treacherous_mountain', nome: 'Treacherous Mountain', nivel: 40, andares: 21, tema: 'rock_maze', especies: 3 },
    { id: 'champions_road', nome: "Champion's Road", nivel: 50, andares: 29, tema: 'sky_ruins', especies: 5 }
  ];

  const CAMINHOS = {
    borda: '../assets/ui/pmdo/MenuBorder.png',
    fundo: '../assets/ui/pmdo/MenuBG.png',
    casa: '../assets/object/House_Normal.png',
    tapete: '../assets/object/Tile_Rescue.png',
    mesa: '../assets/object/Stump_Table_Indoors.png',
    cadeira: '../assets/object/Stump_Chair_Indoors.png',
    baul: '../assets/object/Chest.png',
    quadro: '../assets/object/Mission_Board.png',
    vaso: '../assets/object/Flowerpot_Pink.png',
    estatua: '../assets/object/Statue_Guild.png',
    placa: '../assets/object/Sign.png',
    kecleon: '../SpriteCollab/portrait/0352/Normal.png'
  };

  PT.imagens = {};
  PT.pronto = function () {
    const promessas = Object.keys(CAMINHOS).map(chave => new Promise(resolve => {
      const img = new Image();
      img.onload = () => { PT.imagens[chave] = img; resolve(); };
      img.onerror = () => { PT.imagens[chave] = null; resolve(); };
      img.src = CAMINHOS[chave];
    }));
    return Promise.all(promessas);
  };

  // 9-patch fiel ao MenuBase.Draw do RogueEssence: cantos e arestas de 8 px,
  // centro esticado. A variante verde e o bloco 24x24 na origem do sheet.
  PT.novePatch = function (ctx, img, x, y, w, h, sx, sy, sw, sh) {
    if (!img || w < 16 || h < 16) return;
    const t = 8;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, sx, sy, t, t, x, y, t, t);
    ctx.drawImage(img, sx + sw - t, sy, t, t, x + w - t, y, t, t);
    ctx.drawImage(img, sx, sy + sh - t, t, t, x, y + h - t, t, t);
    ctx.drawImage(img, sx + sw - t, sy + sh - t, t, t, x + w - t, y + h - t, t, t);
    ctx.drawImage(img, sx + t, sy, sw - 2 * t, t, x + t, y, w - 2 * t, t);
    ctx.drawImage(img, sx + t, sy + sh - t, sw - 2 * t, t, x + t, y + h - t, w - 2 * t, t);
    ctx.drawImage(img, sx, sy + t, t, sh - 2 * t, x, y + t, t, h - 2 * t);
    ctx.drawImage(img, sx + sw - t, sy + t, t, sh - 2 * t, x + w - t, y + t, t, h - 2 * t);
    ctx.drawImage(img, sx + t, sy + t, sw - 2 * t, sh - 2 * t, x + t, y + t, w - 2 * t, h - 2 * t);
  };

  PT.painel = function (ctx, x, y, w, h, opcoes) {
    const cfg = opcoes || {};
    ctx.save();
    ctx.globalAlpha = 0.78;
    PT.novePatch(ctx, PT.imagens.fundo, x, y, w, h, 0, 0, 24, 24);
    ctx.globalAlpha = 1;
    if (cfg.selecionado) {
      ctx.fillStyle = PT.cores.selecao;
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
    }
    PT.novePatch(ctx, PT.imagens.borda, x, y, w, h, 0, 0, 24, 24);
    ctx.restore();
  };

  PT.texto = function (ctx, valor, x, y, tamanho, cor, alinhamento) {
    ctx.save();
    ctx.font = (tamanho || 7) + "px 'Press Start 2P', monospace";
    ctx.textAlign = alinhamento || 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = cor || PT.cores.verdeTexto;
    ctx.fillText(String(valor), x, y);
    ctx.restore();
  };

  PT.quebrar = function (ctx, valor, larguraMaxima, tamanho) {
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
  };

  // Balao com moldura verde canonica e cauda com contorno verde.
  PT.balao = function (ctx, x, y, w, h, linhas, opcoes) {
    const cfg = opcoes || {};
    const textoLinhas = Array.isArray(linhas) ? linhas : PT.quebrar(ctx, linhas, w - 24, cfg.tamanho || 7);
    PT.painel(ctx, x, y, w, h, { selecionado: cfg.selecionado });
    if (cfg.cauda) {
      const lado = cfg.cauda;
      const p = cfg.caudaPosicao === undefined ? 0.5 : cfg.caudaPosicao;
      const ponta = 12;
      const meio = 10;
      let pontaExterna, baseA, baseB, pontaInterna, baseAI, baseBI;
      if (lado === 'baixo' || lado === 'cima') {
        const cx = x + Math.max(ponta + 8, Math.min(w - ponta - 8, w * p));
        const yBase = lado === 'baixo' ? y + h : y;
        const sinal = lado === 'baixo' ? 1 : -1;
        pontaExterna = [cx, yBase + sinal * ponta];
        baseA = [cx - ponta, yBase];
        baseB = [cx + ponta, yBase];
        pontaInterna = [cx, yBase + sinal * (ponta - 4)];
        baseAI = [cx - meio, yBase];
        baseBI = [cx + meio, yBase];
      } else {
        const cy = y + Math.max(ponta + 8, Math.min(h - ponta - 8, h * p));
        const xBase = lado === 'direita' ? x + w : x;
        const sinal = lado === 'direita' ? 1 : -1;
        pontaExterna = [xBase + sinal * ponta, cy];
        baseA = [xBase, cy - ponta];
        baseB = [xBase, cy + ponta];
        pontaInterna = [xBase + sinal * (ponta - 4), cy];
        baseAI = [xBase, cy - meio];
        baseBI = [xBase, cy + meio];
      }
      ctx.fillStyle = PT.cores.verde;
      ctx.beginPath();
      ctx.moveTo.apply(ctx, baseA);
      ctx.lineTo.apply(ctx, baseB);
      ctx.lineTo.apply(ctx, pontaExterna);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#101c2e';
      ctx.beginPath();
      ctx.moveTo.apply(ctx, baseAI);
      ctx.lineTo.apply(ctx, baseBI);
      ctx.lineTo.apply(ctx, pontaInterna);
      ctx.closePath();
      ctx.fill();
    }
    const tamanho = cfg.tamanho || 7;
    const altura = tamanho + 5;
    const inicioY = cfg.verticalmenteCentralizado === false
      ? y + 10
      : y + Math.max(8, Math.floor((h - textoLinhas.length * altura) / 2));
    for (let i = 0; i < textoLinhas.length; i++) {
      PT.texto(ctx, textoLinhas[i], x + 12, inicioY + i * altura, tamanho, cfg.cor || PT.cores.verdeTexto);
    }
  };

  PT.botao = function (ctx, x, y, w, h, rotulo, selecionado) {
    PT.painel(ctx, x, y, w, h, { selecionado: !!selecionado });
    PT.texto(ctx, rotulo, x + w / 2, y + Math.max(5, Math.floor((h - 7) / 2)), 7,
      selecionado ? PT.cores.dourado : PT.cores.verdeTexto, 'center');
  };

  PT.dentro = function (x, y, r) {
    return !!r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  };

  // Sala do lobby com os mesmos sprites e posicoes de src/ui/lobby.js.
  PT.sala = function (ctx) {
    let grad = ctx.createLinearGradient(0, 0, 0, 112);
    grad.addColorStop(0, '#3a2719');
    grad.addColorStop(1, '#1d140d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 112);
    ctx.fillStyle = '#5c3a21';
    ctx.fillRect(0, 96, 640, 16);
    grad = ctx.createLinearGradient(0, 112, 0, 392);
    grad.addColorStop(0, '#74512f');
    grad.addColorStop(1, '#4d341e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 112, 640, 280);
    ctx.fillStyle = '#2b1b10';
    ctx.fillRect(0, 392, 640, 88);
    const colocar = (chave, x, y) => {
      const img = PT.imagens[chave];
      if (img) ctx.drawImage(img, x, y);
    };
    colocar('casa', 248, 0);
    colocar('quadro', 520, 14);
    colocar('placa', 30, 24);
    colocar('estatua', 448, 328);
    colocar('vaso', 528, 144);
    colocar('cadeira', 264, 192);
    colocar('cadeira', 344, 192);
    colocar('mesa', 288, 192);
    colocar('baul', 72, 144);
    const tapete = PT.imagens.tapete;
    if (tapete) {
      for (let yy = 0; yy < 3; yy++) {
        for (let xx = 0; xx < 7; xx++) ctx.drawImage(tapete, 236 + xx * 24, 232 + yy * 24);
      }
    }
  };

  PT.tokenAliado = function (ctx, x, y, cor, rotulo) {
    ctx.fillStyle = '#0f1a2e';
    ctx.fillRect(x - 13, y - 13, 26, 26);
    ctx.fillStyle = cor;
    ctx.fillRect(x - 11, y - 11, 22, 22);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(x - 7, y - 5, 3, 3);
    ctx.fillRect(x + 4, y - 5, 3, 3);
    if (rotulo) PT.texto(ctx, rotulo, x, y + 16, 6, PT.cores.cinza, 'center');
  };

  window.PT = PT;
})();
