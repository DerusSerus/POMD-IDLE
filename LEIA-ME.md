# Protótipo PMD Idle

## Executar

Execute `Iniciar-Jogo.cmd` nesta pasta. Ele sobe o servidor local na porta 8001 e abre o protótipo. Também é possível abrir o Prompt de Comando nesta pasta e rodar `py -m http.server 8001`, depois acessar `http://localhost:8001/jogo.html`. O servidor local é necessário para buscar os `AnimData.xml` sem bloqueio do navegador. A porta 8001 mantém este projeto separado do servidor antigo que já esteja usando a porta 8000.

## Controles

- Setas ou WASD: mover um tile por ação.
- F: ataque básico na direção atual.
- Shift + setas: mirar; Shift sozinho aponta para o inimigo mais próximo.
- Espaço: esperar e passar a ação aos inimigos.
- Modo Automático: aproximar-se e atacar.

## Organização do código

- `src/input/`: captura de teclado e comandos do jogador.
- `src/turns/`: ordem das ações e avanço dos turnos.
- `src/entities/`: jogador, inimigos e IA.
- `src/combat/`: cálculo de dano e dados de golpes.
- `src/world/`: mapa, colisão e renderização.
- `src/ui/`: HUD, retratos e mensagens.
- `src/data/`: leitura do `AnimData.xml`.
- `data/pokemon/<Nome>/`: spritesheets e dados originais de cada Pokémon.
- `data/reference/`: tabelas auxiliares preservadas do protótipo.
- `assets/`: tiles e recursos visuais do protótipo.

O renderer centraliza o frame da animação no tile de 24×24: `offsetX = floor((frameWidth - 24) / 2)` e `offsetY = floor((frameHeight - 24) / 2)`. A sombra usa o ponto branco e os canais de cor da folha `-Shadow.png`, respeitando `ShadowSize` do `AnimData.xml`.

## SpriteCollab

As sprites vieram do [PMD Sprite Repository](https://sprites.pmdcollab.org/) / [SpriteCollab no GitHub](https://github.com/PMDCollab/SpriteCollab). O repositório informa uso permitido em projetos não comerciais com crédito aos artistas. Guarde o crédito de cada Pokémon junto dos arquivos quando baixar novas sprites.
