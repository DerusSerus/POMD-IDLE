// Ponte entre o estado sintetico das regras da cidade e o estado real do jogo.
// Le window.ouro, window.inventarioJogador, window.player e window.listaAliados;
// aplica as mutacoes de volta nesses mesmos objetos. As caixas do Voltorb sao
// locais: o save do jogo nao tem campo de caixas com valor oculto.
(function () {
  'use strict';

  // Requisitos do time aprovado no prototipo (prototipo-cidade.html:39-55).
  // A tabela canonica EVOLUCOES_PMDO complementa todas as outras especies.
  const REQS_EVOLUCAO = {
    Charmander: { tipo: 'nivel', valor: 16, destino: 'Charmeleon' },
    Eevee: { tipo: 'item', item: 'evo_fire_stone', destino: 'Flareon' },
    Rattata: { tipo: 'nivel', valor: 20, destino: 'Raticate' }
  };

  function reqDeEvolucao(nome) {
    const chave = String(nome || '').toLowerCase();
    const canonico = (typeof window !== 'undefined' && window.EVOLUCOES_PMDO) || null;
    if (canonico && Object.prototype.hasOwnProperty.call(canonico, chave)) {
      return Object.assign({}, canonico[chave]);
    }
    if (typeof window !== 'undefined' && typeof window.obterRamosEvolucaoPMDO === 'function') {
      const ramos = window.obterRamosEvolucaoPMDO(chave);
      if (ramos.length) return Object.assign({}, ramos[0]);
    }
    return REQS_EVOLUCAO[nome] ? Object.assign({}, REQS_EVOLUCAO[nome]) : null;
  }

  function ramosDeEvolucao(nome) {
    const chave = String(nome || '').toLowerCase();
    if (typeof window !== 'undefined' && typeof window.obterRamosEvolucaoPMDO === 'function') {
      const ramos = window.obterRamosEvolucaoPMDO(chave);
      if (ramos.length) return ramos;
    }
    const unico = reqDeEvolucao(nome);
    return unico ? [unico] : [];
  }

  function caixasIniciais() {
    return [
      { id: 'box_deluxe', conteudo: 'xcl_element_fire_gem', portador: null },
      { id: 'box_deluxe', conteudo: 'xcl_element_water_gem', portador: null }
    ];
  }

  function capitalizar(valor) {
    const texto = String(valor || '');
    return texto ? texto.charAt(0).toUpperCase() + texto.slice(1) : texto;
  }

  function chaveGolpe(valor) {
    return String(valor || '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  }

  // equipadoItem e um InvItem normalizado pelo HeldSystem ({ id, cursed, ... }).
  // As regras da cidade trabalham com o id; a escrita devolve ao HeldSystem.
  function idDoItem(valor) {
    if (!valor) return null;
    if (typeof valor === 'string') return valor.trim() || null;
    const id = String(valor.id || valor.ID || '').trim();
    return id || null;
  }

  function mapasDeGolpes() {
    const fichas = (typeof window !== 'undefined' && window.SKILLS_BATTLE_DATA) || {};
    const porNome = {};
    const porId = {};
    for (const chave of Object.keys(fichas)) {
      const ficha = fichas[chave];
      const nome = ficha && chaveGolpe(ficha.name);
      const id = Number(ficha && ficha.id);
      if (!nome || !Number.isFinite(id)) continue;
      porNome[nome] = id;
      porId[id] = nome;
    }
    return { porNome, porId };
  }

  function bolsaDoJogo() {
    const bolsa = {};
    const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
    for (const item of inv) {
      if (!item || !item.id) continue;
      bolsa[item.id] = (bolsa[item.id] || 0) + Math.max(0, Number(item.qtd) || 0);
    }
    return bolsa;
  }

  function catalogoDaLoja() {
    const estoque = (window.kecleonCidade && Array.isArray(window.kecleonCidade.estoque))
      ? window.kecleonCidade.estoque : [];
    return estoque.map(entrada => ({
      id: entrada.id,
      quantidade: Math.max(1, Number(entrada.qtd) || 1),
      preco: Number(entrada.preco) || 0,
      categoria: 'loja'
    })).filter(linha => linha.preco > 0);
  }

  function tempoDoJogo() {
    const { porId } = mapasDeGolpes();
    const base = Array.isArray(window.baseAliados) ? window.baseAliados : [];
    const donos = [window.player]
      .concat(Array.isArray(window.listaAliados) ? window.listaAliados : [])
      .concat(base);
    const tempo = [];
    for (const real of donos) {
      if (!real) continue;
      const nomeReal = String(real.nome || '');
      const nome = capitalizar(nomeReal);
      // O loadout do prototipo sao os quatro slots equipados, na ordem real.
      // learnedSkillIds pode ter mais golpes aprendidos e nao entra na lista.
      const golpes = [];
      const equipadas = Array.isArray(real.equipadas) ? real.equipadas : [];
      for (const id of equipadas) {
        if (id === null || id === undefined) continue;
        const nomeGolpe = porId[Number(id)];
        if (nomeGolpe && !golpes.includes(nomeGolpe)) golpes.push(nomeGolpe);
      }
      const itemId = idDoItem(real.equipadoItem);
      const req = reqDeEvolucao(nome);
      const ramos = ramosDeEvolucao(nome);
      const aliado = {
        nome,
        nivel: Math.max(1, Math.floor(Number(real.nivel) || 1)),
        iq: Math.max(0, Math.trunc(Number(real.iq) || 0)),
        req,
        ramos,
        item: itemId,
        golpes
      };
      Object.defineProperty(aliado, '_real', { value: real, enumerable: false, writable: true });
      Object.defineProperty(aliado, '_nomeOriginal', { value: nomeReal, enumerable: false, writable: true });
      Object.defineProperty(aliado, '_itemOriginalId', { value: itemId, enumerable: false, writable: true });
      Object.defineProperty(aliado, '_golpesOriginais', { value: golpes.slice(), enumerable: false, writable: true });
      tempo.push(aliado);
    }
    return tempo;
  }

  function criar() {
    const estado = window.CidadeRegras
      ? window.CidadeRegras.criarEstado() : { cena: 'lobby', registro: [] };
    estado.cena = 'lobby';
    estado.ouro = Math.max(0, Math.floor(Number(window.ouro) || 0));
    estado.bolsa = bolsaDoJogo();
    estado.caixas = caixasIniciais();
    estado.catalogo = catalogoDaLoja();
    estado.time = tempoDoJogo();
    estado.registro = [];
    return estado;
  }

  function aplicarInventario(bolsa) {
    const anterior = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
    const grupos = Object.create(null);
    for (const item of anterior) {
      if (!item || !item.id) continue;
      if (!grupos[item.id]) grupos[item.id] = [];
      grupos[item.id].push(item);
    }
    const novo = [];
    for (const id of Object.keys(bolsa)) {
      let restante = Math.max(0, Math.floor(Number(bolsa[id]) || 0));
      const stacks = grupos[id] || [];
      for (const stack of stacks) {
        if (restante <= 0) break;
        const atual = Math.max(0, Math.floor(Number(stack.qtd) || 0));
        const manter = Math.min(restante, atual);
        if (manter > 0) {
          novo.push(Object.assign({}, stack, { qtd: manter }));
          restante -= manter;
        }
      }
      if (restante > 0) {
        const sprite = (stacks[0] && stacks[0].sprite)
          || (window.ITENS_PMDO && window.ITENS_PMDO[id] && window.ITENS_PMDO[id].sprite)
          || '';
        novo.push(Object.assign({}, stacks[0] || {}, { id, qtd: restante, sprite }));
      }
    }
    window.inventarioJogador = novo;
  }

  // Promocao real de entidade/DTO (CharData.Promote canonico):
  // atualiza nome/especie/dex, recalcula stats reais no nivel atual, atualiza tipos elementais,
  // habilidade intrinseca, aprende golpes do learnset ate o nivel atual e recarrega sprites/portraits.
  function _promoverEntidadeReal(real, novaEspecie) {
    if (!real || !novaEspecie) return;
    const chaveNova = String(novaEspecie).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const nivel = Math.max(1, Math.floor(Number(real.nivel) || 1));

    real.nome = novaEspecie;
    if (typeof real.especie === 'string') real.especie = novaEspecie;

    // 1. Dex / catalogo de especies
    const monStats = (typeof window !== 'undefined' && window.MONSTER_STATS && window.MONSTER_STATS[chaveNova]) || null;
    const monGen = (typeof window !== 'undefined' && window.MONSTERS_GEN1 && window.MONSTERS_GEN1[chaveNova]) || null;
    const dexNum = monStats ? Number(monStats.id ?? monStats.dex) : NaN;
    if (Number.isFinite(dexNum) && dexNum > 0) {
      real.dex = dexNum;
      if (real.numDex != null) real.numDex = dexNum;
    }

    // 2. Recalculo completo de stats reais (speciesData.statsDeEspecie)
    const novosStats = (typeof window !== 'undefined' && window.speciesData && typeof window.speciesData.statsDeEspecie === 'function')
      ? window.speciesData.statsDeEspecie(novaEspecie, nivel)
      : null;
    if (novosStats) {
      const hpMaxAnterior = Math.max(1, Number(real.vidaMaximaBase || real.hpMaximo) || 1);
      real.vidaMaximaBase = novosStats.hp;
      if (typeof real.hpMaximo === 'number' || !('obterVidaMaxima' in real)) real.hpMaximo = novosStats.hp;
      const ganhoHp = Math.max(0, novosStats.hp - hpMaxAnterior);
      if (real === window.player) {
        const maxAtual = typeof real.obterVidaMaxima === 'function' ? real.obterVidaMaxima() : novosStats.hp;
        const hpAtual = Number.isFinite(Number(window.heroiHP)) ? Number(window.heroiHP) + ganhoHp : maxAtual;
        window.heroiHP = Math.min(maxAtual, Math.max(1, hpAtual));
        real.hpAtual = window.heroiHP;
        real.hp = window.heroiHP;
      } else {
        const hpAtual = Number.isFinite(Number(real.hpAtual)) ? Number(real.hpAtual) + ganhoHp : novosStats.hp;
        real.hpAtual = Math.min(novosStats.hp, Math.max(1, hpAtual));
        if (typeof real.hp === 'number') real.hp = real.hpAtual;
      }
      real.atkFisicoUsuario = novosStats.atk;
      real.atkMagicoUsuario = novosStats.matk;
      real.defFisicaAlvo = novosStats.def;
      real.defMagicaAlvo = novosStats.mdef;
      if (novosStats.speed != null) real.velocidade = Number(novosStats.speed);
    }
    if (typeof window !== 'undefined' && window.speciesData && typeof window.speciesData.expNecessariaEspecie === 'function') {
      const expProx = window.speciesData.expNecessariaEspecie(novaEspecie, nivel);
      if (Number.isFinite(expProx) && expProx > 0) real.expProximoNivel = expProx;
    }

    // 3. Tipos elementais da nova especie (MONSTER_STATS.element1/2 ou MONSTERS_GEN1.e1/e2)
    const e1 = (monStats && monStats.element1) || (monGen && monGen.e1) || null;
    const e2 = (monStats && monStats.element2) || (monGen && monGen.e2) || 'none';
    if (e1) {
      const paraPt = (t) => (typeof window.elementoSkillParaPt === 'function' ? window.elementoSkillParaPt(t) : String(t || 'NORMAL').toUpperCase());
      const t1 = paraPt(e1);
      const temT2 = e2 && String(e2).toLowerCase() !== 'none';
      const t2 = temT2 ? paraPt(e2) : 'NENHUM';
      real.tiposElementais = temT2 ? [t1, t2] : [t1];
      real.tipoElemental = t1;
      real.tipoElemental2 = t2;
    }

    // 4. Intrinsic canonica (quando disponivel)
    const mapaIntr = (typeof window !== 'undefined' && window.GEN1_SPECIES_INTRINSICS) || null;
    if (mapaIntr && mapaIntr[chaveNova] && mapaIntr[chaveNova].i1) {
      real.intrinsic = mapaIntr[chaveNova].i1;
    }

    // 5. Learnset da nova especie ate o nivel atual (CheckLevelSkills canonico)
    if (typeof real.aprenderSkillsAteNivel === 'function') {
      try { real.aprenderSkillsAteNivel(nivel, { silencioso: true }); } catch (_) {}
    } else if (typeof window !== 'undefined' && window.SKILLS_LEARNSET && Array.isArray(window.SKILLS_LEARNSET[chaveNova])) {
      const aprendidos = Array.isArray(real.learnedSkillIds) ? real.learnedSkillIds.slice() : [];
      const slots = Array.isArray(real.equipadas) ? real.equipadas.slice(0, 4) : [null, null, null, null];
      while (slots.length < 4) slots.push(null);
      for (const entrada of window.SKILLS_LEARNSET[chaveNova]) {
        if (Number(entrada.level) > nivel) break;
        const id = Number(entrada.id);
        if (!Number.isFinite(id) || aprendidos.includes(id)) continue;
        aprendidos.push(id);
        const livre = slots.indexOf(null);
        if (livre >= 0) slots[livre] = id;
      }
      real.learnedSkillIds = aprendidos;
      real.equipadas = slots;
    }

    // 6. Recarrega animacoes/sprites e retratos para refletir a evolucao imediatamente
    if (typeof window !== 'undefined' && window.animDataLoader && typeof window.animDataLoader.carregarEspecie === 'function') {
      try {
        Promise.resolve(window.animDataLoader.carregarEspecie(novaEspecie)).then(cfg => {
          if (cfg && typeof real.aplicarAnimConfig === 'function') real.aplicarAnimConfig(cfg);
          else if (cfg && real.animacoesConfig) real.animacoesConfig = cfg;
        }).catch(() => {});
      } catch (_) {}
    }
    try { window.hud?.atualizarHPDisplay?.(); } catch (_) {}
    try { window.PortraitRend?.atualizar?.(); } catch (_) {}
  }

  function aplicarTime(time) {
    const { porNome } = mapasDeGolpes();
    for (const aliado of time) {
      const real = aliado && aliado._real;
      if (!real) continue;
      const nomeOriginal = String(aliado._nomeOriginal || real.nome || '');
      const evoluiu = aliado.nome !== capitalizar(nomeOriginal);
      const nivel = Math.floor(Number(aliado.nivel) || 0);
      if (nivel > 0) real.nivel = nivel;
      if (evoluiu) {
        _promoverEntidadeReal(real, aliado.nome);
        aliado._nomeOriginal = real.nome;
      }

      const itemId = idDoItem(aliado.item);
      if (itemId !== aliado._itemOriginalId) {
        const hs = (typeof window !== 'undefined' && window.HeldSystem) || null;
        if (hs && typeof hs.setHeld === 'function') hs.setHeld(real, aliado.item);
        else real.equipadoItem = itemId ? { id: itemId } : null;
        aliado._itemOriginalId = itemId;
      }

      // Sem alteracao na lista de golpes, o loadout real fica intacto: cliques
      // de navegacao nao podem reordenar equipadas nem descartar aprendidos.
      const originais = Array.isArray(aliado._golpesOriginais) ? aliado._golpesOriginais : [];
      const atuais = Array.isArray(aliado.golpes) ? aliado.golpes : [];
      const mudou = atuais.length !== originais.length
        || atuais.some((golpe, i) => golpe !== originais[i]);
      if (mudou) {
        const novosIds = [];
        for (const golpe of atuais) {
          if (originais.includes(golpe)) continue;
          const id = porNome[chaveGolpe(golpe)];
          if (Number.isFinite(id) && !novosIds.includes(id)) novosIds.push(id);
        }
        const aprendidos = Array.isArray(real.learnedSkillIds) ? real.learnedSkillIds.slice() : [];
        for (const id of novosIds) if (!aprendidos.includes(id)) aprendidos.push(id);
        real.learnedSkillIds = aprendidos;

        const slots = Array.isArray(real.equipadas) ? real.equipadas.slice(0, 4) : [];
        while (slots.length < 4) slots.push(null);
        for (const id of novosIds) {
          const livre = slots.indexOf(null);
          if (livre >= 0) slots[livre] = id;
        }
        real.equipadas = slots;
        aliado._golpesOriginais = atuais.slice();
      }
    }
  }

  function aplicar(estado) {
    if (!estado) return;
    window.ouro = Math.max(0, Math.floor(Number(estado.ouro) || 0));
    aplicarInventario(estado.bolsa || {});
    aplicarTime(Array.isArray(estado.time) ? estado.time : []);
  }

  function registrarTexto(estado, mensagem) {
    if (window.CidadeRegras && typeof window.CidadeRegras.registrar === 'function') {
      window.CidadeRegras.registrar(estado, mensagem);
    } else if (estado && Array.isArray(estado.registro)) {
      estado.registro.push(mensagem);
    }
  }

  // Depois de comprar ou vender, o modulo da loja ja alterou ouro e bolsa reais.
  // O espelho da cidade e relido desses objetos para nao divergir do jogo.
  function sincronizar(estado) {
    if (!estado) return;
    estado.ouro = Math.max(0, Math.floor(Number(window.ouro) || 0));
    estado.bolsa = bolsaDoJogo();
  }

  function comprar(estado, indice) {
    const loja = window.kecleonCidade;
    if (!estado || !loja || typeof loja.comprar !== 'function') return false;
    const linha = Array.isArray(estado.catalogo) ? estado.catalogo[indice] : null;
    if (!linha) {
      registrarTexto(estado, 'Item desconhecido na loja: ' + indice);
      return false;
    }
    const resultado = loja.comprar([indice]);
    if (!resultado || !resultado.ok) {
      registrarTexto(estado, loja.mensagem || ('Sem condicoes para comprar ' + linha.id));
      return false;
    }
    estado.catalogo.splice(indice, 1);
    sincronizar(estado);
    registrarTexto(estado, 'Comprou ' + linha.id + ' por ' + linha.preco + ' de ouro');
    return true;
  }

  function vender(estado, id) {
    const loja = window.kecleonCidade;
    if (!estado || !loja || typeof loja.vender !== 'function') return false;
    const vendaveis = typeof loja.obterItensVendaveis === 'function'
      ? loja.obterItensVendaveis() : [];
    const indice = vendaveis.findIndex(item => item && item.origem === 'bolsa' && item.id === id);
    if (indice < 0) {
      registrarTexto(estado, 'Item ' + id + ' nao esta na bolsa');
      return false;
    }
    const resultado = loja.vender([indice]);
    if (!resultado || !resultado.ok) {
      registrarTexto(estado, loja.mensagem || ('Nao foi possivel vender ' + id));
      return false;
    }
    sincronizar(estado);
    registrarTexto(estado, 'Vendeu ' + id + ' por ' + resultado.ganho + ' de ouro');
    return true;
  }

  // Ao abrir o lobby fora da dungeon, o checkpoint e mais antigo que a memoria:
  // um recruta feito no mapa ainda nao foi gravado. A memoria vem primeiro e o
  // save so contribui com as ocorrencias que a memoria ainda nao conhece.
  // Contar por nome (e nao deduplicar) preserva individuos da mesma especie.
  function unirBaseComSave(emMemoria, salvos) {
    const memoria = (Array.isArray(emMemoria) ? emMemoria : [])
      .filter(dto => dto && typeof dto.nome === 'string' && dto.nome);
    const checkpoint = (Array.isArray(salvos) ? salvos : [])
      .filter(dto => dto && typeof dto.nome === 'string' && dto.nome);
    const chave = dto => dto.nome.toLowerCase();
    const contar = lista => {
      const mapa = new Map();
      for (const dto of lista) {
        const k = chave(dto);
        mapa.set(k, (mapa.get(k) || 0) + 1);
      }
      return mapa;
    };
    const emMemoriaPorNome = contar(memoria);
    const extrasPorNome = contar(checkpoint);
    for (const [nome, quantidade] of emMemoriaPorNome) {
      extrasPorNome.set(nome, Math.max(0, (extrasPorNome.get(nome) || 0) - quantidade));
    }
    const unidos = memoria.map(dto => Object.assign({}, dto));
    const adicionados = new Map();
    for (const dto of checkpoint) {
      const k = chave(dto);
      const extras = extrasPorNome.get(k) || 0;
      const usados = adicionados.get(k) || 0;
      if (usados >= extras) continue;
      adicionados.set(k, usados + 1);
      unidos.push(Object.assign({}, dto));
    }
    return unidos;
  }

  window.CidadeEstado = {
    criar, aplicar, sincronizar, comprar, vender, caixasIniciais, unirBaseComSave,
    tempoDoJogo, REQS_EVOLUCAO
  };
})();
