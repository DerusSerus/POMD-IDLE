// =========================================================================
// VISIBILIDADE POR ANDAR / FOV (canonico PMDO: Fov.cs + DungeonScene.cs + BaseMap.cs)
// -------------------------------------------------------------------------
// O MapStatus "fog" e apenas cosmetico. A escuridao real do PMDO vem do
// MapDataStep: TileSight/CharSight e seus raios, por andar.
//   -1 = Any    -> herda o valor do mapa
//    0 = Clear  -> visao livre
//    1 = Dark   -> FOV analogico com paredes bloqueando (Fov.CalculateAnalogFOV / Fov.IsInFOV)
//    2 = Murky  -> vizinhanca 3x3 (legado)
//    3 = Blind  -> sem alcance de visao
// Renderizacao/exploracao usam TileSight + DiscoveryArray; deteccao de personagens
// e luminosidade da fog usam CharSight + GetVisionLocs (interpolacao no passo).
// =========================================================================
window.visao = (() => {
  const SIGHT = Object.freeze({ ANY: -1, CLEAR: 0, DARK: 1, MURKY: 2, BLIND: 3 });
  const SIGHT_BORDER = Object.freeze({ SQUARE: 0, CIRCLE: 1 });
  const DARK_TRANSPARENT = 0.5; // DungeonScene.cs:39
  const SLOPE_GRANULARITY = 12252240; // Fov.cs:56 (4x2, 2x3, 5, 7, 11, 13, 17)

  let config = {
    tileSight: SIGHT.CLEAR,
    charSight: SIGHT.CLEAR,
    tileSightRadius: -1,
    charSightRadius: -1,
    sightShape: SIGHT_BORDER.SQUARE
  };
  let cacheFOV = new Map();
  let tilesDescobertos = new Set();

  // Folha de borda da escuridao canonica do PMDO (assets/ui/pmdo/Dark.png: 32x24, 4x3 tiles de 8x8).
  // No RogueEssence e aplicada via subtractBlend (pixel branco = mais escuro). Em Canvas 2D
  // convertemos uma unica vez para mascara preta com alpha proporcional a luminancia.
  let _darkMaskCanvas = null;
  let _darkMaskIniciada = false;

  // Buffer reaproveitado para charSightValues (DungeonScene.cs:121)
  let _charSightBuf = new Float32Array(0);

  function _garantirMascaraEscuridao() {
    if (_darkMaskIniciada) return _darkMaskCanvas;
    _darkMaskIniciada = true;
    if (typeof Image !== 'function' || typeof document === 'undefined') return null;
    try {
      const img = new Image();
      img.onload = () => {
        try {
          if (!img.naturalWidth || !img.naturalHeight) return;
          const off = document.createElement('canvas');
          off.width = img.naturalWidth;
          off.height = img.naturalHeight;
          const octx = off && typeof off.getContext === 'function' ? off.getContext('2d') : null;
          if (!octx) return;
          octx.imageSmoothingEnabled = false;
          octx.drawImage(img, 0, 0);
          const dados = octx.getImageData(0, 0, off.width, off.height);
          const px = dados.data;
          for (let i = 0; i < px.length; i += 4) {
            const lum = px[i]; // Dark.png e escala de cinza
            const alphaOrig = px[i + 3];
            const alpha = Math.round((lum * alphaOrig) / 255);
            px[i] = 0;
            px[i + 1] = 0;
            px[i + 2] = 0;
            px[i + 3] = alpha;
          }
          octx.putImageData(dados, 0, 0);
          _darkMaskCanvas = off;
        } catch (_) {
          _darkMaskCanvas = null;
        }
      };
      img.onerror = () => { _darkMaskCanvas = null; };
      img.src = 'assets/ui/pmdo/Dark.png';
    } catch (_) {
      _darkMaskCanvas = null;
    }
    return _darkMaskCanvas;
  }

  function chave(x, y) { return x + ',' + y; }

  function normalizarValor(valor, padrao) {
    if (valor === null || valor === undefined || valor === '') return padrao;
    const numero = Number(valor);
    if (!Number.isFinite(numero)) {
      const texto = String(valor).toLowerCase();
      if (texto === 'any') return SIGHT.ANY;
      if (texto === 'dark') return SIGHT.DARK;
      if (texto === 'murky') return SIGHT.MURKY;
      if (texto === 'blind') return SIGHT.BLIND;
      if (texto === 'clear') return SIGHT.CLEAR;
      return padrao;
    }
    if (numero < SIGHT.ANY || numero > SIGHT.BLIND) return padrao;
    return numero | 0;
  }

  function normalizarSightShape(valor, padrao) {
    if (valor === null || valor === undefined || valor === '') return padrao;
    if (typeof valor === 'string') {
      const t = valor.toLowerCase().trim();
      if (t === 'circle' || t === 'circulo') return SIGHT_BORDER.CIRCLE;
      if (t === 'square' || t === 'quadrado') return SIGHT_BORDER.SQUARE;
    }
    const n = Number(valor);
    if (n === SIGHT_BORDER.CIRCLE) return SIGHT_BORDER.CIRCLE;
    if (n === SIGHT_BORDER.SQUARE) return SIGHT_BORDER.SQUARE;
    return padrao;
  }

  function obterConfig() { return { ...config }; }

  function definirSightShape(shape) {
    config.sightShape = normalizarSightShape(shape, SIGHT_BORDER.SQUARE);
    cacheFOV.clear();
    return config.sightShape;
  }

  function definirVisao(dados) {
    const d = dados || {};
    config = {
      tileSight: normalizarValor(d.tileSight, SIGHT.CLEAR),
      charSight: normalizarValor(d.charSight, SIGHT.CLEAR),
      tileSightRadius: Number.isFinite(Number(d.tileSightRadius)) ? Number(d.tileSightRadius) | 0 : -1,
      charSightRadius: Number.isFinite(Number(d.charSightRadius)) ? Number(d.charSightRadius) | 0 : -1,
      sightShape: normalizarSightShape(d.sightShape, config.sightShape)
    };
    cacheFOV.clear();
    tilesDescobertos.clear();
    return obterConfig();
  }

  function reiniciar() {
    cacheFOV.clear();
    tilesDescobertos.clear();
  }

  function sightDe(origem, tipo) {
    const padrao = tipo === 'char' ? config.charSight : config.tileSight;
    if (!origem) return padrao;
    const campo = tipo === 'char' ? 'charSight' : 'tileSight';
    if (origem[campo] === undefined || origem[campo] === null) return padrao;
    const valor = normalizarValor(origem[campo], padrao);
    return valor === SIGHT.ANY ? padrao : valor;
  }

  function raioDe(origem, tipo) {
    const padrao = tipo === 'char' ? config.charSightRadius : config.tileSightRadius;
    if (!origem) return padrao;
    const campo = tipo === 'char' ? 'charSightRadius' : 'tileSightRadius';
    if (origem[campo] === undefined || origem[campo] === null) return padrao;
    const valor = Number(origem[campo]);
    return Number.isFinite(valor) ? valor | 0 : padrao;
  }

  // GetGlobalSightDims (Character.cs): limite retangular da tela quando radius == -1.
  function obterDimsVisao() {
    const canvas = typeof document !== 'undefined' ? document.getElementById('gameCanvas') : null;
    const tb = (window.dungeon && Number(window.dungeon.tamanhoBloco)) || 24;
    const larguraPx = (canvas && Number(canvas.width)) || 640;
    const alturaPx = (canvas && Number(canvas.height)) || 480;
    const x = Math.max(7, Math.ceil((larguraPx / tb) / 2));
    const y = Math.max(7, Math.ceil((alturaPx / tb) / 2));
    return { x, y };
  }

  function ehEscuro(tipo) {
    const sight = tipo === 'char' ? config.charSight : config.tileSight;
    return sight === SIGHT.DARK || sight === SIGHT.MURKY || sight === SIGHT.BLIND;
  }

  // BaseMap.InCircleSightBounds (BaseMap.cs:435-454):
  // distancia em meio-tiles: (2*dx)^2 + (2*dy)^2 <= (2*radius + 1)^2.
  function inCircleSightBounds(cx, cy, radius, tx, ty) {
    if (radius < 0) return true;
    if (Math.abs(tx - cx) > radius || Math.abs(ty - cy) > radius) return false;
    const adjRadius = radius * 2 + 1;
    const adx = (cx - tx) * 2;
    const ady = (cy - ty) * 2;
    return (adx * adx + ady * ady) <= (adjRadius * adjRadius);
  }

  // DSceneMap.VisionBlocked (DSceneMap.cs:1604-1618):
  // bloqueia fora dos limites do mapa ou em terrenos com BlockLight = true.
  function ehParede(x, y) {
    const dungeon = window.dungeon;
    if (!dungeon || typeof dungeon.isChao !== 'function') return false;
    if (x < 0 || y < 0 || x >= dungeon.colunasGrid || y >= dungeon.linhasGrid) return true;
    if (!dungeon.isChao(x, y)) return true;
    if (typeof dungeon.tileBloqueiaLuz === 'function') return !!dungeon.tileBloqueiaLuz(x, y);
    return false;
  }

  // =========================================================================
  // FOV CANONICO DO ROGUEESSENCE (Fov.cs:15-248)
  // =========================================================================
  //   \3|4/
  //   2\|/5
  //   --+--
  //   1/|\6
  //   /0|7\
  const OCTANT_TRANSFORM = [
    [ 0, -1,  1,  0], // 0 S-SW
    [-1,  0,  0,  1], // 1 SW-W
    [-1,  0,  0, -1], // 2 W-NW
    [ 0, -1, -1,  0], // 3 NW-N
    [ 0,  1, -1,  0], // 4 N-NE
    [ 1,  0,  0, -1], // 5 NE-E
    [ 1,  0,  0,  1], // 6 E-SE
    [ 0,  1,  1,  0]  // 7 SE-S
  ];

  function isCardinalPathBlocked(sx, sy, diffX, diffY, checkBlock) {
    const sgnX = Math.sign(diffX);
    const sgnY = Math.sign(diffY);
    const dx = Math.abs(diffX);
    const dy = Math.abs(diffY);
    if (dx > 0) {
      for (let x = 1; x < dx; x++) {
        if (checkBlock(sx + x * sgnX, sy)) return true;
      }
    } else {
      for (let y = 1; y < dy; y++) {
        if (checkBlock(sx, sy + y * sgnY)) return true;
      }
    }
    return false;
  }

  function isPathClear(sx, sy, startCol, endCol, endRow, xx, xy, yx, yy, startSlope, endSlope, checkBlock) {
    let prevBlocked = false;
    let savedRightSlope = -SLOPE_GRANULARITY;
    const halfG = SLOPE_GRANULARITY / 2;

    for (let currentCol = startCol; currentCol <= endCol; currentCol++) {
      const xc = currentCol;
      const denL = xc * 2 - 1;
      const denR = xc * 2 + 1;

      for (let yc = currentCol; yc >= 0; yc--) {
        const gridX = sx + xc * xx + yc * xy;
        const gridY = sy + xc * yx + yc * yy;

        const leftBlockSlope = Math.trunc(((yc * SLOPE_GRANULARITY + halfG) * 2) / denL);
        const rightBlockSlope = Math.trunc(((yc * SLOPE_GRANULARITY - halfG) * 2) / denR);

        if (rightBlockSlope > startSlope) continue;
        if (leftBlockSlope < endSlope) break;

        if (currentCol === endCol && yc === endRow) return true;

        const curBlocked = checkBlock(gridX, gridY);
        if (prevBlocked) {
          if (curBlocked) {
            savedRightSlope = rightBlockSlope;
          } else {
            prevBlocked = false;
            startSlope = savedRightSlope;
          }
        } else if (curBlocked) {
          if (leftBlockSlope <= startSlope) {
            if (isPathClear(sx, sy, currentCol + 1, endCol, endRow, xx, xy, yx, yy, startSlope, leftBlockSlope, checkBlock)) {
              return true;
            }
          }
          prevBlocked = true;
          savedRightSlope = rightBlockSlope;
        }
      }
      if (prevBlocked) break;
    }
    return false;
  }

  // Fov.IsInFOV (Fov.cs:121-148)
  function isInFOV(sx, sy, ex, ey, checkBlock) {
    const diffX = ex - sx;
    const diffY = ey - sy;
    const dx = Math.abs(diffX);
    const dy = Math.abs(diffY);

    if (dx <= 1 && dy <= 1) return true;
    if (sy === ey || sx === ex) return !isCardinalPathBlocked(sx, sy, diffX, diffY, checkBlock);

    const sgnX = Math.sign(diffX);
    const sgnY = Math.sign(diffY);
    const halfG = SLOPE_GRANULARITY / 2;

    if (dy > dx) {
      return isPathClear(
        sx, sy, 1, dy, dx, 0, sgnX, sgnY, 0,
        Math.trunc(((dx * SLOPE_GRANULARITY + halfG) * 2) / (dy * 2 - 1)),
        Math.trunc(((dx * SLOPE_GRANULARITY - halfG) * 2) / (dy * 2 + 1)),
        checkBlock
      );
    }
    return isPathClear(
      sx, sy, 1, dx, dy, sgnX, 0, 0, sgnY,
      Math.trunc(((dy * SLOPE_GRANULARITY + halfG) * 2) / (dx * 2 - 1)),
      Math.trunc(((dy * SLOPE_GRANULARITY - halfG) * 2) / (dx * 2 + 1)),
      checkBlock
    );
  }

  function castPartialLight(rectStartX, rectStartY, rectW, rectH, sx, sy, checkBlock, lightOp, startColumn, startSlope, endSlope, dir) {
    let prevBlocked = false;
    let savedRightSlope = -SLOPE_GRANULARITY;
    const oct = OCTANT_TRANSFORM[dir];
    const xx = oct[0], xy = oct[1], yx = oct[2], yy = oct[3];

    const colVal = xx !== 0 ? xx : yx;
    const colDiffX = colVal > 0 ? (rectStartX + rectW - sx - 1) : (sx - rectStartX);
    const colDiffY = colVal > 0 ? (rectStartY + rectH - sy - 1) : (sy - rectStartY);
    const maxCol = xx !== 0 ? colDiffX : colDiffY;

    const rowVal = yy !== 0 ? yy : xy;
    const rowDiffX = rowVal > 0 ? (rectStartX + rectW - sx - 1) : (sx - rectStartX);
    const rowDiffY = rowVal > 0 ? (rectStartY + rectH - sy - 1) : (sy - rectStartY);
    const maxRow = yy !== 0 ? rowDiffY : rowDiffX;

    const rectEndX = rectStartX + rectW;
    const rectEndY = rectStartY + rectH;
    const halfG = SLOPE_GRANULARITY / 2;
    const dirPar = (dir & 1) === 0;

    for (let currentCol = startColumn; currentCol <= maxCol; currentCol++) {
      const xc = currentCol;
      const denL = xc * 2 - 1;
      const denR = xc * 2 + 1;
      const startYc = Math.min(maxRow, currentCol);

      for (let yc = startYc; yc >= 0; yc--) {
        const gridX = sx + xc * xx + yc * xy;
        const gridY = sy + xc * yx + yc * yy;

        if (gridX < rectStartX || gridX >= rectEndX || gridY < rectStartY || gridY >= rectEndY) continue;

        const leftBlockSlope = Math.trunc(((yc * SLOPE_GRANULARITY + halfG) * 2) / denL);
        const rightBlockSlope = Math.trunc(((yc * SLOPE_GRANULARITY - halfG) * 2) / denR);

        if (rightBlockSlope > startSlope) continue;
        if (leftBlockSlope < endSlope) break;

        let lighting = 1;
        if (leftBlockSlope > startSlope || rightBlockSlope < endSlope) lighting = 0.5;

        if ((dirPar || yc !== 0) && (!dirPar || yc !== currentCol)) {
          lightOp(gridX, gridY, lighting);
        }

        const curBlocked = checkBlock(gridX, gridY);
        if (prevBlocked) {
          if (curBlocked) {
            savedRightSlope = rightBlockSlope;
          } else {
            prevBlocked = false;
            startSlope = savedRightSlope;
          }
        } else if (curBlocked) {
          if (leftBlockSlope <= startSlope) {
            castPartialLight(rectStartX, rectStartY, rectW, rectH, sx, sy, checkBlock, lightOp, currentCol + 1, startSlope, leftBlockSlope, dir);
          }
          prevBlocked = true;
          savedRightSlope = rightBlockSlope;
        }
      }
      if (prevBlocked) break;
    }
  }

  // Fov.CalculateAnalogFOV (Fov.cs:154-162)
  function calculateAnalogFOV(rectStartX, rectStartY, rectW, rectH, sx, sy, checkBlock, lightOp) {
    if (sx >= rectStartX && sx < rectStartX + rectW && sy >= rectStartY && sy < rectStartY + rectH) {
      lightOp(sx, sy, 1);
    }
    for (let dir = 0; dir < 8; dir++) {
      castPartialLight(
        rectStartX, rectStartY, rectW, rectH,
        sx, sy, checkBlock, lightOp,
        1, 3 * SLOPE_GRANULARITY, -SLOPE_GRANULARITY, dir
      );
    }
  }

  function calcularFOV(origem, tipo) {
    const alvoTipo = tipo === 'char' ? 'char' : 'tile';
    if (!origem || !Number.isFinite(Number(origem.gridX)) || !Number.isFinite(Number(origem.gridY))) {
      return new Set();
    }
    const ox = Number(origem.gridX) | 0;
    const oy = Number(origem.gridY) | 0;
    const sight = sightDe(origem, alvoTipo);
    const raio = raioDe(origem, alvoTipo);
    const shape = config.sightShape;
    const cacheChave = alvoTipo + ':' + ox + ',' + oy + ':' + sight + ':' + raio + ':' + shape;
    if (cacheFOV.has(cacheChave)) return cacheFOV.get(cacheChave);

    const visiveis = new Set([chave(ox, oy)]);
    const dims = obterDimsVisao();
    const rx = raio >= 0 ? Math.min(raio, dims.x) : dims.x;
    const ry = raio >= 0 ? Math.min(raio, dims.y) : dims.y;
    const dungeon = window.dungeon;
    const colunas = dungeon ? Number(dungeon.colunasGrid) || 42 : 42;
    const linhas = dungeon ? Number(dungeon.linhasGrid) || 32 : 32;

    if (sight === SIGHT.CLEAR) {
      const minX = Math.max(0, ox - rx);
      const maxX = Math.min(colunas - 1, ox + rx);
      const minY = Math.max(0, oy - ry);
      const maxY = Math.min(linhas - 1, oy + ry);
      for (let y = minY; y <= maxY; y++) {
        for (let x = minX; x <= maxX; x++) {
          if (shape === SIGHT_BORDER.CIRCLE && !inCircleSightBounds(ox, oy, raio, x, y)) continue;
          visiveis.add(chave(x, y));
        }
      }
    } else if (sight === SIGHT.MURKY) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const tx = ox + dx, ty = oy + dy;
          if (tx >= 0 && ty >= 0 && tx < colunas && ty < linhas) visiveis.add(chave(tx, ty));
        }
      }
    } else if (sight === SIGHT.DARK) {
      const rectStartX = ox - rx;
      const rectStartY = oy - ry;
      const rectW = rx * 2 + 1;
      const rectH = ry * 2 + 1;
      calculateAnalogFOV(rectStartX, rectStartY, rectW, rectH, ox, oy, ehParede, (tx, ty) => {
        if (tx < 0 || ty < 0 || tx >= colunas || ty >= linhas) return;
        if (shape === SIGHT_BORDER.CIRCLE && !inCircleSightBounds(ox, oy, raio, tx, ty)) return;
        visiveis.add(chave(tx, ty));
      });
    }
    // Blind: so o tile do proprio personagem (UpdateTileSight).

    cacheFOV.set(cacheChave, visiveis);
    return visiveis;
  }

  function ehFoe(ator) {
    if (!ator) return false;
    if (ator.ehInimigo === true || ator.ehFoe === true) return true;
    return Array.isArray(window.listaInimigos) && window.listaInimigos.includes(ator);
  }

  function mesmoTime(origem, destino) {
    return origem === destino || ehFoe(origem) === ehFoe(destino);
  }

  // MapStatus canonicos que aplicam SeeCharsEvent no OnRefresh.
  // scanner.json: FactionRefreshEvent Faction=0 (Player) -> SetSight+SeeChars+SeeItems.
  // monster_mansion.json: SetSight+SeeChars sem filtro de faccao (todos).
  const MAP_STATUS_SEE_CHARS = Object.freeze({
    scanner: 'player',
    monster_mansion: 'all'
  });

  function idDoHeld(ator) {
    const raw = ator && ator.equipadoItem;
    if (!raw) return null;
    if (typeof raw === 'string') return String(raw).trim() || null;
    if (typeof raw === 'object') {
      const id = String(raw.id || raw.ID || '').trim();
      return id || null;
    }
    return null;
  }

  // OnRefresh do item equipado, conforme serializado em Data/Item/held_*.json.
  function eventosRefreshDoHeld(ator) {
    const id = idDoHeld(ator);
    if (!id) return [];
    let dados = null;
    if (typeof window.HeldSystem !== 'undefined' && window.HeldSystem
        && typeof window.HeldSystem.getHeldData === 'function') {
      dados = window.HeldSystem.getHeldData(id);
    } else if (window.HELD_ITEMS_PMDO) {
      dados = window.HELD_ITEMS_PMDO[id] || null;
    }
    const lista = dados && dados.eventsByHook && dados.eventsByHook.OnRefresh;
    return Array.isArray(lista) ? lista : [];
  }

  // FactionRefreshEvent do PMDO: 0 = Player, 1 = Enemy. O evento so vale para
  // os personagens daquela faccao (scanner.json usa Faction=0).
  function eventoConcedeSeeChars(ev, ator) {
    if (!ev || typeof ev !== 'object') return false;
    const tipo = String(ev.$type || '');
    if (tipo.indexOf('SeeCharsEvent') >= 0) return true;
    if (tipo.indexOf('FamilyRefreshEvent') >= 0) {
      return eventoConcedeSeeChars(ev.BaseEvent, ator);
    }
    if (tipo.indexOf('FactionRefreshEvent') >= 0) {
      const faccao = Number(ev.Faction);
      if (faccao === 0) return !ehFoe(ator);
      if (faccao === 1) return ehFoe(ator);
      return false;
    }
    return false;
  }

  function mapStatusConcedeSeeChars(ator) {
    const status = window.mapStatus;
    const id = status && String(status.id || '');
    if (!id) return false;
    const regra = MAP_STATUS_SEE_CHARS[id];
    if (!regra) return false;
    if (regra === 'all') return true;
    if (regra === 'player') return !ehFoe(ator);
    return false;
  }

  // Character.SeeAllChars do PMDO (SeeCharsEvent). O motor nao roda um ciclo
  // de refresh por turno; o efeito e derivado do item equipado e do MapStatus
  // ativo a cada consulta, sem criar estado persistente no ator.
  function temSeeChars(ator) {
    if (!ator) return false;
    if (ator.seeAllChars || ator.onisciente || ator.omniscient) return true;
    for (const ev of eventosRefreshDoHeld(ator)) {
      if (eventoConcedeSeeChars(ev, ator)) return true;
    }
    return mapStatusConcedeSeeChars(ator);
  }

  // Character.CanSeeLocFromLoc (Character.cs:2528-2583) + Fov.IsInFOV (Fov.cs:121-148)
  function podeVer(origem, destino, tipo) {
    const alvoTipo = tipo === 'tile' ? 'tile' : 'char';
    if (!origem || !destino) return true;
    if (!Number.isFinite(Number(origem.gridX)) || !Number.isFinite(Number(origem.gridY)) ||
        !Number.isFinite(Number(destino.gridX)) || !Number.isFinite(Number(destino.gridY))) return true;
    if (alvoTipo === 'char') {
      if (temSeeChars(origem)) return true;
      // CanSeeCharacter: membros da equipe sao sempre vistos; Unlocatable nunca.
      if (mesmoTime(origem, destino)) return true;
      if (destino.unlocatable) return false;
    }
    if (origem === destino) return true;

    const ox = Number(origem.gridX) | 0;
    const oy = Number(origem.gridY) | 0;
    const tx = Number(destino.gridX) | 0;
    const ty = Number(destino.gridY) | 0;
    const dx = tx - ox;
    const dy = ty - oy;

    const sight = sightDe(origem, alvoTipo);
    const raio = raioDe(origem, alvoTipo);

    if (sight === SIGHT.BLIND) return dx === 0 && dy === 0;
    if (sight === SIGHT.MURKY) return Math.max(Math.abs(dx), Math.abs(dy)) <= 1;

    if (config.sightShape === SIGHT_BORDER.CIRCLE && !inCircleSightBounds(ox, oy, raio, tx, ty)) {
      return false;
    }
    if (raio >= 0 && Math.max(Math.abs(dx), Math.abs(dy)) > raio) return false;

    if (sight === SIGHT.CLEAR) return true;

    const dims = obterDimsVisao();
    if (Math.abs(dx) > dims.x || Math.abs(dy) > dims.y) return false;
    return isInFOV(ox, oy, tx, ty, ehParede);
  }

  function membrosEquipe() {
    const membros = [];
    if (window.player && !window.player.estaMorrendo) membros.push(window.player);
    for (const a of (Array.isArray(window.listaAliados) ? window.listaAliados : [])) {
      if (a && !a.estaMorrendo) membros.push(a);
    }
    return membros;
  }

  function visiveisDaEquipe(tipo) {
    const uniao = new Set();
    for (const membro of membrosEquipe()) {
      for (const k of calcularFOV(membro, tipo)) uniao.add(k);
    }
    return uniao;
  }

  // Filtro de render/IA: um ator so aparece se algum membro vivo da equipe o
  // enxerga. O lider e os aliados do proprio time continuam sempre visiveis
  // (CanSeeCharacter: mesmo time nao depende de CharSight).
  function alvoVisivelParaEquipe(alvo, modo) {
    const tipo = modo === 'tile' ? 'tile' : 'char';
    if (!alvo) return false;
    if (alvo === window.player) return true;
    if (alvo.ehAliado === true) return true;
    if (Array.isArray(window.listaAliados) && window.listaAliados.includes(alvo)) return true;
    return membrosEquipe().some((membro) => podeVer(membro, alvo, tipo));
  }

  // Dir8 canonico do RogueElements: 0=Down, 1=DownLeft, 2=Left, 3=UpLeft, 4=Up, 5=UpRight, 6=Right, 7=DownRight.
  // Dir4 canonico: 0=Down, 1=Left, 2=Up, 3=Right.
  const DIR8_VEC = [
    [0, 1], [-1, 1], [-1, 0], [-1, -1],
    [0, -1], [1, -1], [1, 0], [1, 1]
  ];
  const DIR8_DIAG_SEP = {
    1: { hx: -1, hy: 0, hRev: 3, vx: 0, vy: 1, vRev: 2 },   // DownLeft  -> Left(1->rev 3), Down(0->rev 2)
    3: { hx: -1, hy: 0, hRev: 3, vx: 0, vy: -1, vRev: 0 },  // UpLeft    -> Left(1->rev 3), Up(2->rev 0)
    5: { hx: 1, hy: 0, hRev: 1, vx: 0, vy: -1, vRev: 0 },   // UpRight   -> Right(3->rev 1), Up(2->rev 0)
    7: { hx: 1, hy: 0, hRev: 1, vx: 0, vy: 1, vRev: 2 }     // DownRight -> Right(3->rev 1), Down(0->rev 2)
  };

  function registrarDescobertos() {
    for (const k of visiveisDaEquipe('tile')) {
      tilesDescobertos.add(k);
    }
  }

  // CharAnimWalk.GetVisionLocs (CharAnimation.cs:661-670):
  // durante o deslize entre dois tiles, interpola o peso da visao entre origem e destino
  // para que a fog transite suavemente em vez de dar saltos discretos por tile.
  function obterVisionLocs(ator, tb) {
    if (!ator || !Number.isFinite(Number(ator.gridX)) || !Number.isFinite(Number(ator.gridY))) return [];
    const tx = Number(ator.gridX) | 0;
    const ty = Number(ator.gridY) | 0;
    const andando = Boolean(ator.estaAndando || ator.movendo);
    const ox = ator._visaoOrigemX;
    const oy = ator._visaoOrigemY;
    if (andando && Number.isInteger(ox) && Number.isInteger(oy) && (ox !== tx || oy !== ty)
        && Number.isFinite(ator.pixelX) && Number.isFinite(ator.pixelY)
        && Number.isFinite(ator.destinoPixelX) && Number.isFinite(ator.destinoPixelY)) {
      const distTotal = Math.hypot((tx - ox) * tb, (ty - oy) * tb);
      if (distTotal > 0.01) {
        const distRest = Math.hypot(ator.destinoPixelX - ator.pixelX, ator.destinoPixelY - ator.pixelY);
        const diff = Math.max(0, Math.min(1, 1 - (distRest / distTotal)));
        const out = [];
        if (diff > 0) out.push({ x: tx, y: ty, weight: diff });
        if (diff < 1) out.push({ x: ox, y: oy, weight: 1 - diff });
        if (out.length > 0) return out;
      }
    }
    return [{ x: tx, y: ty, weight: 1 }];
  }

  // DungeonScene.AddBrightLocs (DungeonScene.cs:1589-1688):
  // acumula pesos continuos em charSightValues para cada VisionLoc de cada membro da equipe.
  function addBrightLocs(vloc, membro, foco, sightX, sightY, sightW, sightH, buf, cols, rows, tileClear) {
    const sight = sightDe(membro, 'char');
    const radius = raioDe(membro, 'char');
    const shape = config.sightShape;
    const vx = vloc.x;
    const vy = vloc.y;
    const w = vloc.weight;
    if (!(w > 0)) return;

    let localX, localY, localW, localH;
    if (membro === foco) {
      if (radius >= 0) {
        localX = vx - radius;
        localY = vy - radius;
        localW = radius * 2 + 1;
        localH = radius * 2 + 1;
      } else {
        localX = sightX;
        localY = sightY;
        localW = sightW;
        localH = sightH;
      }
    } else {
      const dims = obterDimsVisao();
      const rx = radius >= 0 ? Math.min(radius, dims.x) : dims.x;
      const ry = radius >= 0 ? Math.min(radius, dims.y) : dims.y;
      localX = vx - rx;
      localY = vy - ry;
      localW = rx * 2 + 1;
      localH = ry * 2 + 1;
    }

    const sightEndX = sightX + sightW;
    const sightEndY = sightY + sightH;

    if (sight === SIGHT.BLIND) {
      return;
    }
    if (sight === SIGHT.MURKY) {
      for (let dx = -1; dx <= 1; dx++) {
        for (let dy = -1; dy <= 1; dy++) {
          const tx = vx + dx, ty = vy + dy;
          if (tx >= sightX && tx < sightEndX && ty >= sightY && ty < sightEndY) {
            buf[(ty - sightY) * sightW + (tx - sightX)] += w;
          }
        }
      }
      return;
    }
    if (sight === SIGHT.DARK) {
      calculateAnalogFOV(localX, localY, localW, localH, vx, vy, ehParede, (tx, ty) => {
        if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return;
        if (!tileClear && !tilesDescobertos.has(chave(tx, ty))) return;
        if (shape === SIGHT_BORDER.CIRCLE && !inCircleSightBounds(vx, vy, radius, tx, ty)) return;
        if (tx >= sightX && tx < sightEndX && ty >= sightY && ty < sightEndY) {
          buf[(ty - sightY) * sightW + (tx - sightX)] += w;
        }
      });
      return;
    }

    // SIGHT.CLEAR (com ou sem raio limitado)
    const minX = Math.max(localX, sightX);
    const maxX = Math.min(localX + localW - 1, sightEndX - 1);
    const minY = Math.max(localY, sightY);
    const maxY = Math.min(localY + localH - 1, sightEndY - 1);
    for (let ty = minY; ty <= maxY; ty++) {
      for (let tx = minX; tx <= maxX; tx++) {
        if (shape === SIGHT_BORDER.CIRCLE && !inCircleSightBounds(vx, vy, radius, tx, ty)) continue;
        buf[(ty - sightY) * sightW + (tx - sightX)] += w;
      }
    }
  }

  // PostDraw canonico do PMDO (DungeonScene.cs:1351-1405, 1698-1812):
  // - Ativa sempre que CharSight OU TileSight nao forem Clear (ou tiverem raio limitado).
  // - Calcula charSightValues continuos [0..1] por membro vivo via GetVisionLocs + AddBrightLocs.
  // - Aplica sombra DARK_TRANSPARENT (0.5) fora do CharSight, preto 1.0 em tiles nao
  //   descobertos quando TileSight != Clear, e bordas suaves 8x8 de Dark.png (getBorderDarkness).
  function desenharEscuridao(ctx) {
    if (!ctx) return;
    const dungeon = window.dungeon;
    if (!dungeon) return;

    const foco = (typeof window.obterAtorControlado === 'function' ? window.obterAtorControlado() : null) || window.player;
    const tSight = sightDe(foco, 'tile');
    const cSight = sightDe(foco, 'char');
    const tRadius = raioDe(foco, 'tile');
    const cRadius = raioDe(foco, 'char');
    const tileClear = (tSight === SIGHT.CLEAR && tRadius < 0);
    const charClear = (cSight === SIGHT.CLEAR && cRadius < 0);
    if (tileClear && charClear) return;

    if (!tileClear) registrarDescobertos();
    const mascara = _garantirMascaraEscuridao();

    const tb = Number(dungeon.tamanhoBloco) || 24;
    const sub = tb / 3;
    const cols = Number(dungeon.colunasGrid) || 42;
    const rows = Number(dungeon.linhasGrid) || 32;

    // Viewport da camera + margem para cobrir toda a tela, inclusive fora dos limites do mapa
    // (canonico DungeonScene.cs:1363-1376: percorre todo viewTileRect sem clampar em [0..cols/rows])
    let minX = -9, maxX = cols + 9, minY = -7, maxY = rows + 7;
    if (foco && Number.isFinite(Number(foco.gridX)) && Number.isFinite(Number(foco.gridY))) {
      const cx = Number(foco.gridX) | 0;
      const cy = Number(foco.gridY) | 0;
      minX = cx - 9;
      maxX = cx + 9;
      minY = cy - 7;
      maxY = cy + 7;
    }

    const sightX = minX - 1;
    const sightY = minY - 1;
    const sightW = (maxX - minX) + 3;
    const sightH = (maxY - minY) + 3;
    const total = sightW * sightH;
    if (_charSightBuf.length < total) _charSightBuf = new Float32Array(total);
    _charSightBuf.fill(0, 0, total);

    const equipe = membrosEquipe();
    for (let i = 0; i < equipe.length; i++) {
      const membro = equipe[i];
      const vlocs = obterVisionLocs(membro, tb);
      for (let j = 0; j < vlocs.length; j++) {
        addBrightLocs(vlocs[j], membro, foco, sightX, sightY, sightW, sightH, _charSightBuf, cols, rows, tileClear);
      }
    }

    const brilhoForaMapa = tileClear ? (charClear ? 1 : (1 - DARK_TRANSPARENT)) : 0;
    // DungeonScene.getBrightnessValue (DungeonScene.cs:1772-1812)
    const brilhoTile = (tx, ty) => {
      if (tx < 0 || ty < 0 || tx >= cols || ty >= rows) return brilhoForaMapa;
      if (!tileClear && !tilesDescobertos.has(chave(tx, ty))) return brilhoForaMapa;
      if (charClear) return 1;
      const lx = tx - sightX;
      const ly = ty - sightY;
      if (lx < 0 || ly < 0 || lx >= sightW || ly >= sightH) return 1 - DARK_TRANSPARENT;
      const val = Math.min(1, _charSightBuf[ly * sightW + lx]);
      return (1 - DARK_TRANSPARENT) + DARK_TRANSPARENT * val;
    };

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    ctx.fillStyle = '#000000';

    for (let y = minY; y <= maxY; y++) {
      for (let x = minX; x <= maxX; x++) {
        const px = x * tb;
        const py = y * tb;
        const foraMapa = (x < 0 || y < 0 || x >= cols || y >= rows);
        const naoDescoberto = !foraMapa && !tileClear && !tilesDescobertos.has(chave(x, y));

        if (foraMapa || naoDescoberto) {
          if (tileClear) {
            if (!charClear) {
              ctx.globalAlpha = DARK_TRANSPARENT;
              ctx.fillRect(px, py, tb, tb);
            }
          } else {
            ctx.globalAlpha = 1;
            ctx.fillRect(px, py, tb, tb);
          }
          continue;
        }

        const charVal = charClear ? 1 : Math.min(1, _charSightBuf[(y - sightY) * sightW + (x - sightX)]);
        if (charVal < 1) {
          ctx.globalAlpha = DARK_TRANSPARENT * Math.max(1 - charVal, 0);
          ctx.fillRect(px, py, tb, tb);
        }

        const curLight = (1 - DARK_TRANSPARENT) + DARK_TRANSPARENT * charVal;
        if (!mascara || curLight <= 0) continue;

        for (let dir = 0; dir < 8; dir++) {
          const v = DIR8_VEC[dir];
          const destX = px + sub + v[0] * sub;
          const destY = py + sub + v[1] * sub;
          const rev = (dir + 4) & 7;

          if ((dir & 1) === 1) {
            const sep = DIR8_DIAG_SEP[dir];
            const horizLight = brilhoTile(x + sep.hx, y + sep.hy);
            const vertLight = brilhoTile(x + sep.vx, y + sep.vy);
            const diagLight = brilhoTile(x + v[0], y + v[1]);
            let darkest = curLight;
            const txDiag = rev >> 1;

            if (horizLight === vertLight) {
              if (curLight > horizLight) {
                ctx.globalAlpha = Math.min(1, curLight - horizLight);
                ctx.drawImage(mascara, txDiag * 8, 0, 8, 8, destX, destY, sub, sub);
                darkest = horizLight;
              }
            } else if (curLight > horizLight && curLight > vertLight) {
              const diff = horizLight - vertLight;
              const max = Math.max(horizLight, vertLight);
              ctx.globalAlpha = Math.min(1, curLight - max);
              ctx.drawImage(mascara, txDiag * 8, 0, 8, 8, destX, destY, sub, sub);
              if (diff < 0) {
                ctx.globalAlpha = Math.min(1, max - horizLight);
                ctx.drawImage(mascara, sep.hRev * 8, 16, 8, 8, destX, destY, sub, sub);
                darkest = horizLight;
              } else {
                ctx.globalAlpha = Math.min(1, max - vertLight);
                ctx.drawImage(mascara, sep.vRev * 8, 16, 8, 8, destX, destY, sub, sub);
                darkest = vertLight;
              }
            } else if (curLight > horizLight) {
              ctx.globalAlpha = Math.min(1, curLight - horizLight);
              ctx.drawImage(mascara, sep.hRev * 8, 16, 8, 8, destX, destY, sub, sub);
              darkest = horizLight;
            } else if (curLight > vertLight) {
              ctx.globalAlpha = Math.min(1, curLight - vertLight);
              ctx.drawImage(mascara, sep.vRev * 8, 16, 8, 8, destX, destY, sub, sub);
              darkest = vertLight;
            }

            if (darkest > diagLight) {
              ctx.globalAlpha = Math.min(1, darkest - diagLight);
              ctx.drawImage(mascara, txDiag * 8, 8, 8, 8, destX, destY, sub, sub);
            }
          } else {
            const neighLight = brilhoTile(x + v[0], y + v[1]);
            const diff = curLight - neighLight;
            if (diff > 0) {
              ctx.globalAlpha = Math.min(1, diff);
              ctx.drawImage(mascara, (rev >> 1) * 8, 16, 8, 8, destX, destY, sub, sub);
            }
          }
        }
      }
    }
    ctx.restore();
  }

  return {
    SIGHT, SIGHT_BORDER, definirVisao, definirSightShape, reiniciar, obterConfig, ehEscuro,
    sightDe, raioDe, inCircleSightBounds, isInFOV, calculateAnalogFOV,
    calcFOV: calcularFOV, calcularFOV, podeVer,
    membrosEquipe, visiveisDaEquipe, alvoVisivelParaEquipe, desenharEscuridao
  };
})();
