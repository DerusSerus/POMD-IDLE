// Ponte entre o estado sintetico das regras da cidade e o estado real do jogo.
// Le window.ouro, window.inventarioJogador, window.player e window.listaAliados;
// aplica as mutacoes de volta nesses mesmos objetos. As caixas do Voltorb sao
// locais: o save do jogo nao tem campo de caixas com valor oculto.
(function () {
  'use strict';

  // Requisitos literais do time aprovado no prototipo (prototipo-cidade.html:39-55).
  // Nenhum requisito novo e inventado aqui.
  const REQS_EVOLUCAO = {
    Charmander: { tipo: 'nivel', valor: 16, destino: 'Charmeleon' },
    Eevee: { tipo: 'item', item: 'evo_fire_stone', destino: 'Flareon' },
    Rattata: { tipo: 'nivel', valor: 20, destino: 'Raticate' }
  };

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
    const donos = [window.player].concat(Array.isArray(window.listaAliados) ? window.listaAliados : []);
    const tempo = [];
    for (const real of donos) {
      if (!real) continue;
      const nomeReal = String(real.nome || '');
      const nome = capitalizar(nomeReal);
      const golpes = [];
      const ids = Array.isArray(real.learnedSkillIds) ? real.learnedSkillIds : [];
      for (const id of ids) {
        if (porId[Number(id)]) golpes.push(porId[Number(id)]);
      }
      const req = REQS_EVOLUCAO[nome] ? Object.assign({}, REQS_EVOLUCAO[nome]) : null;
      const aliado = {
        nome,
        nivel: Math.max(1, Math.floor(Number(real.nivel) || 1)),
        req,
        item: real.equipadoItem || null,
        golpes
      };
      Object.defineProperty(aliado, '_real', { value: real, enumerable: false, writable: true });
      Object.defineProperty(aliado, '_nomeOriginal', { value: nomeReal, enumerable: false, writable: true });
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
    const novo = [];
    for (const id of Object.keys(bolsa)) {
      const qtd = Math.max(0, Math.floor(Number(bolsa[id]) || 0));
      if (qtd <= 0) continue;
      const antigo = anterior.find(item => item && item.id === id);
      const sprite = (antigo && antigo.sprite)
        || (window.ITENS_PMDO && window.ITENS_PMDO[id] && window.ITENS_PMDO[id].sprite)
        || '';
      novo.push(Object.assign({}, antigo || {}, { id, qtd, sprite }));
    }
    window.inventarioJogador = novo;
  }

  function aplicarTime(time) {
    const { porNome, porId } = mapasDeGolpes();
    for (const aliado of time) {
      const real = aliado && aliado._real;
      if (!real) continue;
      const nomeOriginal = String(aliado._nomeOriginal || real.nome || '');
      if (aliado.nome !== capitalizar(nomeOriginal)) real.nome = aliado.nome;
      const nivel = Math.floor(Number(aliado.nivel) || 0);
      if (nivel > 0) real.nivel = nivel;
      real.equipadoItem = aliado.item || null;

      const golpes = Array.isArray(aliado.golpes) ? aliado.golpes : [];
      const idsNovos = [];
      for (const golpe of golpes) {
        const id = porNome[chaveGolpe(golpe)];
        if (Number.isFinite(id) && !idsNovos.includes(id)) idsNovos.push(id);
      }
      const idsAntigos = Array.isArray(real.learnedSkillIds) ? real.learnedSkillIds : [];
      const preservados = idsAntigos.filter(id => !porId[Number(id)]);
      real.learnedSkillIds = Array.from(new Set(preservados.concat(idsNovos)));

      const equipadas = new Array(4).fill(null);
      for (let i = 0; i < Math.min(4, idsNovos.length); i++) equipadas[i] = idsNovos[i];
      real.equipadas = equipadas;
    }
  }

  function aplicar(estado) {
    if (!estado) return;
    window.ouro = Math.max(0, Math.floor(Number(estado.ouro) || 0));
    aplicarInventario(estado.bolsa || {});
    aplicarTime(Array.isArray(estado.time) ? estado.time : []);
  }

  window.CidadeEstado = { criar, aplicar, caixasIniciais, REQS_EVOLUCAO };
})();
