// Loja do Kecleon da CIDADE/BASE, diferente da loja de dungeon de shopSystem.js.
// Canonico: third_party/PMDOSetup/PMDO/Data/Script/origin/ground/base_camp_2/init.lua:651-825
// (Shop_Action: Comprar/Vender/Info/Sair), common.lua:1327-1370 (estoque diario em
// SV.base_shop), common_shop.lua:6-91 (categorias e precos de compra) e
// RogueEssence/Dungeon/InvItem.cs:136-146 (GetSellValue = Price * Amount).
// Este modulo cria o NPC e deixa a loja utilizavel, mas NAO instancia o NPC em nenhum
// mapa, lobby ou lista de criaturas. Chame window.kecleonCidade.criarNpc() para obter
// o objeto e window.kecleonCidade.abrir(npc) para abrir o balcao.
(function () {
  'use strict';

  // common_shop.lua:6-91. Amount = 0 no canonico significa uma unidade.
  const CATEGORIAS = {
    ESSENTIALS: [
      { id: 'food_apple', qtd: 1, preco: 50 },
      { id: 'food_apple_big', qtd: 1, preco: 150 },
      { id: 'food_banana', qtd: 1, preco: 500 },
      { id: 'berry_oran', qtd: 1, preco: 80 },
      { id: 'berry_leppa', qtd: 1, preco: 80 },
      { id: 'berry_lum', qtd: 1, preco: 120 },
      { id: 'seed_reviver', qtd: 1, preco: 500 },
      { id: 'apricorn_plain', qtd: 1, preco: 400 },
      { id: 'apricorn_plain', qtd: 1, preco: 400 }
    ],
    UTILITIES: [
      { id: 'berry_jaboca', qtd: 1, preco: 100 },
      { id: 'berry_rowap', qtd: 1, preco: 100 },
      { id: 'seed_warp', qtd: 1, preco: 80 },
      { id: 'seed_sleep', qtd: 1, preco: 80 },
      { id: 'seed_blast', qtd: 1, preco: 200 },
      { id: 'seed_blinker', qtd: 1, preco: 80 },
      { id: 'seed_vile', qtd: 1, preco: 80 },
      { id: 'seed_ice', qtd: 1, preco: 80 },
      { id: 'seed_decoy', qtd: 1, preco: 80 },
      { id: 'seed_last_chance', qtd: 1, preco: 150 },
      { id: 'seed_ban', qtd: 1, preco: 150 },
      { id: 'herb_mental', qtd: 1, preco: 120 },
      { id: 'herb_power', qtd: 1, preco: 250 },
      { id: 'herb_white', qtd: 1, preco: 80 }
    ],
    AMMO: [
      { id: 'ammo_stick', qtd: 9, preco: 45 },
      { id: 'ammo_cacnea_spike', qtd: 9, preco: 90 },
      { id: 'ammo_corsola_twig', qtd: 9, preco: 90 },
      { id: 'ammo_iron_thorn', qtd: 9, preco: 90 },
      { id: 'ammo_silver_spike', qtd: 9, preco: 360 },
      { id: 'ammo_geo_pebble', qtd: 9, preco: 45 },
      { id: 'ammo_gravelerock', qtd: 9, preco: 90 },
      { id: 'wand_path', qtd: 9, preco: 180 },
      { id: 'wand_pounce', qtd: 9, preco: 180 },
      { id: 'wand_whirlwind', qtd: 9, preco: 180 },
      { id: 'wand_switcher', qtd: 9, preco: 180 },
      { id: 'wand_lure', qtd: 9, preco: 180 },
      { id: 'wand_slow', qtd: 9, preco: 180 },
      { id: 'wand_fear', qtd: 9, preco: 180 },
      { id: 'wand_topsy_turvy', qtd: 9, preco: 180 },
      { id: 'wand_warp', qtd: 9, preco: 180 },
      { id: 'wand_purge', qtd: 9, preco: 180 },
      { id: 'wand_lob', qtd: 9, preco: 180 }
    ],
    ORBS: [
      { id: 'orb_weather', qtd: 1, preco: 150 },
      { id: 'orb_mobile', qtd: 1, preco: 250 },
      { id: 'orb_fill_in', qtd: 1, preco: 250 },
      { id: 'orb_all_aim', qtd: 1, preco: 150 },
      { id: 'orb_scanner', qtd: 1, preco: 350 },
      { id: 'orb_cleanse', qtd: 1, preco: 150 },
      { id: 'orb_one_shot', qtd: 1, preco: 300 },
      { id: 'orb_endure', qtd: 1, preco: 150 },
      { id: 'orb_pierce', qtd: 1, preco: 150 },
      { id: 'orb_all_protect', qtd: 1, preco: 250 },
      { id: 'orb_trap_see', qtd: 1, preco: 200 },
      { id: 'orb_trapbust', qtd: 1, preco: 200 },
      { id: 'orb_slumber', qtd: 1, preco: 250 },
      { id: 'orb_totter', qtd: 1, preco: 250 },
      { id: 'orb_petrify', qtd: 1, preco: 250 },
      { id: 'orb_freeze', qtd: 1, preco: 250 },
      { id: 'orb_spurn', qtd: 1, preco: 250 },
      { id: 'orb_foe_hold', qtd: 1, preco: 250 },
      { id: 'orb_nullify', qtd: 1, preco: 250 },
      { id: 'orb_all_dodge', qtd: 1, preco: 150 },
      { id: 'orb_slow', qtd: 1, preco: 250 },
      { id: 'orb_rebound', qtd: 1, preco: 150 },
      { id: 'orb_mirror', qtd: 1, preco: 150 },
      { id: 'orb_foe_seal', qtd: 1, preco: 250 },
      { id: 'orb_halving', qtd: 1, preco: 250 },
      { id: 'orb_rollcall', qtd: 1, preco: 150 },
      { id: 'orb_mug', qtd: 1, preco: 250 }
    ],
    SPECIAL: [
      { id: 'key', qtd: 3, preco: 4000 },
      { id: 'machine_storage_box', qtd: 3, preco: 1200 },
      { id: 'orb_revival', qtd: 1, preco: 1000 },
      { id: 'orb_escape', qtd: 1, preco: 150 },
      { id: 'orb_escape', qtd: 1, preco: 150 }
    ]
  };

  // haggler: negocia precos com o Kecleon da cidade.
  function precoComIq(preco, operacao) {
    let valor = Math.max(0, Number(preco) || 0);
    if (valor > 0 && typeof window !== 'undefined' && window.iqSkillsHooks
      && typeof window.iqSkillsHooks.aplicar === 'function') {
      const ator = (typeof window.obterAtorControlado === 'function')
        ? window.obterAtorControlado() || window.player : window.player;
      const ctx = { preco: valor, operacao };
      window.iqSkillsHooks.aplicar('precoLoja', ator, ctx);
      valor = Math.max(0, Math.trunc(Number(ctx.preco) || 0));
    }
    return valor;
  }

  const TEXTO = {
    intro: 'Ola. Bem-vindo a Loja do Kecleon.',
    introRetorno: 'Posso ajudar em mais alguma coisa?',
    comprar: 'Muito bem. Pode examinar a mercadoria.',
    vender: 'Muito bem. O que quer vender?',
    info: [
      'Esta loja e especializada em vender itens.',
      'Os itens sao uteis nas aventuras de dungeon.',
      'Use os itens com imaginação e invente novos usos.',
      'Quando a loja esgota, tem mercadoria nova no dia seguinte.',
      'Volte depois de explorar as dungeons para ver o estoque novo.'
    ],
    adeus: 'Obrigado. Volte sempre.',
    bolsaCheia: 'Opa. Voce nao tem mais espaco para itens.',
    bolsaVazia: 'Opa. Nao ha nada para vender?',
    semDinheiro: 'O que isso? Voce nao parece ter dinheiro.',
    semEstoque: 'Esgotei o estoque. Volte amanha que tera mercadoria nova.',
    compraFeita: 'Obrigado. E seu.',
    vendaFeita: 'Negocio fechado. Obrigado.',
    comprarUm: 'Esse item custa',
    comprarVarios: 'No total, fica',
    venderUm: 'Posso pagar',
    venderVarios: 'Posso pagar por tudo',
    confirmar: 'Aceitar',
    cancelar: 'Voltar'
  };

  function precoItem(id) {
    const tabela = (typeof window !== 'undefined' && window.PRECOS_ITENS_PMDO) || null;
    const p = tabela && Object.prototype.hasOwnProperty.call(tabela, id) ? Number(tabela[id]) : 0;
    return Number.isFinite(p) && p > 0 ? Math.floor(p) : 0;
  }

  function nomeItem(id) {
    const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
    if (window.obterNomeItemPorIdioma) return window.obterNomeItemPorIdioma(id);
    if (db) return (db.nomePt && String(db.nomePt).trim()) || db.nomeEn || id;
    return id;
  }

  function obterOuro() { return Math.max(0, Number(window.ouro) || 0); }

  function definirOuro(valor) {
    window.ouro = Math.max(0, Math.floor(Number(valor) || 0));
    try {
      const el = document.getElementById('txt-ouro');
      if (el) el.innerText = String(window.ouro);
    } catch (_) {}
  }

  function adicionarOuro(delta) { definirOuro(obterOuro() + Number(delta || 0)); }

  function log(msg) {
    try { if (window.hud && typeof window.hud.enviarMensagemLog === 'function') window.hud.enviarMensagemLog(msg); } catch (_) {}
  }

  function criarAleatorio(semente) {
    let estado = (semente === undefined || semente === null) ? (Date.now() >>> 0) : (Number(semente) >>> 0);
    if (!estado) estado = 1;
    return function () {
      estado = (Math.imul(estado, 1664525) + 1013904223) >>> 0;
      return estado / 4294967296;
    };
  }

  class KecleonCidade {
    constructor() {
      this.aberto = false;
      this.modo = 'menu';
      this.estoque = [];
      this.selecao = new Set();
      this.mensagem = TEXTO.intro;
      this.raiz = null;
      this.npc = null;
      this.repetido = false;
      // common.lua:1327-1370 gera SV.base_shop no ciclo diario. Como o motor
      // atual nao tem esse ciclo ligado a este modulo, o estoque inicial ja
      // nasce sorteado; renovarEstoque() fica disponivel para o proximo dia.
      this.gerarEstoque();
    }

    renovarEstoque(semente) { return this.gerarEstoque(semente); }

    // common.lua:1327-1370 (EndDayCycle): uma vez por dia zera base_shop e
    // reamostra com GAME:GetDailySeed(). A semente do dia e a chave da renovacao.
    sincronizarDia() {
      const regras = window.CidadeRegras;
      const semente = (regras && typeof regras.sementeDoDia === 'function')
        ? regras.sementeDoDia() : 0;
      const save = (window.saveSystem && typeof window.saveSystem.carregar === 'function')
        ? window.saveSystem.carregar() : null;
      const global = (save && save.data && save.data.global) || {};
      if (Number.isFinite(Number(global.diaEstoque)) && Number(global.diaEstoque) > 0) {
        window.diaEstoque = Math.trunc(Number(global.diaEstoque));
      }
      const dia = Number.isFinite(Number(window.diaEstoque)) ? Math.trunc(Number(window.diaEstoque)) : 0;
      if (dia === semente) {
        if (Array.isArray(global.estoqueCidade) && global.estoqueCidade.length > 0) {
          this.estoque = global.estoqueCidade.map(entrada => ({ ...entrada }));
          this.selecao.clear();
          window.estoqueCidade = this.estoque;
        } else if (!Array.isArray(window.estoqueCidade)) {
          window.estoqueCidade = [];
        }
        return { renovado: false, dia: semente };
      }
      this.gerarEstoque(semente);
      window.diaEstoque = semente;
      window.estoqueCidade = this.estoque.map(entrada => ({ ...entrada }));
      if (window.saveSystem && typeof window.saveSystem.temSave === 'function'
          && window.saveSystem.temSave()) {
        window.saveSystem.salvar('estoque_diario');
      }
      return { renovado: true, dia: semente };
    }

    // NPC de ground: na cidade do PMDO ele e um GroundChar, sem Faction, Alignment ou
    // Tatica de batalha (base_camp_2.rsground:307751-307766). Por isso nao entra em
    // listaInimigos/listaAliados e nunca e alvo da IA. Nao e colocado em nenhum mapa.
    criarNpc(opcoes) {
      const cfg = opcoes || {};
      const npc = {
        id: cfg.id || 'kecleon_cidade',
        nome: 'Kecleon',
        especie: 'kecleon',
        x: Number(cfg.x) || 0,
        y: Number(cfg.y) || 0,
        sprite: 'SpriteCollab/sprite/0352',
        retrato: 'SpriteCollab/portrait/0352/Normal.png',
        loja: this,
        // GroundChar da cidade: sem Faction/Alignment de batalha. Nunca entra em
        // listaInimigos/listaAliados, logo a IA nao o considera alvo (GetMatchup Friend).
        _lojistaCidade: true,
        interagir: function () { return this.loja.abrir(npc); }
      };
      return npc;
    }

    // common.lua:1327-1370: 2 essenciais, 1-2 municoes, 3-4 utilitarios,
    // 1-2 orbes e 2 especiais, sorteados da tabela de common_shop.lua.
    gerarEstoque(semente) {
      const random = criarAleatorio(semente);
      const sortear = function (lista, quantidade, destino) {
        for (let i = 0; i < quantidade; i++) {
          const entrada = lista[Math.floor(random() * lista.length)];
          if (!entrada) continue;
          destino.push({ id: entrada.id, qtd: Math.max(1, Number(entrada.qtd) || 1), preco: Math.max(0, Number(entrada.preco) || 0) });
        }
      };
      const estoque = [];
      sortear(CATEGORIAS.ESSENTIALS, 2, estoque);
      sortear(CATEGORIAS.AMMO, 1 + Math.floor(random() * 2), estoque);
      sortear(CATEGORIAS.UTILITIES, 3 + Math.floor(random() * 2), estoque);
      sortear(CATEGORIAS.ORBS, 1 + Math.floor(random() * 2), estoque);
      sortear(CATEGORIAS.SPECIAL, 2, estoque);
      this.estoque = estoque.filter(e => e && e.preco > 0 && window.ITENS_PMDO && window.ITENS_PMDO[e.id]);
      this.selecao.clear();
      return this.estoque;
    }

    capacidadeBolsa() {
      try {
        if (window.itensChaoManager && typeof window.itensChaoManager.obterCapacidadeBolsa === 'function') {
          return window.itensChaoManager.obterCapacidadeBolsa();
        }
      } catch (_) {}
      if (window.rankSystem && typeof window.rankSystem.capacidade === 'function') {
        const capRank = Number(window.rankSystem.capacidade());
        if (Number.isFinite(capRank) && capRank > 0) return capRank;
      }
      return (typeof window.capacidadeBolsa === 'number' && window.capacidadeBolsa > 0) ? window.capacidadeBolsa : 20;
    }

    // base_camp_2/init.lua:715-720 usa bag_count == bag_cap antes de comprar.
    bolsaCheia() {
      const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
      return inv.length >= this.capacidadeBolsa();
    }

    // InvItem.GetSellValue(): Price * Amount quando ha pilha, senao Price.
    valorVenda(id, qtd) {
      return window.economiaPmdo ? window.economiaPmdo.precoVenda(id, qtd) : 0;
    }

    // init.lua:729-763: soma os precos do catalogo, debita o ouro, entrega os itens
    // e remove as entradas vendidas do estoque (reabastecimento so no dia seguinte).
    comprar(indices) {
      const lista = Array.isArray(indices) ? indices.slice() : [];
      if (!lista.length) return { ok: false, motivo: 'vazio', pago: 0 };
      const escolhidos = [];
      const vistos = new Set();
      let total = 0;
      for (const indice of lista) {
        const i = Number(indice);
        if (!Number.isInteger(i) || i < 0 || i >= this.estoque.length || vistos.has(i)) continue;
        const entrada = this.estoque[i];
        if (!entrada || entrada.preco <= 0) continue;
        vistos.add(i);
        escolhidos.push({ indice: i, entrada });
        total += precoComIq(entrada.preco, 'comprar');
      }
      if (!escolhidos.length) return { ok: false, motivo: 'vazio', pago: 0 };
      if (total > obterOuro()) {
        this.mensagem = TEXTO.semDinheiro;
        return { ok: false, motivo: 'ouro', pago: 0, devido: total };
      }
      const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
      const novosSlots = new Set();
      for (const escolha of escolhidos) {
        const id = escolha.entrada.id;
        const existe = inv.some(it => it && it.id === id && !it.shopUnpaid);
        if (!existe) novosSlots.add(id);
      }
      const slotLivre = this.capacidadeBolsa() - inv.length;
      if (novosSlots.size > slotLivre) {
        this.mensagem = TEXTO.bolsaCheia;
        return { ok: false, motivo: 'bolsa', pago: 0, devido: total };
      }
      adicionarOuro(-total);
      let entregues = 0;
      for (const escolha of escolhidos) {
        const entrada = escolha.entrada;
        let ok = false;
        try {
          if (window.itensChaoManager && typeof window.itensChaoManager.adicionarAoInventario === 'function') {
            ok = !!window.itensChaoManager.adicionarAoInventario(entrada.id, entrada.qtd);
          }
        } catch (_) {}
        if (!ok) {
          if (!Array.isArray(window.inventarioJogador)) window.inventarioJogador = [];
          window.inventarioJogador.push({ id: entrada.id, sprite: (window.ITENS_PMDO?.[entrada.id]?.sprite) || '', qtd: entrada.qtd });
        }
        entregues++;
      }
      const removidos = escolhidos.map(e => e.indice).sort((a, b) => b - a);
      for (const i of removidos) this.estoque.splice(i, 1);
      this.selecao.clear();
      this.mensagem = TEXTO.compraFeita;
      log(`Kecleon: ${TEXTO.compraFeita} (-${total} ouro, ${entregues} item(ns).`);
      if (this.aberto) this.renderizar();
      return { ok: true, pago: total, itens: entregues };
    }

    // Lista itens da bolsa e itens equipados do lider/aliados, como SellMenu.cs:31-66.
    obterItensVendaveis(precos) {
      const tabela = (precos && typeof precos === 'object') ? precos : null;
      const precoDe = (id, qtd) => {
        const unitario = tabela ? Number(tabela[id]) : 0;
        if (Number.isFinite(unitario) && unitario > 0) {
          return unitario * Math.max(1, Number(qtd) || 1);
        }
        return this.valorVenda(id, qtd);
      };
      const itens = [];
      const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
      for (let i = 0; i < inv.length; i++) {
        const it = inv[i];
        if (!it || !it.id) continue;
        const valor = precoDe(it.id, it.qtd);
        if (valor <= 0) continue;
        itens.push({ origem: 'bolsa', indice: i, id: it.id, qtd: Math.max(1, Number(it.qtd) || 1), preco: valor });
      }
      const donos = [window.player, ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])];
      for (let d = 0; d < donos.length; d++) {
        const dono = donos[d];
        const id = dono && dono.equipadoItem;
        const valor = id ? precoDe(id, 1) : 0;
        if (!id || valor <= 0) continue;
        itens.push({ origem: 'equipado', dono, id, qtd: 1, preco: valor });
      }
      return itens;
    }

    // init.lua:780-819: soma GetSellValue, credita ouro e remove os itens escolhidos.
    vender(indices, precos) {
      const vendaveis = this.obterItensVendaveis(precos);
      const lista = Array.isArray(indices) ? indices.slice() : [];
      if (!lista.length) return { ok: false, motivo: 'vazio', ganho: 0 };
      const escolhidos = [];
      const vistos = new Set();
      let total = 0;
      for (const indice of lista) {
        const i = Number(indice);
        if (!Number.isInteger(i) || i < 0 || i >= vendaveis.length || vistos.has(i)) continue;
        const entrada = vendaveis[i];
        vistos.add(i);
        escolhidos.push(entrada);
        total += precoComIq(entrada.preco, 'vender');
      }
      if (!escolhidos.length) return { ok: false, motivo: 'vazio', ganho: 0 };
      let vendidos = 0;
      // Ordem inversa para nao deslocar os indices da bolsa durante a remocao.
      const bolsa = escolhidos.filter(e => e.origem === 'bolsa').sort((a, b) => b.indice - a.indice);
      for (const entrada of bolsa) {
        let ok = false;
        try {
          if (window.itensChaoManager && typeof window.itensChaoManager.removerDoInventario === 'function') {
            ok = !!window.itensChaoManager.removerDoInventario(entrada.id, entrada.qtd);
          }
        } catch (_) {}
        if (!ok && Array.isArray(window.inventarioJogador)) {
          window.inventarioJogador.splice(entrada.indice, 1);
        }
        vendidos++;
      }
      for (const entrada of escolhidos) {
        if (entrada.origem !== 'equipado' || !entrada.dono) continue;
        entrada.dono.equipadoItem = null;
        vendidos++;
      }
      adicionarOuro(total);
      this.selecao.clear();
      this.mensagem = TEXTO.vendaFeita;
      log(`Kecleon: ${TEXTO.vendaFeita} (+${total} ouro, ${vendidos} item(ns).`);
      if (this.aberto) this.renderizar();
      return { ok: true, ganho: total, itens: vendidos };
    }

    abrir(npc) {
      if (this.aberto) return false;
      this.npc = npc || this.npc || null;
      this.aberto = true;
      this.modo = 'menu';
      this.selecao.clear();
      this.mensagem = this.repetido ? TEXTO.introRetorno : TEXTO.intro;
      this.repetido = true;
      this._construirUi();
      this.renderizar();
      return true;
    }

    fechar() {
      this.aberto = false;
      this.modo = 'menu';
      this.selecao.clear();
      if (this.raiz && this.raiz.parentNode) this.raiz.parentNode.removeChild(this.raiz);
      this.raiz = null;
      return true;
    }

    alternar() { return this.aberto ? (this.fechar(), false) : (this.abrir(), true); }

    _elemento(tag, estilo, texto) {
      const el = document.createElement(tag);
      if (estilo) {
        for (const chave of Object.keys(estilo)) el.style[chave] = estilo[chave];
      }
      if (texto !== undefined && texto !== null) el.textContent = String(texto);
      return el;
    }

    _botao(texto, clique, desabilitado) {
      const b = this._elemento('button', {
        fontFamily: "'Press Start 2P', monospace",
        fontSize: '7px',
        padding: '7px 10px',
        color: desabilitado ? '#7f8c9b' : '#ffffff',
        background: desabilitado ? '#1b2b3d' : '#254a6d',
        border: '1px solid #2fa84f',
        cursor: desabilitado ? 'default' : 'pointer'
      }, texto);
      if (!desabilitado && clique) b.addEventListener('click', clique);
      else b.disabled = true;
      return b;
    }

    _construirUi() {
      if (this.raiz) return;
      const raiz = this._elemento('div', {
        position: 'fixed', left: '0', top: '0', width: '100%', height: '100%',
        background: 'rgba(0, 0, 0, 0.65)', zIndex: '300',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      });
      const painel = this._elemento('div', {
        width: '520px', maxWidth: '94%', maxHeight: '90%', overflowY: 'auto',
        padding: '12px', boxSizing: 'border-box', background: '#0f1a2e',
        border: '2px solid #2fa84f', display: 'flex', flexDirection: 'column', gap: '10px',
        fontFamily: "'Press Start 2P', monospace", fontSize: '7px', color: '#d8ecf3'
      });
      raiz.appendChild(painel);
      this.raiz = raiz;
      this.painel = painel;
      try { document.body.appendChild(raiz); } catch (_) {}
    }

    renderizar() {
      if (!this.aberto || !this.painel) return;
      while (this.painel.firstChild) this.painel.removeChild(this.painel.firstChild);
      const titulo = this._elemento('div', { fontSize: '10px', color: '#ffcc00', textAlign: 'center' }, 'LOJA DO KECLEON');
      const ouro = this._elemento('div', { textAlign: 'center', color: '#ffd700' }, `OURO: ${obterOuro()}`);
      const falante = this._elemento('div', { lineHeight: '1.7', minHeight: '34px' }, this.mensagem || TEXTO.intro);
      this.painel.appendChild(titulo);
      this.painel.appendChild(ouro);
      this.painel.appendChild(falante);

      if (this.modo === 'menu') this._renderizarMenu();
      else if (this.modo === 'comprar') this._renderizarComprar();
      else if (this.modo === 'vender') this._renderizarVender();
      else if (this.modo === 'info') this._renderizarInfo();
    }

    _renderizarMenu() {
      const botoes = this._elemento('div', { display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'center' });
      botoes.appendChild(this._botao('COMPRAR', () => { this.modo = 'comprar'; this.selecao.clear(); this.mensagem = this.estoque.length ? TEXTO.comprar : TEXTO.semEstoque; this.renderizar(); }, !this.estoque.length));
      botoes.appendChild(this._botao('VENDER', () => { this.modo = 'vender'; this.selecao.clear(); this.mensagem = this.obterItensVendaveis().length ? TEXTO.vender : TEXTO.bolsaVazia; this.renderizar(); }, !this.obterItensVendaveis().length));
      botoes.appendChild(this._botao('INFO', () => { this.modo = 'info'; this.renderizar(); }));
      botoes.appendChild(this._botao('SAIR', () => { this.mensagem = TEXTO.adeus; this.renderizar(); this.fechar(); }));
      this.painel.appendChild(botoes);
    }

    _listaItens(itens, aoClique, rotuloVazio) {
      const lista = this._elemento('div', { display: 'flex', flexDirection: 'column', gap: '4px', maxHeight: '260px', overflowY: 'auto' });
      if (!itens.length) {
        lista.appendChild(this._elemento('div', { textAlign: 'center', color: '#7f8c9b' }, rotuloVazio));
      }
      for (let i = 0; i < itens.length; i++) {
        const entrada = itens[i];
        const selecionado = this.selecao.has(i);
        const linha = this._botao(`${selecionado ? '[X]' : '[ ]'} ${nomeItem(entrada.id)}${entrada.qtd > 1 ? ' x' + entrada.qtd : ''}  ${entrada.preco} ouro`, () => {
          if (this.selecao.has(i)) this.selecao.delete(i);
          else this.selecao.add(i);
          this.renderizar();
        });
        linha.style.textAlign = 'left';
        lista.appendChild(linha);
      }
      this.painel.appendChild(lista);
      return lista;
    }

    _rodape(confirmar, confirmarRotulo, desabilitado) {
      const Rodape = this._elemento('div', { display: 'flex', gap: '8px', justifyContent: 'center' });
      Rodape.appendChild(this._botao(confirmarRotulo || 'CONFIRMAR', confirmar, !!desabilitado));
      Rodape.appendChild(this._botao('VOLTAR', () => { this.modo = 'menu'; this.selecao.clear(); this.mensagem = TEXTO.introRetorno; this.renderizar(); }));
      this.painel.appendChild(Rodape);
    }

    _renderizarComprar() {
      this._listaItens(this.estoque, null, TEXTO.semEstoque);
      const selecionados = Array.from(this.selecao);
      let total = 0;
      for (const i of selecionados) total += Number(this.estoque[i]?.preco) || 0;
      const resumo = this._elemento('div', { textAlign: 'center', color: '#ffd700' }, `${TEXTO.comprarVarios}: ${total} ouro`);
      this.painel.appendChild(resumo);
      this._rodape(() => this.comprar(selecionados), 'COMPRAR', !selecionados.length);
    }

    _renderizarVender() {
      this._listaItens(this.obterItensVendaveis(), null, TEXTO.bolsaVazia);
      const selecionados = Array.from(this.selecao);
      const vendaveis = this.obterItensVendaveis();
      let total = 0;
      for (const i of selecionados) total += this.valorVenda(vendaveis[i]?.id, vendaveis[i]?.qtd);
      const resumo = this._elemento('div', { textAlign: 'center', color: '#ffd700' }, `${TEXTO.venderVarios}: ${total} ouro`);
      this.painel.appendChild(resumo);
      this._rodape(() => this.vender(selecionados), 'VENDER', !selecionados.length);
    }

    _renderizarInfo() {
      const caixa = this._elemento('div', { display: 'flex', flexDirection: 'column', gap: '6px', lineHeight: '1.6' });
      for (const linha of TEXTO.info) caixa.appendChild(this._elemento('div', null, linha));
      this.painel.appendChild(caixa);
      this._rodape(() => { this.modo = 'menu'; this.renderizar(); }, 'VOLTAR', false);
    }
  }

  window.KecleonCidade = KecleonCidade;
  window.kecleonCidade = new KecleonCidade();
})();
