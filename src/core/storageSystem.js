// Transposicao de ExplorerTeam (third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Team.cs:396-409 e :508-582).
// Storage e um dicionario id -> quantidade; BoxStorage e uma lista de InvItem com
// metadados (itens de loja nao pagos); Bank e um saldo inteiro que nunca fica negativo.
(function () {
  'use strict';

  function quantidadePositiva(valor, padrao) {
    const numero = Math.trunc(Number(valor));
    return Number.isFinite(numero) && numero > 0 ? numero : padrao;
  }

  // Team.cs:569 usa UsageType.Box. No motor JS o mesmo estado e representado
  // por shopUnpaid/shopPrice, preservados pelo baú e pelo checkout da loja.
  function ehItemDeCaixa(item) {
    return !!(item && (item.shopUnpaid || (Number(item.shopPrice) || 0) > 0));
  }

  function chaveCaixa(item) {
    const id = String((item && item.id) || '');
    const unpaid = !!(item && item.shopUnpaid);
    const preco = unpaid ? Math.max(0, Math.trunc(Number(item.shopPrice) || 0)) : 0;
    return id + '|' + (unpaid ? '1' : '0') + '|' + preco;
  }

  class StorageSystem {
    garantir() {
      if (typeof window === 'undefined') return null;
      if (!window.storage || typeof window.storage !== 'object' || Array.isArray(window.storage)) {
        window.storage = {};
      }
      if (!Array.isArray(window.boxStorage)) window.boxStorage = [];
      if (!Number.isFinite(Number(window.bank)) || Number(window.bank) < 0) window.bank = 0;
      return { storage: window.storage, boxStorage: window.boxStorage, bank: window.bank };
    }

    estado() {
      return this.garantir() || { storage: {}, boxStorage: [], bank: 0 };
    }

    // Visao array usada pelo menu do baú: BoxStorage primeiro, depois Storage.
    itens() {
      const atual = this.estado();
      const lista = [];
      for (const item of atual.boxStorage) {
        if (item && item.id) lista.push({ ...item, qtd: quantidadePositiva(item.qtd, 1) });
      }
      for (const id of Object.keys(atual.storage)) {
        const qtd = Math.trunc(Number(atual.storage[id]) || 0);
        if (qtd > 0) {
          const dados = (typeof window !== 'undefined' && window.ITENS_PMDO) ? window.ITENS_PMDO[id] : null;
          const sprite = dados && dados.sprite ? dados.sprite : undefined;
          lista.push(sprite ? { id, qtd, sprite } : { id, qtd });
        }
      }
      return lista;
    }

    guardar(item, quantidade) {
      if (!item || !item.id) return false;
      const atual = this.estado();
      const qtd = quantidadePositiva(quantidade, 1);
      if (ehItemDeCaixa(item)) {
        const chave = chaveCaixa(item);
        const existente = atual.boxStorage.find(slot => chaveCaixa(slot) === chave);
        if (existente) existente.qtd = (Number(existente.qtd) || 1) + qtd;
        else atual.boxStorage.push({ ...item, qtd });
        return true;
      }
      const id = String(item.id);
      atual.storage[id] = (Number(atual.storage[id]) || 0) + qtd;
      return true;
    }

    retirar(id, quantidade) {
      if (!id) return false;
      const atual = this.estado();
      const qtd = quantidadePositiva(quantidade, 1);
      const chave = String(id);
      const saldoStorage = Math.max(0, Math.trunc(Number(atual.storage[chave]) || 0));
      if (saldoStorage >= qtd) {
        if (saldoStorage - qtd > 0) atual.storage[chave] = saldoStorage - qtd;
        else delete atual.storage[chave];
        return true;
      }
      const slots = atual.boxStorage.filter(slot => slot && String(slot.id) === chave);
      const totalCaixa = slots.reduce((soma, slot) => soma + (Number(slot.qtd) || 1), 0);
      if (saldoStorage + totalCaixa < qtd) return false;
      let restante = qtd - saldoStorage;
      if (saldoStorage > 0) delete atual.storage[chave];
      for (const slot of slots) {
        const disponivel = Number(slot.qtd) || 1;
        if (disponivel <= restante) {
          atual.boxStorage.splice(atual.boxStorage.indexOf(slot), 1);
          restante -= disponivel;
        } else {
          slot.qtd = disponivel - restante;
          restante = 0;
        }
        if (restante <= 0) break;
      }
      return true;
    }

    movimentarBanco(valor) {
      this.garantir();
      const delta = Math.trunc(Number(valor));
      if (!Number.isFinite(delta)) return window.bank;
      const saldo = Number(window.bank) || 0;
      // Debito acima do saldo e recusado, sem alterar o saldo atual.
      if (delta < 0 && saldo + delta < 0) return saldo;
      window.bank = Math.max(0, saldo + delta);
      return window.bank;
    }

    // Save v1: o array armazenamento antigo vai para BoxStorage sem perder
    // metadados; itens comuns somam em Storage por id.
    migrar(armazenamentoLegado) {
      if (!Array.isArray(armazenamentoLegado)) return this.estado();
      for (const item of armazenamentoLegado) {
        if (!item || !item.id) continue;
        this.guardar(item, quantidadePositiva(item.qtd, 1));
      }
      return this.estado();
    }
  }

  if (typeof window !== 'undefined') window.storageSystem = new StorageSystem();
})();
