// =============================================================================
// MOTOR DE ARMADILHAS (EffectTile do PMDO / RogueEssence)
//
// Transposicao dos dados canonicos em third_party/PMDOSetup/PMDO/Data/Tile:
//   trap_poison.json, trap_spikes.json, trap_trip.json, trap_explosion.json,
//   trap_slow.json, trap_mud.json, tile_wonder.json
// e da cadeia de ativacao:
//   EffectTile.LandedOnTile -> TriggerUnderfootEvent -> QueueTrap ->
//   ActivateTraps -> InvokeTrapEvent (SingleCharEvent.cs:5244-5374)
//
// Regras canonicas preservadas:
//   - a armadilha nasce com Revealed conforme o dado e so aparece no mapa/
//     minimapa quando revelada (ou quando o tile ja foi percorrido);
//   - ao pisar, InvokeTrapEvent revela, toca DUN_Tile_Step e aplica o efeito
//     a Self | Friend | Foe (TargetAlignments = 7);
//   - apenas OneTime = true remove a armadilha ao disparar. A explosao e a
//     unica excecao pratica: RemoveTrapEvent roda nos tiles atingidos.
// =============================================================================
// LaunchAllEvent (DisplaceBattleEvent.cs:281-308): os nove tiles sao offsets
// relativos a Dir8 de context.User. RogueElements/Dirs.cs fixa None=-1,
// Down=0, DownLeft=1, Left=2, UpLeft=3, Up=4, UpRight=5, Right=6, DownRight=7.
const VETORES_DIR8 = [[0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1], [1, 0], [1, 1]];

// DirExt.cs:49 AddAngles(dir1, dir2) = dir1.Rotate((int)dir2) e :47
// Rotate(n) = (dir+n)&7. A ordem abaixo e a das chamadas em
// DisplaceBattleEvent.cs:284-292: Down, DownLeft, DownRight, Left, None,
// Right, UpLeft, UpRight, Up. None (-1) e o proprio tile da armadilha.
const OFFSETS_LAUNCH = [0, 1, 7, 2, -1, 6, 3, 5, 4];

class TrapEngine {
  constructor() {
    // Molde historico: continua valendo quando data/traps_data.js nao carregar.
    // revealedInicial e o segundo argumento de new EffectTile(id, revealed),
    // oneTime e o campo OneTime do JSON e sprite vem de Content/Object do PMDO
    // (24x24 por frame). ruim e efeito sao campos internos do motor.
    // efeitos e copia dos arrays de data/traps_data.json para que o molde
    // continue aplicando os mesmos eventos canonicos sem o export carregado.
    const base = {
      trap_poison: {
        id: 'trap_poison', nome: 'Armadilha de Veneno', ruim: true,
        revealedInicial: false, oneTime: false, raio: 1, efeito: 'poison', sprite: 'Trap_Poison',
        efeitos: [
          { evento: 'StatusBattleEvent', affectTarget: true, selfInflicted: false,
            silentCheck: false, anonymous: true, statusId: 'poison' }
        ]
      },
      trap_spikes: {
        id: 'trap_spikes', nome: 'Armadilha de Espinhos', ruim: true,
        revealedInicial: false, oneTime: true, raio: 0, efeito: 'spikes', sprite: 'Trap_Spikes',
        efeitos: [{ evento: 'IndirectDamageEvent', hpFraction: 8 }]
      },
      trap_trip: {
        id: 'trap_trip', nome: 'Armadilha de Tropeço', ruim: true,
        revealedInicial: true, oneTime: false, raio: 0, efeito: 'trip', sprite: 'Trap_Trip',
        efeitos: [
          { evento: 'DropItemEvent', silentCheck: false, topDown: false,
            heldOnly: false, priorityItem: 'seed_decoy' }
        ]
      },
      trap_explosion: {
        id: 'trap_explosion', nome: 'Armadilha Explosiva', ruim: true,
        revealedInicial: false, oneTime: false, raio: 2, efeito: 'explosion', sprite: 'Trap_Explosion',
        efeitos: [
          { evento: 'CutHPDamageEvent', hpFraction: 2 },
          { evento: 'RemoveTrapEvent' },
          { evento: 'RemoveItemEvent', blockedByTerrain: true },
          { evento: 'RemoveTerrainStateEvent' }
        ]
      },
      trap_slow: {
        id: 'trap_slow', nome: 'Armadilha de Lentidão', ruim: true,
        revealedInicial: false, oneTime: false, raio: 1, efeito: 'slow', sprite: 'Trap_Slow',
        efeitos: [
          { evento: 'StatusStackBattleEvent', affectTarget: true, selfInflicted: false,
            silentCheck: false, anonymous: true, statusId: 'mod_speed', stack: -1 }
        ]
      },
      trap_mud: {
        id: 'trap_mud', nome: 'Armadilha de Lama', ruim: true,
        revealedInicial: false, oneTime: false, raio: 1, efeito: 'mud', sprite: 'Trap_Mud',
        efeitos: [
          { evento: 'AffectHighestStatBattleEvent', affectTarget: true,
            atkStat: 'mod_attack', defStat: 'mod_defense',
            spAtkStat: 'mod_special_attack', spDefStat: 'mod_special_defense',
            anonymous: true, stack: -2 }
        ]
      },
      tile_wonder: {
        id: 'tile_wonder', nome: 'Tile Maravilhoso', ruim: false,
        revealedInicial: true, oneTime: false, raio: 1, efeito: 'wonder', sprite: 'Tile_Wonder',
        efeitos: [{ evento: 'RemoveStateStatusBattleEvent', affectTarget: true }]
      }
    };

    // As 29 defs do export canonico substituem o molde, inclusive os efeitos;
    // os campos internos ausentes do export sao herdados das defs historicas.
    // Sem export, o molde mantem os eventos acima como fallback completo.
    const tipos = {};
    for (const [id, def] of Object.entries(base)) tipos[id] = Object.assign({}, def);
    const exportados = (window.TRAPS_DATA && window.TRAPS_DATA.traps) || null;
    if (exportados) {
      for (const [id, dados] of Object.entries(exportados)) {
        const historico = base[id] || {};
        tipos[id] = Object.assign({}, dados, {
          id: dados.id || id,
          ruim: historico.ruim !== undefined ? historico.ruim : (id !== 'tile_wonder'),
          efeito: historico.efeito !== undefined ? historico.efeito
            : (id === 'tile_wonder' ? 'wonder' : id.replace(/^trap_/, ''))
        });
      }
    }
    this.TIPOS = Object.freeze(tipos);

    // TileSpawnZoneStep.cs / ZoneInfoRogue.cs:1032-1056 usam SpawnList com
    // peso 10 para as armadilhas aleatorias comuns. IDs sem spawn ou sem
    // efeito (orfas e armadilhas de estado ja resolvidas) ficam fora do pool.
    const pesosPadrao = [
      ['trap_poison', 10], ['trap_spikes', 10], ['trap_trip', 10],
      ['trap_explosion', 10], ['trap_slow', 10], ['trap_mud', 10]
    ];
    const pesosExport = exportados
      ? Object.values(exportados)
        .filter((def) => def.spawn === true && Array.isArray(def.efeitos) && def.efeitos.length > 0)
        .map((def) => [def.id, 10])
      : pesosPadrao;
    this.PESOS = Object.freeze(pesosExport);

    // Cache das imagens (Content/Object/Trap_*.png e Tile_Wonder.png).
    this._imagens = new Map();
    // DefaultTile do StartParams.xml e "none"; none.json usa AnimIndex
    // "Trap_Hidden" (quatro triangulos nos cantos do SQM). No PrepareTileDraw
    // do PMDO, armadilha nao revelada desenha o DefaultTile.
    this.SPRITE_OCULTA = 'Trap_Hidden';
  }

  _imagemArquivo(arquivo) {
    if (!arquivo) return null;
    let img = this._imagens.get(arquivo);
    if (!img) {
      if (typeof Image !== 'function') return null;
      img = new Image();
      img.src = 'assets/object/' + arquivo + '.png';
      this._imagens.set(arquivo, img);
    }
    return (img.complete && img.naturalWidth > 0) ? img : null;
  }

  _imagem(id) {
    const def = this.TIPOS[id];
    return def ? this._imagemArquivo(def.sprite) : null;
  }

  // Reserva vetorial do Trap_Hidden.png enquanto a imagem nao carrega.
  _desenharTriangulosOcultos(ctx, x, y, tb) {
    const m = Math.max(2, Math.round(tb * 0.33));
    ctx.fillStyle = '#8a8a86';
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + m, y); ctx.lineTo(x, y + m); ctx.closePath();
    ctx.moveTo(x + tb, y); ctx.lineTo(x + tb - m, y); ctx.lineTo(x + tb, y + m); ctx.closePath();
    ctx.moveTo(x, y + tb); ctx.lineTo(x + m, y + tb); ctx.lineTo(x, y + tb - m); ctx.closePath();
    ctx.moveTo(x + tb, y + tb); ctx.lineTo(x + tb - m, y + tb); ctx.lineTo(x + tb, y + tb - m); ctx.closePath();
    ctx.fill();
  }

  // ---------------------------------------------------------------------------
  // GERACAO (insp. TileSpawnZoneStep / SpacedRoomSpawnStep / RandomRoomSpawnStep
  // / AddSingleTrapStep do PMDO-RogueEssence):
  //   - Passos do piso (zone_traps.json): quantidade (min/max), modo spaced
  //     ou random, pool com rate e revealed por entrada, includeHalls.
  //   - Colocacao aleatoria nos tiles elegiveis; spaced mantem distancia
  //     minima de Chebyshev e random usa tentativas como teto de spawns e
  //     SuccessPercent como decaimento do peso da entrada apos cada spawn.
  // A configuracao vem de ZoneLoader.armadilhasDoAndar (quando disponivel),
  // com o molde antigo por andar apenas como fallback sem passos.
  // ---------------------------------------------------------------------------
  gerar(mapa, andar = 1, configExterna = null) {
    if (!mapa || typeof mapa.definirArmadilha !== 'function') return 0;

    const conf = this._resolverConfig(andar, configExterna);
    if (!conf || conf.desativado) {
      this.sincronizarLista(mapa);
      return 0;
    }

    let criadas = 0;
    const usaPassos = Array.isArray(conf.passos) && conf.passos.length > 0;
    const passos = usaPassos ? conf.passos : [conf];

    for (const passo of passos) {
      const qtd = this._rolarQuantidade(passo);
      if (qtd <= 0) continue;

      const candidatos = this._candidatos(mapa, passo);
      if (!candidatos.length) continue;
      this._embaralhar(candidatos);

      // O modo vem do passo canonico; o molde antigo usa a flag booleana.
      const modo = (passo.modo === 'spaced' || passo.modo === 'random')
        ? passo.modo : (passo.spaced === true ? 'spaced' : 'random');

      if (modo === 'spaced') {
        const minDist = Number.isFinite(Number(passo.minDist)) ? Math.max(1, Number(passo.minDist)) : 2;
        const colocadas = [];
        for (let i = 0; i < candidatos.length && colocadas.length < qtd; i++) {
          const p = candidatos[i];
          if (mapa.obterArmadilha(p.x, p.y)) continue;
          if (!this._respeitaEspacamento(p, colocadas, minDist)) continue;
          const entrada = this._sortearEntrada(passo.pool);
          const id = this._idDaEntrada(entrada);
          const def = this.TIPOS[id];
          if (!def || def.spawn === false) continue;
          if (mapa.definirArmadilha(p.x, p.y, id)) {
            const t = mapa.obterArmadilha(p.x, p.y);
            if (t) t.revelada = this._revelacaoInicial(id, entrada, passo);
            colocadas.push(p);
            criadas++;
          }
        }
      } else {
        // SpawnRandInCandRooms (RoomSpawnStep.cs): cada sala/corredor entra
        // numa SpawnList com peso 100. Apos um spawn bem-sucedido, o peso e
        // multiplicado por SuccessPercent/100; zero remove a entrada.
        const entradas = this._salasParaSpawn(mapa, candidatos, passo);
        let restantes = qtd;
        const brutas = Number(passo.tentativas);
        if (Number.isFinite(brutas) && brutas > 0) {
          restantes = Math.min(restantes, Math.floor(brutas));
        }
        const brutoDecaimento = Number(passo.successPercent);
        const decaimento = Number.isFinite(brutoDecaimento)
          ? Math.max(0, Math.min(100, Math.floor(brutoDecaimento))) : 100;

        while (entradas.length && restantes > 0) {
          const sala = this._sortearEntrada(entradas);
          const indice = entradas.indexOf(sala);
          const p = this._proximoPontoLivre(sala, mapa);
          if (!p) {
            // SpawnInRoom falhou: a entrada sai da SpawnList.
            entradas.splice(indice, 1);
            continue;
          }
          const entrada = this._sortearEntrada(passo.pool);
          const id = this._idDaEntrada(entrada);
          const def = this.TIPOS[id];
          let colocado = false;
          if (def && def.spawn !== false && mapa.definirArmadilha(p.x, p.y, id)) {
            const t = mapa.obterArmadilha(p.x, p.y);
            if (t) t.revelada = this._revelacaoInicial(id, entrada, passo);
            restantes--;
            criadas++;
            colocado = true;
          }
          if (!colocado || decaimento <= 0) {
            entradas.splice(indice, 1);
          } else {
            sala.rate = Math.max(1, Math.floor(sala.rate * decaimento / 100));
          }
        }
      }
    }

    // AddSingleTrapStep: so o molde antigo injeta Tile Maravilhoso; uma zona
    // com passos proprios ja traz o tile no pool do seu piso.
    if (!usaPassos && conf.addWonder !== false) {
      const candidatosWonder = this._candidatos(mapa, { includeHalls: false });
      this._embaralhar(candidatosWonder);
      for (let i = 0; i < candidatosWonder.length; i++) {
        const p = candidatosWonder[i];
        if (mapa.obterArmadilha(p.x, p.y)) continue;
        const idWonder = (conf.wonderId && this.TIPOS[conf.wonderId]) ? conf.wonderId : 'tile_wonder';
        if (mapa.definirArmadilha(p.x, p.y, idWonder)) {
          const t = mapa.obterArmadilha(p.x, p.y);
          if (t) {
            t.revelada = (conf.wonderRevelada != null) ? !!conf.wonderRevelada
              : this._revelacaoInicial(idWonder, null, conf);
          }
          criadas++;
        }
        break;
      }
    }

    this.sincronizarLista(mapa);
    return criadas;
  }

  _resolverConfig(andar, configExterna) {
    if (configExterna && typeof configExterna === 'object') return configExterna;

    // 1) Tenta molde do ZoneLoader (por zona/andar), se existir.
    try {
      const zl = window.zoneLoader;
      if (zl && typeof zl.armadilhasDoAndar === 'function' && zl.dados) {
        const zona = (typeof zl.zonaDoAndar === 'function') ? zl.zonaDoAndar(andar) : null;
        const confZona = zl.armadilhasDoAndar(zona, andar);
        if (confZona) return confZona;
      }
    } catch (_) {}

    // 2) Fallback: molde padrao por andar (faixa e pool), em espirito dos
    // passos de spawn procedurais do PMDO (quantidade sorteada + tabela).
    const a = Math.max(1, Number(andar) || 1);
    const baseMin = a <= 2 ? 2 : 3;
    const baseMax = a <= 2 ? 4 : (a <= 10 ? 6 : 7);
    return {
      min: baseMin,
      max: baseMax,
      includeHalls: false,
      spaced: true,
      minDist: 2,
      pool: this.PESOS,
      // Revelacao historica do molde antigo; nas zonas com dados, o valor
      // vem de pool[].revealed (decisao do autor do jogo).
      revelacoes: { trap_trip: true, tile_wonder: true },
      addWonder: true
    };
  }

  _revelacaoInicial(id, entrada, passo) {
    if (entrada && !Array.isArray(entrada) && entrada.revealed != null) return !!entrada.revealed;
    if (passo.reveladaInicial != null) return !!passo.reveladaInicial;
    if (passo.revelacoes && passo.revelacoes[id] != null) return !!passo.revelacoes[id];
    return !!this.TIPOS[id].revealedInicial;
  }

  _rolarQuantidade(passo) {
    const min = Math.max(0, Number(passo.min) || 0);
    const max = Math.max(min, Number(passo.max != null ? passo.max : passo.min) || min);
    if (min === max) return min;
    return min + Math.floor(Math.random() * (max - min + 1));
  }

  _respeitaEspacamento(p, colocadas, minDist) {
    for (let i = 0; i < colocadas.length; i++) {
      const o = colocadas[i];
      const dist = Math.max(Math.abs(o.x - p.x), Math.abs(o.y - p.y));
      if (dist < minDist) return false;
    }
    return true;
  }

  // SpawnList<RoomHallIndex> do RoomSpawnStep: uma entrada por sala e, quando
  // IncludeHalls, uma entrada por componente conexo de corredor, todas com
  // peso 100. Componentes 4-vizinhos aproximam RoomHallIndex(ii, true): o
  // mapa do prototipo nao persiste uma lista de halls/HallCount.
  _salasParaSpawn(mapa, candidatos, passo) {
    const salas = (mapa && mapa.mapaAtual && Array.isArray(mapa.mapaAtual.salas))
      ? mapa.mapaAtual.salas : [];
    const entradas = salas.map(() => ({ rate: 100, pontos: [], cursor: 0 }));
    const foraDeSala = [];
    for (const p of candidatos) {
      if (this._tileDentroDeSala(mapa, p.x, p.y)) {
        const i = salas.findIndex(s =>
          p.x >= s.x && p.x < s.x + s.w && p.y >= s.y && p.y < s.y + s.h);
        if (i >= 0) {
          entradas[i].pontos.push(p);
          continue;
        }
      }
      if (passo.includeHalls === true) foraDeSala.push(p);
    }

    const visitados = new Set(foraDeSala.map((p) => p.x + ',' + p.y));
    while (visitados.size) {
      const primeira = visitados.values().next().value;
      const [x0, y0] = primeira.split(',').map(Number);
      visitados.delete(primeira);
      const pontos = [];
      const fila = [{ x: x0, y: y0 }];
      for (let i = 0; i < fila.length; i++) {
        const atual = fila[i];
        pontos.push(atual);
        for (const vizinho of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const chave = (atual.x + vizinho[0]) + ',' + (atual.y + vizinho[1]);
          if (!visitados.has(chave)) continue;
          visitados.delete(chave);
          fila.push({ x: atual.x + vizinho[0], y: atual.y + vizinho[1] });
        }
      }
      entradas.push({ rate: 100, pontos, cursor: 0 });
    }

    const ativas = entradas.filter((entrada) => entrada.pontos.length > 0);
    for (const entrada of ativas) this._embaralhar(entrada.pontos);
    return ativas;
  }

  // SpawnInRoom: escolhe um tile livre da entrada; os tiles ja tentados sao
  // consumidos, como no spawn dentro de uma sala do PMDO.
  _proximoPontoLivre(entrada, mapa) {
    while (entrada.cursor < entrada.pontos.length) {
      const p = entrada.pontos[entrada.cursor++];
      if (!mapa.obterArmadilha(p.x, p.y)) return p;
    }
    return null;
  }

  _tileDentroDeSala(mapa, x, y) {
    const salas = (mapa && mapa.mapaAtual && Array.isArray(mapa.mapaAtual.salas)) ? mapa.mapaAtual.salas : [];
    for (let i = 0; i < salas.length; i++) {
      const s = salas[i];
      if (x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h) return true;
    }
    return false;
  }

  _idDaEntrada(entrada) {
    return Array.isArray(entrada) ? entrada[0]
      : (entrada && (entrada.id || entrada.tile || entrada.spawn));
  }

  _pesoDaEntrada(entrada) {
    const w = Array.isArray(entrada) ? Number(entrada[1])
      : Number(entrada && (entrada.rate ?? entrada.peso ?? entrada.weight ?? 1));
    return Number.isFinite(w) ? w : 0;
  }

  // SpawnList.PickIndex: peso rate de cada entrada da tabela de zona.
  _sortearEntrada(pool) {
    const tabela = Array.isArray(pool) && pool.length ? pool : this.PESOS;
    if (!tabela.length) return null;
    let total = 0;
    for (const entrada of tabela) total += Math.max(0, this._pesoDaEntrada(entrada));
    if (total <= 0) return tabela[0];
    let rolagem = Math.random() * total;
    for (const entrada of tabela) {
      rolagem -= Math.max(0, this._pesoDaEntrada(entrada));
      if (rolagem < 0) return entrada;
    }
    return tabela[0];
  }

  _sortearId(pool) {
    return this._idDaEntrada(this._sortearEntrada(pool));
  }

  // Candidatos de colocacao (insp. MapGenContext.canPlaceItemTile + filtros de sala/hall):
  // terreno passavel, sem EffectTile, sem item, sem ator, fora da escada,
  // fora da sala/spawn do lider e fora da visao do lider; e, se includeHalls
  // for false (padrao em Spaced/RandomRoomSpawnStep de salas), restringe a tiles
  // dentro de salas (corredores/halls sao chao fora de qualquer sala).
  _candidatos(mapa, passo = {}) {
    const pontos = [];
    const lider = window.player;
    const spawn = (mapa.mapaAtual && mapa.mapaAtual.spawnLider) || null;
    const salas = (mapa.mapaAtual && mapa.mapaAtual.salas) || [];
    const salaLider = spawn ? salas.find(s =>
      spawn.x >= s.x && spawn.x < s.x + s.w && spawn.y >= s.y && spawn.y < s.y + s.h) : null;
    const itens = new Set();
    const listaItens = (window.itensChaoManager && Array.isArray(window.itensChaoManager.itens))
      ? window.itensChaoManager.itens
      : (Array.isArray(window.listaItens) ? window.listaItens : []);
    for (const it of listaItens) itens.add(it.x + ',' + it.y);

    const includeHalls = (passo.includeHalls === true);

    for (let y = 1; y < mapa.linhasGrid - 1; y++) {
      for (let x = 1; x < mapa.colunasGrid - 1; x++) {
        if (!mapa.isChao(x, y)) continue;
        if (mapa.ehEscada(x, y)) continue;
        if (mapa.obterArmadilha(x, y)) continue;
        if (typeof mapa.obterAtorEm === 'function' && mapa.obterAtorEm(x, y)) continue;
        if (itens.has(x + ',' + y)) continue;
        if (spawn && Math.abs(x - spawn.x) <= 3 && Math.abs(y - spawn.y) <= 3) continue;
        if (salaLider && x >= salaLider.x && x < salaLider.x + salaLider.w
          && y >= salaLider.y && y < salaLider.y + salaLider.h) continue;
        if (lider && Math.abs(x - lider.gridX) <= 9 && Math.abs(y - lider.gridY) <= 7) continue;
        if (!includeHalls && !this._tileDentroDeSala(mapa, x, y)) continue;
        pontos.push({ x, y });
      }
    }
    return pontos;
  }

  _embaralhar(lista) {
    for (let i = lista.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = lista[i]; lista[i] = lista[j]; lista[j] = tmp;
    }
  }

  // ---------------------------------------------------------------------------
  // DESENHO NO MAPA (BaseDungeonScene.PrepareTileDraw):
  //   - trap revelada: sprite do tipo (Trap_*.png / Tile_Wonder.png, 24x24);
  //   - trap oculta: DefaultTile ("none") -> sprite Trap_Hidden, os quatro
  //     triangulos nos cantos do SQM.
  // Sem imagem carregada, cai no marcador/triangulos vetoriais de reserva.
  // ---------------------------------------------------------------------------
  desenhar(ctx) {
    const mapa = window.dungeon;
    if (!ctx || !mapa || !(mapa.armadilhas instanceof Map) || !mapa.armadilhas.size) return;
    const tb = Number(mapa.tamanhoBloco) > 0 ? Number(mapa.tamanhoBloco) : 24;
    ctx.save();
    for (const t of mapa.armadilhas.values()) {
      const def = this.TIPOS[t.id];
      if (!def) continue;
      const x = t.x * tb, y = t.y * tb;
      const cx = x + tb / 2, cy = y + tb / 2;
      const img = t.revelada ? this._imagem(t.id) : this._imagemArquivo(this.SPRITE_OCULTA);
      if (img) {
        ctx.drawImage(img, x, y, tb, tb);
        continue;
      }
      if (!t.revelada) {
        this._desenharTriangulosOcultos(ctx, x, y, tb);
        continue;
      }
      if (def.ruim) {
        ctx.strokeStyle = '#f85040';
        ctx.lineWidth = 2;
        const r = Math.max(3, Math.floor(tb * 0.22));
        ctx.beginPath();
        ctx.moveTo(cx - r, cy - r); ctx.lineTo(cx + r, cy + r);
        ctx.moveTo(cx + r, cy - r); ctx.lineTo(cx - r, cy + r);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#3fd8e8';
        ctx.beginPath();
        ctx.arc(cx, cy, Math.max(3, Math.floor(tb * 0.18)), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0b4a52';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ---------------------------------------------------------------------------
  // FONTE DO MINIMAPA: window.listaArmadilhas = [{ gridX, gridY, ruim, revelada }]
  // ---------------------------------------------------------------------------
  sincronizarLista(mapa = window.dungeon) {
    const lista = [];
    if (mapa && mapa.armadilhas instanceof Map) {
      for (const t of mapa.armadilhas.values()) {
        if (!t || !this.TIPOS[t.id]) continue;
        const def = this.TIPOS[t.id];
        lista.push({
          gridX: t.x, gridY: t.y, id: t.id,
          ruim: def.ruim, revelada: !!t.revelada
        });
      }
    }
    window.listaArmadilhas = lista;
    return lista;
  }

  // ---------------------------------------------------------------------------
  // ATIVACAO (InvokeTrapEvent.Apply)
  // ---------------------------------------------------------------------------
  // InvokeTrapEvent.Apply usa GetTileOwner(context.User) para impedir a ativacao
  // no proprio dono. 'none' e o dono neutro das armadilhas do mapa.
  _donoDoAtor(ator) {
    if (!ator) return 'none';
    if (ator === window.player) return 'player';
    if (Array.isArray(window.listaAliados) && window.listaAliados.indexOf(ator) >= 0) return 'player';
    return 'enemy';
  }

  pisar(ator, x, y) {
    const mapa = window.dungeon;
    if (!ator || !mapa || typeof mapa.obterArmadilha !== 'function') return null;
    const armadilha = mapa.obterArmadilha(x, y);
    if (!armadilha) return null;
    const def = this.TIPOS[armadilha.id];
    if (!def) return null;
    // Ordem de InvokeTrapEvent.Apply: dono, TrapState e TriggeringState.
    const owner = armadilha.owner || 'none';
    if (owner !== 'none' && owner === this._donoDoAtor(ator)) return null;
    if (ator._temTrapState === true || armadilha._triggering === true) return null;
    // IQ classica: Trap Seer revela sem ativar e Trap Buster pode remover.
    const ctxIq = { ignorar: false, remover: false, revelar: false, armadilha };
    if (typeof window !== 'undefined' && window.iqSkillsHooks
      && typeof window.iqSkillsHooks.aplicar === 'function') {
      window.iqSkillsHooks.aplicar('pisarArmadilha', ator, ctxIq);
    }
    if (ctxIq.ignorar) {
      if (ctxIq.revelar) armadilha.revelada = true;
      this.sincronizarLista(mapa);
      return null;
    }
    if (ctxIq.remover) {
      mapa.removerArmadilha(x, y);
      this.sincronizarLista(mapa);
      return null;
    }
    armadilha._triggering = true;
    try {
      // BattleSE("DUN_Tile_Step") antes de revelar e aplicar o efeito.
      this._som('DUN_Tile_Step');
      armadilha.revelada = true;
      const nomeAtor = String(ator.nome || 'Pokemon');
      const nomeTrap = String(def.nome || armadilha.id);
      const mensagem = '{0} ativou a {1}!'
        .replace('{0}', '<b>' + nomeAtor + '</b>')
        .replace('{1}', nomeTrap);
      window.hud?.enviarMensagemLog(mensagem);
      this._emitirVfx(def, armadilha, ator);
      this._aplicarEfeito(def, ator, armadilha);
      armadilha._triggering = false;
      // OneTime: so substitui o efeito se a armadilha original ainda estiver no tile.
      if (def.oneTime && mapa.obterArmadilha(x, y) === armadilha) {
        mapa.removerArmadilha(armadilha.x, armadilha.y);
      }
      this.sincronizarLista(mapa);
      return def.id;
    } finally {
      armadilha._triggering = false;
    }
  }

  _atoresNoRaio(x, y, raio) {
    const atores = [window.player, ...(window.listaAliados || []), ...(window.listaInimigos || [])];
    return atores.filter(a => a && !a.estaMorrendo
      && Math.max(Math.abs(a.gridX - x), Math.abs(a.gridY - y)) <= raio);
  }

  _som(nome) {
    if (!nome) return;
    if (window.audio && typeof window.audio.tocarSFX === 'function') {
      try { window.audio.tocarSFX(nome); } catch (_) {}
    }
  }

  // ---------------------------------------------------------------------------
  // VFX canonico do InvokeTrapEvent (dados gerados por tools/export_trap_fx.js):
  //   PassEmitter  (CharAction.cs)  -> ActionFX: som, BetweenEmitter e ScreenMovement
  //   ReleaseHitboxes (AreaAction.cs) -> HitboxAction.Emitter (area crescente)
  //   ExplosionData (ExplosionData.cs) -> Explosion.Emitter + ExplodeFX.Sound
  // A ordem segue o PMDO: ActionFX antes do hitbox; a explosao por ultimo.
  // Origem do ActionFX: owner.MapLoc + HitOffset (0, pois o char esta no tile da trap).
  // ---------------------------------------------------------------------------
  _emitirVfx(def, armadilha, ator) {
    const em = window.effectManager;
    const ficha = (window.TRAPS_FX && window.TRAPS_FX[def.id]) || null;
    if (!em || !ficha) return false;
    const mapa = window.dungeon;
    const tb = (mapa && Number(mapa.tamanhoBloco) > 0) ? Number(mapa.tamanhoBloco) : 24;
    const centro = { pixelX: armadilha.x * tb, pixelY: armadilha.y * tb };
    const dir = (ator && Number.isFinite(Number(ator.linha))) ? Number(ator.linha) : 0;
    const af = ficha.actionFx;
    if (af) {
      // PassEmitter: BattleSE(ActionFX.Sound) antes de criar o emitter.
      if (af.sound) em._tocarSfx(af.sound);
      if (af.emitter) em._dispararAreaFx(af.emitter, centro, dir, null);
      if (af.screenMovement && Number(af.screenMovement.maxShake) > 0) {
        em.acionarShake(af.screenMovement.maxShake, af.screenMovement.maxShakeTime, af.screenMovement.minShake);
      }
    }
    if (ficha.emitter) em._dispararAreaFx(ficha.emitter, centro, dir, null);
    if (ficha.explosion) {
      const pos = { x: centro.pixelX + tb / 2, y: centro.pixelY + tb / 2, dir };
      em._dispararExplosaoSkill(ficha.explosion,
        { srcPos: pos, dstPos: pos, atacante: ator }, ator, ator, dir);
    }
    return true;
  }

  _aplicarEfeito(def, ator, armadilha) {
    // InvokeTrapEvent.Apply processa os eventos do JSON de Data/Tile na ordem.
    const noRaio = this._atoresNoRaio(armadilha.x, armadilha.y, def.raio);
    // HitboxAction.TargetAlignments (CharAction.cs): None=0, Self=1, Friend=2,
    // Foe=4. 7 (ou ausente/invalido) mantem todos; 0 esvazia a lista para os
    // eventos que usam alvo. LaunchAll/WarpFoes/Trigger ignoram a lista.
    const alvos = this._alvosPorAlinhamento(noRaio, ator, def.alvos);
    const eventos = Array.isArray(def.efeitos) ? def.efeitos : [];
    for (const ev of eventos) this._aplicarEvento(ev, ator, armadilha, alvos);
  }

  _alvosPorAlinhamento(lista, ator, alvos) {
    const itens = Array.isArray(lista) ? lista : [];
    if (alvos == null || alvos === '') return itens;
    const mascara = Number(alvos);
    if (!Number.isFinite(mascara) || mascara < 0 || mascara > 7 || mascara === 7) return itens;
    if (mascara === 0) return [];
    const ehAliado = (e) => e === window.player
      || (Array.isArray(window.listaAliados) && window.listaAliados.indexOf(e) >= 0);
    const ehInimigo = (e) => Array.isArray(window.listaInimigos)
      && window.listaInimigos.indexOf(e) >= 0;
    // Sem time definido para quem pisou, os demais atores sao tratados como Foe.
    const timeDoAtor = ehAliado(ator) ? 'aliado' : (ehInimigo(ator) ? 'inimigo' : null);
    return itens.filter((alvo) => {
      if (alvo === ator) return (mascara & 1) !== 0;
      if (mascara === 1) return false;
      const mesmoTime = timeDoAtor === 'aliado' ? ehAliado(alvo)
        : (timeDoAtor === 'inimigo' ? ehInimigo(alvo) : false);
      return mesmoTime ? (mascara & 2) !== 0 : (mascara & 4) !== 0;
    });
  }

  // Despachante dos eventos canonicos (PMDC/Dungeon/GameEffects/BattleEvent).
  // Eventos de itens/movimento ainda nao implementados ficam sem efeito.
  _aplicarEvento(ev, ator, armadilha, alvos) {
    if (!ev || !ev.evento) return false;
    const lista = Array.isArray(alvos) ? alvos : [];
    switch (ev.evento) {
      case 'StatusBattleEvent':
      case 'DisableBattleEvent': {
        // DisableBattleEvent usa LastSlotStatusID (last_used_move_slot) do ALVO.
        // O slot e resolvido por alvo em statusEngine.js:890; nao repassamos
        // opcoes.slot para nao sufocar esse fallback com o slot de quem pisou.
        const opcoes = { silencioso: ev.silentCheck === true };
        for (const alvo of lista) {
          window.statusEngine?.aplicarStatus?.(alvo, String(ev.statusId || ''), opcoes);
        }
        return true;
      }
      case 'StatusStackBattleEvent': {
        // mod_speed e mod_* vem do JSON; a chave local e a de MOD_PARA_STAT (statStages.js).
        const chave = (window.MOD_PARA_STAT && window.MOD_PARA_STAT[ev.statusId])
          || (ev.statusId === 'mod_speed' ? 'spd' : ev.statusId);
        const bruto = Number(ev.stack);
        const delta = Number.isFinite(bruto) ? bruto : -1;
        for (const alvo of lista) window.statStageEngine?.aplicarEstagio?.(alvo, chave, delta);
        return true;
      }
      case 'AffectHighestStatBattleEvent': {
        // AffectHighestStatBattleEvent.cs: maior valor modificado entre
        // Atk/Def (physical) e SpAtk/SpDef (special); empate favorece physical.
        const bruto = Number(ev.stack);
        const delta = Number.isFinite(bruto) ? bruto : -2;
        for (const alvo of lista) {
          window.statStageEngine?.aplicarEstagio?.(alvo, this._maiorStatBase(alvo), delta);
        }
        return true;
      }
      case 'RemoveStateStatusBattleEvent':
        // tile_wonder.json: RemoveStateStatusBattleEvent(StatChangeState).
        for (const alvo of lista) window.statStageEngine?.redefinir?.(alvo);
        return true;
      case 'IndirectDamageEvent': {
        // HPModBattleEvent.cs: dano = max(1, MaxHP/HPFraction) com Hit_Neutral.
        this._som('DUN_Hit_Neutral');
        const fracao = Number(ev.hpFraction) > 0 ? Number(ev.hpFraction) : 8;
        for (const alvo of lista) {
          const em = window.effectManager;
          if (em && typeof em._dispararEmitter === 'function') {
            em._dispararEmitter(
              { animIndex: 'Hit_Neutral', animType: 'StaticAnim', frameTime: 3, alpha: 255, layer: 2 },
              { x: (alvo.pixelX || 0) + 12, y: (alvo.pixelY || 0) + 12, dir: Number(alvo.linha) || 0 }
            );
          }
          const maxHP = (typeof alvo.obterVidaMaxima === 'function')
            ? alvo.obterVidaMaxima() : (alvo.vidaMaximaBase || alvo.hpMaximo || 1);
          const dano = Math.max(1, Math.trunc(maxHP / fracao));
          if (typeof alvo.receberDano === 'function') alvo.receberDano(dano, { atacante: null });
        }
        return true;
      }
      case 'CutHPDamageEvent': {
        // DirectDamageBattleEvent.cs: max(1, HP atual * (HPFraction-1)/HPFraction).
        const fracao = Number(ev.hpFraction) > 1 ? Number(ev.hpFraction) : 2;
        for (const alvo of lista) {
          const hp = (typeof alvo.hpAtual === 'number') ? alvo.hpAtual
            : ((typeof alvo.obterVidaMaxima === 'function') ? alvo.obterVidaMaxima() : 1);
          const dano = Math.max(1, Math.trunc(hp * (fracao - 1) / fracao));
          if (typeof alvo.receberDano === 'function') alvo.receberDano(dano, { atacante: ator });
        }
        return true;
      }
      case 'RemoveTrapEvent':
      case 'RemoveItemEvent':
        return this._limparTilesExplosao(armadilha, ev);
      case 'RemoveTerrainStateEvent': {
        // trap_explosion.json:208-218 do PMDO declara
        // States = [WallTerrainState, FoliageTerrainState]. O export local nao
        // inclui o campo, entao esse e o fallback canonico quando ausente.
        const brutos = ev.states || ev.States;
        const estados = (Array.isArray(brutos) && brutos.length > 0)
          ? brutos.map((item) => {
            const cru = (item && typeof item === 'object')
              ? (item.type || item.fullType || item.FullType || item.ID || item.id || '')
              : item;
            return String(cru || '').split('.').pop();
          }).filter(Boolean)
          : ['WallTerrainState', 'FoliageTerrainState'];
        return this._limparTilesExplosao(armadilha, ev, estados);
      }
      case 'DropItemEvent': {
        // ItemMetaBattleEvent.cs: DropItemEvent.Apply atinge cada alvo do
        // hitbox (raio 4 do JSON) e faz o item quicar duas casas na direcao
        // de quem pisou. A pose Hurt permanece em quem ativou a armadilha.
        let derrubados = 0;
        for (const alvo of lista) {
          if (this._derrubarItem(alvo, ev)) derrubados++;
        }
        if (ator && typeof ator.definirAnimacao === 'function') {
          ator.definirAnimacao('Hurt', { loop: false });
        }
        return derrubados > 0;
      }
      case 'TransformItemEvent': {
        // ItemMetaBattleEvent.cs:429-460: HiddenValue guarda o ID anterior.
        for (const alvo of lista) {
          const escolhido = this._selecionarItem(alvo, ev);
          if (escolhido) this._trocarItem(alvo, escolhido, ev.newItem);
        }
        return true;
      }
      case 'ChangeToAbilityEvent': {
        // targetAbility none remove a habilidade (Intrinsic) do alvo.
        const habilidade = String(ev.targetAbility || 'none');
        for (const alvo of lista) {
          alvo.intrinsic = (habilidade === 'none') ? null : habilidade;
          if (habilidade === 'none' && Object.prototype.hasOwnProperty.call(alvo, 'habilidade')) {
            alvo.habilidade = null;
          }
        }
        return true;
      }
      case 'SetItemStickyEvent': {
        // ItemMetaBattleEvent.cs:495-534: InvItem.Cursed = Sticky.
        const sticky = ev.sticky !== false;
        for (const alvo of lista) {
          const escolhido = this._selecionarItem(alvo, ev);
          if (escolhido) this._marcarItemSticky(alvo, escolhido, sticky);
        }
        return true;
      }
      case 'StatusStateBattleEvent': {
        // CountDownState.Counter do evento define a duracao (immobilized/5).
        const bruto = Number(ev.counter);
        const opcoes = { silencioso: ev.silentCheck === true };
        if (Number.isFinite(bruto) && bruto > 0) opcoes.counter = Math.trunc(bruto);
        for (const alvo of lista) {
          window.statusEngine?.aplicarStatus?.(alvo, String(ev.statusId || ''), opcoes);
        }
        return true;
      }
      case 'SpiteEvent': {
        // PPModBattleEvent.cs: SpiteEvent.Apply usa o ultimo slot do ALVO.
        let drenados = 0;
        for (const alvo of lista) if (this._drenarPP(alvo, ev)) drenados++;
        return drenados > 0;
      }
      case 'RandomWarpEvent': {
        let deslocados = 0;
        for (const alvo of lista) if (this._warpAleatorio(alvo, ev)) deslocados++;
        return deslocados > 0;
      }
      case 'LaunchAllEvent': {
        // DisplaceBattleEvent.cs:281-308: TargetTile mais 8 vizinhos, todos
        // empurrados na direcao de quem pisou ate Distance.
        return this._empurrar(ator, armadilha, Number(ev.distance));
      }
      case 'WarpFoesToTileEvent': {
        // DisplaceBattleEvent.cs:721-745: inimigos ja existentes, mais
        // proximos do TargetTile, ate Amount; nada e criado.
        return this._trazerInimigos(ator, armadilha, ev);
      }
      case 'RestoreBellyEvent': {
        // BattleEvent.cs:405-424: Fullness += Heal (aqui -20).
        const heal = Number(ev.heal);
        if (!Number.isFinite(heal)) return false;
        for (const alvo of lista) {
          if (window.fome && typeof window.fome.aplicar === 'function') {
            window.fome.aplicar(alvo, heal);
          } else {
            alvo.barriga = Math.max(0, (Number(alvo.barriga) || 0) + heal);
          }
        }
        return true;
      }
      case 'TriggerTrapEvent': {
        // TileMetaBattleEvent.cs:152-167: o hitbox de raio 5 escolhe os tiles
        // alvo; em cada um dispara a armadilha desde que nao seja ExceptID.
        return this._acionarTrapsNoRaio(ator, armadilha, ev);
      }
      case 'IndirectElementDamageEvent': {
        // HPModBattleEvent.cs:164-184: ignora MagicGuard e multiplica MaxHP/
        // HPFraction pela efetividade do elemento (effectiveness/4 no C# e o
        // multiplicador direto da TABELA_EFETIVIDADE neste prototipo).
        const pt = (typeof window.elementoSkillParaPt === 'function')
          ? window.elementoSkillParaPt(ev.element)
          : String(ev.element || 'NORMAL').toUpperCase();
        const tabela = (window.combate && window.combate.TABELA_EFETIVIDADE)
          ? window.combate.TABELA_EFETIVIDADE[String(pt).toUpperCase()] : null;
        const fracao = Number(ev.hpFraction) > 0 ? Number(ev.hpFraction) : 8;
        let aplicados = 0;
        for (const alvo of lista) {
          if (!alvo || alvo.intrinsic === 'magic_guard' || alvo.habilidade === 'magic_guard') continue;
          let multiplicador = 1;
          if (tabela) {
            multiplicador = 1;
            for (const tipo of this._tiposDoAlvo(alvo)) {
              multiplicador *= (tabela[tipo] !== undefined ? tabela[tipo] : 1);
            }
          }
          if (!(multiplicador > 0)) continue;
          const maxHP = (typeof alvo.obterVidaMaxima === 'function')
            ? alvo.obterVidaMaxima() : (alvo.vidaMaximaBase || alvo.hpMaximo || 1);
          const dano = Math.max(1, Math.trunc(maxHP / fracao * multiplicador));
          this._som('DUN_Hit_Neutral');
          const em = window.effectManager;
          if (em && typeof em._dispararEmitter === 'function') {
            em._dispararEmitter(
              { animIndex: 'Hit_Neutral', animType: 'StaticAnim', frameTime: 3, alpha: 255, layer: 2 },
              { x: (alvo.pixelX || 0) + 12, y: (alvo.pixelY || 0) + 12, dir: Number(alvo.linha) || 0 }
            );
          }
          if (typeof alvo.receberDano === 'function') alvo.receberDano(dano, { atacante: null });
          aplicados++;
        }
        return aplicados > 0;
      }
      default:
        return false;
    }
  }

  // Explosao: RemoveTrapEvent / RemoveItemEvent / RemoveTerrainStateEvent
  // limpam as tres categorias no raio da explosao (Data/Tile + PMDC handlers).
  _limparTilesExplosao(armadilha, ev, estadosAlvo = []) {
    const mapa = window.dungeon;
    if (!mapa || !armadilha) return false;
    const def = this.TIPOS[armadilha.id] || {};
    const raio = Math.max(0, Number(def.raio) || 0);
    const colunas = Number.isFinite(mapa.colunasGrid) ? mapa.colunasGrid : Infinity;
    const linhas = Number.isFinite(mapa.linhasGrid) ? mapa.linhasGrid : Infinity;
    const itens = Array.isArray(window.itensNoChao) ? window.itensNoChao : [];
    let alterados = 0;
    for (let y = armadilha.y - raio; y <= armadilha.y + raio; y++) {
      for (let x = armadilha.x - raio; x <= armadilha.x + raio; x++) {
        if (x < 0 || y < 0 || x >= colunas || y >= linhas) continue;
        const passavel = (typeof mapa.terrenoTipo !== 'function') || mapa.terrenoTipo(x, y) === 'floor';
        if (ev.evento === 'RemoveTrapEvent') {
          if (typeof mapa.removerArmadilha === 'function' && mapa.removerArmadilha(x, y)) alterados++;
        } else if (ev.evento === 'RemoveItemEvent') {
          if (ev.blockedByTerrain === true && !passavel) continue;
          for (const item of itens.slice()) {
            if (!item || item.x !== x || item.y !== y) continue;
            const ger = window.itensChaoManager;
            if (ger && typeof ger.removerDoChao === 'function') {
              if (ger.removerDoChao(item)) alterados++;
            } else {
              const idx = itens.indexOf(item);
              if (idx >= 0) { itens.splice(idx, 1); alterados++; }
            }
          }
        } else if (ev.evento === 'RemoveTerrainStateEvent') {
          // RemoveTerrainStateEvent do PMDC so altera o tile quando um dos
          // estados declarados esta presente (battleEventHandlers.js:1327-1330).
          if (typeof mapa.terrenoEstados !== 'function' || estadosAlvo.length === 0) continue;
          const presentes = mapa.terrenoEstados(x, y) || [];
          if (!estadosAlvo.some((s) => presentes.indexOf(s) >= 0)) continue;
          if (typeof mapa.alterarTerreno === 'function'
            && mapa.alterarTerreno(x, y, 'floor')) alterados++;
        }
      }
    }
    return alterados > 0;
  }

  // Mesmo formato de tiposDoCombatente (battleEventHandlers.js:808-817).
  _tiposDoAlvo(alvo) {
    if (!alvo) return [];
    if (Array.isArray(alvo.tiposElementais) && alvo.tiposElementais.length) {
      return alvo.tiposElementais.map((t) => String(t).toUpperCase()).filter(Boolean);
    }
    const tipos = [String(alvo.tipoElemental || 'NORMAL').toUpperCase()];
    const segundo = alvo.tipoElemental2 ? String(alvo.tipoElemental2).toUpperCase() : 'NENHUM';
    if (segundo && segundo !== 'NENHUM') tipos.push(segundo);
    return tipos;
  }

  // AffectHighestStatBattleEvent: maior BaseStat entre ataque, defesa, ataque
  // especial e defesa especial. Sem os dados da especie, usa os stats efetivos
  // do ator como aproximacao.
  _maiorStatBase(alvo) {
    if (!alvo) return 'atk';
    const especie = (window.speciesData && typeof window.speciesData.obterEspecie === 'function')
      ? window.speciesData.obterEspecie(alvo.nome) : null;
    const candidatos = [
      { stat: 'atk', base: especie ? Number(especie.baseAtk) || 0 : 0, efetivo: Number(alvo.atkFisicoUsuario) || 0 },
      { stat: 'def', base: especie ? Number(especie.baseDef) || 0 : 0, efetivo: Number(alvo.defFisicaAlvo) || 0 },
      { stat: 'spAtk', base: especie ? Number(especie.baseMAtk) || 0 : 0, efetivo: Number(alvo.atkMagicoUsuario) || 0 },
      { stat: 'spDef', base: especie ? Number(especie.baseMDef) || 0 : 0, efetivo: Number(alvo.defMagicaAlvo) || 0 }
    ];
    let melhor = 'atk', maior = -Infinity;
    for (const c of candidatos) {
      const valor = c.base > 0 ? c.base : c.efetivo;
      if (valor > maior) { maior = valor; melhor = c.stat; }
    }
    return melhor;
  }

  // ItemMetaEvent.SelectItemTarget (ItemMetaBattleEvent.cs:93-131): prioriza
  // PriorityItem no item equipado e na bolsa, depois o equipado e, por fim,
  // um item elegivel da bolsa. TransformItemEvent recusa o proprio item novo.
  _selecionarItem(alvo, ev = {}) {
    if (!alvo) return null;
    const bolsa = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
    const bruto = alvo.equipadoItem;
    const idEquipado = (bruto && typeof bruto === 'object') ? bruto.id : bruto;
    const elegivel = (id) => {
      if (!id) return false;
      if (ev.evento === 'TransformItemEvent' && id === ev.newItem) return false;
      return true;
    };
    const prioridade = ev.priorityItem;
    if (prioridade && elegivel(prioridade)) {
      if (idEquipado === prioridade) return { local: 'held', id: prioridade };
      if (ev.heldOnly !== true) {
        const idx = bolsa.findIndex((it) => it && it.id === prioridade);
        if (idx >= 0) return { local: 'bag', indice: idx, id: prioridade };
      }
    }
    if (idEquipado && elegivel(idEquipado)) return { local: 'held', id: idEquipado };
    if (ev.heldOnly !== true) {
      for (let i = 0; i < bolsa.length; i++) {
        if (bolsa[i] && elegivel(bolsa[i].id)) return { local: 'bag', indice: i, id: bolsa[i].id };
      }
    }
    return null;
  }

  _derrubarItem(ator, ev = {}) {
    const ger = window.itensChaoManager;
    if (!ator || !ger || typeof ger.largarItemNoChao !== 'function') return false;
    const dir = (typeof ator.vetorDoOlhar === 'function') ? ator.vetorDoOlhar() : { dx: 0, dy: 0 };
    const dx = Number(dir.dx) || 0;
    const dy = Number(dir.dy) || 0;
    let x = ator.gridX;
    let y = ator.gridY;
    // MoveShotUntilBlocked: duas casas na direcao de quem pisou, parando
    // no primeiro tile nao passavel ou ocupado.
    const mapa = window.dungeon;
    if ((dx || dy) && mapa && typeof mapa.isChao === 'function') {
      for (let passo = 0; passo < 2; passo++) {
        const nx = x + dx;
        const ny = y + dy;
        if (!mapa.isChao(nx, ny)) break;
        if (typeof mapa.obterAtorEm === 'function' && mapa.obterAtorEm(nx, ny)) break;
        x = nx;
        y = ny;
      }
    }
    const escolhido = this._selecionarItem(ator, ev);
    if (!escolhido) return false;
    if (escolhido.local === 'held') {
      ator.equipadoItem = null;
    } else {
      const bolsa = window.inventarioJogador;
      const entrada = bolsa[escolhido.indice];
      if (!entrada) return false;
      entrada.qtd = (entrada.qtd || 1) - 1;
      if (entrada.qtd <= 0) bolsa.splice(escolhido.indice, 1);
    }
    ger.largarItemNoChao(x, y, escolhido.id);
    return true;
  }

  _trocarItem(alvo, escolhido, novoId) {
    if (!novoId) return false;
    if (escolhido.local === 'held') {
      const bruto = alvo.equipadoItem;
      alvo._itemHiddenValue = (bruto && typeof bruto === 'object') ? bruto.id : bruto;
      alvo.equipadoItem = novoId;
    } else {
      const entrada = window.inventarioJogador[escolhido.indice];
      if (!entrada) return false;
      entrada.hiddenValue = escolhido.id;
      entrada.id = novoId;
    }
    return true;
  }

  _marcarItemSticky(alvo, escolhido, sticky) {
    alvo.itemSticky = sticky;
    if (escolhido.local === 'held') {
      const bruto = alvo.equipadoItem;
      if (bruto && typeof bruto === 'object') bruto.cursed = sticky;
    } else {
      const entrada = window.inventarioJogador[escolhido.indice];
      if (entrada) entrada.cursed = sticky;
    }
  }

  // last_used_move_slot do PMDO e espelhado em _ultimoSlotUsado pelo motor
  // (battleEventHandlers.js:2268).
  _ultimoSlot(alvo) {
    if (!alvo) return -1;
    const bruto = alvo._ultimoSlotUsado;
    // Number(null) === 0, mas sem SlotState o cânone nao drena slot algum
    // (PPModBattleEvent.cs:163-174).
    if (bruto == null || bruto === '') return -1;
    return Number.isFinite(Number(bruto)) ? Number(bruto) : -1;
  }

  _drenarPP(alvo, ev = {}) {
    const slot = this._ultimoSlot(alvo);
    if (slot < 0 || !Array.isArray(alvo.equipadas)) return false;
    const idSkill = alvo.equipadas[slot];
    if (idSkill == null) return false;
    const ss = window.skillSchema;
    const atual = (ss && typeof ss.obterSlotSkill === 'function')
      ? Number(ss.obterSlotSkill(alvo, Number(idSkill)).charges)
      : Number(alvo.skillCharges && alvo.skillCharges[idSkill]);
    if (!Number.isFinite(atual)) return false;
    const pp = Number(ev.pp) > 0 ? Number(ev.pp) : 100;
    const novo = Math.max(0, atual - pp);
    if (ss && typeof ss.definirSlotSkill === 'function') {
      ss.definirSlotSkill(alvo, Number(idSkill), { charges: novo });
    } else {
      if (!alvo.skillCharges) alvo.skillCharges = {};
      alvo.skillCharges[idSkill] = novo;
    }
    return true;
  }

  _teleportar(ator, x, y) {
    if (!ator) return false;
    if (typeof ator.teleportarPara === 'function') {
      return ator.teleportarPara(x, y, { semOnWalk: true }) !== false;
    }
    if (typeof ator.moverPara === 'function') {
      return ator.moverPara(x - ator.gridX, y - ator.gridY, { forcar: true }) !== false;
    }
    return false;
  }

  _warpAleatorio(alvo, ev = {}) {
    const mapa = window.dungeon;
    if (!alvo || !mapa) return false;
    const colunas = Number(mapa.colunasGrid) || 0;
    const linhas = Number(mapa.linhasGrid) || 0;
    if (!colunas || !linhas) return false;
    const dist = Math.max(1, Number(ev.distance) || 50);
    const candidatos = [];
    for (let y = 1; y < linhas - 1; y++) {
      for (let x = 1; x < colunas - 1; x++) {
        if (x === alvo.gridX && y === alvo.gridY) continue;
        if (Math.max(Math.abs(x - alvo.gridX), Math.abs(y - alvo.gridY)) > dist) continue;
        if (typeof mapa.isChao === 'function' && !mapa.isChao(x, y)) continue;
        if (typeof mapa.obterAtorEm === 'function' && mapa.obterAtorEm(x, y)) continue;
        candidatos.push({ x, y });
      }
    }
    if (!candidatos.length) return false;
    const destino = candidatos[Math.floor(Math.random() * candidatos.length)];
    return this._teleportar(alvo, destino.x, destino.y);
  }

  _vetorDaLinha(linha) {
    const D = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
    const d = D[Number(linha) || 0] || D[0];
    return { dx: d[0], dy: d[1] };
  }

  _empurrar(ator, armadilha, distanciaMax) {
    const mapa = window.dungeon;
    if (!ator || !armadilha || !mapa) return false;
    const dist = Math.max(1, Number(distanciaMax) || 8);
    // O motor guarda a direcao em linha, em ordem horaria a partir de Down;
    // a conversao para o indice Dir8 canonico e (-linha)&7 (entidades.js:573-577).
    // Sem linha, casamos o vetor do olhar contra VETORES_DIR8; sem casa, Down.
    let dir8 = 0;
    if (ator.linha !== undefined && ator.linha !== null && Number.isFinite(Number(ator.linha))) {
      dir8 = (-Number(ator.linha)) & 7;
    } else {
      const olhar = (typeof ator.vetorDoOlhar === 'function')
        ? ator.vetorDoOlhar() : this._vetorDaLinha(ator.linha);
      const ox = Number(olhar && olhar.dx) || 0;
      const oy = Number(olhar && olhar.dy) || 0;
      const casa = VETORES_DIR8.findIndex((v) => v[0] === ox && v[1] === oy);
      dir8 = casa >= 0 ? casa : 0;
    }
    const [dx, dy] = VETORES_DIR8[dir8];
    // LaunchAllEvent: TargetTile (offset None) mais os oito vizinhos rotacionados.
    const vitimas = [];
    for (const off of OFFSETS_LAUNCH) {
      let ox = 0, oy = 0;
      if (off !== -1) {
        const i = (dir8 + off) & 7;
        ox = VETORES_DIR8[i][0];
        oy = VETORES_DIR8[i][1];
      }
      const x = armadilha.x + ox;
      const y = armadilha.y + oy;
      const vitima = (typeof mapa.obterAtorEm === 'function') ? mapa.obterAtorEm(x, y) : null;
      if (vitima && vitimas.indexOf(vitima) < 0) vitimas.push(vitima);
    }
    let movidos = 0;
    for (const vitima of vitimas) {
      if (this._empurrarUm(vitima, dx, dy, dist, mapa)) movidos++;
    }
    return movidos > 0;
  }

  _empurrarUm(vitima, dx, dy, dist, mapa) {
    if (!vitima || vitima._temAnchorState === true || vitima.ancorado === true) return false;
    let x = Number(vitima.gridX);
    let y = Number(vitima.gridY);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return false;
    const colunas = Number(mapa.colunasGrid) || Infinity;
    const linhas = Number(mapa.linhasGrid) || Infinity;
    let passos = 0;
    for (let i = 0; i < dist; i++) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= colunas || ny >= linhas) break;
      if (typeof mapa.isChao === 'function' && !mapa.isChao(nx, ny)) break;
      if (typeof mapa.terrenoTipo === 'function' && mapa.terrenoTipo(nx, ny) === 'wall') break;
      if (typeof mapa.obterAtorEm === 'function') {
        const ocupante = mapa.obterAtorEm(nx, ny);
        if (ocupante && ocupante !== vitima) break;
      }
      x = nx;
      y = ny;
      passos++;
    }
    if (!passos) return false;
    this._teleportar(vitima, x, y);
    return true;
  }

  _tileLivrePerto(x, y, mapa) {
    const colunas = Number(mapa.colunasGrid) || 0;
    const linhas = Number(mapa.linhasGrid) || 0;
    const itens = (window.itensChaoManager && Array.isArray(window.itensChaoManager.itens))
      ? window.itensChaoManager.itens : [];
    for (let raio = 0; raio <= 5; raio++) {
      for (let dy = -raio; dy <= raio; dy++) {
        for (let dx = -raio; dx <= raio; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== raio) continue;
          const nx = x + dx;
          const ny = y + dy;
          if (nx < 0 || ny < 0 || nx >= colunas || ny >= linhas) continue;
          if (typeof mapa.isChao === 'function' && !mapa.isChao(nx, ny)) continue;
          if (typeof mapa.obterAtorEm === 'function' && mapa.obterAtorEm(nx, ny)) continue;
          if (itens.some((it) => it && it.x === nx && it.y === ny)) continue;
          return { x: nx, y: ny };
        }
      }
    }
    return null;
  }

  _trazerInimigos(usuario, armadilha, ev = {}) {
    const mapa = window.dungeon;
    if (!usuario || !armadilha || !mapa) return false;
    const dist = Math.max(0, Number(ev.distance) || 80);
    const qtd = Math.max(0, Number(ev.amount) || 0);
    if (!qtd) return false;
    const candidatos = (Array.isArray(window.listaInimigos) ? window.listaInimigos : [])
      .filter((e) => e && e !== usuario && !e.estaMorrendo && !e.dead
        && this._donoDoAtor(e) === 'enemy'
        && Math.max(Math.abs(e.gridX - usuario.gridX), Math.abs(e.gridY - usuario.gridY)) <= dist)
      .sort((a, b) => {
        const da = (a.gridX - armadilha.x) ** 2 + (a.gridY - armadilha.y) ** 2;
        const db = (b.gridX - armadilha.x) ** 2 + (b.gridY - armadilha.y) ** 2;
        return da - db;
      });
    let trazidos = 0;
    for (const inimigo of candidatos.slice(0, qtd)) {
      if (inimigo._temAnchorState === true || inimigo.ancorado === true) break;
      const destino = this._tileLivrePerto(armadilha.x, armadilha.y, mapa);
      if (!destino) continue;
      this._teleportar(inimigo, destino.x, destino.y);
      trazidos++;
    }
    return trazidos > 0;
  }

  _acionarTrapsNoRaio(ator, armadilha, ev = {}) {
    const mapa = window.dungeon;
    if (!mapa || !armadilha) return false;
    const def = this.TIPOS[armadilha.id] || {};
    const raio = Math.max(0, Number(def.raio) || 0);
    const exceto = String(ev.exceptId || '');
    // pisar pode remover ou substituir armadilhas durante o laco.
    const posicoes = [];
    for (let y = armadilha.y - raio; y <= armadilha.y + raio; y++) {
      for (let x = armadilha.x - raio; x <= armadilha.x + raio; x++) posicoes.push({ x, y });
    }
    let disparos = 0;
    for (const p of posicoes) {
      const t = mapa.obterArmadilha(p.x, p.y);
      if (!t || !t.id || t.id === exceto) continue;
      if (this.pisar(ator, p.x, p.y)) disparos++;
    }
    return disparos > 0;
  }
}

window.TrapEngine = TrapEngine;
window.trapEngine = new TrapEngine();
