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
    selecao: '#2f5f3a',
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

  let dungeons = [];
  let origem = 'lider';
  let pagina = 0;
  let selecionado = 0;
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
      novePatch(imagens.borda, x, y, w, h, 0, 0, 24, 24);
    } else {
      ctx.strokeStyle = '#2fa84f';
      ctx.lineWidth = 3;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
    ctx.restore();
  }

  function texto(valor, x, y, tamanho, cor, alinhamento) {
    ctx.save();
    ctx.font = (tamanho || 7) + "px 'Press Start 2P', monospace";
    ctx.textAlign = alinhamento || 'left';
    ctx.textBaseline = 'top';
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

  function hash(valor) {
    let h = 2166136261;
    for (let i = 0; i < valor.length; i++) {
      h ^= valor.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  // Previa abstrata e deterministica: o mesmo algoritmo do prototipo 2.
  // Nao le tiles reais; serve apenas para diferenciar visualmente os temas.
  function previa(d) {
    const x = 306, y = 268, w = 296, h = 128;
    painel(x, y, w, h);
    const semente = hash(String(d.id));
    const tile = 16;
    for (let yy = 0; yy < 7; yy++) {
      for (let xx = 0; xx < 17; xx++) {
        const v = hash(String(d.id) + ':' + xx + ':' + yy) % 7;
        ctx.fillStyle = v === 0 ? '#1d3326' : (v === 1 ? '#2f5f3a' : (v === 2 ? '#3f718c' : '#263f36'));
        ctx.fillRect(x + 8 + xx * tile, y + 8 + yy * tile, tile - 1, tile - 1);
      }
    }
    ctx.fillStyle = CORES.dourado;
    ctx.fillRect(x + 8 + (semente % 14) * tile, y + 8 + ((semente >> 4) % 5) * tile, tile - 1, tile - 1);
    texto('PREVIA DO TEMA', x + 8, y + h - 18, 6, CORES.cinza);
  }

  function temaLegivel(d) {
    return String(d.temaId || d.tema || '?').replace(/_/g, ' ');
  }

  function selecionar(indice) {
    if (indice < 0 || indice >= dungeons.length) return;
    selecionado = indice;
    desenhar();
  }

  function desenhar() {
    ctx.fillStyle = CORES.fundo;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    texto('SELECAO DE JORNADA', 320, 12, 9, CORES.dourado, 'center');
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
        'NIVEL ' + (Number(d.nivelPMDO) || 0) + ' - B' + (Number(d.maxAndar) || 1) + 'F'
      ], { tamanho: 6, selecionado: selecionado === indice });
    }

    const atual = dungeons[selecionado] || dungeons[inicio] || null;
    if (atual) {
      painel(314, 32, 314, 230);
      balao(326, 44, 290, 90, [
        String(atual.nome).toUpperCase(),
        'TEMA: ' + temaLegivel(atual),
        'ESPECIES ATIVAS: ' + (Number(atual.totalEspecies) || 0)
      ], { tamanho: 7, selecionado: true });
      texto('NIVEL PMDO  ' + (Number(atual.nivelPMDO) || 0), 326, 152, 7, CORES.verdeTexto);
      texto('ANDARES     ' + (Number(atual.maxAndar) || 1), 326, 168, 7, CORES.verdeTexto);
      texto('ID          ' + atual.id, 326, 184, 6, CORES.cinza);
      previa(atual);
    }

    const totalPaginas = Math.max(1, Math.ceil(dungeons.length / POR_PAGINA));
    areas.anterior = { x: 20, y: 424, w: 130, h: 32 };
    areas.proxima = { x: 162, y: 424, w: 130, h: 32 };
    areas.entrar = { x: 420, y: 424, w: 200, h: 32 };
    areas.jornada = { x: 486, y: 8, w: 68, h: 22 };
    areas.voltar = { x: 560, y: 8, w: 68, h: 22 };
    painel(areas.anterior.x, areas.anterior.y, areas.anterior.w, areas.anterior.h);
    texto('ANTERIOR', 85, 432, 7, pagina === 0 ? CORES.cinza : CORES.verdeTexto, 'center');
    painel(areas.proxima.x, areas.proxima.y, areas.proxima.w, areas.proxima.h);
    texto('PROXIMA', 227, 432, 7, pagina >= totalPaginas - 1 ? CORES.cinza : CORES.verdeTexto, 'center');
    painel(areas.entrar.x, areas.entrar.y, areas.entrar.w, areas.entrar.h, !!atual);
    texto('ENTRAR', 520, 432, 7, atual ? CORES.dourado : CORES.cinza, 'center');
    painel(areas.jornada.x, areas.jornada.y, areas.jornada.w, areas.jornada.h);
    texto('JORNADA', 520, 14, 6, CORES.verdeTexto, 'center');
    painel(areas.voltar.x, areas.voltar.y, areas.voltar.w, areas.voltar.h);
    texto('VOLTAR', 594, 14, 6, CORES.verdeTexto, 'center');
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
