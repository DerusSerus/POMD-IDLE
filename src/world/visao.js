// =========================================================================
// VISIBILIDADE POR ANDAR / FOV (canonico PMDO: Map.SightRange)
// -------------------------------------------------------------------------
// O MapStatus "fog" e apenas cosmético. A escuridão real do PMDO vem do
// MapDataStep: TileSight/CharSight e seus raios, por andar.
//   -1 = Any    -> herda o valor do mapa
//    0 = Clear  -> visão livre
//    1 = Dark   -> FOV com paredes bloqueando
//    2 = Murky  -> vizinhança 3x3 (legado)
//    3 = Blind  -> apenas o tile do personagem
// Renderização/exploração usam TileSight; IA e detecção de personagens usam
// CharSight. A visão da equipe é a união dos membros vivos (DSceneMap.cs).
// =========================================================================
window.visao = (() => {
  const SIGHT = Object.freeze({ ANY: -1, CLEAR: 0, DARK: 1, MURKY: 2, BLIND: 3 });
  const DARK_TRANSPARENT = 0.5; // DungeonScene.cs:39

  let config = {
    tileSight: SIGHT.CLEAR,
    charSight: SIGHT.CLEAR,
    tileSightRadius: -1,
    charSightRadius: -1
  };
  let cacheFOV = new Map();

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

  function obterConfig() { return { ...config }; }

  function definirVisao(dados) {
    const d = dados || {};
    config = {
      tileSight: normalizarValor(d.tileSight, SIGHT.CLEAR),
      charSight: normalizarValor(d.charSight, SIGHT.CLEAR),
      tileSightRadius: Number.isFinite(Number(d.tileSightRadius)) ? Number(d.tileSightRadius) | 0 : -1,
      charSightRadius: Number.isFinite(Number(d.charSightRadius)) ? Number(d.charSightRadius) | 0 : -1
    };
    cacheFOV.clear();
    return obterConfig();
  }

  function reiniciar() { cacheFOV.clear(); }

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

  // -1 = ilimitado, mas o PMDO limita à janela de tela (GetGlobalSightDims).
  // Usa o tamanho real do canvas do jogo (640x480, tile 24 => ~13x10 de raio),
  // não um valor fixo 7x7, para não esconder Pokémon ainda visíveis na tela.
  function raioEfetivo(raio) {
    if (raio >= 0) return raio;
    const canvas = typeof document !== 'undefined' ? document.getElementById('gameCanvas') : null;
    const tb = (window.dungeon && Number(window.dungeon.tamanhoBloco)) || 24;
    const larguraPx = (canvas && Number(canvas.width)) || 640;
    const alturaPx = (canvas && Number(canvas.height)) || 480;
    const raioX = Math.ceil((larguraPx / tb) / 2);
    const raioY = Math.ceil((alturaPx / tb) / 2);
    return Math.max(7, raioX, raioY);
  }

  function ehEscuro(tipo) {
    const sight = tipo === 'char' ? config.charSight : config.tileSight;
    return sight === SIGHT.DARK || sight === SIGHT.MURKY || sight === SIGHT.BLIND;
  }

  // Recursive shadowcasting em 8 octantes. Paredes sao visiveis, mas nao
  // revelam o que esta atras delas (RogueEssence: VisionBlocked).
  const MULT = [
    [1, 0, 0, 1], [0, 1, 1, 0], [0, -1, 1, 0], [-1, 0, 0, 1],
    [-1, 0, 0, -1], [0, -1, -1, 0], [0, 1, -1, 0], [1, 0, 0, -1]
  ];

  function ehParede(x, y) {
    const dungeon = window.dungeon;
    if (!dungeon || typeof dungeon.isChao !== 'function') return false;
    if (x < 0 || y < 0 || x >= dungeon.colunasGrid || y >= dungeon.linhasGrid) return true;
    if (!dungeon.isChao(x, y)) return true;
    if (typeof dungeon.tileBloqueiaLuz === 'function') return !!dungeon.tileBloqueiaLuz(x, y);
    return false;
  }

  function castLight(ox, oy, row, start, end, raio, xx, xy, yx, yy, visiveis) {
    if (start < end) return;
    const raio2 = raio * raio;
    let novoStart = 0;

    for (let i = row; i <= raio; i++) {
      let bloqueado = false;
      let dx = -i - 1;
      const dy = -i;

      while (dx <= 0) {
        dx++;
        const x = ox + dx * xx + dy * xy;
        const y = oy + dx * yx + dy * yy;
        const slopeEsq = (dx - 0.5) / (dy + 0.5);
        const slopeDir = (dx + 0.5) / (dy - 0.5);

        if (start < slopeDir) continue;
        if (end > slopeEsq) break;

        if (dx * dx + dy * dy <= raio2) visiveis.add(chave(x, y));

        if (bloqueado) {
          if (ehParede(x, y)) {
            novoStart = slopeDir;
            continue;
          }
          bloqueado = false;
          start = novoStart;
        } else if (ehParede(x, y) && i < raio) {
          bloqueado = true;
          castLight(ox, oy, i + 1, start, slopeEsq, raio, xx, xy, yx, yy, visiveis);
          novoStart = slopeDir;
        }
      }
      if (bloqueado) break;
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
    const cacheChave = alvoTipo + ':' + ox + ',' + oy + ':' + sight + ':' + raio;
    if (cacheFOV.has(cacheChave)) return cacheFOV.get(cacheChave);

    const visiveis = new Set([chave(ox, oy)]);
    if (sight === SIGHT.CLEAR) {
      const limite = raioEfetivo(raio);
      const dungeon = window.dungeon;
      const colunas = dungeon ? Number(dungeon.colunasGrid) || 42 : 42;
      const linhas = dungeon ? Number(dungeon.linhasGrid) || 32 : 32;
      for (let y = 0; y < linhas; y++) {
        for (let x = 0; x < colunas; x++) {
          if (Math.max(Math.abs(x - ox), Math.abs(y - oy)) <= limite) visiveis.add(chave(x, y));
        }
      }
    } else if (sight === SIGHT.MURKY) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) visiveis.add(chave(ox + dx, oy + dy));
      }
    } else if (sight === SIGHT.DARK) {
      const limite = raioEfetivo(raio);
      for (let oct = 0; oct < MULT.length; oct++) {
        const m = MULT[oct];
        castLight(ox, oy, 1, 1.0, 0.0, limite, m[0], m[1], m[2], m[3], visiveis);
      }
    }
    // Blind: só o tile do próprio personagem (UpdateTileSight).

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

  function podeVer(origem, destino, tipo) {
    const alvoTipo = tipo === 'tile' ? 'tile' : 'char';
    if (!origem || !destino) return true;
    if (!Number.isFinite(Number(origem.gridX)) || !Number.isFinite(Number(origem.gridY)) ||
        !Number.isFinite(Number(destino.gridX)) || !Number.isFinite(Number(destino.gridY))) return true;
    if (alvoTipo === 'char') {
      if (temSeeChars(origem)) return true;
      // CanSeeCharacter: membros da equipe são sempre vistos; Unlocatable nunca.
      if (mesmoTime(origem, destino)) return true;
      if (destino.unlocatable) return false;
    }
    if (origem === destino) return true;

    const sight = sightDe(origem, alvoTipo);
    if (sight === SIGHT.CLEAR) return true;

    const ox = Number(origem.gridX) | 0;
    const oy = Number(origem.gridY) | 0;
    const tx = Number(destino.gridX) | 0;
    const ty = Number(destino.gridY) | 0;
    const dx = tx - ox;
    const dy = ty - oy;
    if (sight === SIGHT.BLIND) return dx === 0 && dy === 0;
    if (sight === SIGHT.MURKY) return Math.max(Math.abs(dx), Math.abs(dy)) <= 1;

    const raio = raioDe(origem, alvoTipo);
    if (raio >= 0 && Math.max(Math.abs(dx), Math.abs(dy)) > raio) return false;
    return calcularFOV(origem, alvoTipo).has(chave(tx, ty));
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

  function desenharEscuridao(ctx) {
    if (!ctx || !ehEscuro('tile')) return;
    const dungeon = window.dungeon;
    if (!dungeon) return;
    const tb = Number(dungeon.tamanhoBloco) || 24;
    const visiveis = visiveisDaEquipe('tile');
    ctx.save();
    ctx.fillStyle = '#000000';
    ctx.globalAlpha = DARK_TRANSPARENT;
    for (let y = 0; y < dungeon.linhasGrid; y++) {
      for (let x = 0; x < dungeon.colunasGrid; x++) {
        if (visiveis.has(chave(x, y))) continue;
        ctx.fillRect(x * tb, y * tb, tb, tb);
      }
    }
    ctx.restore();
  }

  return {
    SIGHT, definirVisao, reiniciar, obterConfig, ehEscuro,
    sightDe, raioDe, calcFOV: calcularFOV, calcularFOV, podeVer,
    membrosEquipe, visiveisDaEquipe, alvoVisivelParaEquipe, desenharEscuridao
  };
})();
