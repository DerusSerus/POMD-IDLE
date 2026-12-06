// Sistema de loja (inspiração canônica PMDO/PMDC: ShopStep, shop_security/shopping/thief,
// InitShopPriceEvent, EndShopEvent, ThiefCheck/ShopCheckout/SetShopkeeperHostile).
// Implementação mínima viável para o motor atual (single-map, sem EffectTile engine completo).
(function () {
  'use strict';

  const SHOP_TILE = 'area_shop';
  const SECURITY = 'shop_security';
  const SHOPPING = 'shopping';
  const THIEF = 'thief';

  function precoItem(id) {
    const tabela = (typeof window !== 'undefined' && window.PRECOS_ITENS_PMDO) || null;
    const p = tabela && Object.prototype.hasOwnProperty.call(tabela, id) ? Number(tabela[id]) : 0;
    return Number.isFinite(p) && p > 0 ? Math.floor(p) : 0;
  }

  // haggler: negocia com Kecleon (compra mais barata e venda mais cara).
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

  function nomeItem(id) {
    const db = (window.ITENS_PMDO && window.ITENS_PMDO[id]) || null;
    return window.obterNomeItemPorIdioma ? window.obterNomeItemPorIdioma(id) : (db ? ((db.nomePt && String(db.nomePt).trim()) || db.nomeEn || id) : id);
  }

  function log(msg) {
    try { if (window.hud && typeof window.hud.enviarMensagemLog === 'function') window.hud.enviarMensagemLog(msg); } catch (_) {}
  }

  function obterOuro() { return Math.max(0, Number(window.ouro) || 0); }
  function definirOuro(v) {
    window.ouro = Math.max(0, Math.floor(Number(v) || 0));
    const el = document.getElementById('txt-ouro');
    if (el) el.innerText = String(window.ouro);
  }
  function adicionarOuro(delta) { definirOuro(obterOuro() + Number(delta || 0)); }

  class ShopSystem {
    constructor() {
      this.reset();
    }

    reset() {
      this.ativa = false;
      this.tiles = new Set(); // "x,y"
      this.itens = new Map(); // key "x,y" -> {id, x, y, price, original}
      this.amount = 0; // ShopPriceState.Amount (total original na loja)
      this.cart = 0;   // ShopPriceState.Cart (valor fora do tapete devido ao jogador)
      this.securityId = SECURITY;
      this.shopping = false;
      this.thief = false;
      this.shopkeeperUid = null;
      this.guardsSpawned = 0;
      this.maxGuards = 40;
      this.spawnPeriod = 10;
      this.spawnCounter = 0;
      this.greetingDone = false;
      this.suspectWarned = false;
      try { window.mapStatus?.limpar?.(); } catch (_) {}
    }

    chave(x, y) { return `${x},${y}`; }

    ehTileLoja(x, y) {
      return this.ativa && !this.thief && this.tiles.has(this.chave(x, y));
    }

    ehAreaLoja(x, y) {
      return this.ativa && this.tiles.has(this.chave(x, y));
    }

    obterItemLoja(x, y) {
      if (!this.ativa) return null;
      return this.itens.get(this.chave(x, y)) || null;
    }

    registrarItemLoja(item, x, y, price) {
      if (!item || !this.ativa) return;
      const p = Math.max(0, Math.floor(Number(price) || precoItem(item.id)));
      item.price = p;
      item.shopPrice = p;
      item.shopOriginal = true;
      this.itens.set(this.chave(x, y), { id: item.id, x, y, price: p, original: true });
    }

    limparRegistroItem(x, y) {
      this.itens.delete(this.chave(x, y));
    }

    recalcularAmount() {
      let total = 0;
      for (const info of this.itens.values()) {
        if (!info) continue;
        if (this.tiles.has(this.chave(info.x, info.y))) total += Math.max(0, Number(info.price) || 0);
      }
      this.amount = total;
      if (this.cart > this.amount) this.cart = this.amount;
      return this.amount;
    }

    getCartPrice() {
      // Preco devido: soma itens nao pagos na bolsa (pegar -> pagar ao falar com Kecleon).
      const unpaid = this.totalNaoPago();
      if (unpaid > 0) return unpaid;
      // Compat: itens com preco ainda contabilizados no tapete.
      let onMat = 0;
      for (const info of this.itens.values()) {
        if (!info) continue;
        if (this.tiles.has(this.chave(info.x, info.y))) onMat += Math.max(0, Number(info.price) || 0);
      }
      return Math.max(0, this.amount - onMat);
    }

    getSellPrice() {
      // PMDO: itens sem preço colocados no tapete valem preço de venda.
      let total = 0;
      if (!window.itensChaoManager || !Array.isArray(window.itensChaoManager.itens)) return 0;
      for (const item of window.itensChaoManager.itens) {
        if (!item) continue;
        if (Number(item.price) > 0) continue;
        if (!this.tiles.has(this.chave(item.x, item.y))) continue;
        total += precoComIq(window.economiaPmdo
          ? window.economiaPmdo.precoVenda(item.id, 1)
          : precoItem(item.id), 'vender');
      }
      return Math.max(0, total);
    }

    registrarCarrinhoItem(item, x, y, price) {
      if (!this.ativa || this.thief) return;
      this.cart = Math.max(0, this.getCartPrice());
    }

    temItensNaoPagos() {
      const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
      return inv.some(it => it && it.shopUnpaid && Number(it.shopPrice) > 0);
    }

    totalNaoPago() {
      const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
      return inv.reduce((acc, it) => acc + ((it && it.shopUnpaid) ? precoComIq(it.shopPrice, 'comprar') * Math.max(1, Number(it.qtd)||1) : 0), 0);
    }

    limparNaoPagos() {
      const inv = Array.isArray(window.inventarioJogador) ? window.inventarioJogador : [];
      for (const it of inv) {
        if (it && it.shopUnpaid) { delete it.shopUnpaid; delete it.shopPrice; }
      }
    }

    marcarThief(reason) {
      if (!this.ativa || this.thief) return;
      this.thief = true;
      this.shopping = false;
      this.spawnCounter = 0;
      log(` <b style="color:#ff6666">Ladrão!</b> Você saiu da loja sem pagar${reason ? ` (${reason})` : ''}.`);
      this._hostilizarLojista();
      this._spawnGuardasIniciais();
      // expõe status para IA/plano
      try { window.mapStatus?.aplicar?.(THIEF, 9999); } catch (_) {}
    }

    podeSairComItem(item) {
      if (!this.ativa || this.thief) return true;
      const p = Math.max(0, Number(item?.price || item?.shopPrice) || 0);
      return p <= 0;
    }

    cobrarItemColetado(item, x, y) {
      if (!this.ativa || this.thief) return { ok: true, pago: 0 };
      const p = precoComIq(Math.max(0, Number(item?.price || item?.shopPrice) || 0), 'comprar');
      if (p <= 0) return { ok: true, pago: 0 };
      if (obterOuro() < p) return { ok: false, pago: 0, preco: p };
      adicionarOuro(-p);
      this.limparRegistroItem(x, y);
      this.cart = Math.max(0, this.getCartPrice());
      this.amount = Math.max(0, this.amount - p);
      log(` Comprou <b>${nomeItem(item.id)}</b> por <b style="color:#ffd700">${p}</b> ouro.`);
      return { ok: true, pago: p };
    }

    tentarPagarCarrinho() {
      if (!this.ativa || this.thief) return { ok: true, pago: 0 };
      const price = this.getCartPrice();
      const sell = this.getSellPrice();
      if (price <= 0 && sell <= 0) {
        this.limparNaoPagos();
        this.shopping = false;
        try { window.mapStatus?.limpar?.(); } catch (_) {}
        return { ok: true, pago: 0, vendido: 0 };
      }
      let vendido = 0;
      if (sell > 0) {
        // vende itens no tapete sem preco
        if (window.itensChaoManager && Array.isArray(window.itensChaoManager.itens)) {
          const restantes = [];
          for (const item of window.itensChaoManager.itens) {
            if (!item) continue;
            const noMat = this.tiles.has(this.chave(item.x, item.y));
            if (noMat && !(Number(item.price) > 0)) {
              const ganho = precoComIq(window.economiaPmdo
                ? window.economiaPmdo.precoVenda(item.id, 1)
                : precoItem(item.id), 'vender');
              adicionarOuro(ganho);
              vendido += ganho;
              this.amount += ganho;
              log(` Vendeu <b>${nomeItem(item.id)}</b> por <b style="color:#ffd700">${ganho}</b> ouro.`);
              continue;
            }
            restantes.push(item);
          }
          window.itensChaoManager.itens = restantes;
          window.itensNoChao = restantes;
          window.listaItens = restantes;
        }
      }
      const due = this.getCartPrice();
      if (due > 0) {
        if (obterOuro() < due) {
          log(` Voce nao tem ouro suficiente para pagar <b style="color:#ffd700">${due}</b>.`);
          return { ok: false, devido: due, vendido };
        }
        adicionarOuro(-due);
        this.limparNaoPagos();
        // limpa precos dos itens que sairam do tapete
        for (const [k, info] of Array.from(this.itens.entries())) {
          if (!this.tiles.has(k)) this.itens.delete(k);
        }
        if (window.itensChaoManager && Array.isArray(window.itensChaoManager.itens)) {
          for (const item of window.itensChaoManager.itens) {
            if (Number(item.price) > 0 && !this.tiles.has(this.chave(item.x, item.y))) item.price = 0;
          }
        }
        this.recalcularAmount();
        this.cart = 0;
        log(` Pagou <b style="color:#ffd700">${due}</b> ouro pela compra.`);
      } else {
        this.limparNaoPagos();
        this.cart = 0;
      }
      this.shopping = false;
      try { window.mapStatus?.limpar?.(); } catch (_) {}
      return { ok: true, pago: due, vendido };
    }

    interagirComKecleon(ator) {
      if (!this.ativa || this.thief) return { ok: false, motivo: 'indisponivel' };
      const due = this.getCartPrice();
      const sell = this.getSellPrice();
      if (due <= 0 && sell <= 0) {
        log(` <b style="color:#ffd700">Kecleon:</b> Volte sempre!`);
        return { ok: true, nada: true };
      }
      if (due > 0) log(` <b style="color:#ffd700">Kecleon:</b> Isso sera <b style="color:#ffd700">${due}</b> ouro.`);
      if (sell > 0) log(` <b style="color:#ffd700">Kecleon:</b> Posso comprar os itens no tapete por <b style="color:#ffd700">${sell}</b> ouro.`);
      return this.tentarPagarCarrinho();
    }

    onLiderMove(x, y) {
      if (!this.ativa) return;
      const noMat = this.tiles.has(this.chave(x, y));
      if (this.thief) return;
      if (noMat) {
        if (!this.shopping) {
          this.shopping = true;
          if (!this.greetingDone) {
            this.greetingDone = true;
            log(` <b style="color:#ffd700">Loja Kecleon:</b> Bem-vindo! Leve o que quiser, mas pague antes de sair.`);
          }
          try { window.mapStatus?.aplicar?.(SHOPPING, 9999); } catch (_) {}
        }
      } else {
        const price = this.getCartPrice();
        if (this.shopping && price > 0) {
          // saiu sem pagar com itens do carrinho: roubo
          this.marcarThief('saída sem pagar');
        } else if (this.shopping) {
          this.shopping = false;
          try { window.mapStatus?.limpar?.(); } catch (_) {}
        }
      }
    }

    tickFimRodada() {
      if (!this.ativa || !this.thief) return;
      this.spawnCounter++;
      if (this.spawnCounter < this.spawnPeriod) return;
      this.spawnCounter = 0;
      this._spawnGuarda();
    }

    _hostilizarLojista() {
      const sk = this._obterLojista();
      if (!sk) return;
      sk.ehInimigo = true;
      sk.ehAliado = false;
      sk.team = 'enemy';
      sk.taticaId = 'shopkeeper';
      if (window.AITactic && typeof window.AITactic.obter === 'function') sk.tatica = window.AITactic.obter('shopkeeper');
      if (Array.isArray(window.listaInimigos) && !window.listaInimigos.includes(sk)) {
        if (window.turnos && !Number.isFinite(sk._ordemSpawnTurno)) { if (!Number.isFinite(window.turnos._nextSpawnOrder)) window.turnos._nextSpawnOrder = 1; sk._ordemSpawnTurno = window.turnos._nextSpawnOrder++; }
        window.listaInimigos.push(sk);
      }
      if (Array.isArray(window.listaAliados)) window.listaAliados = window.listaAliados.filter(a => a !== sk);
    }

    _obterLojista() {
      const todos = [...(Array.isArray(window.listaInimigos) ? window.listaInimigos : []), ...(Array.isArray(window.listaAliados) ? window.listaAliados : [])];
      return todos.find(a => a && !a.estaMorrendo && a._shopkeeper)
        || todos.find(a => a && !a.estaMorrendo && a._shopGuard !== true && a.nome === 'Kecleon')
        || null;
    }

    _spawnGuardasIniciais() {
      for (let i = 0; i < 6; i++) this._spawnGuarda();
      this._spawnGuardaNaEscada();
    }

    _spawnGuardaNaEscada() {
      const esc = window.dungeon?.mapaAtual?.escada;
      if (!esc) return;
      this._spawnGuardasNoLocal(esc.x, esc.y);
    }

    _spawnGuarda() {
      if (this.guardsSpawned >= this.maxGuards) return;
      const tiles = this._tilesLivres();
      if (!tiles.length) return;
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      this._spawnGuardasNoLocal(t.x, t.y);
    }

    _tilesLivres() {
      const out = [];
      const mapa = window.dungeon?.mapaAtual;
      if (!mapa) return out;
      const esc = mapa.escada || window.escadaGrid;
      const salaEsc = esc && Array.isArray(mapa.salas) ? mapa.salas.find(s => esc.x >= s.x && esc.x < s.x + s.w && esc.y >= s.y && esc.y < s.y + s.h) : null;
      for (let y = 0; y < mapa.altura; y++) {
        for (let x = 0; x < mapa.largura; x++) {
          if (!window.dungeon.isChao(x, y)) continue;
          if (window.dungeon.obterAtorEm(x, y)) continue;
          if (window.dungeon.ehEscada?.(x, y)) continue;
          if (salaEsc && x >= salaEsc.x && x < salaEsc.x + salaEsc.w && y >= salaEsc.y && y < salaEsc.y + salaEsc.h) continue;
          out.push({ x, y });
        }
      }
      return out;
    }

    async _spawnGuardasNoLocal(x, y) {
      if (this.guardsSpawned >= this.maxGuards) return;
      if (!window.dungeon || !window.dungeon.isChao(x, y)) return;
      if (window.dungeon.obterAtorEm(x, y)) return;
      try {
        const xml = await window.animDataLoader?.carregar('Kecleon');
        if (!xml) return;
        const g = new InimigoSelvagem(x, y, 'Kecleon', () => xml, 'shopkeeper', window.andarAtual || 1);
        g._shopGuard = true;
        g.ehInimigo = true;
        g.ehAliado = false;
        g.team = 'enemy';
        g.taticaId = 'shopkeeper';
        if (window.AITactic && typeof window.AITactic.obter === 'function') g.tatica = window.AITactic.obter('shopkeeper');
        if (Array.isArray(window.listaInimigos) && !window.listaInimigos.includes(g)) {
          if (window.turnos && !Number.isFinite(g._ordemSpawnTurno)) { if (!Number.isFinite(window.turnos._nextSpawnOrder)) window.turnos._nextSpawnOrder = 1; g._ordemSpawnTurno = window.turnos._nextSpawnOrder++; }
          window.listaInimigos.push(g);
        }
        this.guardsSpawned++;
      } catch (_) {}
    }

    gerarLojaNoAndar(andar, mapa) {
      this.reset();
      const andarNum = Math.max(1, Number(andar) || 1);
      const zona = window.zoneLoader?.zonaDoAndar?.(andarNum) || null;
      const zfp = window.zoneFloorPlan;
      let stepCanonico = null;
      let chance = andarNum >= 1 ? 0.22 : 0;

      // Orientado por ShopStep do zoneFloorPlan (B2/B5): quando o plano esta carregado
      // e a zona existe nele, so gera loja se o andar declarar ShopStep.
      if (zona && zfp && zfp.dados && typeof zfp.obterPassosEspeciais === 'function') {
        const esp = zfp.obterPassosEspeciais(zona.id, andarNum, 0);
        const shops = Array.isArray(esp && esp.shops) ? esp.shops : [];
        if (shops.length === 0) return false;
        stepCanonico = shops[Math.floor(Math.random() * shops.length)];
        if (Number.isFinite(Number(stepCanonico.chance))) {
          chance = Math.max(0, Math.min(1, Number(stepCanonico.chance) / 100));
        } else if (Number.isFinite(Number(stepCanonico.quotaMax))) {
          const r = stepCanonico.range;
          const span = r ? Math.max(1, (Number(r.max) - Number(r.min)) + 1) : 10;
          chance = Math.max(0.12, Math.min(0.45, Number(stepCanonico.quotaMax) / span));
        }
      }

      if (Math.random() > chance) return false;
      if (!mapa || !Array.isArray(mapa.salas) || !mapa.salas.length) return false;
      const esc = mapa.escada || window.dungeon?.mapaAtual?.escada || window.escadaGrid || null;
      const spawnLider = mapa.spawnLider || (window.player ? { x: window.player.gridX, y: window.player.gridY } : null);
      const salaTemPonto = (s, p) => !!(p && s && p.x >= s.x && p.x < s.x + s.w && p.y >= s.y && p.y < s.y + s.h);
      const salas = mapa.salas.filter(s => s && s.w >= 5 && s.h >= 5 && !s.ehMonsterHouse && !s.ehVault && !s.ehBoss && !salaTemPonto(s, esc) && !salaTemPonto(s, spawnLider));
      if (!salas.length) return false;
      const sala = salas[Math.floor(Math.random() * salas.length)];
      sala.ehShop = true;
      const pad = 1;
      const x0 = sala.x + pad, y0 = sala.y + pad;
      const x1 = sala.x + sala.w - pad, y1 = sala.y + sala.h - pad;
      if (x1 - x0 < 3 || y1 - y0 < 3) return false;
      this.ativa = true;
      this._stepCanonico = stepCanonico;
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) this.tiles.add(this.chave(x, y));
      // itens de loja (canônico ShopStep.Items se disponível)
      const poolCanonico = (stepCanonico && Array.isArray(stepCanonico.items))
        ? stepCanonico.items.map(it => it && it.value).filter(id => id && precoItem(id) > 0 && window.ITENS_PMDO?.[id] && window.ITENS_PMDO[id].sprite)
        : [];
      const pool = poolCanonico.length ? poolCanonico : this._poolItensLoja();
      const spots = [];
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) spots.push({ x, y });
      this._embaralhar(spots);
      const qtd = Math.min(spots.length - 1, 4 + Math.floor(Math.random() * 4));
      for (let i = 0; i < qtd; i++) {
        const pos = spots[i];
        const id = pool[Math.floor(Math.random() * pool.length)];
        const item = { id, sprite: (window.ITENS_PMDO?.[id]?.sprite) || '', x: pos.x, y: pos.y, gridX: pos.x, gridY: pos.y };
        const price = precoItem(id);
        if (price <= 0) continue;
        this.registrarItemLoja(item, pos.x, pos.y, price);
        window.itensChaoManager?.itens?.push(item);
      }
      this.recalcularAmount();
      // lojista canonico (Kecleon / Shuckle conforme ShopStep.StartMob)
      const centro = spots[qtd] || { x: Math.floor((x0 + x1) / 2), y: Math.floor((y0 + y1) / 2) };
      const especieLojista = (stepCanonico && stepCanonico.startMob && stepCanonico.startMob.species)
        ? String(stepCanonico.startMob.species) : 'kecleon';
      this._spawnLojista(centro.x, centro.y, especieLojista);
      log(` <b style="color:#ffd700">Uma loja ${especieLojista.charAt(0).toUpperCase() + especieLojista.slice(1)}</b> apareceu neste andar!`);
      return true;
    }

    _poolItensLoja() {
      const comuns = ['berry_oran','berry_sitrus','berry_leppa','food_apple','food_apple_big','seed_reviver','seed_blast','seed_sleep','orb_escape','wand_pounce','wand_slow','herb_mental'];
      return comuns.filter(id => precoItem(id) > 0 && window.ITENS_PMDO?.[id]);
    }

    async _spawnLojista(x, y, especiePref = 'kecleon') {
      try {
        const pref = String(especiePref || 'kecleon');
        const prefCap = pref.charAt(0).toUpperCase() + pref.slice(1);
        const candidatos = [prefCap, 'Kecleon', 'Ditto', 'Pikachu', 'Bulbasaur', 'Charmander', 'Squirtle', 'Cyndaquil']
          .filter((v, i, a) => v && a.indexOf(v) === i);
        let xml = null, especie = prefCap;
        for (const c of candidatos) {
          try {
            const cfg = await window.animDataLoader?.carregar(c);
            if (cfg) { xml = cfg; especie = c; break; }
          } catch (_) {}
        }
        if (!xml) return;
        const sk = new InimigoSelvagem(x, y, especie, () => xml, 'shopkeeper', window.andarAtual || 1);
        sk.nome = especie;
        sk._shopkeeper = true;
        sk.ehInimigo = false;
        sk.ehAliado = false;
        sk.team = 'shop';
        sk.taticaId = 'shopkeeper';
        if (window.AITactic && typeof window.AITactic.obter === 'function') sk.tatica = window.AITactic.obter('shopkeeper');
        if (window.turnos && !Number.isFinite(sk._ordemSpawnTurno)) { if (!Number.isFinite(window.turnos._nextSpawnOrder)) window.turnos._nextSpawnOrder = 1; sk._ordemSpawnTurno = window.turnos._nextSpawnOrder++; }
        window.listaInimigos.push(sk);
        this.shopkeeperUid = sk.uid || null;
      } catch (_) {}
    }

    _embaralhar(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
  }

  window.ShopSystem = ShopSystem;
  window.shopSystem = new ShopSystem();
})();