// Consultas da tabela classica de IQ de Explorers/Sky.
// Fonte externa classica (Bulbapedia/Serebii), nao dado nativo do PMDO.
(function () {
  'use strict';

  function normalizarNome(nome) {
    if (nome === null || nome === undefined) return '';
    let texto = String(nome).toLowerCase()
      .replace(/♀/g, '_f').replace(/♂/g, '_m').replace(/-/g, '_');
    texto = texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    texto = texto.replace(/[^a-z0-9_ ]/g, '').trim();
    return texto.replace(/\s+/g, '_');
  }

  function chaveTipo(tipo) {
    return String(tipo || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  class IqExplorers {
    constructor() {
      this._cacheEfetividade = null;
    }

    _dados() {
      return (typeof window !== 'undefined' && window.IQ_EXPLORERS) || null;
    }

    _efetividadeIndexada() {
      if (this._cacheEfetividade) return this._cacheEfetividade;
      const dados = this._dados();
      const indice = {};
      if (dados && dados.efetividade) {
        for (const [atacante, linha] of Object.entries(dados.efetividade)) {
          const chaveAtacante = chaveTipo(atacante);
          indice[chaveAtacante] = {};
          for (const [defensor, multiplicador] of Object.entries(linha)) {
            indice[chaveAtacante][chaveTipo(defensor)] = Number(multiplicador);
          }
        }
      }
      this._cacheEfetividade = indice;
      return indice;
    }

    grupoIqPorEspecie(nome) {
      const dados = this._dados();
      const chave = normalizarNome(nome);
      if (!dados || !chave || !dados.gruposPorEspecie) return null;
      return dados.gruposPorEspecie[chave] || null;
    }

    skillsIqPara(nome, iq) {
      const dados = this._dados();
      if (!dados || !Array.isArray(dados.skills)) return [];
      const numero = Number(iq);
      const limiar = Number.isFinite(numero) ? Math.max(0, Math.trunc(numero)) : 0;
      const grupo = this.grupoIqPorEspecie(nome);
      return dados.skills
        .filter((skill) => Number(skill.iq) <= limiar &&
          (skill.grupos.includes('all') || (grupo && skill.grupos.includes(grupo))))
        .map((skill) => ({ ...skill, grupos: skill.grupos.slice() }));
    }

    pontosIqPorGummi(idGummi, tiposPokemon) {
      const dados = this._dados();
      const id = String(idGummi || '');
      if (!dados || !dados.tiposGummi || id === 'gummi_foul') return 0;
      const gummi = dados.tiposGummi[id];
      if (!gummi) return 0;
      if (gummi.iqFixo !== undefined) return Math.max(0, Math.trunc(Number(gummi.iqFixo) || 0));

      const tipos = Array.isArray(tiposPokemon) ? tiposPokemon : [tiposPokemon];
      const tipoGummi = chaveTipo(gummi.tipo);
      const linha = (this._efetividadeIndexada())[tipoGummi];
      if (!linha || !dados.pontosPorRelacao) return 0;

      // Regra canonica: o Gummi do mesmo tipo do Pokemon da 5 pontos,
      // independentemente da efetividade (Fogo contra Fogo e 0.5 no combate).
      if (tipos.some((tipo) => chaveTipo(tipo) === tipoGummi)) {
        return Number(dados.pontosPorRelacao.mesmoTipo) || 0;
      }

      let melhor = 0;
      for (const tipo of tipos) {
        const multiplicador = linha[chaveTipo(tipo)];
        if (multiplicador === undefined) continue;
        let relacao = 'neutro';
        if (multiplicador === 2) relacao = 'superEfetivo';
        else if (multiplicador === 0) relacao = 'imune';
        else if (multiplicador > 0 && multiplicador < 1) relacao = 'fraco';
        melhor = Math.max(melhor, Number(dados.pontosPorRelacao[relacao]) || 0);
      }
      return melhor;
    }
  }

  window.iqExplorers = new IqExplorers();
})();
