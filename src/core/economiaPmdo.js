// Preco de venda canonico do PMDO.
// Fonte: third_party/PMDC/RogueEssence/RogueEssence/Dungeon/InvItem.cs:136-146.
// GetSellValue: item inexistente vale 0; se MaxStack > 1 vale Price * Amount;
// caso contrario vale apenas Price, qualquer que seja a quantidade da pilha.
(function () {
  'use strict';

  class EconomiaPmdo {
    precoVenda(id, quantidade) {
      const precos = (typeof window !== 'undefined' && window.PRECOS_ITENS_PMDO) || null;
      if (!precos || !Object.prototype.hasOwnProperty.call(precos, id)) return 0;
      const preco = Number(precos[id]) || 0;
      if (!(preco > 0)) return 0;
      const maxStack = Number((window.MAXSTACK_ITENS_PMDO || {})[id]) || 0;
      if (maxStack > 1) return preco * Math.max(1, Math.trunc(Number(quantidade)) || 1);
      return preco;
    }
  }

  window.economiaPmdo = new EconomiaPmdo();
})();
