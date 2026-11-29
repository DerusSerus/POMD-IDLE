# Aba NPCs na wiki interna: quatro atendentes da cidade

Data: 2026-11-28.

## Intencao

Documentar na wiki interna (`wiki.html`) os quatro atendentes canonicos da primeira cidade do PMDO: Kecleon, Blaziken, Sableye e Voltorb. A aba nova explica a funcao de cada um, as regras ja levantadas nas specs da cidade e as fontes canonicas. Nenhuma regra de jogo, sprite, tela da cidade ou arquivo de `src/` fora da wiki e alterado.

## Decisoes do dono do jogo (28/11/2026)

- Destino: aba propria NPCs na wiki interna, nao dentro de Maps e nao na wiki externa.
- Escopo: os quatro atendentes da cidade (Kecleon, Blaziken, Sableye e Voltorb).
- Renderizacao R1: os mesmos retratos usados nos balcoes da cidade, ampliados de 40x40 para 80x80 com `imageSmoothingEnabled = false` / `image-rendering: pixelated`. Nao usar sprite de idle, nao criar arte nova.
- Armazenamento A: arquivo de dados separado `data/npcs_wiki.js`, lido pela wiki. Opcao recomendada assumida no fechamento deste desenho; se o dono preferir embutir os dados em `wiki.js`, este documento deve ser revisado antes da implementacao.
- Idiomas: conteudo em PT-BR e EN, com a mesma chave de idioma ja existente na wiki (`wiki_lang` no `localStorage`).

## Identidade e fontes dos quatro NPCs

| NPC | Balcao na cidade | Portrait | Fonte canonica |
| --- | --- | --- | --- |
| Kecleon | LOJA DO KECLEON - ITENS | `SpriteCollab/portrait/0352/Normal.png` | `third_party/PMDOSetup/PMDO/Data/Script/origin/ground/base_camp_2/init.lua:1427`, `InvItem.cs:136-146` |
| Blaziken | TUTOR DO BLAZIKEN | `SpriteCollab/portrait/0257/Normal.png` | `third_party/PMDOSetup/PMDO/Data/Script/origin/common_tutor.lua:19,25,278`, `ScriptGameCharacters.cs:92-100` |
| Sableye | TROCA DE TESOURO DO SABLEYE | `SpriteCollab/portrait/0302/Normal.png` | `base_camp_2/init.lua:1097,1114,1203-1204` |
| Voltorb | AVALIACAO DO VOLTORB | `SpriteCollab/portrait/0100/Normal.png` | `base_camp_2/init.lua:828,834` |

O mapa de origem e `third_party/PMDOSetup/PMDO/Data/Ground/base_camp_2.rsground`, conforme `2026-11-28-cidade-quatro-npcs-design.md`. As regras descritas na wiki devem ser copiadas das specs aprovadas, sem inventar valores:

- Kecleon: compra e venda; venda credita `Price * Amount`.
- Blaziken: tutor apenas adiciona golpes; custos em escalas de coracao (`bite` 3, `metal_claw` 2, `swift` 5) e limite de quatro golpes. Relembrar por 250 e esquecer sao regras do PMDO, mas fora do prototipo; devem ser descritas como "fora da rodada atual" se citadas.
- Sableye: Troca de Tesouro; exige a receita e cobra 1000, 5000 ou 25000 conforme raridade.
- Voltorb: avaliacao de caixas; 150 por caixa, consome a caixa e entrega o conteudo.

## Estrutura da wiki

### Dados (`data/npcs_wiki.js`)

Arquivo unico, carregado por `<script>` antes de `wiki.js`, expondo `window.NPCsWiki` como array de quatro objetos. Campos por NPC: `id`, `dex`, `nome`, `funcaoPT`, `funcaoEN`, `resumoPT`, `resumoEN`, `regrasPT[]`, `regrasEN[]`, `fontes[]`, `portrait`, `balcao`, `mapa`. Sem `fetch` novo: o arquivo e estatico como os outros dados da wiki.

### Interface (`wiki.html`, `src/wiki/wiki.css`, `src/wiki/wiki.js`)

- Quarto botao no seletor de modo: `<button class="mode-btn" data-mode="npcs">`. Grade `.mode-toggle` passa a 2 colunas.
- Busca com rotulo e placeholder proprios para NPCs; filtros de tipo/zona escondidos nesse modo; contagem mostra "4 NPCs" / "4 NPCs".
- Lista a esquerda com `.npc-row`: retrato 80x80, nome, funcao e dex. Selecao mantida em `state.selectedNpcId`.
- Detalhe a direita: cabecalho com retrato 80x80, nome e funcao; cartoes com resumo, regras canonicas e fontes. Segunda aba reaproveitada com "Onde aparece": mostra `base_camp_2.rsground` e a cena da cidade, sem spawn list.
- Alternancia PT/EN atualiza rotulos, lista, detalhe e segunda aba; voltar de outro modo restaura a selecao do NPC.
- Se a imagem falhar, o nome e a funcao continuam legiveis: o retrato e escondido e o texto permanece.
- Cache-busting: `wiki.css?v=20261128_wiki_npcs`, `data/npcs_wiki.js?v=20261128_wiki_npcs` e `wiki.js?v=20261128_wiki_npcs`.

## Fora de escopo

- Nao mudar regras de compra, venda, tutor, troca ou avaliacao; nao tocar `src/world/`, `src/ui/cidadeModo.js`, `prototipo-cidade.html` ou saves.
- Nao publicar na wiki oficial `wiki.pmdo.pmdcollab.org` e nao criar prototipo novo.
- Nao substituir os retratos por sprites de idle e nao desenhar arte nova.
- Nao alterar as abas Pokemon, Items e Maps além do necessario para incluir a quarta opcao de modo.

## Validacao

1. Teste headless novo `tools/test_wiki_npcs_headless.cjs` com RED antes do GREEN: presenca dos quatro NPCs, dados PT/EN, fontes canonicas, retratos corretos, botao e script no HTML, estilos 80x80 pixelados e ramificacoes de `renderList`/`applyLang`.
2. Suite headless completa, `node --check` nos arquivos JS alterados e `git diff --check`.
3. Abrir `wiki.html` no navegador: aba NPCs, quatro retratos, PT e EN, segunda aba e sem erros de console. Perguntar ao dono do jogo se consegue repetir o teste; se nao puder, validar diretamente no navegador.
4. Atualizar `CHANGELOG.md`, commitar e enviar para `origin/main` respeitando o historico remoto.
