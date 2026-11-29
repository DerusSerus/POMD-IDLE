// Quatro atendentes do mapa da cidade (MapInfo.cs:1137-1155: Kecleon,
// Blaziken, Sableye e Voltorb). Cada um e um Personagem do mesmo motor do
// lobby quando ele esta carregado; em contextos de teste sem o motor, uma
// entidade simples mantem a mesma interface de desenho e interacao.
// Nenhum NPC entra em listaInimigos/listaAliados.
(function () {
  'use strict';

  const JANELA_POR_ID = {
    kecleon: 'abrirJanelaItens',
    blaziken: 'abrirJanelaTutor',
    sableye: 'abrirJanelaTroca',
    voltorb: 'abrirJanelaAvaliacao'
  };

  // Mesmos quatro cantos do grid pintado em cidadeModo.desenharCidade().
  const POSICOES = [
    { x: 24, y: 112 },
    { x: 336, y: 112 },
    { x: 24, y: 192 },
    { x: 336, y: 192 }
  ];

  const CORES = {
    kecleon: '#21a521',
    blaziken: '#b45a2a',
    sableye: '#5f4a8a',
    voltorb: '#d9c23a'
  };

  function dex4(valor) {
    const numero = Math.max(0, Math.trunc(Number(valor) || 0));
    return String(numero).padStart(4, '0');
  }

  function novaEntidade(nome, configuracao) {
    if (typeof Personagem === 'function') {
      return new Personagem(0, 0, nome, configuracao);
    }
    return {
      nome: String(nome || 'Pokemon'),
      atualizarDirecaoOlhar() {},
      definirAnimacao() {},
      carregarFolhasTexturas() {}
    };
  }

  function criar(janelas) {
    const wiki = (typeof window !== 'undefined' && Array.isArray(window.NPCsWiki))
      ? window.NPCsWiki : [];
    const mapaJanelas = janelas || (window.cidadeModoJanelas || {});
    const loja = window.kecleonCidade;
    const personagens = [];

    for (let indice = 0; indice < wiki.length; indice++) {
      const entrada = wiki[indice];
      if (!entrada || !entrada.id) continue;
      const posicao = POSICOES[indice] || POSICOES[POSICOES.length - 1];
      let config = null;
      const ator = novaEntidade(entrada.nome, () => config);
      const base = (loja && typeof loja.criarNpc === 'function')
        ? loja.criarNpc({ id: entrada.id, x: posicao.x, y: posicao.y })
        : null;

      ator.id = entrada.id;
      ator.especie = entrada.id;
      ator.x = posicao.x;
      ator.y = posicao.y;
      ator.gridX = posicao.x / 24;
      ator.gridY = posicao.y / 24;
      ator.pixelX = posicao.x;
      ator.pixelY = posicao.y;
      ator.destinoPixelX = posicao.x;
      ator.destinoPixelY = posicao.y;
      ator.sprite = 'SpriteCollab/sprite/' + dex4(entrada.dex);
      ator.retrato = entrada.portrait;
      ator.balcao = entrada.balcao || entrada.nome;
      ator.cor = CORES[entrada.id] || '#14253d';
      ator.loja = base ? base.loja : loja;
      ator._lojistaCidade = true;
      ator.podePegarItens = false;
      if (typeof ator.atualizarDirecaoOlhar === 'function') ator.atualizarDirecaoOlhar(0, 1);
      if (typeof ator.definirAnimacao === 'function') ator.definirAnimacao('Idle', { loop: true });

      ator.acao = function () {
        const nome = JANELA_POR_ID[entrada.id];
        const abrir = nome && mapaJanelas[nome];
        if (typeof abrir === 'function') return abrir();
        if (loja && typeof loja.abrir === 'function') return loja.abrir();
        return false;
      };
      ator.interagir = ator.acao;

      if (window.animDataLoader && typeof window.animDataLoader.carregar === 'function') {
        Promise.resolve(window.animDataLoader.carregar(entrada.nome))
          .then(cfg => {
            if (cfg) config = cfg;
            if (typeof ator.carregarFolhasTexturas === 'function') ator.carregarFolhasTexturas();
            if (typeof ator.definirAnimacao === 'function') ator.definirAnimacao('Idle', { loop: true });
          })
          .catch(() => {});
      }

      personagens.push(ator);
    }

    return personagens;
  }

  if (typeof window !== 'undefined') window.npcsCidade = { criar };
})();
