// Gerenciador de aliados do lobby. Botao de teste temporario sobre a mesa.
// Le DTOs reais do checkpoint e desenha tudo em um canvas overlay de 640x480.
(function () {
  'use strict';

  const COR = {
    fundo: '#0a1220',
    painel: '#10203a',
    borda: '#187b18',
    selecao: 'rgba(0, 255, 255, 0.14)',
    verde: '#21a521',
    verdeClaro: '#5ace5a',
    verdeTexto: '#e7ffe9',
    cinza: '#9fc8d8',
    dourado: '#ffe6a8',
    azul: '#8484ff',
    vermelho: '#ff9a9a'
  };

  const ORDEM_STATS = ['HP', 'ATAQUE', 'DEFESA', 'AT.ESP', 'DEF.ESP', 'VELOCIDADE'];
  const ORDEM_BOOSTS = [
    ['hp', 'HP'], ['atk', 'ATAQUE'], ['def', 'DEFESA'],
    ['spAtk', 'AT.ESP'], ['spDef', 'DEF.ESP'], ['spd', 'VELOCIDADE']
  ];

  const TIPOS_PT = {
    normal: 'NORMAL', grass: 'GRAMA', fire: 'FOGO', water: 'AGUA', electric: 'ELETRICO',
    poison: 'VENENO', rock: 'PEDRA', steel: 'ACO', psychic: 'PSIQUICO', dark: 'NOTURNO',
    ground: 'TERRA', dragon: 'DRAGAO', bug: 'INSETO', ghost: 'FANTASMA', flying: 'VOADOR',
    fighting: 'LUTA', ice: 'GELO', fairy: 'FAERIE'
  };

  const COR_TIPO = {
    NORMAL: '#a8a878', GRAMA: '#78c850', FOGO: '#f08030', AGUA: '#6890f0', ELETRICO: '#f8d030',
    VENENO: '#a040a0', PEDRA: '#b8a038', ACO: '#b8b8d0', PSIQUICO: '#f85888', NOTURNO: '#705898',
    TERRA: '#e0c068', DRAGAO: '#7038f8', INSETO: '#a8b820', FANTASMA: '#705848', VOADOR: '#a890f0',
    LUTA: '#c03028', GELO: '#98d8d8', FAERIE: '#ee99ac'
  };

  // Moldura canonica dos menus PMDO (MenuBase.Draw): MenuBG + MenuBorder em 9-patch.
  const IMG = { fundo: null, borda: null, carregando: false };
  const OBSERVADORES = new Set();

  function notificarMoldura() {
    for (const g of OBSERVADORES) {
      if (g && g.aberto && typeof g.desenhar === 'function') g.desenhar();
    }
  }

  function carregarMoldura(gerenciador) {
    OBSERVADORES.add(gerenciador);
    if (IMG.carregando) return;
    IMG.carregando = true;
    const carregar = (chave, caminho) => {
      const img = new Image();
      img.onload = () => { IMG[chave] = img; notificarMoldura(); };
      img.src = caminho;
    };
    carregar('fundo', 'assets/ui/pmdo/MenuBG.png');
    carregar('borda', 'assets/ui/pmdo/MenuBorder.png');
  }

  // 9-patch fiel ao prototipo aprovado: cantos e arestas de 8 px, bloco 24x24.
  function novePatch(ctx, img, x, y, w, h, ox, oy) {
    if (!img || !img.complete || img.naturalWidth === 0 || w < 16 || h < 16) return false;
    const t = 8;
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, ox, oy, t, t, x, y, t, t);
    ctx.drawImage(img, ox + 16, oy, t, t, x + w - t, y, t, t);
    ctx.drawImage(img, ox, oy + 16, t, t, x, y + h - t, t, t);
    ctx.drawImage(img, ox + 16, oy + 16, t, t, x + w - t, y + h - t, t, t);
    ctx.drawImage(img, ox + 8, oy, t, t, x + t, y, w - 2 * t, t);
    ctx.drawImage(img, ox + 8, oy + 16, t, t, x + t, y + h - t, w - 2 * t, t);
    ctx.drawImage(img, ox, oy + 8, t, t, x, y + t, t, h - 2 * t);
    ctx.drawImage(img, ox + 16, oy + 8, t, t, x + w - t, y + t, t, h - 2 * t);
    ctx.drawImage(img, ox + 8, oy + 8, t, t, x + t, y + t, w - 2 * t, h - 2 * t);
    return true;
  }

  function varianteBorda() {
    const menu = window.menuBolsa;
    const estilo = Math.max(0, Math.min(4, Math.trunc(Number(menu && menu.bordaEstilo) || 0)));
    const flash = Math.max(0, Math.min(2, Math.trunc(Number(menu && menu.bordaFlash) || 0)));
    return { x: estilo * 24, y: flash * 24 };
  }

  function dexPorNome(nome) {
    const carregador = window.animDataLoader;
    if (!carregador || typeof carregador.obterCaminho !== 'function') return null;
    let caminho = '';
    try { caminho = String(carregador.obterCaminho(nome) || ''); }
    catch (_) { return null; }
    const encontrado = caminho.match(/\/(\d{4,})$/);
    if (!encontrado || encontrado[1] === '0000') return null;
    return encontrado[1];
  }

  function clonar(valor) {
    if (!valor || typeof valor !== 'object') return valor;
    try { return JSON.parse(JSON.stringify(valor)); }
    catch (_) { return Array.isArray(valor) ? valor.slice() : Object.assign({}, valor); }
  }

  function texto(ctx, valor, x, y, tamanho, cor, alinhamento) {
    ctx.save();
    ctx.font = (tamanho || 6) + "px 'Press Start 2P', monospace";
    ctx.textAlign = alinhamento || 'left';
    ctx.textBaseline = 'top';
    ctx.fillStyle = cor || COR.verdeTexto;
    ctx.fillText(String(valor), x, y);
    ctx.restore();
  }

  function larguraTexto(ctx, valor, tamanho) {
    ctx.save();
    ctx.font = (tamanho || 6) + "px 'Press Start 2P', monospace";
    const largura = ctx.measureText(String(valor)).width;
    ctx.restore();
    return largura;
  }

  function truncar(ctx, valor, tamanho, larguraMax) {
    const completo = String(valor || '');
    ctx.save();
    ctx.font = (tamanho || 6) + "px 'Press Start 2P', monospace";
    if (ctx.measureText(completo).width <= larguraMax) {
      ctx.restore();
      return completo;
    }
    let curto = completo;
    while (curto.length > 1 && ctx.measureText(curto + '...').width > larguraMax) {
      curto = curto.slice(0, -1);
    }
    ctx.restore();
    return curto + '...';
  }

  function painel(ctx, x, y, w, h, selecionado) {
    ctx.save();
    ctx.globalAlpha = 0.78;
    if (!novePatch(ctx, IMG.fundo, x, y, w, h, 0, 0)) {
      ctx.fillStyle = COR.painel;
      ctx.fillRect(x, y, w, h);
    }
    ctx.globalAlpha = 1;
    if (selecionado) {
      ctx.fillStyle = COR.selecao;
      ctx.fillRect(x + 8, y + 8, w - 16, h - 16);
    }
    const variante = varianteBorda();
    if (!novePatch(ctx, IMG.borda, x, y, w, h, variante.x, variante.y)) {
      ctx.strokeStyle = COR.borda;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
    }
    ctx.restore();
  }

  function botao(ctx, x, y, w, h, rotulo, ativo, tamanho) {
    ctx.save();
    if (!ativo) ctx.globalAlpha = 0.45;
    painel(ctx, x, y, w, h, !!ativo);
    const t = tamanho || 6;
    texto(ctx, rotulo, x + w / 2, y + Math.max(4, Math.floor((h - 5) / 2)), t,
      ativo ? COR.dourado : COR.verdeTexto, 'center');
    ctx.restore();
  }

  function chip(ctx, x, y, tipo, tamanho) {
    const t = tamanho || 5;
    const nome = TIPOS_PT[String(tipo || '').toLowerCase()] || String(tipo || 'NORMAL').toUpperCase();
    const w = 10 + nome.length * (t + 1);
    ctx.fillStyle = COR_TIPO[nome] || '#666666';
    ctx.fillRect(x, y, w, t + 9);
    texto(ctx, nome, x + 5, y + 4, t, '#101820');
    return w;
  }

  function quebrar(ctx, valor, largura, tamanho) {
    const palavras = String(valor || '').split(/\s+/).filter(Boolean);
    if (!palavras.length) return [''];
    const linhas = [];
    let linha = '';
    ctx.save();
    ctx.font = (tamanho || 6) + "px 'Press Start 2P', monospace";
    for (const palavra of palavras) {
      const tentativa = linha ? linha + ' ' + palavra : palavra;
      if (linha && ctx.measureText(tentativa).width > largura) {
        linhas.push(linha);
        linha = palavra;
      } else {
        linha = tentativa;
      }
    }
    ctx.restore();
    if (linha) linhas.push(linha);
    return linhas;
  }

  function estrela(ctx, cx, cy, preenchida, raio) {
    const r = raio || 6;
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const angulo = -Math.PI / 2 + i * Math.PI / 5;
      const raioPonto = i % 2 === 0 ? r : r / 2;
      const x = cx + Math.cos(angulo) * raioPonto;
      const y = cy + Math.sin(angulo) * raioPonto;
      if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    ctx.closePath();
    if (preenchida) { ctx.fillStyle = COR.dourado; ctx.fill(); }
    ctx.strokeStyle = preenchida ? COR.dourado : COR.cinza;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();
  }

  function estagioTexto(valor) {
    const v = Number(valor) || 0;
    return (v > 0 ? '+' : '') + v;
  }

  function multiplicadorEstagio(valor) {
    const s = Number(valor) || 0;
    return s >= 0 ? (2 + s) / 2 : 2 / (2 - s);
  }

  function numeroCurto(valor) {
    return String(Number(Number(valor).toFixed(2)));
  }

  function chaveLearnset(nome) {
    return String(nome || '')
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .toLowerCase().replace(/[^a-z0-9]/g, '');
  }

  function fichaSkill(id) {
    const tabela = window.SKILLS_AUTO || {};
    const ficha = tabela[id] || tabela[String(id)];
    return ficha || null;
  }

  function nomeSkill(id, entrada) {
    const ficha = fichaSkill(id);
    if (ficha && (ficha.nomePt || ficha.nome)) return ficha.nomePt || ficha.nome;
    return (entrada && entrada.skill) ? String(entrada.skill) : 'GOLPE ' + id;
  }

  function elementoSkill(id, entrada) {
    const ficha = fichaSkill(id);
    const bruto = (ficha && ficha.element) || (entrada && entrada.element) || 'normal';
    return TIPOS_PT[String(bruto).toLowerCase()] || 'NORMAL';
  }

  class GerenciadorAliados {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas ? canvas.getContext('2d') : null;
      this.aberto = false;
      this.regioes = [];
      this.entradas = [];
      this.aba = 'INFOR';
      this.sel = 0;
      this.paginaAliados = 0;
      this.verBoosts = false;
      this.paginaLearnset = 0;
      this.dialogo = null;
      this.aviso = '';
      this.retratos = new Map();
      if (this.ctx) this.ctx.imageSmoothingEnabled = false;
      carregarMoldura(this);
      if (canvas) {
        canvas.style.display = 'none';
        canvas.addEventListener('pointerdown', evento => this.tratarClique(evento));
      }
    }

    // Retrato canonico: SpriteCollab/portrait/<dex>/Normal.png, o mesmo caminho
    // usado pelo seletor de mapas e pelo prototipo aprovado. O dex vem do
    // AnimDataLoader, que resolve o nome do Pokemon para a pasta SpriteCollab.
    _retrato(nome) {
      const dex = dexPorNome(nome);
      if (!dex) return null;
      if (!this.retratos.has(dex)) {
        const img = new Image();
        const registro = { img, estado: 'carregando' };
        img.onload = () => {
          registro.estado = 'ok';
          if (this.aberto) this.desenhar();
        };
        img.onerror = () => { registro.estado = 'erro'; };
        img.src = 'SpriteCollab/portrait/' + dex + '/Normal.png';
        this.retratos.set(dex, registro);
      }
      const registro = this.retratos.get(dex);
      return registro && registro.estado === 'ok' ? registro.img : null;
    }

    _desenharRetrato(ctx, a, x, y, tam) {
      const img = this._retrato(a.nome);
      ctx.fillStyle = '#0f1a2e';
      ctx.fillRect(x, y, tam, tam);
      if (img && img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, x, y, tam, tam);
      } else {
        texto(ctx, a.nome.slice(0, 1), x + tam / 2, y + Math.max(0, Math.floor((tam - 8) / 2)),
          8, COR.verdeClaro, 'center');
      }
      ctx.strokeStyle = COR.borda;
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, tam - 1, tam - 1);
    }

    _dtoDe(entidade) {
      if (!entidade) return null;
      if (typeof entidade.toSaveDTO === 'function') {
        try { return clonar(entidade.toSaveDTO()); }
        catch (_) { return clonar(entidade); }
      }
      return clonar(entidade);
    }

    _carregarDtos() {
      const save = window.saveSystem && typeof window.saveSystem.carregar === 'function'
        ? window.saveSystem.carregar() : null;
      if (save && save.data) {
        return {
          lider: save.data.player || null,
          time: Array.isArray(save.data.aliados) ? save.data.aliados : [],
          base: Array.isArray(save.data.baseAliados) ? save.data.baseAliados : []
        };
      }
      const liderFallback = window.player
        || (window.lobbyCena && Array.isArray(window.lobbyCena.atores) ? window.lobbyCena.atores[0] : null);
      return {
        lider: this._dtoDe(liderFallback),
        time: (window.listaAliados || []).map(a => this._dtoDe(a)).filter(Boolean),
        base: (window.baseAliados || []).map(a => this._dtoDe(a)).filter(Boolean)
      };
    }

    _normalizar(dto, indice, origem) {
      const nome = String(dto && dto.nome || '');
      const nivel = Math.max(1, Math.trunc(Number(dto && dto.nivel) || 1));
      let stats = null;
      try {
        if (window.speciesData && typeof window.speciesData.statsDeEspecie === 'function') {
          stats = window.speciesData.statsDeEspecie(nome, nivel);
        }
      } catch (_) { stats = null; }
      const numeros = stats
        ? [stats.hp, stats.atk, stats.def, stats.matk, stats.mdef, stats.spe]
        : [Number(dto && dto.vidaMaximaBase) || 20, Number(dto && dto.atkFisicoUsuario) || 10,
           Number(dto && dto.defFisicaAlvo) || 10, Number(dto && dto.atkMagicoUsuario) || 10,
           Number(dto && dto.defMagicaAlvo) || 10, Number(dto && dto.velocidade) || 10];
      const tipos = (dto && Array.isArray(dto.tiposElementais) ? dto.tiposElementais : ['normal'])
        .map(t => TIPOS_PT[String(t).toLowerCase()] || String(t).toUpperCase());
      let hab = dto && dto.intrinsic;
      let descHab = (dto && dto.descHab) || '';
      if (hab && window.abilities) {
        if (!descHab && typeof window.abilities.description === 'function') {
          try { descHab = window.abilities.description(hab) || ''; } catch (_) { /* mantem vazio */ }
        }
        if (typeof window.abilities.label === 'function') {
          try { hab = window.abilities.label(hab); } catch (_) { /* mantem o id */ }
        }
      }
      const boosts = { hp: 0 };
      const alvoEstagios = { statStages: (dto && dto.statStages) || {} };
      const motor = window.statStageEngine;
      for (let i = 1; i < ORDEM_BOOSTS.length; i++) {
        const chave = ORDEM_BOOSTS[i][0];
        boosts[chave] = motor && typeof motor.obterEstagio === 'function'
          ? motor.obterEstagio(alvoEstagios, chave) : 0;
      }
      const original = clonar(dto || {});
      return Object.assign({}, dto || {}, {
        _original: original,
        nome,
        nivel,
        indice,
        origem,
        lider: origem === 'lider',
        parceiro: indice === 0 && origem === 'time',
        time: origem === 'time',
        stats: numeros.map(n => Math.trunc(Number(n) || 0)),
        tipos,
        aprendidas: dto && Array.isArray(dto.learnedSkillIds) ? dto.learnedSkillIds.slice() : [],
        equipadas: dto && Array.isArray(dto.equipadas) ? dto.equipadas.slice() : [null, null, null, null],
        boosts,
        favorito: !!(dto && dto.favorito),
        hab: hab ? String(hab) : 'NENHUMA',
        descHab,
        evolucao: dto && Array.isArray(dto.evolucao) ? dto.evolucao : [],
        expAtual: Number(dto && dto.expAtual) || 0,
        expProximoNivel: Number(dto && dto.expProximoNivel) || 1
      });
    }

    abrir() {
      if (!this.canvas) return;
      const dtos = this._carregarDtos();
      const lista = [];
      if (dtos.lider) lista.push(this._normalizar(dtos.lider, 0, 'lider'));
      dtos.time.forEach((dto, i) => lista.push(this._normalizar(dto, i, 'time')));
      dtos.base.forEach((dto, i) => lista.push(this._normalizar(dto, i, 'base')));
      this.entradas = lista;
      this.sel = Math.min(this.sel, Math.max(0, lista.length - 1));
      this.paginaAliados = 0;
      this.aba = 'INFOR';
      this.verBoosts = false;
      this.paginaLearnset = 0;
      this.dialogo = null;
      this.aviso = '';
      this.aberto = true;
      this.canvas.style.display = 'block';
      this.desenhar();
    }

    fechar() {
      if (!this.canvas) return;
      this.aberto = false;
      this.canvas.style.display = 'none';
    }

    _ponto(evento) {
      const rect = this.canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      return {
        x: (Number(evento.clientX) - rect.left) * (this.canvas.width / rect.width),
        y: (Number(evento.clientY) - rect.top) * (this.canvas.height / rect.height)
      };
    }

    _regiao(x, y, w, h, acao) {
      this.regioes.push({ x, y, w, h, acao });
    }

    _etiqueta(a) {
      return a.lider ? 'LIDER' : a.parceiro ? 'PARCEIRO' : (a.time ? 'TIME' : 'BASE');
    }

    _estrelaNome(ctx, e, a, indice, x, y, tamanho, raio, rotulo) {
      const sx = x + larguraTexto(ctx, rotulo || a.nome.toUpperCase(), tamanho) + 7;
      const sy = y + Math.ceil(tamanho / 2);
      estrela(ctx, sx, sy, !!a.favorito, raio);
      const r = raio || 6;
      this._regiao(sx - r - 2, sy - r - 2, 2 * r + 4, 2 * r + 4, () => this._alternarFavorito(indice));
      return sx;
    }

    _persistir() {
      for (const e of this.entradas) {
        if (e._original) e._original.favorito = !!e.favorito;
      }
      const lider = this.entradas.find(e => e.lider);
      const time = this.entradas.filter(e => e.time).map(e => e._original);
      const base = this.entradas.filter(e => !e.lider && !e.time).map(e => e._original);
      if (!window.saveSystem || typeof window.saveSystem.salvarOrganizacao !== 'function') return false;
      return !!window.saveSystem.salvarOrganizacao(lider ? lider._original : null, time, base);
    }

    _alternarFavorito(indice) {
      const a = this.entradas[indice];
      if (!a) return;
      a.favorito = !a.favorito;
      this._persistir();
      this.aviso = a.favorito ? (a.nome + ' foi favoritado.') : (a.nome + ' nao e mais favorito.');
    }

    _desenharCartoes(ctx) {
      const porPagina = 8;
      const totalPaginas = Math.max(1, Math.ceil(this.entradas.length / porPagina));
      this.paginaAliados = Math.min(Math.max(this.paginaAliados || 0, 0), totalPaginas - 1);
      const inicio = this.paginaAliados * porPagina;
      const fim = Math.min(this.entradas.length, inicio + porPagina);
      for (let i = inicio; i < fim; i++) {
        const a = this.entradas[i];
        const slot = i - inicio;
        const x = 22 + (slot % 2) * 184;
        const y = 54 + Math.floor(slot / 2) * 76;
        painel(ctx, x, y, 176, 68, i === this.sel);
        this._regiao(x, y, 176, 68, () => { this.sel = i; });
        this._desenharRetrato(ctx, a, x + 6, y + 10, 46);
        const rotulo = truncar(ctx, a.nome.toUpperCase(), 7, 98);
        texto(ctx, rotulo, x + 58, y + 10, 7, i === this.sel ? COR.dourado : COR.verdeTexto);
        this._estrelaNome(ctx, this, a, i, x + 58, y + 10, 7, 5, rotulo);
        texto(ctx, 'NIV ' + a.nivel, x + 58, y + 24, 6, COR.cinza);
        let cx = x + 58;
        for (const t of a.tipos) cx += chip(ctx, cx, y + 38, t, 5) + 3;
        texto(ctx, this._etiqueta(a), x + 168, y + 55, 6, a.time || a.lider ? COR.verdeClaro : COR.azul, 'right');
      }
      if (totalPaginas > 1) {
        const podeAnterior = this.paginaAliados > 0;
        const podeProxima = this.paginaAliados < totalPaginas - 1;
        botao(ctx, 22, 384, 88, 22, 'ANTERIOR', podeAnterior, 6);
        texto(ctx, 'PAG ' + (this.paginaAliados + 1) + '/' + totalPaginas, 203, 391, 6, COR.cinza, 'center');
        botao(ctx, 296, 384, 88, 22, 'PROXIMA', podeProxima, 6);
        if (podeAnterior) this._regiao(22, 384, 88, 22, () => { this.paginaAliados--; });
        if (podeProxima) this._regiao(296, 384, 88, 22, () => { this.paginaAliados++; });
      }
    }

    _desenharAbas(ctx) {
      const abas = [
        { nome: 'INFOR', x: 410, w: 60 },
        { nome: 'GOLPES', x: 473, w: 64 },
        { nome: 'ATRIBUTOS', x: 540, w: 80 }
      ];
      for (const aba of abas) {
        botao(ctx, aba.x, 52, aba.w, 24, aba.nome, this.aba === aba.nome, 6);
        this._regiao(aba.x, 52, aba.w, 24, () => { this.aba = aba.nome; });
      }
    }

    _desenharInfor(ctx, a) {
      texto(ctx, 'HABILIDADE', 412, 144, 7, COR.dourado);
      texto(ctx, truncar(ctx, a.hab, 7, 206), 412, 158, 7, COR.verdeClaro);
      const desc = quebrar(ctx, a.descHab || 'SEM DESCRICAO DISPONIVEL.', 204, 6);
      for (let i = 0; i < Math.min(4, desc.length); i++) texto(ctx, desc[i], 412, 174 + i * 11, 6, COR.verdeTexto);
      texto(ctx, 'TIPO', 412, 230, 7, COR.dourado);
      let cx = 412;
      for (const t of a.tipos) cx += chip(ctx, cx, 244, t, 6) + 5;
      texto(ctx, 'EVOLUCAO', 412, 270, 7, COR.dourado);
      const evol = (a.evolucao || []).map(e => e.nome || String(e)).join(' > ') || 'SEM DADOS DE EVOLUCAO';
      const linhas = quebrar(ctx, evol, 204, 6);
      for (let i = 0; i < Math.min(3, linhas.length); i++) texto(ctx, linhas[i], 412, 284 + i * 11, 6, COR.verdeTexto);
    }

    _linhasGolpes(ctx, ids, x, y, intervalo, limite, xFimPP) {
      const total = Math.min(limite, ids.length);
      for (let i = 0; i < total; i++) {
        const id = ids[i];
        if (id === null || id === undefined) continue;
        const cy = y + i * intervalo;
        const ficha = fichaSkill(id);
        ctx.fillStyle = COR_TIPO[(ficha && TIPOS_PT[String(ficha.element || '').toLowerCase()]) || 'NORMAL'] || '#666666';
        ctx.fillRect(x, cy + 1, 5, 5);
        texto(ctx, truncar(ctx, nomeSkill(id), 6, 144), x + 9, cy, 6, COR.verdeTexto);
        const carga = ficha && Number(ficha.charges) > 0 ? String(ficha.charges) : '--';
        texto(ctx, carga + '/' + carga, xFimPP || 618, cy, 6, COR.dourado, 'right');
      }
    }

    _desenharGolpes(ctx, a) {
      texto(ctx, 'EQUIPADOS', 412, 144, 7, COR.dourado);
      this._linhasGolpes(ctx, a.equipadas, 412, 158, 15, 4, 618);
      texto(ctx, 'APRENDIDAS', 412, 224, 7, COR.dourado);
      for (let i = 0; i < Math.min(6, a.aprendidas.length); i++) {
        const id = a.aprendidas[i];
        const cy = 238 + i * 15;
        const ficha = fichaSkill(id);
        ctx.fillStyle = COR_TIPO[(ficha && TIPOS_PT[String(ficha.element || '').toLowerCase()]) || 'NORMAL'] || '#666666';
        ctx.fillRect(412, cy + 1, 5, 5);
        texto(ctx, truncar(ctx, nomeSkill(id), 6, 194), 421, cy, 6, COR.verdeTexto);
      }
      botao(ctx, 412, 334, 206, 22, 'LEARNSET', true, 6);
      this._regiao(412, 334, 206, 22, () => {
        this.paginaLearnset = 0;
        this.dialogo = { tipo: 'learnset' };
      });
    }

    _desenharAtributos(ctx, a) {
      const metade = 101;
      botao(ctx, 412, 144, metade - 2, 20, 'ATRIBUTOS', !this.verBoosts, 6);
      botao(ctx, 412 + metade + 2, 144, metade - 2, 20, 'BOOSTS', this.verBoosts, 6);
      this._regiao(412, 144, metade - 2, 20, () => { this.verBoosts = false; });
      this._regiao(412 + metade + 2, 144, metade - 2, 20, () => { this.verBoosts = true; });
      for (let i = 0; i < ORDEM_STATS.length; i++) {
        const cy = 176 + i * 18;
        texto(ctx, ORDEM_STATS[i], 412, cy, 6, COR.cinza);
        if (this.verBoosts) {
          const chave = ORDEM_BOOSTS[i][0];
          const valor = Number((a.boosts || {})[chave]) || 0;
          const cor = valor > 0 ? COR.verdeClaro : (valor < 0 ? COR.vermelho : COR.cinza);
          texto(ctx, estagioTexto(valor), 566, cy, 6, cor, 'right');
          texto(ctx, 'x' + numeroCurto(multiplicadorEstagio(valor)), 616, cy, 6, COR.dourado, 'right');
        } else {
          texto(ctx, String(a.stats[i]), 616, cy, 6, COR.verdeTexto, 'right');
        }
      }
      texto(ctx, 'EXP: ' + a.expAtual + '/' + a.expProximoNivel, 412, 294, 7, COR.cinza);
    }

    _desenharModalLearnset(ctx, a) {
      painel(ctx, 116, 98, 408, 286, false);
      texto(ctx, truncar(ctx, 'LEARNSET - ' + a.nome.toUpperCase() + ' NIV ' + a.nivel, 8, 380), 320, 112, 8, COR.dourado, 'center');
      const entradas = window.SKILLS_LEARNSET && window.SKILLS_LEARNSET[chaveLearnset(a.nome)] || [];
      const total = Math.max(1, Math.ceil(entradas.length / 9));
      this.paginaLearnset = Math.min(Math.max(this.paginaLearnset || 0, 0), total - 1);
      texto(ctx, 'PAGINA ' + (this.paginaLearnset + 1) + '/' + total, 320, 132, 6, COR.cinza, 'center');
      if (!entradas.length) {
        texto(ctx, 'LEARNSET INDISPONIVEL PARA ESTA ESPECIE.', 320, 224, 6, COR.cinza, 'center');
      } else {
        const inicio = this.paginaLearnset * 9;
        const pagina = entradas.slice(inicio, inicio + 9);
        for (let i = 0; i < pagina.length; i++) {
          const entrada = pagina[i];
          const cy = 154 + i * 20;
          const aprendido = Number(entrada.level) <= a.nivel;
          ctx.fillStyle = COR_TIPO[elementoSkill(entrada.id, entrada)] || '#666666';
          ctx.fillRect(136, cy + 1, 5, 5);
          texto(ctx, 'NIV ' + String(entrada.level).padStart(2, '0'), 146, cy, 7, aprendido ? COR.verdeTexto : COR.cinza);
          texto(ctx, truncar(ctx, nomeSkill(entrada.id, entrada), 7, 196), 206, cy, 7, aprendido ? COR.verdeClaro : COR.cinza);
          texto(ctx, aprendido ? 'APRENDIDO' : 'FUTURO', 494, cy, 6, aprendido ? COR.verde : COR.cinza, 'right');
        }
      }
      const podeAnterior = this.paginaLearnset > 0;
      const podeProxima = this.paginaLearnset < total - 1;
      botao(ctx, 136, 344, 100, 26, 'ANTERIOR', podeAnterior, 6);
      botao(ctx, 404, 344, 100, 26, 'PROXIMA', podeProxima, 6);
      botao(ctx, 246, 344, 148, 26, 'FECHAR', true, 6);
      if (podeAnterior) this._regiao(136, 344, 100, 26, () => { this.paginaLearnset--; });
      if (podeProxima) this._regiao(404, 344, 100, 26, () => { this.paginaLearnset++; });
      this._regiao(246, 344, 148, 26, () => { this.dialogo = null; });
    }

    _desenharDialogo(ctx) {
      if (!this.dialogo) return;
      const a = this.entradas[this.sel];
      if (!a) { this.dialogo = null; return; }
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.68)';
      ctx.fillRect(0, 0, 640, 480);
      ctx.restore();
      this._regiao(0, 0, 640, 480, () => {});
      if (this.dialogo.tipo === 'learnset') this._desenharModalLearnset(ctx, a);
      else if (this.dialogo.tipo === 'liberar') this._desenharModalLiberar(ctx, a);
    }

    _desenharModalLiberar(ctx, a) {
      painel(ctx, 156, 224, 328, 118, false);
      texto(ctx, 'REMOVER ALIADO', 320, 236, 8, COR.dourado, 'center');
      texto(ctx, truncar(ctx, 'Remover ' + a.nome.toUpperCase() + ' de vez?', 6, 300), 320, 254, 6, COR.verdeTexto, 'center');
      const sub = quebrar(ctx, 'O Pokemon nao volta para a equipe nem para a base.', 296, 6);
      for (let i = 0; i < Math.min(2, sub.length); i++) {
        texto(ctx, sub[i], 320, 268 + i * 10, 6, COR.cinza, 'center');
      }
      botao(ctx, 196, 298, 110, 26, 'CONFIRMAR', true, 6);
      botao(ctx, 334, 298, 110, 26, 'CANCELAR', true, 6);
      this._regiao(196, 298, 110, 26, () => this._confirmarLiberar(this.dialogo.indice));
      this._regiao(334, 298, 110, 26, () => { this.dialogo = null; });
    }

    _desenharPainel(ctx) {
      const a = this.entradas[Math.min(this.sel, this.entradas.length - 1)];
      painel(ctx, 402, 42, 226, 376, false);
      this._desenharAbas(ctx);
      if (!a) {
        texto(ctx, 'SEM ALIADOS', 515, 220, 8, COR.cinza, 'center');
      } else {
        this._desenharRetrato(ctx, a, 412, 84, 44);
        const rotulo = truncar(ctx, a.nome.toUpperCase(), 7, 134);
        texto(ctx, rotulo, 464, 86, 7, COR.dourado);
        this._estrelaNome(ctx, this, a, this.sel, 464, 86, 7, 5, rotulo);
        texto(ctx, 'NIV ' + a.nivel + ' - ' + this._etiqueta(a), 464, 102, 6, COR.cinza);
        ctx.fillStyle = COR.borda;
        ctx.fillRect(412, 136, 206, 1);
        if (this.aba === 'INFOR') this._desenharInfor(ctx, a);
        else if (this.aba === 'GOLPES') this._desenharGolpes(ctx, a);
        else if (this.aba === 'ATRIBUTOS') this._desenharAtributos(ctx, a);
      }
      const podeLiberar = !!(a && !a.lider && !a.favorito);
      botao(ctx, 516, 386, 102, 22, 'LIBERAR', podeLiberar, 6);
      this._regiao(516, 386, 102, 22, () => this._abrirLiberar());
      botao(ctx, 246, 424, 148, 26, 'FECHAR', true, 8);
      this._regiao(246, 424, 148, 26, () => this.fechar());
    }

    _abrirLiberar() {
      const a = this.entradas[this.sel];
      if (!a) return;
      let motivo = null;
      if (a.lider) motivo = 'O lider da equipe nao pode ser liberado.';
      else if (a.favorito) motivo = 'Favorito: desmarque o favorito antes de liberar.';
      if (motivo) {
        this.aviso = motivo;
        this.dialogo = null;
        return;
      }
      this.dialogo = { tipo: 'liberar', indice: this.sel };
    }

    _confirmarLiberar(indice) {
      const a = this.entradas[indice];
      if (!a || a.lider || a.favorito) {
        this.dialogo = null;
        return;
      }
      const nome = a.nome;
      const indiceVivo = Number.isInteger(a.indice) ? a.indice : -1;
      const avisoAntigo = this.aviso;
      this.entradas.splice(indice, 1);
      this.sel = Math.min(this.sel, this.entradas.length - 1);
      const salvou = this._persistir();
      if (!salvou) {
        this.entradas.splice(indice, 0, a);
        this.sel = indice;
        this.dialogo = null;
        this.aviso = avisoAntigo || ('Nao foi possivel salvar a remocao de ' + nome + '.');
        return;
      }
      // Remocao definitiva: so a lista de origem perde o aliado. Nomes
      // repetidos entre time e base nao podem apagar o Pokemon errado.
      const listaViva = a.origem === 'base' ? window.baseAliados
        : (a.origem === 'time' ? window.listaAliados : null);
      if (Array.isArray(listaViva)) {
        const chave = String(nome || '').toLowerCase();
        let pos = indiceVivo;
        if (pos < 0 || pos >= listaViva.length
            || String((listaViva[pos] && listaViva[pos].nome) || '').toLowerCase() !== chave) {
          pos = listaViva.findIndex(x => String((x && x.nome) || '').toLowerCase() === chave);
        }
        if (pos >= 0) listaViva.splice(pos, 1);
      }
      this.dialogo = null;
      try { window.sincronizarCasaComEstado?.(); } catch (_) { /* casa ausente no headless */ }
      this.aviso = nome + ' foi removido da equipe.';
    }

    desenhar() {
      if (!this.ctx) return;
      const ctx = this.ctx;
      this.regioes = [];
      ctx.fillStyle = COR.fundo;
      ctx.fillRect(0, 0, 640, 480);
      texto(ctx, 'GERENCIAMENTO DA EQUIPE', 14, 10, 8, '#FFCEFF');
      if (window.JanelaPMDO && typeof window.JanelaPMDO.desenharDivisor === 'function') {
        window.JanelaPMDO.desenharDivisor(ctx, 12, 34, 616);
      } else {
        ctx.fillStyle = 'rgba(140, 160, 220, 0.8)';
        ctx.fillRect(12, 34, 616, 2);
      }
      painel(ctx, 12, 42, 382, 376, false);
      this._desenharCartoes(ctx);
      this._desenharPainel(ctx);
      texto(ctx, 'Clique em um aliado. Estrela marca favorito.', 14, 468, 6, COR.cinza);
      if (this.aviso) texto(ctx, truncar(ctx, this.aviso, 6, 600), 320, 455, 6, COR.dourado, 'center');
      this._desenharDialogo(ctx);
    }

    tratarClique(evento) {
      if (!this.aberto) return;
      const ponto = this._ponto(evento);
      if (!ponto) return;
      for (let i = this.regioes.length - 1; i >= 0; i--) {
        const r = this.regioes[i];
        if (ponto.x >= r.x && ponto.x <= r.x + r.w && ponto.y >= r.y && ponto.y <= r.y + r.h) {
          evento.preventDefault();
          r.acao();
          if (this.aberto) this.desenhar();
          return;
        }
      }
    }
  }

  window.GerenciadorAliados = GerenciadorAliados;
})();
