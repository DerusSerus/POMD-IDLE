// Consulta canonica de itens para a IA (plano A5).
// Fontes:
// - third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs
//     GetItemUseValues:    BerryState || SeedState || WandState || SortCategory == 10
//     GetItemThrowValues:  BerryState || SeedState || AmmoState
// - src/data/itensClassificacaoPmdo.js (gerado dos JSONs canonicos)
(function () {
  'use strict';

  const ESTADOS_USO = ['BerryState', 'SeedState', 'WandState'];
  const ESTADOS_ARREMESSO = ['BerryState', 'SeedState', 'AmmoState'];
  // Ordem de valor para decidir o uso em si (o canônico pontua o efeito).
  const ORDEM_USO = ['cura_status', 'cura_hp', 'cura_pp', 'comida', 'buff'];

  function reg(id) {
    if (typeof window === 'undefined' || !window.ITENS_CLASSIFICACAO_PMDO) return null;
    return window.ITENS_CLASSIFICACAO_PMDO[String(id || '')] || null;
  }

  function estados(id) {
    const r = reg(id);
    return r && Array.isArray(r.estados) ? r.estados : [];
  }

  function efeitos(id) {
    const r = reg(id);
    return r && Array.isArray(r.efeitos) ? r.efeitos : [];
  }

  function temEstado(id, estado) {
    return estados(id).includes(estado);
  }

  function ehCategoria(id, categoria) {
    const r = reg(id);
    return !!r && Number(r.categoria) === Number(categoria);
  }

  const AIItensCanonicos = {
    classificar(id) { return reg(id); },
    estados,
    efeitos,
    temEfeito(id, efeito) { return efeitos(id).includes(String(efeito)); },

    // GetItemUseValues (AIPlan.cs:1251)
    podeUsar(id) {
      if (!reg(id)) return false;
      return ESTADOS_USO.some(e => temEstado(id, e)) || ehCategoria(id, 10);
    },

    // GetItemThrowValues (AIPlan.cs:1267)
    podeArremessar(id) {
      if (!reg(id)) return false;
      return ESTADOS_ARREMESSO.some(e => temEstado(id, e));
    },

    ehWand(id) { return temEstado(id, 'WandState'); },
    ehOfensivo(id) { return this.temEfeito(id, 'ofensivo'); },
    ehDebuff(id) { return this.temEfeito(id, 'debuff'); },
    ehBenefico(id) {
      return ORDEM_USO.some(e => this.temEfeito(id, e));
    },

    // Efeitos que justificam usar o item em si, na ordem canonica de valor.
    efeitosDeUso(id) {
      return efeitos(id).filter(e => ORDEM_USO.includes(e));
    },

    // Arremesso util: dano ou efeito negativo no alvo (Berry/Seed/Ammo).
    ehArremessoUtil(id) {
      return this.podeArremessar(id) && (this.ehOfensivo(id) || this.ehDebuff(id));
    },

    // Wands nao sao arremessaveis no canone; o UseAction e ProjectileAction.
    ehWandUtil(id) {
      return this.ehWand(id) && (this.ehOfensivo(id) || this.ehDebuff(id));
    }
  };

  window.AIItensCanonicos = AIItensCanonicos;
})();
