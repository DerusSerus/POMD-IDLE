# Mapa de referência PMDODump ↔ PMDOSetup ↔ Protótipo

| Assunto | PMDODump | PMDOSetup | Protótipo atual |
| --- | --- | --- | --- |
| Pokémon | `PMDODump-0.8.12/DataAsset/Monster/` | `PMDOSetup/PMDO/Data/Monster/` e `Content/Chara/` | `PMDOSetup/PMD-Idle-Prototype/data/pokemon/` |
| Golpes | dados e geradores em `DataAsset/` e `DataGenerator/` | `PMDOSetup/PMDO/Data/Skill/` e `SkillGroup/` | `src/combat/` |
| Itens | `DataAsset/Item/` | `PMDOSetup/PMDO/Data/Item/` | próximos dados a importar |
| Masmorras | `DataAsset/Zone/` | `PMDOSetup/PMDO/Data/Map/`, `Ground/` e `Content/Tile/` | `src/world/` e tiles de teste em `assets/tiles/` |
| Regras e eventos | `Scripts/` e `DataGenerator/` | `PMDOSetup/PMDO/Data/Script/` | `src/turns/`, `src/entities/` e `src/input/` |
| Interface | documentação e recursos de dump | `PMDOSetup/PMDO/Content/UI/` e `Content/Font/` | `src/ui/` e `jogo.html` |
| Animações dos Pokémon | referência de dados brutos | `Content/Chara/` contém o formato de runtime do PMDO | `data/pokemon/<Nome>/AnimData.xml` é lido pelo leitor local |

O `PMDODump` e o `PMDOSetup/PMDO` foram mantidos como referências completas e separadas. O protótipo não altera esses arquivos nem tenta carregar diretamente os arquivos binários de runtime `.chara`/`.tile`; ele usa os arquivos PNG/XML já preparados no protótipo e aproxima sua estrutura das responsabilidades do PMDO.

## Regras preservadas no recorte da sprite

O `AnimData.xml` fornece o tamanho do quadro, índice, eventos e duração. A posição visual continua vindo da fórmula do renderer original: centralização horizontal em um tile de 24 px e alinhamento dos pés pela borda inferior. Não se adicionam âncoras inventadas por Pokémon/animação. Isso mantém Idle, Walk e Hurt apoiados no mesmo ponto da sombra.
