// Regras puras da cidade integrada ao jogo, portadas do prototipo aprovado.
// Fonte: prototipo-cidade.html (logica-cidade). Nenhuma regra nova aqui.
(function () {
  'use strict';

  function criarEstado(semente) {
    return {
      catalogo: gerarCatalogo(semente === undefined ? sementeDoDia() : semente),
      cena: 'lobby',
      ouro: 5000,
      bolsa: {
        food_apple: 2, food_apple_big: 1, berry_oran: 1,
        evo_fire_stone: 0, evo_harmony_scarf: 0, loot_heart_scale: 10,
        xcl_element_fire_silk: 1, xcl_element_fire_dust: 1, xcl_element_fire_gem: 0,
        xcl_element_water_silk: 1, xcl_element_water_dust: 1, xcl_element_water_gem: 0
      },
      caixas: [
        { id: 'box_deluxe', conteudo: 'xcl_element_fire_gem', portador: null },
        { id: 'box_deluxe', conteudo: 'xcl_element_water_gem', portador: null },
        { id: 'box_deluxe', conteudo: 'xcl_element_fire_globe', portador: 1 }
      ],
      time: [
        {
          nome: 'Charmander', nivel: 16,
          req: { tipo: 'nivel', valor: 16, destino: 'Charmeleon' },
          item: null, golpes: ['ember', 'scratch']
        },
        {
          nome: 'Eevee', nivel: 20,
          req: { tipo: 'item', item: 'evo_fire_stone', destino: 'Flareon' },
          item: 'box_deluxe', golpes: ['tackle', 'tail_whip']
        },
        {
          nome: 'Rattata', nivel: 10,
          req: { tipo: 'nivel', valor: 20, destino: 'Raticate' },
          item: null, golpes: ['tackle']
        }
      ],
      registro: []
    };
  }

  function registrar(estado, mensagem) {
    estado.registro.push(String(mensagem));
    while (estado.registro.length > 40) estado.registro.shift();
    return mensagem;
  }

  function alternarCena(estado, destino) {
    if (destino !== 'lobby' && destino !== 'cidade' && destino !== 'area') return estado.cena;
    estado.cena = destino;
    registrar(estado, 'Cena: ' + destino);
    return estado.cena;
  }

  const CATEGORIAS_LOJA = {
    essenciais: [
      { id: 'food_apple', quantidade: 0, preco: 50 },
      { id: 'food_apple_big', quantidade: 0, preco: 150 },
      { id: 'food_banana', quantidade: 0, preco: 500 },
      { id: 'berry_oran', quantidade: 0, preco: 80 },
      { id: 'berry_leppa', quantidade: 0, preco: 80 },
      { id: 'berry_lum', quantidade: 0, preco: 120 },
      { id: 'seed_reviver', quantidade: 0, preco: 500 },
      { id: 'apricorn_plain', quantidade: 0, preco: 400 },
      { id: 'apricorn_plain', quantidade: 0, preco: 400 },
    ],
    utilitarios: [
      { id: 'berry_jaboca', quantidade: 0, preco: 100 },
      { id: 'berry_rowap', quantidade: 0, preco: 100 },
      { id: 'seed_warp', quantidade: 0, preco: 80 },
      { id: 'seed_sleep', quantidade: 0, preco: 80 },
      { id: 'seed_blast', quantidade: 0, preco: 200 },
      { id: 'seed_blinker', quantidade: 0, preco: 80 },
      { id: 'seed_vile', quantidade: 0, preco: 80 },
      { id: 'seed_ice', quantidade: 0, preco: 80 },
      { id: 'seed_decoy', quantidade: 0, preco: 80 },
      { id: 'seed_last_chance', quantidade: 0, preco: 150 },
      { id: 'seed_ban', quantidade: 0, preco: 150 },
      { id: 'herb_mental', quantidade: 0, preco: 120 },
      { id: 'herb_power', quantidade: 0, preco: 250 },
      { id: 'herb_white', quantidade: 0, preco: 80 },
    ],
    municoes: [
      { id: 'ammo_stick', quantidade: 9, preco: 45 },
      { id: 'ammo_cacnea_spike', quantidade: 9, preco: 90 },
      { id: 'ammo_corsola_twig', quantidade: 9, preco: 90 },
      { id: 'ammo_iron_thorn', quantidade: 9, preco: 90 },
      { id: 'ammo_silver_spike', quantidade: 9, preco: 360 },
      { id: 'ammo_geo_pebble', quantidade: 9, preco: 45 },
      { id: 'ammo_gravelerock', quantidade: 9, preco: 90 },
      { id: 'wand_path', quantidade: 9, preco: 180 },
      { id: 'wand_pounce', quantidade: 9, preco: 180 },
      { id: 'wand_whirlwind', quantidade: 9, preco: 180 },
      { id: 'wand_switcher', quantidade: 9, preco: 180 },
      { id: 'wand_lure', quantidade: 9, preco: 180 },
      { id: 'wand_slow', quantidade: 9, preco: 180 },
      { id: 'wand_fear', quantidade: 9, preco: 180 },
      { id: 'wand_topsy_turvy', quantidade: 9, preco: 180 },
      { id: 'wand_warp', quantidade: 9, preco: 180 },
      { id: 'wand_purge', quantidade: 9, preco: 180 },
      { id: 'wand_lob', quantidade: 9, preco: 180 },
    ],
    orbes: [
      { id: 'orb_weather', quantidade: 0, preco: 150 },
      { id: 'orb_mobile', quantidade: 0, preco: 250 },
      { id: 'orb_fill_in', quantidade: 0, preco: 250 },
      { id: 'orb_all_aim', quantidade: 0, preco: 150 },
      { id: 'orb_scanner', quantidade: 0, preco: 350 },
      { id: 'orb_cleanse', quantidade: 0, preco: 150 },
      { id: 'orb_one_shot', quantidade: 0, preco: 300 },
      { id: 'orb_endure', quantidade: 0, preco: 150 },
      { id: 'orb_pierce', quantidade: 0, preco: 150 },
      { id: 'orb_all_protect', quantidade: 0, preco: 250 },
      { id: 'orb_trap_see', quantidade: 0, preco: 200 },
      { id: 'orb_trapbust', quantidade: 0, preco: 200 },
      { id: 'orb_slumber', quantidade: 0, preco: 250 },
      { id: 'orb_totter', quantidade: 0, preco: 250 },
      { id: 'orb_petrify', quantidade: 0, preco: 250 },
      { id: 'orb_freeze', quantidade: 0, preco: 250 },
      { id: 'orb_spurn', quantidade: 0, preco: 250 },
      { id: 'orb_foe_hold', quantidade: 0, preco: 250 },
      { id: 'orb_nullify', quantidade: 0, preco: 250 },
      { id: 'orb_all_dodge', quantidade: 0, preco: 150 },
      { id: 'orb_slow', quantidade: 0, preco: 250 },
      { id: 'orb_rebound', quantidade: 0, preco: 150 },
      { id: 'orb_mirror', quantidade: 0, preco: 150 },
      { id: 'orb_foe_seal', quantidade: 0, preco: 250 },
      { id: 'orb_halving', quantidade: 0, preco: 250 },
      { id: 'orb_rollcall', quantidade: 0, preco: 150 },
      { id: 'orb_mug', quantidade: 0, preco: 250 },
    ],
    especiais: [
      { id: 'key', quantidade: 3, preco: 4000 },
      { id: 'machine_storage_box', quantidade: 3, preco: 1200 },
      { id: 'orb_revival', quantidade: 0, preco: 1000 },
      { id: 'orb_escape', quantidade: 0, preco: 150 },
      { id: 'orb_escape', quantidade: 0, preco: 150 },
    ],  };

  function mulberry32(semente) {
    let estado = semente >>> 0;
    return function () {
      estado = (estado + 0x6D2B79F5) >>> 0;
      let t = estado;
      t = Math.imul(t ^ (t >>> 15), t) >>> 0;
      t = (t ^ (t + ((t ^ (t >>> 7)) | 1))) >>> 0;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function gerarCatalogo(semente) {
    const prng = mulberry32(semente);
    const sortear = (min, max) => min + Math.floor(prng() * (max - min + 1));
    const grupos = [
      ['essenciais', 2, 2],
      ['municoes', 1, 2],
      ['utilitarios', 3, 4],
      ['orbes', 1, 2],
      ['especiais', 2, 2]
    ];
    const catalogo = [];
    for (const [categoria, min, max] of grupos) {
      const tabela = CATEGORIAS_LOJA[categoria];
      const total = min === max ? min : sortear(min, max);
      for (let i = 0; i < total; i++) {
        const entrada = tabela[sortear(1, tabela.length) - 1];
        catalogo.push({
          id: entrada.id, quantidade: entrada.quantidade,
          preco: entrada.preco, categoria
        });
      }
    }
    return catalogo;
  }

  function sementeDoDia() {
    const agora = new Date();
    return agora.getFullYear() * 10000 + (agora.getMonth() + 1) * 100 + agora.getDate();
  }

  // A venda usa window.economiaPmdo.precoVenda (InvItem.GetSellValue).

  function regraComprarItem(estado, idOuIndice) {
    const indice = typeof idOuIndice === 'number'
      ? idOuIndice
      : estado.catalogo.findIndex(l => l.id === idOuIndice);
    const linha = estado.catalogo[indice];
    if (!linha) {
      registrar(estado, 'Item desconhecido na loja: ' + idOuIndice);
      return false;
    }
    if (estado.ouro < linha.preco) {
      registrar(estado, 'Sem ouro para comprar o item ' + linha.id);
      return false;
    }
    estado.ouro -= linha.preco;
    estado.bolsa[linha.id] = (estado.bolsa[linha.id] || 0) + Math.max(1, linha.quantidade);
    estado.catalogo.splice(indice, 1);
    registrar(estado, 'Comprou ' + linha.id + ' por ' + linha.preco + ' de ouro');
    return true;
  }

  function regraVenderItem(estado, id) {
    const valor = (window.economiaPmdo && typeof window.economiaPmdo.precoVenda === 'function')
      ? window.economiaPmdo.precoVenda(id, 1)
      : 0;
    if (!(valor > 0)) {
      registrar(estado, 'Item fora do catalogo da loja: ' + id);
      return false;
    }
    if (!(estado.bolsa[id] > 0)) {
      registrar(estado, 'Item ' + id + ' nao esta na bolsa');
      return false;
    }
    estado.bolsa[id] -= 1;
    estado.ouro += valor;
    registrar(estado, 'Vendeu ' + id + ' por ' + valor + ' de ouro');
    return true;
  }

  const TUTOR = {
    metal_claw: 2, bite: 3, counter: 4, crunch: 4,
    covet: 2, charm: 3, wish: 4, detect: 5,
    fury_swipes: 2, me_first: 2
  };
  const TUTOR_POR_ALIADO = {
    Charmander: ['metal_claw', 'bite', 'counter', 'crunch'],
    Eevee: ['covet', 'charm', 'wish', 'detect'],
    Rattata: ['fury_swipes', 'me_first', 'bite', 'counter']
  };
  const PROMOVE_DE = {
    Charmeleon: 'Charmander',
    Flareon: 'Eevee',
    Raticate: 'Rattata'
  };
  function especieTutor(nome) {
    let atual = nome;
    while (atual) {
      if (Object.prototype.hasOwnProperty.call(TUTOR_POR_ALIADO, atual)) return atual;
      atual = PROMOVE_DE[atual];
    }
    return null;
  }
  function regraEnsinar(estado, indice, golpe) {
    const custo = TUTOR[golpe];
    const aliado = estado.time[indice];
    if (!custo || !aliado) {
      registrar(estado, 'Golpe fora da lista do tutor: ' + golpe);
      return false;
    }
    const especie = especieTutor(aliado.nome);
    if (!especie || !TUTOR_POR_ALIADO[especie].includes(golpe)) {
      registrar(estado, 'Golpe indisponivel para esta especie: ' + golpe);
      return false;
    }
    if (aliado.golpes.includes(golpe)) {
      registrar(estado, 'O aliado ja sabe ' + golpe);
      return false;
    }
    if (aliado.golpes.length >= 4) {
      registrar(estado, 'Sem espaco para aprender ' + golpe);
      return false;
    }
    if (!(estado.bolsa.loot_heart_scale >= custo)) {
      registrar(estado, 'Sem escalas de coracao para ensinar ' + golpe);
      return false;
    }
    estado.bolsa.loot_heart_scale -= custo;
    aliado.golpes.push(golpe);
    registrar(estado, 'Ensinou ' + golpe + ' por ' + custo + ' escalas de coracao');
    return true;
  }

  const TROCAS = {
    xcl_element_fire_gem: {
      req: ['xcl_element_fire_silk', 'xcl_element_fire_dust'], custo: 5000
    },
    xcl_element_water_gem: {
      req: ['xcl_element_water_silk', 'xcl_element_water_dust'], custo: 5000
    },
    xcl_element_fire_globe: {
      req: ['xcl_element_fire_silk', 'xcl_element_fire_dust', 'xcl_element_fire_gem'],
      custo: 25000
    }
  };

  function regraTrocar(estado, id) {
    if (!Object.prototype.hasOwnProperty.call(TROCAS, id)) {
      registrar(estado, 'Item fora do catalogo de trocas: ' + id);
      return false;
    }
    const troca = TROCAS[id];
    for (const req of troca.req) {
      const naBolsa = estado.bolsa[req] > 0;
      const equipado = estado.time.some(aliado => aliado.item === req);
      if (!naBolsa && !equipado) {
        registrar(estado, 'Sem o tributo ' + req + ' para a troca');
        return false;
      }
    }
    if (estado.ouro < troca.custo) {
      registrar(estado, 'Sem ouro para a troca de ' + id);
      return false;
    }
    for (const req of troca.req) {
      if (estado.bolsa[req] > 0) {
        estado.bolsa[req] -= 1;
      } else {
        const aliado = estado.time.find(item => item.item === req);
        aliado.item = null;
      }
    }
    estado.ouro -= troca.custo;
    estado.bolsa[id] = (estado.bolsa[id] || 0) + 1;
    registrar(estado, 'Trocou os tributos por ' + id + ' por ' + troca.custo + ' de ouro');
    return true;
  }

  const PRECO_AVALIACAO = 150;

  function regraAvaliar(estado, indice) {
    const caixa = estado.caixas[indice];
    if (!caixa) {
      registrar(estado, 'Caixa invalida para avaliacao: ' + indice);
      return false;
    }
    if (estado.ouro < PRECO_AVALIACAO) {
      registrar(estado, 'Sem ouro para avaliar a caixa');
      return false;
    }
    estado.ouro -= PRECO_AVALIACAO;
    estado.bolsa[caixa.conteudo] = (estado.bolsa[caixa.conteudo] || 0) + 1;
    if (caixa.portador !== null) estado.time[caixa.portador].item = null;
    estado.caixas.splice(indice, 1);
    registrar(estado, 'Avaliou ' + caixa.id + ' por ' + PRECO_AVALIACAO
      + ' de ouro e recebeu ' + caixa.conteudo);
    return true;
  }

  function _requisitoAtendido(estado, aliado, req) {
    if (!req || !aliado || aliado.nome === req.destino) return false;
    if (req.tipo === 'nivel') return aliado.nivel >= req.valor;
    if (req.tipo === 'item') {
      return aliado.item === req.item || Number(estado && estado.bolsa && estado.bolsa[req.item]) > 0;
    }
    return false;
  }

  function _ramosDoAliado(aliado) {
    if (!aliado) return [];
    const lista = [];
    if (Array.isArray(aliado.ramos) && aliado.ramos.length) {
      for (const r of aliado.ramos) if (r && r.destino) lista.push(r);
    } else if (typeof window !== 'undefined' && typeof window.obterRamosEvolucaoPMDO === 'function') {
      for (const r of window.obterRamosEvolucaoPMDO(aliado.nome)) lista.push(r);
    }
    if (aliado.req && aliado.req.destino && !lista.some(r => r.destino === aliado.req.destino)) {
      lista.unshift(aliado.req);
    }
    return lista;
  }

  function regraEvoluir(estado, indice, destinoOpcional) {
    const aliado = estado.time[indice];
    const ramos = _ramosDoAliado(aliado);
    if (!aliado || !ramos.length) {
      registrar(estado, 'Aliado sem evolucao disponivel');
      return false;
    }
    if (aliado.item === 'evo_harmony_scarf') {
      registrar(estado, 'evo_harmony_scarf bloqueia a evolucao no Luminous Site');
      return false;
    }
    // Seleciona ramo: destino explicito -> primeiro ramo atendido (priorizando aliado.req) -> aliado.req
    let reqEscolhido = null;
    if (destinoOpcional) {
      const alvoLower = String(destinoOpcional).toLowerCase();
      reqEscolhido = ramos.find(r => String(r.destino || '').toLowerCase() === alvoLower) || null;
      if (!reqEscolhido) {
        registrar(estado, 'Ramo de evolucao desconhecido: ' + destinoOpcional);
        return false;
      }
    } else if (aliado.req && _requisitoAtendido(estado, aliado, aliado.req)) {
      reqEscolhido = aliado.req;
    } else {
      reqEscolhido = ramos.find(r => _requisitoAtendido(estado, aliado, r)) || aliado.req || ramos[0];
    }
    if (!reqEscolhido || aliado.nome === reqEscolhido.destino) {
      registrar(estado, 'Aliado sem evolucao disponivel');
      return false;
    }
    if (reqEscolhido.tipo === 'nivel') {
      if (aliado.nivel < reqEscolhido.valor) {
        registrar(estado, 'Nivel insuficiente: ' + aliado.nivel + '/' + reqEscolhido.valor);
        return false;
      }
    } else if (reqEscolhido.tipo === 'item') {
      if (aliado.item === reqEscolhido.item) {
        aliado.item = null;
      } else if (estado.bolsa[reqEscolhido.item] > 0) {
        estado.bolsa[reqEscolhido.item] -= 1;
      } else {
        registrar(estado, 'Sem ' + reqEscolhido.item + ' para evoluir ' + aliado.nome);
        return false;
      }
    } else {
      registrar(estado, 'Requisito de evolucao desconhecido');
      return false;
    }
    const origem = aliado.nome;
    aliado.nome = reqEscolhido.destino;
    // Atualiza requisitos/ramos para a nova especie (permite encadear 2o estagio se elegivel)
    if (typeof window !== 'undefined' && typeof window.obterRamosEvolucaoPMDO === 'function') {
      const novosRamos = window.obterRamosEvolucaoPMDO(aliado.nome);
      aliado.ramos = novosRamos;
      aliado.req = novosRamos.length ? Object.assign({}, novosRamos[0]) : null;
    } else {
      aliado.req = null;
      aliado.ramos = [];
    }
    try { (window.audio || window.audioManager)?.tocar?.('promocao'); } catch (_) {}
    registrar(estado, origem + ' evoluiu para ' + aliado.nome);
    return true;
  }

  window.CidadeRegras = {
    CATEGORIAS_LOJA,
    criarEstado, registrar, alternarCena, gerarCatalogo, sementeDoDia,
    regraComprarItem, regraVenderItem,
    TUTOR, TUTOR_POR_ALIADO, PROMOVE_DE, TROCAS, PRECO_AVALIACAO,
    especieTutor, regraEnsinar, regraTrocar, regraAvaliar, regraEvoluir
  };
})();
