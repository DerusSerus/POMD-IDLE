# Mapa de referência PMDODump ↔ PMDOSetup ↔ Protótipo

| Assunto | PMDODump | PMDOSetup | Protótipo atual |
| --- | --- | --- | --- |
| Pokémon | `third_party/PMDODump/DataAsset/Monster/` | `third_party/PMDOSetup/PMDO/Data/Monster/` e `Content/Chara/` | `data/pokemon/` |
| Golpes | dados e geradores em `DataAsset/` e `DataGenerator/` | `third_party/PMDOSetup/PMDO/Data/Skill/` e `SkillGroup/` | `src/combat/` |
| Itens | `DataAsset/Item/` | `third_party/PMDOSetup/PMDO/Data/Item/` | próximos dados a importar |
| Masmorras | `DataAsset/Zone/` | `third_party/PMDOSetup/PMDO/Data/Map/`, `Ground/` e `Content/Tile/` | `src/world/` e tiles de teste em `assets/tiles/` |
| Regras e eventos | `Scripts/` e `DataGenerator/` | `third_party/PMDOSetup/PMDO/Data/Script/` | `src/turns/`, `src/entities/` e `src/input/` |
| Interface | documentação e recursos de dump | `third_party/PMDOSetup/PMDO/Content/UI/` e `Content/Font/` | `src/ui/` e `jogo.html` |
| Animações dos Pokémon | referência de dados brutos | `Content/Chara/` contém o formato de runtime do PMDO | `data/pokemon/<Nome>/AnimData.xml` é lido pelo leitor local |

O `third_party/PMDODump` e o `third_party/PMDOSetup/PMDO` foram mantidos como referências completas e separadas. O protótipo não altera esses arquivos nem tenta carregar diretamente os arquivos binários de runtime `.chara`/`.tile`; ele usa os arquivos PNG/XML já preparados no protótipo e aproxima sua estrutura das responsabilidades do PMDO.

## Regras preservadas no recorte da sprite

O `AnimData.xml` fornece o tamanho do quadro, índice, eventos e duração. A posição visual continua vindo da fórmula do renderer original: centralização horizontal em um tile de 24 px e alinhamento dos pés pela borda inferior. Não se adicionam âncoras inventadas por Pokémon/animação. Isso mantém Idle, Walk e Hurt apoiados no mesmo ponto da sombra.
