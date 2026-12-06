// --- MINIMAPA CANONICO PMDO (DungeonScene.cs:1095-1286) ---
// Quadrado lateral entre o canvas do jogo e o Dev Toolkit.
//
// Transposicao visual do desenho canonico:
// - tile 4x4 de Content/UI/Map.png (copiado para assets/ui/Map.png);
// - DiscoveryState: None (nao desenha), Hinted (so geografia na cor nao
//   explorada) e Traversed (geografia + EffectTile + itens + personagens);
// - ordem: bordas de parede -> EffectTile -> itens ciano -> inimigos pela cor
//   da skin -> aliados de mapa verde -> convidados laranja -> time do jogador
//   (lider branco com frame piscando, demais amarelo);
// - a moldura e do HTML, nao do desenho. Nao ha fundo, X de armadilha nem
//   raio fixo de deteccao dentro do minimapa.
//
// As mascaras vetoriais abaixo sao as mesmas 10 celulas 4x4 do Map.png e
// servem de fallback enquanto a imagem nao carrega.

const MASCARAS_MAPA = Object.freeze({
  '0,0': [[0, 0], [1, 0], [2, 0], [3, 0]],
  '0,1': [[0, 3], [1, 3], [2, 3], [3, 3]],
  '1,0': [[0, 0], [0, 1], [0, 2], [0, 3]],
  '1,1': [[3, 0], [3, 1], [3, 2], [3, 3]],
  '2,0': [[1, 1], [2, 1], [1, 2], [2, 2]],
  '2,1': [[0, 0], [3, 0], [1, 1], [2, 1], [1, 2], [2, 2], [0, 3], [3, 3]],
  '3,0': [[1, 0], [2, 0], [0, 1], [1, 1], [2, 1], [3, 1], [0, 2], [1, 2], [2, 2], [3, 2], [1, 3], [2, 3]],
  '3,1': [[1, 0, '#000080'], [2, 0, '#000080'], [0, 1, '#000080'], [1, 1], [2, 1], [3, 1, '#000080'],
    [0, 2, '#000080'], [1, 2], [2, 2], [3, 2, '#000080'], [1, 3, '#000080'], [2, 3, '#000080']],
  '4,0': [[0, 0], [1, 0], [2, 0], [3, 0], [0, 1], [3, 1], [0, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]],
  '4,1': [[1, 0], [2, 0], [1, 1], [2, 1], [0, 2], [1, 2], [2, 2], [3, 2], [0, 3], [1, 3], [2, 3], [3, 3]]
});

// MinimapIcon/MinimapColor lidos de Data/Tile/*.json (PMDO 0.8.12).
// Exposed e derivado de RevealedInicial: os JSONs de trap_trip e tile_wonder
// nao trazem o campo, portanto nenhuma entrada comeca exposta.
const IDS_TILE_FALLBACK = [
  'tile_wonder', 'trap_apple', 'trap_chestnut', 'trap_discord', 'trap_emera_crush',
  'trap_emera_swap', 'trap_explosion', 'trap_grimy', 'trap_grudge', 'trap_gust',
  'trap_hunger', 'trap_mud', 'trap_pitfall', 'trap_poison', 'trap_pokemon',
  'trap_pp_leech', 'trap_seal', 'trap_self_destruct', 'trap_slow', 'trap_slumber',
  'trap_spikes', 'trap_spin', 'trap_stealth_rock', 'trap_sticky', 'trap_summon',
  'trap_toxic_spikes', 'trap_trigger', 'trap_trip', 'trap_warp'
];

function gerarIconesTile(traps) {
  const entradas = {
    none: { ix: 2, iy: 0, cor: '#ff0000' },
    stairs_go_down: { ix: 4, iy: 0, cor: '#00ffff' },
    stairs_go_up: { ix: 4, iy: 0, cor: '#00ffff' }
  };
  const ids = traps && typeof traps === 'object' ? Object.keys(traps) : IDS_TILE_FALLBACK;
  for (const id of ids) {
    const def = traps ? traps[id] : null;
    const wonder = id === 'tile_wonder';
    entradas[id] = {
      ix: 2,
      iy: wonder ? 0 : 1,
      cor: wonder ? '#00ffff' : '#ff0000',
      exposed: def ? def.revealedInicial === true : false
    };
  }
  return Object.freeze(entradas);
}

const ICONES_TILE = gerarIconesTile(
  typeof window !== 'undefined' && window.TRAPS_DATA ? window.TRAPS_DATA.traps : null);

// Settings.cs:218-221 -- (explorado, nao explorado); Settings.cs:234 -- Minimap = 100.
const ESTILOS_MINIMAPA = Object.freeze([
  { explorado: '#ffffff', naoExplorado: '#a9a9a9' },
  { explorado: '#696969', naoExplorado: '#a9a9a9' },
  { explorado: '#0000ff', naoExplorado: '#a9a9a9' }
]);

function rgbDeHex(cor) {
  const texto = String(cor || '#ffffff').replace('#', '');
  return [
    parseInt(texto.slice(0, 2), 16) & 255,
    parseInt(texto.slice(2, 4), 16) & 255,
    parseInt(texto.slice(4, 6), 16) & 255
  ];
}

class MiniMapManager {
  constructor() {
    this.escala = 4; // GraphicsManager.cs:497 -- MapSheet importado com tiles 4x4

    this.canvas = document.getElementById("minimap-canvas");
    this.ctx = this.canvas ? this.canvas.getContext("2d") : null;

    this._mapSheet = null;
    this._cacheTiles = new Map();

    // DiscoveryArray simplificado: Traversed e Hinted (None = ausente).
    this.tilesRevelados = new Set();
    this.tilesHinted = new Set();
    this.refPlayerVisto = null;
    this.refMapaVisto = null;
    this.ultimoGridX = null;
    this.ultimoGridY = null;

    this.quadro = 0;
    this.frameLider = 0;
    this.estilo = 0;
    this.opacidade = 1;

    this._configurarDimensoes(42, 32);
    this._carregarMapSheet();

    if (this.ctx) {
      this.ctx.imageSmoothingEnabled = false;
      this.iniciarLoop();
    }
  }

  _carregarMapSheet() {
    if (typeof Image !== 'function') return;
    try {
      const img = new Image();
      img.onload = () => { this._cacheTiles.clear(); };
      img.onerror = () => { this._mapSheet = null; };
      img.src = 'assets/ui/Map.png';
      this._mapSheet = img;
    } catch (_) {
      this._mapSheet = null;
    }
  }

  _imagemPronta() {
    const img = this._mapSheet;
    return !!(img && img.complete && img.naturalWidth === 20 && img.naturalHeight === 8);
  }

  _configurarDimensoes(largura, altura) {
    this.larguraMapa = largura;
    this.alturaMapa = altura;
    const pxLargura = largura * this.escala;
    const pxAltura = altura * this.escala;
    if (this.canvas) {
      this.canvas.width = pxLargura;
      this.canvas.height = pxAltura;
    }
  }

  // Tile 4x4 tingido: o Map.png e branco, entao so os pixels brancos recebem
  // a cor pedida; os cantos azul-marinho do frame do lider sao preservados.
  _tileTingido(ix, iy, cor) {
    const chave = ix + ',' + iy + ',' + cor;
    if (this._cacheTiles.has(chave)) return this._cacheTiles.get(chave);
    const folha = document.createElement('canvas');
    folha.width = 4;
    folha.height = 4;
    const ctxFolha = folha.getContext('2d');
    ctxFolha.imageSmoothingEnabled = false;
    ctxFolha.drawImage(this._mapSheet, ix * 4, iy * 4, 4, 4, 0, 0, 4, 4);
    const dados = ctxFolha.getImageData(0, 0, 4, 4);
    const rgb = rgbDeHex(cor);
    for (let i = 0; i < dados.data.length; i += 4) {
      if (dados.data[i + 3] === 0) continue;
      if (dados.data[i] > 240 && dados.data[i + 1] > 240 && dados.data[i + 2] > 240) {
        dados.data[i] = rgb[0];
        dados.data[i + 1] = rgb[1];
        dados.data[i + 2] = rgb[2];
      }
    }
    ctxFolha.putImageData(dados, 0, 0);
    this._cacheTiles.set(chave, folha);
    return folha;
  }

  _desenharTile(ix, iy, x, y, cor) {
    if (!this.ctx || this.opacidade <= 0) return;
    if (this._imagemPronta() && typeof this.ctx.drawImage === 'function') {
      try {
        const tile = this._tileTingido(ix, iy, cor);
        this.ctx.drawImage(tile, x, y);
        return;
      } catch (_) {
        // Imagem indisponivel no ambiente (headless): usa as mascaras abaixo.
      }
    }
    const mascara = MASCARAS_MAPA[ix + ',' + iy] || [];
    for (const pixel of mascara) {
      this.ctx.fillStyle = pixel[2] || cor;
      this.ctx.fillRect(x + pixel[0], y + pixel[1], 1, 1);
    }
  }

  definirEstilo(estilo) {
    const valor = Number(estilo);
    this.estilo = Number.isFinite(valor) ? Math.max(0, Math.min(ESTILOS_MINIMAPA.length - 1, valor | 0)) : 0;
    return this.estilo;
  }

  definirOpacidade(valor) {
    const numero = Number(valor);
    this.opacidade = Number.isFinite(numero) ? Math.max(0, Math.min(100, numero)) / 100 : 1;
    return this.opacidade;
  }

  reiniciar() {
    this.tilesRevelados.clear();
    this.tilesHinted.clear();
    this.refPlayerVisto = null;
    this.refMapaVisto = window.dungeon ? (window.dungeon.mapaAtual || null) : null;
    this.ultimoGridX = null;
    this.ultimoGridY = null;
    this.quadro = 0;
    this.frameLider = 0;
    const largura = window.dungeon?.colunasGrid || 42;
    const altura = window.dungeon?.linhasGrid || 32;
    this._configurarDimensoes(largura, altura);
    if (this.ctx && this.canvas) {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    }
  }

  _chave(x, y) { return x + ',' + y; }

  _tileValido(x, y) {
    return Number.isInteger(x) && Number.isInteger(y)
      && !!window.dungeon && typeof window.dungeon.isChao === 'function'
      && window.dungeon.isChao(x, y);
  }

  // Map.DiscoveryState.Traversed (UpdateTileSight / revelacao total).
  revelarTile(x, y) {
    if (!this._tileValido(x, y)) return false;
    const chave = this._chave(x, y);
    if (this.tilesRevelados.has(chave)) return false;
    this.tilesRevelados.add(chave);
    this.tilesHinted.delete(chave);
    return true;
  }

  // Map.DiscoveryState.Hinted (MapOutEvent / MapOutRadiusEvent): so geografia.
  hintarTile(x, y) {
    if (!this._tileValido(x, y)) return false;
    const chave = this._chave(x, y);
    if (this.tilesRevelados.has(chave) || this.tilesHinted.has(chave)) return false;
    this.tilesHinted.add(chave);
    return true;
  }

  _descoberta(x, y) {
    const chave = this._chave(x, y);
    if (this.tilesRevelados.has(chave)) return 2;
    if (this.tilesHinted.has(chave)) return 1;
    return 0;
  }

  // Mantido para eventos que pedem revelacao explicita de sala; o PMDO nao
  // revela a sala inteira ao entrar nela.
  revelarSalaInteira(sala) {
    if (!sala) return 0;
    let n = 0;
    for (let y = sala.y; y < sala.y + sala.h; y++) {
      for (let x = sala.x; x < sala.x + sala.w; x++) {
        if (this.revelarTile(x, y)) n++;
      }
    }
    return n;
  }

  atualizar(dtMs) {
    const jogador = window.player || window.player;
    if (!jogador || !window.dungeon || !window.jogoIniciado || window.descendoAndar) return;

    const mapaAtual = window.dungeon.mapaAtual || null;
    const largAtual = window.dungeon.colunasGrid || 42;
    const altAtual = window.dungeon.linhasGrid || 32;
    const mudouMapa = (mapaAtual && this.refMapaVisto !== mapaAtual)
      || this.larguraMapa !== largAtual
      || this.alturaMapa !== altAtual;

    if (this.refPlayerVisto !== jogador || mudouMapa) {
      // reiniciar() zera refPlayerVisto; atribuir antes criaria um loop que
      // apagaria os tiles explorados a cada quadro.
      this.reiniciar();
      this.refPlayerVisto = jogador;
      this.refMapaVisto = mapaAtual;
    }

    // UpdateTileSight: a uniao do campo de visao da equipe marca Traversed.
    if (jogador.gridX !== this.ultimoGridX || jogador.gridY !== this.ultimoGridY) {
      this.ultimoGridX = jogador.gridX;
      this.ultimoGridY = jogador.gridY;
      const visiveis = window.visao && typeof window.visao.visiveisDaEquipe === 'function'
        ? window.visao.visiveisDaEquipe('tile') : null;
      if (visiveis && visiveis.size) {
        for (const chave of visiveis) {
          const partes = String(chave).split(',').map(Number);
          if (partes.length === 2 && Number.isFinite(partes[0]) && Number.isFinite(partes[1])) {
            this.revelarTile(partes[0], partes[1]);
          }
        }
      } else {
        this.revelarTile(jogador.gridX, jogador.gridY);
      }
    }

    // FrameTick: o frame do lider alterna a cada 10 quadros.
    this.quadro = (this.quadro + 1) % 20;
    this.frameLider = this.quadro < 10 ? 0 : 1;
  }

  // Canonical charge (ChargeOrReleaseEvent): o Pokémon fica oculto e nao
  // aparece no minimapa.
  _ocultoPorCharge(entidade) {
    const st = entidade && entidade.statusAtual;
    if (!st) return false;
    const def = (typeof window !== "undefined" && window.STATUS_PMDO) ? window.STATUS_PMDO[st] : null;
    return !!(def && def.oculto);
  }

  _bloqueado(x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y)) return true;
    if (x < 0 || y < 0 || x >= this.larguraMapa || y >= this.alturaMapa) return true;
    return !window.dungeon || !window.dungeon.isChao(x, y);
  }

  _algumMembroVe(alvo) {
    const visao = window.visao;
    if (!visao || typeof visao.podeVer !== 'function') return true;
    const membros = typeof visao.membrosEquipe === 'function'
      ? visao.membrosEquipe() : [window.player || window.player];
    for (const membro of membros) {
      if (membro && !(membro.estaMorrendo || membro.estaMorring) && visao.podeVer(membro, alvo, 'char')) return true;
    }
    return false;
  }

  desenhar() {
    if (!this.ctx || !this.canvas) return;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const dungeon = window.dungeon;
    if (!dungeon || window.jogoIniciado === false || window.descendoAndar) return;

    const mapaAtual = dungeon.mapaAtual || null;
    if (mapaAtual && this.refMapaVisto !== mapaAtual) {
      this.reiniciar();
      this.refMapaVisto = mapaAtual;
      return;
    }

    // mapVis (Settings.cs:234) e aplicado uma vez por frame a todos os desenhos.
    this.ctx.globalAlpha = this.opacidade;

    const paleta = ESTILOS_MINIMAPA[this.estilo] || ESTILOS_MINIMAPA[0];
    const explorado = paleta.explorado;
    const naoExplorado = paleta.naoExplorado;
    const armadilhasPorTile = new Map();
    for (const armadilha of (Array.isArray(window.listaArmadilhas) ? window.listaArmadilhas : [])) {
      if (!armadilha || !Number.isFinite(armadilha.gridX) || !Number.isFinite(armadilha.gridY)) continue;
      armadilhasPorTile.set(this._chave(armadilha.gridX, armadilha.gridY), armadilha);
    }

    // 1. Geografia (bordas dos tiles bloqueados) e EffectTiles.
    for (let y = 0; y < this.alturaMapa; y++) {
      for (let x = 0; x < this.larguraMapa; x++) {
        const descoberta = this._descoberta(x, y);
        if (!descoberta) continue;
        const px = x * this.escala;
        const py = y * this.escala;

        if (dungeon.isChao(x, y)) {
          // MinimapColor canonica de Data/Terrain/*.json para terrenos especiais
          if (typeof window !== 'undefined' && window.terreno && typeof window.terreno.minimapColorEm === 'function') {
            const corTerreno = window.terreno.minimapColorEm(x, y);
            if (corTerreno) {
              this.ctx.fillStyle = corTerreno;
              this.ctx.fillRect(px, py, this.escala, this.escala);
            }
          }
          const corBorda = descoberta === 2 ? explorado : naoExplorado;
          if (this._bloqueado(x, y - 1)) this._desenharTile(0, 0, px, py, corBorda);
          if (this._bloqueado(x, y + 1)) this._desenharTile(0, 1, px, py, corBorda);
          if (this._bloqueado(x - 1, y)) this._desenharTile(1, 0, px, py, corBorda);
          if (this._bloqueado(x + 1, y)) this._desenharTile(1, 1, px, py, corBorda);
        }

        if (descoberta !== 2) continue;
        const armadilha = armadilhasPorTile.get(this._chave(x, y));
        if (armadilha) {
          const entrada = ICONES_TILE[armadilha.id] || null;
          if (entrada && armadilha.revelada !== false) {
            this._desenharTile(entrada.ix, entrada.iy, px, py, entrada.cor);
          } else if (entrada && entrada.exposed) {
            // Effect.Exposed sem Revealed: desenha o DefaultTile (none.json).
            this._desenharTile(ICONES_TILE.none.ix, ICONES_TILE.none.iy, px, py, ICONES_TILE.none.cor);
          }
        }
        const escada = window.escadaGrid;
        if (escada && escada.x === x && escada.y === y) this._desenharTile(4, 0, px, py, '#00ffff');
      }
    }

    // 2. Itens no chao: icon (3,0) em ciano, somente em tile Traversed.
    for (const item of (Array.isArray(window.listaItens) ? window.listaItens : [])) {
      if (!item || !Number.isFinite(item.gridX) || !Number.isFinite(item.gridY)) continue;
      if (!this.tilesRevelados.has(this._chave(item.gridX, item.gridY))) continue;
      this._desenharTile(3, 0, item.gridX * this.escala, item.gridY * this.escala, '#00ffff');
    }

    // 3. Inimigos: cor da skin (normal vermelho, shiny magenta), sem raio fixo.
    for (const inimigo of (Array.isArray(window.listaInimigos) ? window.listaInimigos : [])) {
      if (!inimigo || inimigo.estaMorrendo || inimigo.estaMorring || this._ocultoPorCharge(inimigo)) continue;
      if (!this._algumMembroVe(inimigo)) continue;
      const ehMissao = !!(inimigo.alvoMissao || inimigo.ehAlvoMissao);
      const cor = ehMissao ? '#ffd700' : ((inimigo.shiny || inimigo.ehShiny) ? '#ff00ff' : '#ff0000');
      this._desenharTile(3, 0, inimigo.gridX * this.escala, inimigo.gridY * this.escala, cor);
    }

    // 4. Aliados de mapa (verde) e convidados (laranja), quando presentes.
    for (const aliado of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) {
      if (!aliado || aliado.estaMorrendo || aliado.estaMorring || this._ocultoPorCharge(aliado)) continue;
      const convidado = !!(aliado.ehConvidado || aliado.guest || aliado.isGuest);
      const aliadoMapa = !!(aliado.allyTeam || aliado.ehAliadoMapa);
      if (!convidado && !aliadoMapa && !this._algumMembroVe(aliado)) continue;
      const cor = convidado ? '#ffa500' : (aliadoMapa ? '#00e700' : '#ffff00');
      this._desenharTile(3, 0, aliado.gridX * this.escala, aliado.gridY * this.escala, cor);
    }

    // 5. Lider: frame 0/1 alternado a cada 10 quadros, em branco.
    const lider = window.player || window.player;
    if (lider && !(lider.estaMorrendo || lider.estaMorring) && !this._ocultoPorCharge(lider)) {
      this._desenharTile(3, this.frameLider, lider.gridX * this.escala, lider.gridY * this.escala, '#ffffff');
    }
    this.ctx.globalAlpha = 1;
  }

  iniciarLoop() {
    const loop = (timestamp) => {
      const dt = this.ultimoTimestamp ? (timestamp - this.ultimoTimestamp) : 16.7;
      this.ultimoTimestamp = timestamp;
      this.atualizar(dt);
      this.desenhar();
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
window.ICONES_TILE = ICONES_TILE;
window.minimap = new MiniMapManager();
