## [Nao Lancado] - 2026-12-06

### Adicionado e Integrado (2026-12-06) -- Sprites Canonicas do PMDO para Grama Alta, Agua, Lava, Veneno, Abismo e Nuvens

- `tools/gerar_terrenos_tiles.cjs`: novo extrator offline (leitura estrita de `third_party/PMDOSetup/PMDO/Data/AutoTile/`, `Content/Tile/*.tile` e `Data/Zone/*.json`) que decodifica e empacota todos os **162 autotiles canonicos de terrenos especiais do PMDO** (153 `*_secondary` de agua/lava/agua venenosa/abismo/nuvem por tema + 5 `tall_grass*` de grama alta + 4 especiais `chasm_cave_1_wall`, `drenched_bluff_isolated`, `poison_maze_wall`, `water_maze_wall`), preservando as 47 mascaras do `AutoTileAdjacent.cs`, variantes decorativas (`SelectTileVariant`/ReNoise) e todas as camadas animadas (`TileLayer.cs` com `Frames` e `FrameLength`).
- `assets/tiles/terrenos/` e `data/zone_terrain_tilesets.json`: gerados 162 pares `<id>.png` + `<id>.json` (77.376 sprites 24x24 unicos deduplicados), manifesto leve `assets/tiles/terrenos/terrenos_manifest.js` (`window.TERRENOS_TILES_MANIFEST`) e mapeamento canonico por zona/andar (`MapDictTextureStep.TextureMap` e `MapTextureStep.WaterTileset` de 48 zonas).
- `src/data/ZoneLoader.js`: carregamento assincrono de `data/zone_terrain_tilesets.json` e consulta `terrenoTilesetsDoAndar(zona, andar)`.
- `src/world/dungeon.js`: `resolverAutotileTerreno(tipo)`, `_carregarAutotileTerreno(id)`, `_precarregarTerrenosDoAndar()` e `_mascaraTerrenoEspecial(x, y, tipo)` (8 direcoes com diagonais condicionadas aos cardeais, borda ligada, fallback `TilexFF`); `_desenharTerrenoEspecial()` renderiza grama alta, agua, agua venenosa, lava, abismo e nuvens com as sprites oficiais do PMDO, variantes ReNoise e animacao de camadas em 60 FPS (mantendo o desenho procedural apenas como fallback enquanto o PNG/JSON termina de carregar).
- `jogo.html`: inclusao de `assets/tiles/terrenos/terrenos_manifest.js` antes de `dungeon.js` e atualizacao de cache-busting (`?v=20261206_terrenos_pmdo_v1`) para `ZoneLoader.js` e `dungeon.js`.
- `tools/gerar_zone_floor_plan.cjs`, `data/zone_floor_plan.json`, `src/world/terreno.js`, `src/world/zoneFloorPlan.js` e `jogo.html`: transposicao canonica completa de `PMDC.LevelGen.PatternPlacerStep` + `PatternTerrainStep` (`PatternPlacerStep.cs` + os 15 moldes `Data/Map/pattern_*.rsmap`), substituindo a cruz fixa de 5 tiles pelo sorteio ponderado de moldes por `Rate` sem repetir sala, transposicao 50% e os 4 modos `PatternExtend` (`Single`, `Extrapolate`, `Repeat1D`, `Repeat2D`); tambem corrigida a extracao de `BlobWaterStep.Blobs` no gerador de planos (ex.: Tiny Tunnel B5F-B8F com 7-12 manchas de agua) e atualizado o cache-busting (`?v=20261206_pattern_terrain_v1`).

### Otimizado e Corrigido (2026-12-06) -- Pre-carga Hibrida de Sprites, Fallback Sem Piscado e AudioContext Sob Gesto

- `src/entities/entidades.js`: `_carregarAnimacoes()` agora faz pre-carga hibrida apenas do nucleo de gameplay (`Idle`, `Walk`, `Attack`, `Hurt`, `Sleep`, `Hop`, `Double`, `Swing`, `Shoot`) e reaproveita `Image` compartilhado via `copyOf`; animacoes extras/de cutscene (`Float`, `DeepBreath`, `Pull`, `Eat`, `Sit`, etc.) passaram para carga sob demanda (`_garantirFolhaAnimacao`) quando `_setCurrentAction()` ou `definirAnimacaoParaGolpe()` realmente pedirem, eliminando os 404 no GitHub Pages e reduzindo requisicoes no spawn.
- `src/world/renderer.js`: `_obterGeometria()` e `desenharPersonagem()` corrigidos para aceitar imagem/dimensoes de reserva (`Idle`/`Walk`) quando `sheetAtual` ainda esta carregando, evitando qualquer piscado ou recorte errado em folhas carregadas sob demanda.
- `src/audio/audioManager.js`: `preparar()` so instancia/resume `AudioContext` se ja houve ativacao do usuario (`navigator.userActivation.hasBeenActive`), adiando o desbloqueio para o 1o clique/tecla e removendo os avisos de autoplay no console.
- `jogo.html`: cache-busting atualizado (`?v=20261206_anim_hibrido_v1`) para `entidades.js`, `renderer.js` e `audioManager.js`.

### Corrigido e Aprimorado (2026-12-06) -- Fog Canonica PMDO (Fov.cs + InCircleSightBounds + GetVisionLocs + Dark.png) e Filtro de Visibilidade na Mira

- `src/world/visao.js` e `src/entities/entidades.js`: alinhamento 100% canonico com `Fov.cs`, `BaseMap.cs`, `Character.cs`, `CharAnimation.cs` e `DungeonScene.cs` (RogueEssence):
  - Transpostos `Fov.CalculateAnalogFOV`, `Fov.IsInFOV` / `IsPathClear` / `IsCardinalPathBlocked` (`SLOPE_GRANULARITY = 12252240`, faixa inicial `3*G..-G`, limite retangular pela tela quando `radius = -1`) e `BaseMap.InCircleSightBounds` (`(2*dx)^2 + (2*dy)^2 <= (2*radius + 1)^2` quando `sightShape = CIRCLE`).
  - `desenharEscuridao(ctx)` agora acumula `charSightValues` continuos `[0..1]` via `GetVisionLocs` (`_visaoOrigemX`/`_visaoOrigemY` + progresso de `pixelX`/`pixelY` em `moverPara`/`teleportarPara`), suavizando a transicao da nevoa durante o passo, ativa sempre que `CharSight` ou `TileSight` nao forem `Clear` (`Tiny Tunnel B1F-B4F` com sombra `DARK_TRANSPARENT = 0.5`; `B5F-B8F` com preto solido em tiles nao descobertos via `tilesDescobertos` e `0.5` nos ja explorados fora do FOV atual) e desenha as bordas suaves 8x8 de `assets/ui/pmdo/Dark.png` (`getBorderDarkness`).
- `src/ui/hud.js` e `src/input/controles.js`: `desenharBarrasVidaInimigos()`, o reticulo de alvo travado em `desenharMiraNoChao()` e `_elegiveisMira()` agora filtram por `window.visao.alvoVisivelParaEquipe(inimigo, 'char')`, `opacidadeVisual > 0` e status ocultos de carga (`STATUS_PMDO[status].oculto`), evitando vazar barras de HP ou travar mira em Pokemon escondidos na nevoa ou fora da linha de visao.
- `jogo.html`: camada `visao.desenharEscuridao(render.ctx)` posicionada antes de `desenharBarrasVidaInimigos` e `danosFlutuantes` (ordem canonica `PostDraw` -> `DrawOverlay`), com cache-busting `?v=20261206_fog_pmdo_canonico` (`visao.js`, `entidades.js`) e `?v=20261206_fog_charsight_v1` (`hud.js`, `controles.js`).

### Adicionado e Integrado (2026-12-06) -- Terrenos Canonicos, Mobility, LandedOnTiles e Fisica de Itens (P1)

- `src/world/terreno.js` e `src/world/fome.js`: metadados canonicos completos dos 9 terrenos de `Data/Terrain/*.json` (`BlockType`, `BlockLight`, `BlockDiagonal`, `MinimapColor`, `ItemLand`, `ItemDraw`, `ItemAllow`, `TerrainStates`), bitmask canonico de `Mobility` (`ElementMobilityEvent` de `Universal.json`: `water=1`, `fire=2`, `dragon=3`, `flying=7`, `ghost=8`, somado com `abilities.extraMobility`/`levitate`, `held_mobile_scarf`, `mobile`/`magnet_rise`, IQ `all_terrain_hiker`/`super_mobile`, respeitando `gravity`/`ingrain`/`magic_room`/`klutz`), `aplicarLandedOnTiles()` (`water` apaga `burn`, `water_poison` aplica `poison`, `lava` aplica `burn`, `wall` drena `800/1000` de fome via `fome.consumirFracao`) e `avaliarPousoItem()`.
- `src/world/dungeon.js` e `src/ui/minimap.js`: renderizacao pixel-art com bordas contextuais dos 6 terrenos especiais (`water`, `water_poison`, `lava`, `pit`, `grass`, `floor_cloud`) no mapa e cores `MinimapColor` no minimapa; `verificarChaoCaminhavel` conectado a `terreno.podePassarTipo` (preservando spawns sem ator apenas em `BlockType=0`), `tileBloqueiaDiagonal`, alias `obterTipoTerreno` e `alterarTerreno` sincronizando `matrizTiles` e `window.terreno`.
- `src/input/controles.js`, `src/entities/entidades.js`, `src/entities/pokemonai.js`, `src/combat/attackArea.js` e `src/world/itensChao.js`: movimentacao do jogador e da IA respeitando `Mobility` e `BlockDiagonal`; disparo de `terreno.aplicarLandedOnTiles` ao pousar em cada SQM; `ShotBlocked` diagonal e projeteis atravessando `water`/`lava`/`pit`/`grass` e bloqueando apenas em `wall`/`unbreakable`; `largarItemNoChao` e renderizacao de itens respeitando `ItemAllow`/`ItemLand` (queda em `pit`/`floor_cloud`, destruicao em `lava`, proibido em `wall`) e `ItemDraw` (`Transparent` alpha `0.65` e `Hide`).
- `tools/test_terrenos_canonico_headless.cjs`, `jogo.html` (`?v=20261206_terrenos_p1`) e `docs/RELATORIO-LACUNAS-PMDO-2026-12-06.md`: nova suite canonica de terrenos (47/47 OK), sincronizacao de cache-busting e fechamento de todos os 11 bugs criticos da secao 2 do relatorio.

### Adicionado e Refatorado (2026-12-06) -- Paridade Canonica de Intrinsics/Habilidades PMDO (P1)

- `tools/gerar_intrinsics_pmdo.cjs`, `data/gen1_intrinsics_data.js` e `data/gen1_species_intrinsics.js`: gerador reprodutivel a partir de `third_party/PMDOSetup/PMDO/Data/Intrinsic/` (298 intrinsics, 240 Released), `Data/Monster/` (1010 especies Gen 1-9 com `i1/i2/i3` + aliases) e `Data/Skill/` (`window.SKILL_STATES_PMDO`: `ContactState`, `FistState`, `JawState`, `PulseState`, `BladeState`, `SoundState`, `RecoilState`, `AdditionalEffectState`, `HealState`), preservando arvore de `hooks`, `prox` (`ProximityEvent` com `rad`/`ta`/`hooks`), `name` e `desc` (retrocompativel com `GEN1_INTRINSIC_DATA` e `GEN1_SPECIES_INTRINSICS`).
- `src/combat/abilities.js`: motor data-driven completo cobrindo todos os hooks canonicos do PMDO (`OnActions`, `BeforeHittings`, `BeforeBeingHits`, `AfterHittings`, `AfterBeingHits`, `AfterActions`, `BeforeStatusAdds`, `BeforeStatusAddings`, `OnStatusAdds`, `OnTurnStarts`, `OnTurnEnds`, `OnMapStarts`, `OnDeaths`, `OnRefresh`, `TargetElementEffects`, `UserElementEffects`) e motor generico de auras `ProximityEvent` (`intimidate`, `friend_guard`, `battery`, `dark_aura`, `fairy_aura`, `tablets_of_ruin`, `vessel_of_ruin`, `sword_of_ruin`, `beads_of_ruin`, `flower_gift`, `plus`/`minus`, `bad_dreams`, `aroma_veil`, `sweet_veil`, `pastel_veil`, `flower_veil`, `damp`, `victory_star`, `dazzling`, `queenly_majesty`).
- Novas APIs e habilidades ativas: `description()` (conectada ao `gerenciadorAliados.js`), `speciesIntrinsics()`, `skillHasState()`, `hasCharState()`, `extraMobility()`, `modifyMoveElement()` (`aerilate`, `pixilate`, `refrigerate`, `galvanize`, `normalize`, `liquid_voice`), `modifyMatchup()` (`scrappy`, `mind_s_eye`), `critBoostBonus()` (`super_luck`, `merciless`), `modifySecondaryChance()` (`serene_grace`, `sheer_force`, `shield_dust`), `hasMoldBreaker()` (`mold_breaker`, `teravolt`, `turboblaze`), `hasInfiltrator()`, `hasCorrosion()`, `isUnaware()`, `weatherSuppressed()` (`cloud_nine`, `air_lock`), `isDampActive()`, `afterAction()` (`drought`, `drizzle`, `sand_stream`, `snow_warning`, `electric_surge`, `grassy_surge`, `misty_surge`, `psychic_surge`, `healer`, `solar_power`, `rain_dish`, `ice_body`), `onStatusAdded()` (`synchronize`, `steadfast`), `onDeath()` (`aftermath`, `innards_out`), `onMapStart()` (`pickup`, `honey_gather`), `onBeforeStatStage()` (`contrary`, `simple`, `mirror_armor`, `clear_body`, `hyper_cutter`, `keen_eye`, `big_pecks`, `full_metal_body`), `soul_heart`, `beast_boost`, `wonder_guard`, `thick_fat`, `ice_scales`, `prism_armor`, `shadow_shield`, `iron_fist`, `tough_claws`, `strong_jaw`, `mega_launcher`, `sharpness`, `pressure`, `anger_point`, `justified`, `stamina`, `water_compaction`, `early_bird`.
- `src/combat/combate.js`, `src/combat/statStages.js`, `src/combat/statusEngine.js`, `src/combat/SkillLogic.js`, `src/entities/entidades.js`, `src/turns/turnos.js` e `jogo.html`: integracao completa dos novos hooks (inclusive `onTurnEnds` para aliados, `onMapStart` em `mudarAndar`, atribuicao automatica de `intrinsic` Gen 1-9 no spawn de `InimigoSelvagem`, e `dadosGolpe` completo em `calcularDanoDeStrike`), com cache-busting `?v=20261206_intrinsics_p1`.
- `tools/test_intrinsics_canonico_headless.cjs`: nova suite headless canonica de Intrinsics (59/59 verificacoes passando) e sincronizacao dos testes de cache-busting.

### Adicionado e Corrigido (2026-12-06) -- Auditoria Geral PMDO e Fechamento Completo do Backlog P0

- `docs/RELATORIO-LACUNAS-PMDO-2026-12-06.md`: auditoria completa de todos os subsistemas do PMDO (`third_party/PMDC`, `PMDODump` e `PMDOSetup/PMDO` v0.8.12) contra o estado atual do POMD IDLE, com contagens exatas e backlog priorizado (P0 a P3).
- `src/world/timeLimit.js`: `encerrarPorTempo()` agora dispara a expulsao real da dungeon (`sairDaDungeon('derrota', { motivoDetalhe: 'TimedOut' })`) ao concluir o fade preto (com fallback temporizado e protecao contra duplo disparo).
- `src/world/fome.js`, `src/combat/regen.js` e `src/turns/turnos.js`: fome passiva alinhada ao `NaturalHungerEvent` de `Data/Universal.json` (`80/1000` por rodada com acumulador `fullnessRemainder`, aplicada somente ao lider); em barriga `0`, `regen.js` bloqueia a regeneracao natural e aplica dano de starvation canonico (`-6%` MaxHP por rodada, minimo 1, mesmo em combate).
- `src/world/itensChao.js` e `src/turns/turnos.js`: implementado `AutoReviveEvent` canonico (`tentarAutoReviverAliado` e `tentarAutoReviverLiderSync`), consumindo `seed_reviver` equipada ou na bolsa, restaurando HP cheio e gerando `seed_plain` na morte do lider ou aliado; corrigido `seed_joy` e `seed_golden` para subir 1 e 3 niveis via `ganharExp`/`subirNivel`.
- `src/world/mapStatus.js`, `src/world/climaEngine.js` e `src/items/heldSystem.js`: `MapStatusEngine` refatorado para dicionario multi-status simultaneo (`this.ativos = new Map()`), eliminando sobrescrita entre clima, `shopping`/`thief`/`shop_security`, `scanner`, `gravity`, `inverse` e salas (`magic_room`, `trick_room`, `wonder_room`), sincronizado com `climaEngine`; efeitos mecanicos adicionados para `magic_room` (desativa `HeldSystem`), `wonder_room` (troca Def/SpDef), `gravity` (anula imunidade Terra de Voador/Levitate e amplia precisao em 5/3) e `fog` (reduz precisao para 2/3).
- `src/combat/statusEngine.js` e `src/combat/SkillLogic.js`: refatorado para multiplos status simultaneos (`statusMajor` exclusivo para os 6 majors + `statusSecundarios` coexistentes para barreiras, `focus_energy`, `sleepless`, `confuse`, `paused`, etc., com `temStatus`/`temBarreira`/`estandoProtegido` e remocao do bug de decremento duplo em `protect`/`crafty_shield`).
- `src/combat/combate.js`, `src/combat/battleEventHandlers.js` e `src/entities/entidades.js`: critico rolado antes dos estagios ignorando debuffs de Ataque e buffs de Defesa, checando `abilities.preventsCrit` (`battle_armor`/`shell_armor`) e multiplicador `2.5x` de `sniper`; removidas duplicidades de `Flash Fire` e `Sand Veil`/`Snow Cloak`; adicionado `CrossCategory` (`Psyshock`/`Psystrike`/`Secret Sword`), handler `PMDC.Dungeon.DamageRecoilEvent` e calculo canonico `HandoutRelativeExpEvent` no ganho de EXP ao abater inimigos.
- `src/entities/pokemonai.js`, `src/entities/entidades.js`, `src/world/salasEspeciais.js` e `src/turns/turnos.js`: `FindItemPlan` corrigido para nao equipar `'money'` (soma em `window.ouro` para equipe), verificar bolsa cheia para aliados e respeitar alcance de visao (`GetTileSightDims`); `MobSpawnMovesOff` aplicado em `_aplicarSpawnFeatures()` e em bosses `staged_boss` para destravar a fase 2 do `BossPlan`; clamp inferior de `MovementSpeed` ajustado para `-3`.
- `data/evolucoes_pmdo.js`, `src/world/cidadeRegras.js`, `src/world/cidadeEstado.js` e `src/ui/cidadeModo.js`: adicionada tabela `EVOLUCOES_RAMOS_PMDO` (todos os ramos multiplos canonicos, incluindo os 8 ramos do Eevee, Poliwhirl, Gloom, Slowpoke, Tyrogue, Kirlia, Snorunt, etc.); evolucao na cidade agora promove de verdade a entidade real (dex, stats, HP, tipos elementais, intrinsic, learnset ate o nivel atual e recarga de sprites/portraits).
- `tools/test_p0_paridade_pmdo_headless.cjs`, `tools/test_fome_headless.cjs`, `jogo.html` e testes de cache-busting: nova suite P0 (44/44 verificacoes) e cache-busting `?v=20261206_p0_paridade` atualizado.

### Otimizado e Corrigido (2026-12-06) -- Carregamento da Aba, Servidor HTTP/1.1 e Blindagem do Loader/HP

- `tools/dev_server.py`: migrado de `HTTPServer` (single-thread/HTTP 1.0/`no-store` global) para `ThreadingHTTPServer` com `HTTP/1.1` (keep-alive), compressao `gzip` em memoria indexada por `(caminho, mtime_ns, size)` para arquivos de texto (`.js`, `.json`, `.html`, `.css`, `.xml`), revalidacao condicional via `ETag` (`304 Not Modified`, `Cache-Control: no-cache` para scripts/dados e `public, max-age=3600` para sprites/sons/fontes; `/api/*` segue `no-store`) e supressao de spam de log 200/304.
- `src/data/ZoneLoader.js` e `src/core/missoes.js`: `_lerArquivo()` agora baixa os 6 JSONs de zona em paralelo via `Promise.all` (em vez de 6 `await` sequenciais); novo `carregarBasico()` baixa apenas `zone_spawns.json` para liberar Lobby e `missoes.inicializar()` imediatamente enquanto pre-carrega o restante em segundo plano; `carregar()` continua garantindo todos os 6 JSONs antes da dungeon.
- `src/ui/PortraitRend.js` e `src/ui/organizacaoEquipe.js`: cards de aliado (`.painel-aliado-slot`, vagas 2-4) agora sao retrateis em linha reta puramente horizontal (`translateX(108%)`) sem alterar altura/posicao vertical; quando um Pokemon de baixo sobe para um slot acima (por remocao do aliado anterior ou reordenacao `SUBIR`/`DESCER`/`LIDER`), o card destino executa animacao vertical suave (Web Animations API FLIP) vindo da posicao original enquanto o slot esvaziado por migracao oculta sem duplicar o sprite; o primeiro card (`#painel-lider-pmd`) permanece sempre visivel. Na tela de organizacao da equipe antes da dungeon, colocar/remover/reordenar membros ja atualiza os portraits laterais em tempo real (`substituir: true`) e `VOLTAR` sem confirmar restaura os portraits do save/lobby. Cache-busting `?v=20261206_portrait_flip` / `?v=20261206_preview_portrait` em `jogo.html`.
- `src/ui/lobby.js`: novos `aguardarImagensProntas()` e `aguardarSpritesProntos()`; `definirEquipe()` agora carrega `AnimData.xml` de toda a equipe/base em paralelo (`Promise.all`) e aguarda todas as imagens da casa e folhas `Idle` decodificarem antes do primeiro `desenhar()`.
- `jogo.html`:
  - `#tela-load` passou a overlay de tela cheia (`position: fixed; inset: 0; z-index: 9999`) cobrindo toda a janela ate que tudo esteja pronto, sorteando a cada abertura um sprite canonico `Walk` de perfil para a direita (Pikachu, Machoke, Meowth e iniciais Gen 1-3: Bulbasaur, Charmander, Squirtle, Chikorita, Cyndaquil, Totodile, Treecko, Torchic e Mudkip) correndo na horizontal acompanhando a barra de progresso de 0% a 100%.
  - Boot reestruturado em ordem estrita: `1/3 Carregando save` (repara HP, sincroniza time/base/ouro/inventario/storage, carrega zonas, `AnimData`, fontes e inicializa `missoes`) -> `2/3 Carregando layout` (monta lobby/cenario com imagens e sprites prontos ou selecao de lider) -> `3/3 Carregando portraits` (desenha retratos ja com folhas decodificadas, aguarda icones de item segurado e 2 quadros `requestAnimationFrame`) -> so entao oculta `#tela-load` no `finally`.
  - Ordem dos scripts sincronos preservada para evitar regressao de globais; cache-busting atualizado (`?v=20261206_boot_opt` em `ZoneLoader.js`/`missoes.js` e `?v=20261206_boot_ordem` em `lobby.js`) e testes de regressao de lobby sincronizados.

### Corrigido e Adicionado (2026-12-06) -- Auditoria Completa e Paridade Canonica da IA (PMDC/PMDO)

- `src/entities/aiFlags.js`: flags canonicas de `retreater` (`228`) e `retreater_itemless` (`224`) corrigidas conforme `Data/AI/*.json` e `AIInfo.cs`.
- `src/entities/player.js`, `src/entities/entidades.js` e `src/turns/turnos.js`: `Player.receberDano` e `Personagem.receberDano` agora registram `foiAlvejado`, `_foiFeridoNesteTurno` e `volateis.last_targeted_by = { contador: 0 }` (tick incremental em `_finalizarRodadaInterna`); removida a forcacao de ataque melee em `turnos.js` quando a IA decide `WAIT` (ex.: `wait_only`, `weird_tree`, `tit_for_tat`).
- `src/entities/aiChoices.js`: paridade completa com `AIPlan.cs` — `FillRangeTargets` com `blindspotOnly` e `extraTurns`, `AIRangeCalculator`, bloqueios de fogo amigo, `DistanceOnlyEvent` (`fake_out`/`first_impression`/`sucker_punch`), `KnowsMatchups` (`WonderGuard`, `AbsorbElement`, `Protect`, semi-invulneraveis, imunidades de status e `mod_speed` `[-3, 3]`), formulas exatas de dano/cura/status/swap/recuo.
- `src/entities/pokemonai.js`:
  - Corrigido bug em `obterAlvosAceitaveis` onde `TeamPartner` descartava inimigos para aliados (`go_after_foes`/`split_up`); corrigido `PositionChoice.Avoid (2)` em `calcularProximoPasso` com `dist <= 1`; corrigido `_mesmaSala(ator, null)` em `ExploreIfSeenPlan` e direcao da escada em `obterPassoVadiagem`.
  - Novos planos canonicos: `OrbitLeaderPlan`, `WaitWithLeaderPlan` e `ScriptPlan`, alem de `createNew()`/`initialize()` em `AITactic` e nos planos, e `_initBasePlanConfig` respeitando default `AbandonRangeOnHit` por classe-base (`true` para subclasses de `AttackPlan`, `false` para demais planos) e overrides dos JSONs (`stick_together`, `wait_there`, `turret`, `wait_attack`, `super_flee_stairs`, `mission_target`).
  - Novos helpers e protecoes na `PokemonAI`: `canPassChar`, `_blockedByObstacleChar`, `_blockedByHazard`, `_isIllusionStealth`, `_playerSensibleToAttack`, `_trySelectWalk`, `podePisarTileIA` (todos os tipos elementais, `gen_wall` para aliados, excecao de tile atual, `BlockedByHazard`, `canPassChar`/`ignorarAliadosNoCaminho`), `buscarCaminhoBFS` usando `podePisarTileIA`, uso tatico de itens por inimigos com `ItemMaster`, e `FindItemPlan` aceitando dinheiro com `includeMoney` quando held ocupado.
- `tools/test_ai_paridade_completa_headless.cjs`: nova suite cobrindo todas as correcoes e planos adicionados.
- `jogo.html` e testes de cache-busting: `?v=20261206_ia_canonica` aplicado em `turnos.js`, `entidades.js`, `player.js`, `aiChoices.js`, `aiFlags.js` e `pokemonai.js`.

### Adicionado/Alterado (2026-12-06) -- Conclusao da Fase B de Dungeon Canonica (B2-B7) e BlockLight (A4)

- `tools/gerar_zone_floor_plan.cjs`, `data/zone_floor_plan.json` e `src/world/zoneFloorPlan.js`: extracao completa de `FloorGen` (`GridFloorGen`, `RoomFloorGen`, `ChanceFloorGen`, `LoadGen`, `StairsFloorGen`), `InitGridPlanStep`/`InitFloorPlanStep`, `GridPath*`/`FloorPathBranch`, `RoomGen*`, `PerlinWaterStep`/`BlobWaterStep`/`PatternTerrainStep`, `DueSpawnStep`, `DefaultMapStatusStep`, `ShopStep`, `SpreadVaultZoneStep`, `SpreadBossZoneStep` (lendo `Data/Map/boss_*.rsmap`), `SpreadRoomZoneStep` (`RoomGenLoadEvo`), `SpreadCombinedZoneStep` e `ItemThemes`/`MobThemes`; novos acessores `obterFloorDef` e `obterPassosEspeciais`.
- `scripts/gerar_item_spawns.cjs`, `data/item_spawns.json`, `src/data/ZoneLoader.js` e `src/world/itensChao.js`: `itemSteps`/`moneySteps` agora preservam segmento e range; `ZoneLoader.itemSpawnsDoAndar` filtra pelo segmento/piso e expoe `dueItems` (`DueSpawnStep`); `itensChao.js` usa `dueItems` canonico, evita fallback legado onde a zona declara tabela vazia e spawna `extraItems` de `SpreadStepZoneStep`.
- `src/world/mapGenerator.js` e `src/world/dungeon.js`: PRNG deterministico por `seed`, geracao orientada por `floorDef` (`GridFloorGen` com `GridPathBranch`/`Circle`/`TwoSides`/`Cross`/`Grid`/`Tiered`/`Beetle`/`Pyramid`/`BranchSpread` e `RoomFloorGen`), 10 formas de sala (`RoomGenSquare`/`Cross`/`Round`/`Diamond`/`Triangle`/`Plus`/`Bump`/`Blocked`/`Cave`/`Oasis`), conectividade garantida por BFS real e `FloorStairsStep.MinDistance`.
- `src/world/terreno.js`, `src/world/visao.js` e `src/entities/pokemonai.js`: geracao espacial de terrenos (`PerlinWaterStep`, `BlobWaterStep`, `PatternTerrainStep`, `Oasis` com anti-chokepoint), `BLOCK_LIGHT` canonico (`grass`/`wall`/`unbreakable` = `true`), bloqueio de luz no FOV Dark e checagem 3x3 no `StalkerPlan` sem suspeita (fecha pendencia de A4).
- `src/world/monsterHouse.js`, `src/world/shopSystem.js`, `src/world/salasEspeciais.js`, `src/entities/entidades.js`, `src/input/controles.js` e `src/world/respawn.js`: `ItemTheme`/`MobTheme`, `warningTiles` e `intrusion_check` na Monster House; `shopSystem` orientado por `ShopStep` (com lojista Kecleon/Shuckle); `salasEspeciais.js` para Vaults (`SwitchSealStep`/`KeySealStep`/`GuardSealStep`), Boss Rooms (`SpreadBossZoneStep`) e Altar de Evolucao (`RoomGenLoadEvo`), com bloqueio de passagem e sprites `Block_Vault`/`Locked_Stairs`/`Tile_Switch`/`Evolution`; `respawn.js` com `RespawnFromRandomEvent` (`respawnRadius`) e exclusao de salas reservadas; `climaEngine.js` com fallback em `DefaultMapStatusStep`.
- `tools/test_dungeon_canonico_b7_headless.cjs`: nova suite B7 validando 148 andares nas 50 zonas (100% conectividade, spawns, determinismo, terrenos, `BlockLight`/`StalkerPlan`, `ShopStep`, `Vault`, `Boss`, `MonsterHouse` e `Respawn`).
- `jogo.html`, `docs/PLANO-CANONICO-IA-DUNGEON-100.md` e testes de cache-busting: `salasEspeciais.js` incluido e cache-busting atualizado (`?v=20261206_*`).

## [Nao Lancado] - 2026-12-05

### Adicionado (2026-12-05) -- Cenarios de ponta a ponta da IA (A6)

- `tools/test_ai_cenarios_headless.cjs`: novo teste headless (20 verificacoes) que chama `AITactic.processarTurno`, ou seja, o pipeline real da tatica (planos em sequencia, flags e motor de escolha), cobrindo skill choice, fuga, seguir lider, pegar item, evitar armadilha e turnos extras.
- `src/entities/pokemonai.js`: `FindItemPlan` alinhado ao `FindItemPlan.cs` (66-83) — ignora dinheiro quando `includeMoney=false` e itens com `Price > 0`; mantem `DontWantItem`.
- `src/entities/pokemonai.js`: `AttackFoesPlan` implementa `extraTurns = GetRemainingTurns - 1` (`AttackFoesPlan.cs` 83-106) via `window.turnos.getTotalTurnSlots`/`_turnsActedThisRound`; com turno sobrando reposiciona em `PositionChoice.Avoid` (2) e nao ataca, `CantInteract`/flinch sem `PlayerSense` forcam `Approach` (0) e `DumbAttack` ignora a regra. Fecha a pendencia residual de A4.
- `tools/test_iq_hooks_ia_headless.cjs` e `tools/test_iq_hooks_terreno_headless.cjs`: cache-busting esperado de `pokemonai.js` atualizado.
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md` e `docs/RELATORIO-PARIDADE-IA-2026-12-05.md`: A6 marcada como concluida; Fase A encerrada e backlog B (B1-B7) registrado.
- `jogo.html`: cache-busting de `pokemonai.js` para `20261205_cenarios_a6`.

### Adicionado (2026-12-05) -- Matriz GenSteps por zona (B1)

- `tools/gerar_matriz_gensteps_pmdo.js`: gera `docs/matriz-gensteps-zonas.json` lendo as 50 zonas de `third_party/PMDOSetup/PMDO/Data/Zone/*.json` (tipos de GenStep por zona/segmento, incluindo aninhados).
- `docs/MATRIZ-GENSTEPS-ZONAS.md`: matriz resumida por zona + tabela de suporte JS por tipo de GenStep (spawns/itens/traps/temas/terrenos já exportados por JSON; layout ainda fixo no `MapGeneratorPMDO`; passos de layout/salas especiais/script sem executor).
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md`: B1 marcada como concluída; próximo bloco B2.

### Adicionado (2026-12-05) -- Monster House canônica por SpreadHouseZoneStep (B3/B5 corte)

- `src/world/monsterHouse.js`: consome `SpreadHouseZoneStep` do `zoneFloorPlan` (range 0-based, chance, pools de itens/mobs com level/skills/tactic/features). Planeja sala elegivel (sem spawn do lider), coloca itens da pool no chao e arma trigger por entrada; ao entrar, spawna mobs e toca musica Monster House.
- `src/entities/entidades.js`: hook no movimento do jogador/aliado para disparar `MonsterHouse.checarEntrada`.
- `jogo.html`: carrega `monsterHouse.js` e planeja no inicio do andar.
- `tools/gerar_zone_floor_plan.cjs`/`data/zone_floor_plan.json`: exporta pools de house (itens/mobs) para uso runtime.
- `tools/test_monster_house_headless.cjs`: cobre range/chance/itens/trigger/nao-redisparo.
- Adaptacao declarada: sem MapStatus intrusion_check/warning tiles/ItemTheme+MobTheme engine; selecao por rate da pool.

### Adicionado (2026-12-05) -- Pipeline de GenSteps por andar (B2, fundacao)

- `tools/gerar_zone_floor_plan.cjs` e `data/zone_floor_plan.json`: plano canonico por zona/segmento com ZoneSteps e ranges (floor 1-based no acessor; range 0-based canonico), extraido de `third_party/PMDOSetup/PMDO/Data/Zone/*.json`.
- `src/world/zoneFloorPlan.js`: acessor `obterPassos/temPasso/tiposPassos/obterNomeAndar` para consulta por zona/andar/segmento.
- `src/data/ZoneLoader.js`: carrega o plano (`_lerFloorPlan`/`obterFloorPlan`) junto dos demais dados de zona.
- `tools/test_zone_floor_plan_headless.cjs`: valida sequencia de tipos/nome contra tiny_tunnel canonico e ranges/house de ambush_forest.
- `jogo.html`: inclui `zoneFloorPlan.js`; no inicio do andar resolve `__floorPlanAtual` via `ZoneLoader/zoneFloorPlan`, registra tipos no log dev e usa `FloorNameDropZoneStep` canonico para o rotulo do andar (fallback para `rotuloAndarPMD`).
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md`: B2 marcado como em andamento (fundacao + consumo inicial no fluxo de andar; falta despacho de layout/salas especiais no gerador).

### Adicionado (2026-12-05) -- Itens/equipe/especiais da IA (A5)

- `tools/gerarClassificacaoItensPmdo.js` e `src/data/itensClassificacaoPmdo.js`: classificacao canonica gerada dos `Data/Item/*.json` (82 itens com `BerryState`/`SeedState`/`WandState`/`AmmoState` ou `SortCategory 10`), incluindo `ArcThrow`, `UseAction`, efeitos do `UseEvent.OnHits` e status negativos lidos de `Data/Status/*.json`.
- `src/entities/aiItens.js`: `AIItensCanonicos` implementa `GetItemUseValues` (Berry/Seed/Wand/cat10) e `GetItemThrowValues` (Berry/Seed/Ammo) de `AIPlan.cs`.
- `src/entities/pokemonai.js`: `_tentarUsarItemTatico` usa a classificacao canonica (cura/status/PP/comida/buff no proprio ator; wand/debuff e arremesso no inimigo em linha com o aliado virado para o alvo). Orbs seguem fora do canonico; `orb_rebound` mantem o uso tatico como adaptacao declarada.
- `src/world/itensChao.js`: `usarItemEquipado` consome berry/seed/wand/medicine do slot Held via `_consumirItemUsado`; `usarItemDoInventario`, `usarWand` e `usarItemArremessado` aceitam `consumirEquipado`.
- `tools/test_ai_itens_headless.cjs` (38 verificacoes) e `tools/test_ai_especiais_headless.cjs` (34 verificacoes): itens da IA; ordens de equipe (6 `Assignable`), `thief`/`shopkeeper`, `WaitUntilMapStatusPlan("thief")`, `shopSystem.marcarThief` e resgate (`slow_wander`/`mission_target`).
- `tools/test_iq_hooks_ia_headless.cjs`, `tools/test_iq_hooks_terreno_headless.cjs` e `tools/test_integracao_resultado_dungeon_headless.cjs`: cache-busting esperado atualizado.
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md` e `docs/RELATORIO-PARIDADE-IA-2026-12-05.md`: A5 marcada como concluida.
- `jogo.html`: `itensClassificacaoPmdo.js` e `aiItens.js` adicionados antes de `pokemonai.js`; cache-busting de `pokemonai.js` e `itensChao.js` para `20261205_itens_a5`.

### Corrigido (2026-12-05) -- Planos especiais da IA (A4)

- `src/entities/pokemonai.js`: `AvoidPlan` reescrito como `DumbAvoid` fiel ao `AvoidPlan.cs` — `GetSeenCharacters(Alignment)`, fila estavel de `Dir8.None` a `Dir8.DownLeft`, soma de distancias euclidianas, `Grid.IsDirBlocked` (diagonais so por terreno), `TrapAvoider`, `respectPeers = !preThink`, pre-filtro de rank quando `RunFromAllies && !RunFromFoes` e `AbortIfCornered` decidindo `null`/`WAIT`.
- `src/entities/pokemonai.js`: `RetreaterPlan` e `ThiefPlan` agora derivam de `AvoidPlan`. Retreater usa `HP*Factor >= MaxHP` como corte, exige inimigo visto e dispara Teleport (slot com `SkillNum == "teleport"`, id 100) quando `!CantInteract`. Thief captura `origItem` na inicializacao e so foge com item equipado diferente e nao vazio.
- `src/entities/pokemonai.js`: `PreparePlan` cai para `AttackChoice.StandardAttack (0)`; `PreBuffPlan` usa `FirstMoveStatus` como marcador unico e so tenta `StatusAttack (3)`; `LeadSkillPlan` usa o slot 0 exato e respeita `CantInteract`; `CultDancePlan` exige item na visao de tile, consulta o proprio time e danca em 8 direcoes sem pisar no item; `StalkerPlan` usa `DarkRange + 1` (80 quando suspeito), alvo por menor Dist8 e direcoes canonicas de fallback.
- `src/entities/pokemonai.js`: exportadas no `window` as classes `PreBuffPlan`, `LeadSkillPlan`, `StalkerPlan`, `CultDancePlan`, `AvoidFoesCornerPlan`, `AvoidAlliesPlan`, `WaitPeriodPlan`, `StayInRangePlan`, `FleeStairsPlan` e `WaitUntilMapStatusPlan`.
- `tools/test_ai_planos_especiais_headless.cjs`: novo teste headless (28 verificacoes) de Retreater/Thief/PreBuff/LeadSkill/CultDance/AvoidPlan/PreparePlan/Stalker.
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md` e `docs/RELATORIO-PARIDADE-IA-2026-12-05.md`: A4 marcada como concluida; pendencia de luz do Stalker registrada para B3/B7.
- `jogo.html`: cache-busting de `pokemonai.js` para `20261205_planos_a4`.

### Corrigido (2026-12-05) -- Percepcao canonica da IA (A3)

- `src/world/visao.js`: `SeeAllChars` do PMDO agora e derivado do item equipado (`eventsByHook.OnRefresh` de `Data/Item/held_*.json`, incluindo `FamilyRefreshEvent`) e do MapStatus ativo (`scanner` = FactionRefresh Player; `monster_mansion` = todos), sem criar estado persistente no ator. `podeVer` usa `temSeeChars` antes do FOV.
- `src/world/dungeon.js`: `verificarChaoCaminhavel` ganhou `ignorarPersonagens`, equivalente ao `GetPathsPermissive` de `AIPlan.cs` (so o terreno bloqueia).
- `src/entities/pokemonai.js`: `podePisarTileIA`, `buscarCaminhoBFS` e `calcularProximoPasso` aceitam `{ respectPeers }`; `AttackFoesPlan` usa `respectPeers = !preThink` (fase de acao respeita pares, preThink ignora) como no `AttackFoesPlan.cs`.
- `tools/test_ai_percepcao_headless.cjs`: novo teste headless (28 verificacoes) de CharSight/FOV, LoS, X-Ray Specs, Scanner/Monster Mansion, targetLoc e respectPeers.
- `tools/test_iq_hooks_ia_headless.cjs` e `tools/test_iq_hooks_terreno_headless.cjs`: cache-busting esperado atualizado.
- `jogo.html`: cache-busting de `visao.js`, `dungeon.js` e `pokemonai.js` para `20261205_percepcao_a3`.

### Corrigido (2026-12-05) -- Paridade canonica das taticas de IA (A1/A3/A4)

- `src/entities/pokemonai.js`: as 37 taticas de `third_party/PMDOSetup/PMDO/Data/AI/*.json` agora existem com o ID canonico; `wander_dumb_itemless`, `wander_normal_itemless`, `retreater_itemless` e `wait_attack` deixaram de ser apelidos e viraram instancias proprias. Sequencia de planos corrigida em `wander_dumb`, `wander_normal`, `wander_smart`, `item_finder`, `wait_and_see`, `retreater` e `super_flee_stairs`.
- `src/entities/pokemonai.js`: adicionada `FLAGS_PLANOS_CANONICOS` com o campo `IQ` de cada plano (mascara `AIFlags` em `AIPlan.cs`), aplicada pelo construtor de `AITactic`; a flag da tatica fica apenas como fallback. Corrigidos `SelfStatusRange`, `RestrictedMobilityTypes`, `StairIds` e removido `return` morto de `WaitPlan`.
- `src/entities/pokemonai.js`: `FollowLeaderPlan` nao usa mais o alvo de combate como lider; sem lider explicito ou lista de time o plano e no-op, evitando que monstro selvagem siga o jogador. `ExplorePlan` passou a guardar restricoes de mobilidade.
- `tools/test_paridade_ia_canonica_headless.cjs`: novo teste headless que compara IDs, sequencia de planos, flags por plano e campos de config contra os 37 JSONs canonicos.
- `docs/RELATORIO-PARIDADE-IA-2026-12-05.md`: relatorio da matriz de paridade e pendencias (A2/A3/A4/A5/A6).
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md`: A1 marcada como concluida; A3/A4 em andamento com o que ja foi fechado.
- `jogo.html`: cache-busting de `pokemonai.js` para `20261205_paridade_ia_v1`.

### Corrigido (2026-12-05) -- Nucleo de decisao canonico da IA (A2)

- `src/entities/aiChoices.js`: `escolher` agora monta os pools canonicos de `AIPlan.cs` e implementa fielmente os AttackChoice 0-4. StandardAttack usa so o ataque basico; DumbAttack pondera skills + basico (x2) e devolve Wait quando sorteia acerto imaginado; RandomAttack cai para a ofensiva que acerta agora; StatusAttack nao cai mais para ofensiva quando nao ha status util; SmartAttack separa os maximos de status e nao-status e sorteia entre eles.
- `src/entities/aiChoices.js`: `AIRangeCalculator.escolherTileParaPosicao` implementa PositionChoice (Approach sem desvio, Close no tile mais proximo do alvo, Avoid no mais distante). `FillRangeTargets` corrigiu o peso de linha para Dist8 e passou ThrowAction para o quadrado da area.
- `src/entities/pokemonai.js`: `AttackFoesPlan` usa `escolherTileParaPosicao` com o `positionPattern` do plano ao posicionar.
- `tools/test_ai_nucleo_decisao_headless.cjs`: novo teste headless do nucleo (AttackChoice 0-4, acerto imaginado, peso x2 do basico e PositionChoice).
- `docs/PLANO-CANONICO-IA-DUNGEON-100.md` e `docs/RELATORIO-PARIDADE-IA-2026-12-05.md`: A2 marcada como concluida e pendencias atualizadas.
- `jogo.html`: cache-busting de `aiChoices.js` e `pokemonai.js` para `20261205_nucleo_a2`.

## [Nao Lancado] - 2026-12-03

### Corrigido (2026-12-03) -- Margem de esconderijo de Pokemon fora da visao do lider

- `src/world/respawn.js`: aumentada a margem da janela de reposicao do lider de `+/-9 x / +/-7 y` para `+/-11 x / +/-9 y` (`VISAO_X=11`, `VISAO_Y=9`), adicionando 2 SQMs de buffer fora do campo de visao do lider para que Pokemon reposicionados nao surjam tao proximos.
- `src/world/mapGenerator.js`: aplicada a mesma margem de 2 SQMs no spawn inicial de monstros (`dentroDoCampoVisao` passou de `<= 9/7` para `<= 11/9`), mantendo a mecanica consistente na tela e no minimapa.
- `src/world/visao.js`: <span style="color:#9d7cd8">raioEfetivo</span> agora usa o tamanho real do canvas (<span style="color:#f5a742">640x480</span>, tile <span style="color:#f5a742">24</span>) em vez de travar em <span style="color:#f5a742">7</span>, evitando que Pokémon na tela sumam ao se afastar para cantos/bordas.
- `src/world/dungeon.js`: <span style="color:#9d7cd8">gerarMapaDebugSalaUnica</span> agora reseta a visibilidade para <span style="color:#f5a742">CLEAR</span> (sem herdar escuridão do andar anterior).
- `jogo.html`: cache-busting atualizado para <span style="color:#9ee77a">mapGenerator.js?v=20261203_hide_margin_v1</span>, <span style="color:#9ee77a">respawn.js?v=20261203_hide_margin_v1</span>, <span style="color:#9ee77a">visao.js?v=20261203_fov_screen_radius</span> e <span style="color:#9ee77a">dungeon.js?v=20261203_debug_visao_clear</span>.

### Alterado (2026-12-03) -- Inicio da canonizacao IA/Dungeon (paridade)

- `docs/PLANO-CANONICO-IA-DUNGEON-100.md`: criado plano de execucao para levar IA e Dungeon/geracao/spawn a 100% canonico (matriz de paridade, nucleo de decisao, GenSteps por zona, validacao).
- `src/entities/pokemonai.js`: registrado `wait_only` no mapa `AITACTICS` (fonte canonica: `third_party/PMDOSetup/PMDO/Data/AI/wait_only.json`, plano `WaitPlan` IQ 400); `node --check` OK.

## [Nao Lancado] - 2026-12-02

### Corrigido (2026-12-02) -- Cortes de texto, alinhamento e layout dos menus

- `src/ui/menuPausa.js`, `src/ui/hud.js`: aumentada a largura do menu principal (`OUTROS`, `EQUIPE`), corrigido o truncamento prematuro em `EQUIPE` (`18` -> `200` px), ajustado o padding esquerdo do cursor `>`, ampliada a altura da caixa `INFO` para nao cortar `ENTER/F: OK ESC: VOLTAR`, padronizados `IDIOMA: PT` e `TATICAS`, e ajustada a barra de status no topo do canvas.
- `src/ui/menuBolsa.js`: alterada a grade de 3 para 2 colunas para exibir nomes completos dos itens em portugues e ajustado o posicionamento/padding do submenu de acoes.
- `src/ui/menuHabilidades.js`: ajustado o rodape (`Q/ESC: FECHAR` sem corte), ampliado o limite de largura na coluna `EQUIPADAS`, afastada a coluna `APRENDIDAS` do divisor central, adicionado espacamento apos o icone no painel de detalhes e formatada precisao `-1` como `--`.
- `src/ui/seletorMapas.js`, `src/ui/cidadeModo.js`: centralizados verticalmente os textos de botoes e titulo `SELECAO DE JORNADA`, corrigido o corte e o contraste nos cards da Cidade (`TROCA DE TESOURO DO SABLEYE`, `TUTOR DO BLAZIKEN`), centralizado `VOLTAR AO LOBBY` e estendida a grade de fundo ate a base do canvas.
- `jogo.html`, `src/ui/PortraitRend.js`, `src/world/itensChao.js`: contido o `#dev-toolkit-panel` na moldura com rolagem vertical, movido `#btn-gerenciador-mesa` para a barra `#lobby-acoes`, corrigido o contraste de `+100 GOLD`, agrupados os atalhos de `#faixa-comandos`, zerada a barra de HP inicial quando `0/0`, corrigido o encoding em `"no chão deste andar!"` e atualizado o cache-busting (`?v=20261202_menus_fix1`).
- `tools/test_cidade_lobby_headless.cjs`, `tools/test_integracao_resultado_dungeon_headless.cjs`: atualizado o cache-busting esperado nos testes headless.

### Documentado / Prototipado (2026-12-02) -- Arvore de menus do PMDO

- `docs/ARVORE-MENUS-PMDO.md`: documentada a arvore completa e canonica de menus do PMDO (`MainMenu`, `TopMenu`, servicos de Vila/Base e menus contextuais), extraida de `third_party/PMDC/RogueEssence/RogueEssence/Menu/` e `Strings/strings.pt.resx`.
- `prototipo-arvore-menus-pmdo.html`: criado prototipo HTML unico e descartavel simulando a ordem de abertura e empilhamento dos menus (incluindo alternancia Dungeon vs Vila, navegacao por teclado/clique e as 4 abas do Sumario de Pokemon).

### Prototipado (2026-12-02) -- Comparacao de tamanho de glifos e botoes (Wheel / Menu Q)

- `prototipo-tamanho-glyphs-wheel-menuq.html`: prototipo HTML unico e descartavel comparando "hoje vs novo" na Skill Wheel e no Menu de Moves (Q). Faixa de referencia: tipagem <span style="color:#f5a742">12x12</span> (wheel hoje), <span style="color:#f5a742">14x14</span> (menu Q hoje), <span style="color:#f5a742">16x16</span> (novo); botoes de atalho da wheel <span style="color:#f5a742">14x14</span> (hoje) e <span style="color:#f5a742">16x14</span> (novo). No Menu Q, apenas glifos de tipagem mudam (sem botoes de atalho). Usa assets reais de `assets/ui/type_icons/` e `assets/ui/key_glyphs/` quando disponiveis.

### Alterado (2026-12-02) -- Tamanho dos glifos de tipagem e botoes de atalho (Wheel / Menu Q)

- `src/ui/skillWheel.js`: botao de atalho da tecla aumentado para <span style="color:#f5a742">16x14</span> (antes 14x14) e glifo de tipagem aumentado para <span style="color:#f5a742">16x16</span> (antes 12x12), com ajuste de posicionamento do texto do tipo.
- `src/ui/menuHabilidades.js`: glifo de tipagem aumentado para <span style="color:#f5a742">16x16</span> (antes 14x14, padrao de `_desenharIconeTipo`) nas listas Equipadas/Aprendidas e no cabecalho da descricao.
- `jogo.html`: cache-busting atualizado para <span style="color:#9ee77a">menuHabilidades.js?v=20261202_glyphs_16x16</span> e <span style="color:#9ee77a">skillWheel.js?v=20261202_glyphs_16x16_btn_16x14</span>.

### Padronizado (2026-12-02) -- Layout unico PMDO para todas as janelas internas

- `src/ui/janelaBase.js`: criado modulo compartilhado `window.JanelaPMDO` com fundo `MenuBG.png` (`alpha 0.78`), borda 9-patch `MenuBorder.png` sincronizada com a variante ativa (`OPCOES -> BORDA`), `Divider.png`, `Cursor.png`, backdrop `rgba(3, 6, 16, 0.52)`, botoes padrao, aplicacao em overlays DOM (`aplicarEmDOM`) e tipografia unica `'Press Start 2P', monospace`.
- `src/ui/menuHabilidades.js`, `src/ui/menuPausa.js`, `src/ui/menuGround.js`, `src/ui/hudLevelUp.js`, `src/ui/skillWheel.js`, `src/ui/menuBau.js`, `src/ui/seletorMapas.js`, `src/ui/gerenciadorAliados.js`: alinhados para respeitar a variante de borda selecionada, unificar opacidade/backdrop, usar `Divider.png`, `Cursor.png` e destaque ciano PMDO (`rgba(0, 255, 255, 0.14)`).
- `src/ui/resumoEquipe.js`, `src/ui/cidadeModo.js`, `src/ui/telaResultadoDungeon.js`: removida a fonte `Consolas, monospace` e caixas solidas antigas; convertidas para `'Press Start 2P', monospace` com `MenuBG.png` + `MenuBorder.png` + `Divider.png`.
- `src/ui/quadroMissoes.js`, `src/ui/organizacaoEquipe.js`, `jogo.html`: janelas DOM sobrepostas (`#quadro-missoes`, `#painel-organizacao`, `#prompt-recrutamento`) passaram a usar fundo e borda 9-patch dinamicos via canvas auxiliar; cache-busting `?v=20261202_padrao_ui` aplicado.
- `tools/test_cidade_lobby_headless.cjs`, `tools/test_resumo_equipe_headless.cjs`, `tools/test_quadro_missoes_headless.cjs`, `tools/test_integracao_resultado_dungeon_headless.cjs`: atualizado cache-busting dos arquivos de UI.

### Adicionado/Corrigido (2026-12-02) -- Fechamento dos gaps do item 7 (Inventario)

- `src/world/itensChao.js`: API de atalhos 1-4 do inventario (`definirAtalho`, `obterAtalho`, `usarAtalho`, normalizacao), persistencia em shape fixo 1-4; berries element canonicas de mudanca de tipo aplicadas ao usar (`ChangeToElementEvent.TargetElement`; ex.: `berry_occa`->fogo, `berry_passho`->agua, `berry_wacan`->eletrico, `berry_yache`->gelo, `berry_chople`->lutador etc.), com regra: muda para tipo unico; nao consome se o alvo ja e desse tipo; nao consome sem mapeamento canonico; guards sem consumo para `assembly_box`, `wand_totter`, `machine_ability_capsule` e `recall_box` (placeholders canonicos onde nao ha UI de selecao).
- `src/ui/menuBolsa.js`: badge de atalho por slot/item correto e getter do item selecionado para atribuicao de atalho.
- `src/input/controles.js`: teclas 1-4 definem atalho na bolsa aberta e usam o atalho no gameplay (uso bem-sucedido registra turno como acao, exceto `orb_escape` canonico); selecao de item preservada ao definir atalho; tecla 1-4 nao e engolida quando a guarda de contexto falha.
- `src/core/saveSystem.js`: round-trip de `atalhosItens` no save/load.
- `tools/test_inventario_gaps_headless.cjs`: expandido para 23 casos cobrindo atalhos, berries element, guards de machine/wand/recall e ausencia de consumo indevido.
- Pendencias honestas: `machine_ability_capsule` e `recall_box` permanecem como placeholders canonicos sem UI de selecao de habilidade; inventario completo (menu usar/jogar/definir atalho completo, orbes/sementes/elixires variados) ainda parcial no roadmap.

## [Nao Lancado] - 2026-11-27

### Corrigido (2026-12-01) -- Limpeza de logs e testes atualizados

- `src/combat/SkillLogic.js`: removidos os avisos temporarios `[SKILL] dano` e `[SKILL] sem alvos`; cache-busting `?v=20261201_limpeza_logs_v1` em `jogo.html`.
- `tools/test_dano_fase1_headless.cjs`: o ataque basico (`idGolpe: 0`) agora espera piso de 1 dano, inclusive apos `modifyDamageTaken` e `modifyDamageDealt`, conforme decisao do dono.
- `tools/test_integracao_resultado_dungeon_headless.cjs`, `tools/test_iq_hooks_andar_headless.cjs` e `tools/test_iq_hooks_combate_headless.cjs`: cache-busting atualizado para `turnos.js?v=20261130_atk_face_v1`, `combate.js?v=20261130_min1_default` e `SkillLogic.js?v=20261201_limpeza_logs_v1`.
- Validacao: `node --check src/combat/SkillLogic.js`, `node tools/test_traps.js` e os 75 testes headless passaram sem falhas.

### Adicionado/Corrigido (2026-11-30) -- Aliado caido, Reviver Seed canonica e VFX de missao
- Aliado derrotado em dungeon nao e mais apagado do save: sai da equipe ativa, fica salvo no roster com `caidoNaDungeon`, e volta utilizavel na proxima dungeon.
- Reviver Seed segue o fluxo canonico de `AutoReviveEvent` (AskToUse na morte): ao aceitar, revive com HP cheio e vira `seed_plain`; ao recusar ou sem seed, o aliado fica salvo no roster.
- Captura com vaga deixada por aliado caido entra direto na equipe ativa, sem prompt de escolher quem fica; o caido permanece no roster/base.
- Resgate de missao (F no alvo) agora mostra `Emote_Happy`, raio `Column_Yellow` e som de SendHome antes de concluir o resgate, com bloqueio contra duplo disparo.
- Som canonico `DUN_Send_Home` nao estava presente em `assets/sound`; mapeado provisoriamente para o alias `sendHome` usando `DUN_Heal.ogg` (decisao explicita, ajustar quando o asset canonico estiver disponivel).
- Testes: `tools/test_aliado_caido_roster_headless.cjs`, `tools/test_reviver_seed_canonica_headless.cjs`, `tools/test_captura_slot_caido_headless.cjs`.
- Cache-busting `?v=20261130_aliado_caido_v2` em `entidades.js`, `saveSystem.js`, `itensChao.js`, `missaoSpawn.js`, `audioManager.js`, `effectManager.js`.


### Corrigido (2026-11-30) -- Contencao do nome da dungeon

- O nome da dungeon fica em uma linha com reticencias, o retrato nao pode ser comprimido e o card usa `overflow:hidden` como rede de seguranca; nomes como `Labyrinth of the Lost` nao empurram o botao para fora.
- `tools/test_quadro_missoes_headless.cjs` cobre o nome longo, o retrato fixo e o vazamento do card.

### Adicionado (2026-11-30) -- ESC fecha o Board

- Com o balao do quadro aberto, ESC fecha o Board, consome o evento e nao abre o menu de pausa por cima.
- Com o balao fechado, ESC continua livre para os demais menus.
- `tools/test_quadro_missoes_headless.cjs` cobre o fechamento, o consumo do evento e a ausencia de interferencia.

### Alterado (2026-11-30) -- Recompensas empilhadas com icones

- Cada recompensa ocupa uma linha propria dentro do card: glifo da moeda com o valor, sprite de Oran com `1 ORAN`, sprite de Lepa com `1 LEPA` e fama como texto.
- As linhas usam largura maxima de 100%, `box-sizing:border-box`, `overflow:hidden` e texto com reticencias, para nada vazar do card.
- O botao do card recebe `padding:0 4px` e `line-height:16px`, evitando que o estilo global de `.btn-poke` aumente sua altura.
- `tools/test_quadro_missoes_headless.cjs` cobre as quatro linhas, os icones e a contencao.

### Alterado (2026-11-30) -- Card de missao sem faixa de andares

- O card mostra somente o nome da dungeon em amarelo; a faixa `B1F-B...F` foi removida a pedido do dono.
- O card entregue agora fica totalmente cinza, inclusive a dungeon, mantendo a mesma altura dos demais.
- Cache-busting `?v=20261130_board_v4` em `quadroMissoes.js`.

### Adicionado (2026-11-30) -- Balao do Board ampliado

- O balao do quadro de missoes passou a ocupar 560 px, centralizado no lobby, com titulo e botao FECHAR alinhados ao centro.
- Os quatro cards agora tem a mesma largura e altura, retrato de 96 px, nome e dungeon centralizados, e botao ACEITAR/CONCLUIR/ATIVA fixo na base; card entregue continua cinza e com a mesma altura.
- A dungeon e a faixa de andares aparecem em amarelo, e o valor da recompensa usa o glifo `assets/ui/font_glyphs/Icon_Dinheiro.png` no lugar da palavra POKE.
- `tools/test_quadro_missoes_headless.cjs` cobre o balao, a simetria, o botao, a cor, o glifo e o cache-busting `?v=20261130_board_v3` em `quadroMissoes.js`.

### Corrigido (2026-11-30) -- Cards de resgate aleatorios

- `missoes.inicializar()` agora aguarda `zoneLoader.carregar()` antes de sortear os cards; antes disso, `jornada()` retornava vazio e o quadro caia no fallback fixo Bulbasaur, Charmander, Squirtle e Pikachu, todos com dungeon Jornada.
- Saves com o quarteto invalido sao reparados no carregamento e regravados com zonas e especies sorteadas; se houver missao ativa, o alvo, o dex e o nivel sao preservados e o card recebe uma dungeon real.
- `tools/test_missoes_carregamento_headless.cjs` cobre a corrida, o reparo do save e a preservacao da missao ativa; cache-busting `?v=20261130_board_v5` em `missoes.js`.

### Corrigido (2026-11-30) -- Revisao final do Board

- `concluirNoBoard()` nao grava mais o checkpoint antes dos creditos: o Board salva uma unica vez, depois de ouro, Oran, Lepa e fama, evitando missao entregue sem recompensa se o save final falhar.
- `aceitar()` rejeita card ja concluido, inclusive por chamada direta no console; os cards ainda pendentes continuam podendo ser aceitos na hora.
- `tools/test_missao_conclusao_headless.cjs` cobre os dois casos; cache-busting `?v=20261130_board_v4` em `missoes.js`.

### Corrigido (2026-11-30) -- LIBERAR com nomes repetidos

- `_confirmarLiberar()` passou a remover o Pokemon somente da lista da sua origem: `time`/`lider` em `window.listaAliados`, `base` em `window.baseAliados`.
- Com dois Bulbasaur de mesmo nome e indice 0, liberar o da base preserva o do time, e vice-versa; o checkpoint e a memoria viva acompanham a mesma remocao.
- `tools/test_gerenciador_liberar_headless.cjs` cobre os dois sentidos; cache-busting `?v=20261130_board_v2` em `gerenciadorAliados.js`.

### Corrigido (2026-11-30) -- Alvo de resgate na dungeon do card

- O card passa a guardar `maxAndar` e cobre a dungeon inteira: `andarInicio = 1` e `andarFim = maxAndar`; o quadro mostra a faixa completa.
- `missaoSpawn.chanceNoAndar()` começa em 25% no primeiro andar e chega a 100% nos tres ultimos; o alvo so nasce na dungeon do card e dentro do ultimo andar.
- O spawn deixou de usar DevSandbox: `missaoSpawn.js` escolhe tiles do gerador (com fallback em `respawnInimigos.tilesLivresForaDaVisao()`), carrega o AnimData e cria um `InimigoSelvagem` com tatica `slow_wander`, flags de alvo e ordem de turno, como os NPCs de loja.
- `tools/test_missao_spawn_headless.cjs` cobre a fabrica assincrona e a ausencia de DevSandbox; cache-busting `?v=20261130_board_v3` em `missoes.js` e `?v=20261130_board_v2` em `missaoSpawn.js`.

### Alterado (2026-11-30) -- Entrega da missao no Board

- A recompensa de resgate deixou de ser creditada na saida da dungeon: `registrarFimDungeon()` so conta a dungeon, aplica o reset apos oito dungeons sem missao ativa e preserva o resgate pendente.
- O card resgatado mostra CONCLUIR no quadro; `concluirMissaoNoBoard()` credita Poké, Oran, Lepa e fama, grava `missao_concluida`, marca o card como concluido (cinza) e libera a missao para aceitar outra na hora.
- A tela de resultado nao anuncia mais a conclusao; cache-busting `?v=20261130_board_v2` em `missoes.js`, `quadroMissoes.js`, `telaResultadoDungeon.js` e `jogo.html`.

### Adicionado (2026-11-30) -- Recompensa de resgate na tela de resultado

- `concluirMissaoNaSaida()` credita Poké, Fruta Oran, Fruta Lepa e fama quando o resgate aconteceu; `concluida`, `fugir`, `escapou` e `derrota` pagam o valor cheio, sem reducao pela penalidade de fuga.
- A saida normal e a saida por recarga passam pelo mesmo caminho; a creditacao acontece antes do checkpoint e do snapshot, entao ouro e itens entram no save e no relatorio.
- A tela de resultado desenha o aviso e a recompensa; `tools/test_missao_conclusao_headless.cjs` cobre o contrato e o cache-busting de `telaResultadoDungeon.js` passa a `?v=20261130_missoes_v1`.

### Adicionado (2026-11-30) -- Alvo de resgate neutro

- `src/world/missaoSpawn.js` cria o alvo da missao ativa no andar da faixa contratada, com 25% de chance, em tile livre fora da visao, com tatica `slow_wander` e sem guarda de dano.
- A tecla F olhando para o alvo registra o resgate, remove a entidade do mapa e consome o turno sem disparar o motor de ataques; sem alvo na frente o ataque permanece normal.
- A reposicao de inimigos e a IA nao contam o alvo neutro; `tools/test_missao_spawn_headless.cjs` cobre o contrato e os quatro JS tocados ganharam cache-busting `?v=20261130_missao_alvo_v1`.

### Adicionado (2026-11-30) -- Quadro de missoes no lobby

- O mural Mission_Board.png da sala da equipe abre um quadro com quatro cards verticais: retrato, destino, faixa de andares e recompensa, com um botao ACEITAR por card.
- O card ativo fica marcado e nao pode ser trocado; o quadro fecha ao aceitar ou pelo botao FECHAR.
- `tools/test_quadro_missoes_headless.cjs` e o teste de modo do lobby cobrem renderizacao e clique; cache-busting `?v=20261130_quadro_v1` em lobby e `?v=20261130_missoes_v1` no quadro.

### Adicionado (2026-11-30) -- Estado das missoes de resgate

- `src/core/missoes.js` gerencia quatro cards sorteados do pool da zona, uma missao ativa por corrida, o contador de oito dungeons e a recompensa por tier do `nivelPMDO`.
- `concluida`, `fugir`, `escapou` e `derrota` pagam a recompensa cheia quando o alvo foi resgatado; o estado passa a persistir em `data.global.missoes` e saves antigos sao normalizados.
- `tools/test_missoes_estado_headless.cjs` cobre o contrato; cache-busting `?v=20261130_missoes_v1` em saveSystem e missoes.

### Corrigido (2026-11-30) -- LIBERAR remove o aliado de vez

- O botao LIBERAR do Gerenciador deixou de empurrar o Pokemon para a base: ele agora sai do time, nao entra na base, nao aparece na casa e nao volta no checkpoint.
- A confirmacao fala em remocao definitiva e a cena da casa e reconstruida por `window.sincronizarCasaComEstado()` logo apos a gravacao; lider e favoritos continuam protegidos.
- `tools/test_gerenciador_liberar_headless.cjs` passou a cobrir o novo contrato; cache-busting `?v=20261130_liberar_remocao` em gerenciadorAliados e lobby.

### Documentado (2026-11-30) -- ROADMAP: recrutamento marcado como concluido

- Item 10 passou de pendente para concluido: a captura por Apricorn ja esta implementada e testada desde 24/11.
- O detalhamento trocou a descricao generica "apos derrotar mob" pela via real de captura, com a taxa canonica de `RecruitmentBattleEvent.cs`, o limite de nivel, o teto de 10 aliados e a janela da equipe cheia.
- `tools/test_itens_headless.cjs` passou a verificar o contrato do roadmap; nenhum comportamento de gameplay foi alterado.

### Documentado (2026-11-29) -- R2 IQ F4: backlog de hooks fechado

- As oito skills de IQ sem evento equivalente passaram a declarar `preRequisito` em `data/iqExplorers.js`.
- `src/core/iqSkillsHooks.js` expoe `pendencias()` com o sistema ausente de cada uma, sem alterar `pendentes()` nem os 53 hooks ativos.
- `ROADMAP.md` registra IQ como parcial (F1-F3 entregues) e lista o pre-requisito das oito skills; nenhuma regra de gameplay foi inventada.
- Cache-busting `?v=20261129_iq_f3_backlog` nos dois scripts; teste headless e suite completa atualizados.

### Corrigido (2026-11-29) -- R2 3.8: Nivel sempre visivel na aba EQUIPE

- A linha de nivel voltou a aparecer em todos os cards da aba EQUIPE, mesmo quando o Pokemon nao subiu de nivel.
- O trecho `-> X` so e acrescentado quando ha progresso real (`NIVEL: 27 -> 28`); sem progresso, o card mostra apenas `NIVEL: 27`.
- Cache-busting `?v=20261129_r2_3_8_nivel` em telaResultadoDungeon; teste headless ajustado e suite completa.

### Corrigido (2026-11-29) -- R2 3.7: Retrato canonico e linhas enxutas na aba EQUIPE

- Os cards da aba EQUIPE passaram a usar o retrato canonico de `SpriteCollab/portrait/<dex>/Normal.png`, 40x40, com o gradiente amarelo e a moldura do retrato do HUD da esquerda; Onix usa `0095/Normal.png` e aparece inteiro.
- A linha de nivel so aparece quando ha progresso (`27 -> 28`); sem progresso ela some. A EXP passou a ser uma unica linha, com `EXP: +0` quando nao ha ganho.
- O bloco `SUPPLY ANALYSIS - EM PREPARACAO` foi removido da tela de resultado.
- O nome do Pokemon no card usa `Press Start 2P`, a mesma fonte do nome no retrato do HUD da esquerda.
- Cache-busting `?v=20261129_r2_3_7_retrato_hud` em telaResultadoDungeon; teste headless atualizado e suite completa.

### Corrigido (2026-11-29) -- R2 3.6: Sprite idle sem torcao e corte

- O retrato dos cards da aba EQUIPE passou a recortar o quadro Idle direto da folha, com escala uniforme limitada a 40x40; antes o canvas 44x52 do `PortraitRend` era redesenhado em 48x48, esticando a largura e comprimindo a altura.
- Quadros altos, como Mewtwo 32x64 e Onix 96x104, deixaram de ter a cabeca cortada: Onix agora aparece em cerca de 37x40 com a cabeca inteira dentro do card, mantendo a proporcao do `AnimData.xml`.
- Coluna e linha do frame sao limitadas ao tamanho real da folha; sem folha pronta, o cartao com a inicial continua.
- Cache-busting `?v=20261129_r2_3_6_sprite40` em telaResultadoDungeon; teste headless com os argumentos do `drawImage` e suite completa.

### Corrigido (2026-11-29) -- R2 3.5: Retratos na aba EQUIPE

- A aba EQUIPE passou a resolver cada card para a entidade real com as folhas de animacao carregadas, em vez de usar so os metadados do snapshot; com isso o retrato idle aparece no lugar do cartao amarelo generico.
- A cena do lobby e a fonte preferida apos sair da dungeon, com fallback para `window.player` e `window.listAliados` na sessao ativa; o nome do membro precisa coincidir e, sem entidade compativel, o cartao de texto antigo permanece.
- Cache-busting `?v=20261129_r2_3_5_retratos` em telaResultadoDungeon; teste headless de regressao e suite completa.

### Adicionado (2026-11-29) -- R2 3.4: Janela verde e icones na tela de resultado

- A tela de resultado passou a usar os mesmos sprites da bolsa, `MenuBG.png` e `MenuBorder.png`, em 9-patch com a borda verde desenhada por cima de todo o conteudo; se as imagens nao estiverem prontas, cai no fundo translucido e na borda `#2fa84f` da bolsa.
- O rodape da aba EQUIPE mostra o icone 16x16 de cada item obtido, resolvido pelo id em `window.ITENS_PMDO` e carregado de `assets/itens/<sprite>.png`, com ate seis itens em duas linhas e fallback de quadrado escuro sem sprite.
- `SUPPLY ANALYSIS - EM PREPARACAO` foi movido para fora da area dos itens.
- Cache-busting `?v=20261129_r2_3_4_janela_verde` em telaResultadoDungeon; validacao headless e suite completa.

### Adicionado (2026-11-29) -- R2 3.2: Tela de resultado em abas

- A tela de resultado passou a ter duas abas: FAMA (fama anterior e ganha, rank antes/depois, ouro e barra de quanto falta para o proximo rank) e EQUIPE (um card por membro com nivel e EXP antes/final/diferenca, mais os itens obtidos no rodape). Navegacao por clique nas abas e pelas setas; CONTINUAR/Enter/Escape continua fechando.
- `src/core/snapshotDungeon.js` captura lider e ate tres aliados na entrada e devolve `relatorio.equipe` com `deltaExp` por membro; aliado sem funcao de EXP recebe delta zero, sem NaN.
- `sairDaDungeon` chama `window.minimap?.reiniciar?.()` para limpar a nevoa e recalibrar o minimapa ao terminar a dungeon; o painel continua visivel.
- Corrigido na revisao final: `expAcumulada` chama `calcularExpNecessaria` com o receiver do personagem, pois as funcoes reais de lider e aliado leem `this.nome`; sem isso o try engolia o TypeError e cada nivel entrava como zero. Aliado sem funcao de EXP mantem delta zero mesmo com `expAtual` mudando, e os deltas de EXP do lider usam o mesmo receiver.
- Cache-busting `?v=20261129_r2_3_2_paginas` em telaResultadoDungeon, itensChao e turnos, e `?v=20261129_r2_3_3_exp_receiver` em snapshotDungeon; validacao headless e suite completa.

### Adicionado (2026-11-29) -- R2 3.1: Tela de resultado da dungeon

- Tela de resultado da dungeon em canvas proprio, aberta em conclusao, fuga, Orbe de Fuga e derrota; mostra itens obtidos (inclusive os usados depois), deltas de nivel/EXP/ouro e rank/fama, com fallback quando nao ha snapshot de entrada.
- `src/core/snapshotDungeon.js` guarda o snapshot de entrada, acumula coletas por id e amostras por turno; conclusao concede +100 de fama por decisao do dono (extensao local, nao regra canonica do PMDO).
- `src/world/itensChao.js` registra cada item adquirido no snapshot antes de devolver a coleta; registro e best-effort.
- `src/turns/turnos.js` envia a derrota por HP zero para `sairDaDungeon('derrota')` com guarda contra disparo duplo.
- `sairDaDungeon` para a BGM da dungeon com `pararBGM(500)`, distingue fuga com penalidade de Orbe de Fuga e so volta ao lobby depois de fechar a tela.
- `SUPPLY ANALYSIS - EM PREPARACAO` reserva a area para o grafico de gasto e EXP por turno da proxima fatia.
- Corrigido: `sairDaDungeon` nao esconde mais o card do lider (`#painel-lider-pmd`) antes da tela de resultado; o retrato permanece visivel ate `mostrarLobby()` sincronizar os cards ao fechar.
- Cache-busting `?v=20261129_r2_3_1_resultado` em snapshotDungeon, telaResultadoDungeon, itensChao e turnos; validacao headless das quatro tarefas e da suite completa.

### Adicionado (2026-11-29) -- R2 IQ F3: practice_swinger

- `src/core/iqSkillsHooks.js` passa a aceitar mais de um evento por skill e informa o nome do evento como terceiro argumento da funcao registrada; os hooks anteriores continuam com evento unico.
- `practice_swinger` marca dois turnos no erro de ataque, decrementa no inicio de cada turno e soma +1 em ataque e ataque especial pelo hook de estagio somente enquanto o contador estiver ativo. A base gravada em `statStages` nao e alterada; nenhum numero canonico novo foi inventado.
- RED verificado em `test_iq_hooks_practice_swinger_headless.cjs` com nove verificacoes falhando antes do codigo; GREEN 15/15, cobrindo o limiar IQ 194, expiracao, reativacao, comparacao diferencial das estatisticas vizinhas (inclusive `acc` e `eva`, que ja recebem deltas de outros hooks) e coexistencia com `wary_fighter`. O teste generico do registrador passou a usar uma skill sintetica porque `practice_swinger` agora tem hook real.
- Cache-busting atualizado para `?v=20261129_iq_f3_practice_swinger_review` em `jogo.html` e nos quatro testes de hooks que verificam a versao. Suíte headless final: 60 arquivos, 1890 verificações, 0 falhas; `test_traps.js` segue OK.
- Revisao final: a lista de eventos passou a ser normalizada uma vez no registro, sem realocar arrays a cada consulta do hook de estagio.
- Dependencia registrada: o contador nao e gravado no save; trocar de dungeon na mesma sessao sem um `inicioTurno` pode manter o buff. A limpeza depende de um ponto de entrada de dungeon, fora do plano desta fatia.

### Adicionado (2026-11-29) -- Wiki: grupos e habilidades de QI (PMD EoS/T/D)

- `data/iq_eos_data.js` adiciona os 10 grupos de QI (A-J) e as 24 habilidades de cada grupo de Pokémon Mystery Dungeon: Explorers of Time/Darkness/Sky, com mapeamento por ndex/nome; fonte: Bulbapedia (IQ / List of Pokémon by IQ group).
- `wiki.html` ganha a aba/modo `QI`; `src/wiki/wiki.js` mostra a lista de grupos, e ao selecionar um grupo exibe as habilidades de QI e abaixo os Pokémon que pertencem àquele grupo. Na aba do Pokémon, o card de QI mostra o grupo e aponta para a aba QI.

### Adicionado (2026-11-29) -- R2 IQ F3: hooks de habilidades de QI

- `src/core/iqSkillsHooks.js` centraliza 53 hooks executados somente quando o ator tem a skill desbloqueada. Oito skills continuam `hookPendente` por não terem evento equivalente no motor; `practice_swinger` também ficou sem hook porque o plano desta fatia não previu o evento de erro de ataque. Nenhum número canônico foi inventado: os fatores 1.5/0.5, 2, 2.25/0.25 e 25% já existiam no motor.
- Task 1: registrador e marcação dos pendentes com RED verificado; GREEN 17/17 em `test_iq_hooks_headless.cjs` e 57/57 em `test_iq_explorers_headless.cjs`.
- Task 2 (status, cura e regeneração): `wise_healer` ignora `regen` para não duplicar a cura do `quick_healer`. GREEN 22/22 em `test_iq_hooks_status_headless.cjs` (status 59/59, regen 14/14, fúria 32/32).
- Task 3 (seleção de alvo e IA): `menorHp`, `tipoFraco` e `maisExp` ordenam alvos com `hpFrac`, efetividade e `expYield` do próprio motor. GREEN 16/16 em `test_iq_hooks_ia_headless.cjs` (IA 19/19 e 12/12).
- Task 4 (combate, acerto, crítico e estágios): GREEN 51/51 em `test_iq_hooks_combate_headless.cjs` (dano 39/39, skills 60/60, hitbox 24/24).
- Task 5 (itens, fome, dinheiro e loja): `coin_watcher`, `survivalist`, `energy_saver`, `nature_gifter`, `haggler`, `power_pitcher` e `pierce_hurler`. GREEN 30/30 em `test_iq_hooks_itens_headless.cjs` (itens 84/84, canônicos 169/169, economia 21/21, cidade 29/29, Kecleon 11/11).
- Task 6 (terreno, armadilha, trajetória e recrutamento): `absolute_mover` abre apenas paredes internas, nunca a borda do mapa; `trap_seer` revela sem ativar e `trap_buster` usa os 25% já existentes. RED inicial com 30 falhas; GREEN 60/60 em `test_iq_hooks_terreno_headless.cjs`, `test_traps.js` OK.
- Task 7 (novo andar e velocidade): `acute_sniffer`, `deep_breather`, `stair_sensor` e `map_surveyor` agem no `BeginFloor` do `mudarAndar`; `deep_breather` recupera 1 PP por skill e `time_tripper` soma +1 ao estágio efetivo de velocidade sem alterar a base. RED com 16 falhas; GREEN 22/22 em `test_iq_hooks_andar_headless.cjs` (velocidade 5/5, turnos 112/112).
- Cache-busting final da F3 em `iqSkillsHooks.js`, `jogo.html` e nos módulos tocados (`?v=20261129_iq_f3_itens`, `..._combate`, `..._ia`, `..._status`, `..._terreno` e `..._andar`). Suíte headless completa: 59 arquivos, 1875 verificações, 0 falhas; nenhum dos arquivos em edição do dono entrou nos commits da fatia.

### Adicionado (2026-11-29) -- R2 IQ F2: estado, Gummis e resumo de equipe

- `Personagem` nasce com `iq = 0`; `toSaveDTO()` grava o valor e `aplicarSaveDTO()` normaliza para inteiro >= 0. Lider e aliados herdam o campo por `super`, sem codigo duplicado.
- `SaveSystem._migrar()` aplica `iq = 0` em saves antigos do lider, aliados e base, sem alterar `saveVersion` nem `GAME_VERSION`.
- Comer Gummi concede pontos pela regra classica ja registrada: `gummi_red` da 5 ao mesmo tipo, 4 quando super efetivo, 3 neutro, 2 fraco; `gummi_wonder` da 15 fixos e `gummi_foul` nao concede. O ganho vai para o ator controlado e o log registra o valor.
- `cidadeEstado.tempoDoJogo()` expoe `iq` e `resumoEquipe.js` desenha `IQ <n>` com as skills desbloqueadas por `skillsIqPara(nome, iq)`.
- Cache-busting `?v=20261129_iq_f2` em `entidades.js`, `saveSystem.js`, `itensChao.js`, `resumoEquipe.js` e `cidadeEstado.js`.
- RED com 11 falhas em `test_iq_estado_headless.cjs`, 11 em `test_iq_gummi_headless.cjs` e 13 em `test_resumo_equipe_headless.cjs`; GREEN com 13/13, 12/12 e 31/31. Suite headless completa: 52 arquivos, 1657 verificacoes, zero falhas. F3 (hooks das skills) continua pendente.

### Corrigido (2026-11-29) -- Quadrado amarelo nos retratos dos balcoes da cidade

- Causa raiz: `cidadeModo.js` instanciava o `Renderer` e chamava `desenharPersonagem(npc)` sobre os quatro atendentes. Como `ator.config` nao era atualizado apos `animDataLoader.carregar`, `sheetAtual` ficava vazio e o renderizador pintava um placeholder `rgba(255, 204, 0, 0.4)` de 24x24 no canto superior esquerdo de cada retrato.
- Conforme decidido pelo dono, os balcoes e os retratos PNG permanecem; so o desenho do personagem foi removido. Nenhuma folha de sprite de NPC sera carregada nesta etapa.
- Cache-busting de `cidadeModo.js` atualizado para `?v=20261129_sem_placeholder_npc`, com assercao correspondente em `test_cidade_lobby_headless.cjs`.
- RED com 2 asserções falhando; GREEN com 29/29. Suite headless completa rodada apos a alteracao.

### Corrigido (2026-11-29) -- Retratos do lobby com checkpoint e remocao do botao de resumo

- Causa raiz: `sincronizarTimeComSave` poe DTOs sem folha de sprite em `window.player`/`window.listaAliados`; `PortraitRend.atualizarMiniaturaLider` preferia esses DTOs as entidades da cena do lobby, que tem as folhas carregadas, e desenhava os quatro cards com fundo vazio.
- `PortraitRend.js` agora escolhe a entidade com folha pronta (`_folhaPronta`) para lider e aliados quando a memoria so tem DTOs; dentro da dungeon as entidades reais continuam sendo a fonte.
- `cidadeModo.js` nao desenha mais o botao `RESUMO DA EQUIPE`, conforme pedido do dono; o modulo `resumoEquipe.js` permanece carregado para uso futuro.
- Cache-busting atualizado para `PortraitRend.js`, `cidadeModo.js` e assercao correspondente em `test_cidade_lobby_headless.cjs`.
- RED com 4 asserções falhando em `tools/test_retrato_lobby_save_headless.cjs` e 2 em `test_resumo_equipe_headless.cjs`; GREEN com 7/7 e 18/18. Suite headless fechou em 50/50 arquivos. Validado no navegador na porta 8001 com checkpoint de quatro membros.

### Adicionado (2026-11-29) -- R2 IQ F1: registro classico de IQ por especie

- `data/iqExplorers.js` registra 493 especies com grupo classico A-J, 62 skills (8 comuns + 16 por grupo, IQ de 1 a 990), pontos por Gummi (5/4/3/2/1), efetividade classica de 18 tipos e 19 Gummis com ganho de IQ; `gummi_foul` fica fora e `gummi_wonder` da 15 pontos fixos.
- Fonte externa classica de Explorers/Sky (Bulbapedia, cruzada com Serebii), registrada como referencia e nao como dado nativo do PMDO; as 416 especies sem grupo mantem apenas as 8 skills comuns.
- `src/core/iqExplorers.js` expoe `grupoIqPorEspecie`, `skillsIqPara` e `pontosIqPorGummi`, com precedencia do Gummi do mesmo tipo sobre a efetividade.
- `jogo.html` carrega os dois arquivos novos com cache-busting `?v=20261129_iq_explorers_f1`; `ROADMAP.md` passa a apontar a fonte confirmada.
- RED com 1 verificacao falhando em `tools/test_iq_explorers_headless.cjs`; GREEN com 57 verificacoes. Suite headless fechou em 49/49 arquivos. F2 (estado/persistencia/consumo) e F3 (hooks das skills) continuam pendentes.

### Adicionado (2026-11-29) -- R2 2.3 F4: resumo de equipe na cidade

- `src/ui/resumoEquipe.js` abre um painel sobreposto com nome e nivel do lider e dos aliados de `cidadeEstado.tempoDoJogo()`, normalizando nivel com piso 1 e reaproveitando `PortraitRend` quando ha folha pronta.
- `cidadeModo.js` ganha o botao `RESUMO DA EQUIPE` ao lado de `VOLTAR AO LOBBY`; com o painel aberto, so o botao `FECHAR` responde, sem substituir `organizacaoEquipe.js` nem o HUD de dungeon.
- `jogo.html` carrega `src/ui/resumoEquipe.js` com cache-busting `?v=20261129_r2_2_3_resumo_v2` e `cidadeEstado.js` com `?v=20261129_r2_2_3_resumo`.
- Correcao de integracao encontrada no navegador: `resumoEquipe` passou a ler a global real `window.CidadeEstado`, e `CidadeEstado` agora exporta `tempoDoJogo`, que antes era privado; sem isso o painel abria com a equipe vazia.
- RED com 4 verificacoes falhando em `tools/test_resumo_equipe_headless.cjs`; GREEN 19/19 apos a correcao. Suite headless fechou em 48/48 arquivos.

### Adicionado (2026-11-29) -- R2 2.3 F3: NPCs com sprite no mapa

- `src/ui/npcsCidade.js` cria Kecleon, Blaziken, Sableye e Voltorb a partir de `window.NPCsWiki` (MapInfo.cs:1137-1155), nas mesmas posicoes dos balcoes, com sprite `SpriteCollab/sprite/<dex>`, Idle em loop, sombra e acao que abre a janela correspondente.
- `cidadeModo.js` injeta as quatro janelas reais e desenha a portrait 40x40 junto ao sprite; nenhum NPC entra em `listaInimigos`/`listaAliados`.
- `jogo.html` carrega `data/npcs_wiki.js` e `src/ui/npcsCidade.js` com cache-busting `?v=20261129_r2_2_3_npcs`, apos `entidades.js`.
- RED com 4 verificacoes falhando em `tools/test_npcs_cidade_headless.cjs`; GREEN 16/16. Suite headless fechou em 47/47 arquivos.

### Adicionado (2026-11-29) -- R2 2.3 F2: storage, banco e estoque diario

- `src/core/storageSystem.js` transpoe `ExplorerTeam` (`Team.cs:396-409,508-582`): `storage` e um dicionario id -> quantidade, `boxStorage` preserva itens com `shopUnpaid`/`shopPrice` e `bank` recusa debitos acima do saldo.
- `saveSystem.js` persiste `storage`, `boxStorage`, `bank`, `diaEstoque` e `estoqueCidade`. Save v1 com `armazenamento` migra uma unica vez para `boxStorage`, sem perder metadados nem duplicar itens.
- `kecleonCidade.sincronizarDia()` aplica `common.lua:1327-1370`: reamostra a loja com a semente do dia e congela o estoque no mesmo dia; `lobby.js` chama a sincronizacao ao entrar na cidade.
- `menuBau` delega guardar/retirar ao `storageSystem` e mostra uma visao unificada de baú e caixa. `jogo.html` preserva e restaura as cinco chaves novas no checkpoint, com cache-busting `?v=20261129_r2_2_3_storage`.
- RED com 16 verificacoes falhando em `tools/test_storage_headless.cjs`; GREEN 35/35. Suite headless fechou em 46/46 arquivos.

### Adicionado (2026-11-29) -- R2 2.3 F1: GetSellValue

- `tools/gerarMaxStackItens.js` extrai o campo `MaxStack` dos 1999 itens Released de `Data/Item` para `src/data/maxStackItensPmdo.js`. Nenhum valor é escrito à mão.
- `src/core/economiaPmdo.js` aplica `InvItem.GetSellValue()`: item inexistente vale 0, item com `MaxStack > 1` vale `Price * Amount`, item sem pilha vale apenas `Price`, qualquer que seja a quantidade.
- `kecleonCidade.valorVenda`, os dois caminhos de venda de `shopSystem` e `cidadeRegras.regraVenderItem` passam a usar a mesma regra. A antiga tabela `PRECO_VENDA`, com apenas 12 itens, e a aproximação de 50% do preço foram removidas.
- `cidadeEstado.vender` e a janela de venda de `cidadeModo.js` deixaram de repassar/consultar a tabela antiga. Todo JS tocado entrou em `jogo.html` com cache-busting `?v=20261129_r2_2_3_economia`.
- RED com 10 verificações falhando em `tools/test_economia_headless.cjs`; GREEN 20/20. Testes de cidade foram atualizados para a regra canônica e a suíte headless fechou em 45/45 arquivos.

### Corrigido (2026-11-29) -- Validacao no navegador da R2 2.2

- `jogo.html` tinha quatro tags `<script src=...>` sem `</script>` (terreno.js, timeLimit.js, ranksPmdo.js e saveSystem.js), inseridas durante as tres fatias. O navegador interpretava os scripts seguintes como conteudo das tags abertas e nao carregava `saveSystem.js`, `rankSystem.js` nem `mapGenerator.js`. Corrigido; agora `window.saveSystem`, `rankSystem`, `audio`, `turnos`, `mapGenerator`, `terreno` e `timeLimit` estao presentes e o console nao reporta erros.
- `timeLimit.js` e `rankSystem.js` procuravam `window.audioManager`, mas a instancia real do jogo e `window.audio`. A fanfarra de aviso/timeout e o `rankUp` agora usam `window.audio || window.audioManager`.
- `rankSystem.inicializar()` passou a ser chamado no boot e na restauracao do checkpoint; a capacidade da bolsa sai do placeholder 20 para o `BagSize` canonico do rank (24 em `none`) antes de qualquer interacao. `aplicarTimeLimitDoAndar()` reinicia o contador por piso na entrada da partida e na descida de andar; antes disso o TimeLimit ficava com limite 0 e nunca decrementava.
- Validacao no navegador: 12 ranks e cadeia canonica, `capacidadeBolsa = 24`, camada de terreno de `secret_garden` com `grass`, e `tiny_tunnel` andar 9 com limite 600 decrementando para 595 apos cinco ticks. Suite headless verde em 44/44 arquivos.

### Adicionado (2026-11-29) -- R2 2.2 F3: Rank e fama

- `src/data/ranksPmdo.js` publica os 12 ranks de `Data/Rank/*.json` v0.8.12 (o brief do plano dizia 13; o dataset tem 12, confirmado por listagem). `nomePt` vem de `LocalTexts.pt` com fallback para `DefaultText`; `bagSize`, `fameToNext` e `next` sao os campos canonicos. `CADEIA_RANKS` percorre `next` a partir de `none`.
- `src/core/rankSystem.js` inicializa rank/fama/rankExtra do save com `none`/0/0, persiste `setRank` e `definirFama`, promove em cascata ao cruzar `FameToNext`, toca `rankUp` so na promocao e nunca concede fama por conta propria. `capacidade()` devolve o `BagSize` do rank menos um slot por aliado com item equipado.
- `saveSystem.js` persiste e migra `rank`, `fame` e `rankExtra` sem perder inventario ou ouro. `menuBolsa.js`, `itensChao.js` e `kecleonCidade.js` trocaram o fallback fixo 20 pela capacidade do rank; `rankUp` foi ativado no catalogo de audio e os dois modulos entraram em `jogo.html` com cache-busting `?v=20261129_r2_2_2_rank`.
- RED com 10 verificacoes falhando em `tools/test_ranks_headless.cjs` (tabela, save, motor, integracoes e audio ausentes); GREEN 21/21. `test_save_headless.cjs` estendido com persistencia e migracao; suite headless completa verde em 44/44 arquivos (incluido `test_cidade_lobby_headless.cjs` atualizado para o novo query string).

### Adicionado (2026-11-29) -- R2 2.2 F2: Terrenos por piso

- `scripts/gerar_zone_spawns.cjs` extrai os IDs de `Data/Terrain` declarados nos nos `Terrain.Data.ID` dos `GenSteps` de cada piso e no `BaseFloor` de `SingularSegment`: 934 entradas em 50 zonas publicadas em `data/terrenos_zone.json`. `MapTextureStep` so escolhe texturas (confirmado em `MapTextureStep.cs`); os terrenos vem dos passos de geracao, nao das texturas.
- `src/data/ZoneLoader.js` carrega o bundle auxiliar e expoe `terrenosDoAndar(zona, andar)`, com precedencia do piso explicito sobre o fallback -1 e `null` para zonas sem declaracao. Nenhum tipo e inventado.
- `src/world/terreno.js` implementa a camada informativa com os `BlockType` canonicos de `Data/Terrain` (water=1, lava=2, pit=4), estados de terreno e distribuicao deterministic por faixas. `mapGenerator.js` aceita `opcoes.terrenos` sem alterar a matriz binaria, e `dungeon.js` usa a camada em `terrenoTipo`/`terrenoEstados`; `pokemonai.js` converte `blockType` em flags de mobilidade.
- RED com 6 verificacoes falhando em `tools/test_terrenos_headless.cjs` (bundle, loader, motor e camada do mapa ausentes); GREEN 14/14. `test_area_ground_headless.cjs` 8/8. Suite headless completa verde em 43/43 arquivos. Cache-busting: `terreno.js`, `ZoneLoader.js`, `mapGenerator.js`, `dungeon.js` e `pokemonai.js` com `?v=20261129_r2_2_2_terrenos`.

### Adicionado (2026-11-29) -- R2 2.2 F1: TimeLimit

- `scripts/gerar_zone_spawns.cjs` extrai `MapTimeLimitStep.TimeLimit` dos pisos e dos `BaseFloor` de `SingularSegment` com `FloorSpan` negativo: 46 passos em 25 zonas publicados em `data/zone_spawns.json`. O piso -1 representa o limite que o motor canonico serve a qualquer andar.
- `src/data/ZoneLoader.js` expoe `limiteTurnosAndar(zona, andar)`, com precedencia do limite explicito do piso sobre o fallback -1 e `null` para zonas sem limite; nenhum valor e inventado.
- `src/world/timeLimit.js` implementa o `TimeLimitEvent` canonico: contador por andar separado de `totalTurns`, avisos unicos em 300/200/100 com os textos de `stringsEx.resx`, partículas de vento, fanfarra quando a BGM nao e `Wind.ogg` ou SE quando e, e timeout com remocao de status, log, BGM parada, SE final, fade e `resultadoSegmento = 'TimedOut'`.
- Os tres audios canonicos entraram em `assets/`: `Wind.ogg`, `DUN_Wind.ogg` e `DUN_Wind_2.ogg`, registrados como `vento`, `tempoAviso` e `tempoEsgotado`. O tick foi ligado ao fim da rodada em `src/turns/turnos.js` sem alterar o contador global persistido.
- RED com 12 verificacoes falhando em `tools/test_time_limit_headless.cjs` (arquivo, extracao, loader, motor e assets ausentes); GREEN 29/29. Suite headless completa verde em 42/42 arquivos. Cache-busting: `ZoneLoader.js`, `turnos.js`, `audioManager.js` e `timeLimit.js` com `?v=20261129_r2_2_2_timelimit`.

### Adicionado (2026-11-29) -- R2 2.1: IA e batalha

- Enum `AIFlags` com os nove bits canonicos de `third_party/PMDC/PMDC/Dungeon/AI/AIPlan.cs` e mapa com os 37 IDs unicos das 38 tacticas de `third_party/PMDODump/DataGenerator/Data/AIInfo.cs` (`stick_together` aparece duas vezes). Publicado em `src/entities/aiFlags.js` como `window.AIFlags` e `window.TATICAS_AI_CANONICAS`.
- As nove flags passaram a alterar decisoes reais do motor em `src/entities/pokemonai.js`: `KnowsMatchups` usa SmartAttack, `WontDisturb` espera alvo dormindo/congelado, `TrapAvoider` bloqueia armadilha nao revelada e terreno perigoso, `ItemGrabber` coleta item, `Cannibal` inclui aliados da mesma faccao como alvo, `PlayerSense` ignora alvo passivo, `AttackToEscape` recorre a teleport quando ferido e `ItemMaster` permite usar item equipado. `TeamPartner` preserva a regra de nao atacar companheiros. Tacticas sem flags mantem o comportamento da T1.
- Cobertura de `AdditionalEvent`/`AdditionalEndEvent` provada em `tools/test_additional_event_cobertura_headless.cjs`: as 145 skills com `AdditionalEffectState` em `data/skills_battle_data.json` tem evento e chance em `data/skill_effects.json` (132 em `onHits` e 13 em `afterActions`), sem alteracao de dados. O teste tambem confirma que os handlers so despacham com dano e chance maiores que zero.
- Ciclo de tres turnos de `thrash`, `outrage` e `petal_dance` segundo os JSONs canonicos de `third_party/PMDOSetup/PMDO/Data/Status/` (CountDownState 3, ImmobilizationEvent, AttackOnlyEvent, ForceMoveEvent e GiveStatusEvent `confuse` com contador 10). `statusEngine.acaoForcada` devolve o golpe somente quando ele esta no moveset; `naoPodeAndar` e `podeUsarSkill` respeitam imobilizacao e restricao a ataques; o `confuse` nascido no tick nao perde contador.
- RED/GREEN em `tools/test_ai_flags_headless.cjs` (6/6), `tools/test_ai_flags_comportamento_headless.cjs` (19/19), `tools/test_additional_event_cobertura_headless.cjs` (10/10) e `tools/test_status_furia_headless.cjs` (32/32). Suite headless completa de 41 arquivos sem falhas; `test_status_headless.cjs` e `test_plano_ia_continuo_headless.cjs` seguem verdes. Cache-busting atualizado para `aiFlags.js`, `pokemonai.js` e `statusEngine.js` com `?v=20261129_r2_2_1_*`.

### Adicionado (2026-11-29) -- T1 de canonicidade

- `WeatherNeededEvent` saiu da lista de eventos adiados e ganhou handler generico no dispatcher: os `BaseEvents` so disparam quando o clima do piso bate com `WeatherID`. Os quatro ramos de dano 2/3 de `solar_beam.json` passam a valer; o ramo `sunny` de charge continua tratado por SkillLogic, sem duplicacao.
- Clima inicial canonico do piso: `scripts/gerar_zone_spawns.cjs` extrai `DefaultMapStatusStep` com `SetterID: default_weather` e grava `climasIniciais` em 9 zonas de `data/zone_spawns.json` (incluindo `snow` em `barren_tundra`). `ZoneLoader.climaDoAndar` e `climaEngine.aplicarClimaDoAndar` aplicam o ID ao entrar no andar; `clear` limpa o clima e o sorteio de 30% so continua como fallback para zonas sem definicao.
- Continuidade do plano de IA segundo `AI.cs` (`GetNextMove`/`AttemptPlan`): todos os planos continuam sendo avaliados a cada turno, o plano ativo e chamado sem `SwitchedIn` e o campo e limpo quando nenhum plano responde. Isso preserva a persecucao e evita que o `WaitPlan` paralisse os inimigos apos o primeiro turno.
- RED/GREEN em `tools/test_weather_needed_headless.cjs` (7/7), `tools/test_clima_inicial_headless.cjs` (12/12) e `tools/test_plano_ia_continuo_headless.cjs` (12/12). Suite completa de 36 arquivos headless sem falhas; `node --check` e `git diff --check` limpos. Cache-busting: `battleEventHandlers.js?v=20261129_t1_weather`, `climaEngine.js?v=20261129_t1_clima`, `dungeon.js?v=20261129_t1_clima`, `ZoneLoader.js?v=20261129_t1_clima` e `pokemonai.js?v=20261129_t1_ia`.
- Corrigido `scripts/gerar_zone_spawns.cjs`: a geracao preserva `geracoesAtivas` e os campos enriquecidos das entradas de spawn (`specifiedSkills`, `intrinsic`, `spawnFeatures`, `movesOffStartAt`, `itemSpawn`) do JSON publicado, casando por especie e nivel. Teste RED/GREEN em `tools/test_gerar_zone_spawns_preserva_headless.cjs`: antes 4080 campos perdidos e `geracoesAtivas` reescrito, agora zero perdas. O JSON de runtime nao foi reescrito nesta correcao; uma regeneracao completa ainda muda chaves de sprite em 7 zonas e precisa de revisao separada.

### Adicionado (2026-11-29) -- Aba NPCs na wiki

- A wiki interna ganhou uma quarta aba, NPCs, com os quatro atendentes canonicos da primeira cidade do PMDO: Kecleon (loja de itens), Blaziken (tutor de golpes), Sableye (Troca de Tesouro) e Voltorb (avaliacao de caixas).
- Os dados ficam em `data/npcs_wiki.js` (`window.NPCsWiki`), com resumo, regras e fontes em PT-BR e EN. As regras foram copiadas das specs aprovadas da cidade; nenhuma regra de jogo, tela da cidade ou save foi alterado.
- A renderizacao usa os mesmos retratos dos balcoes da cidade, ampliados de 40x40 para 80x80 com pixel art preservada. Se a imagem falhar, ela e escondida e o nome e a funcao continuam legiveis. A busca filtra por nome, funcao e dex; a segunda aba mostra `base_camp_2.rsground` e o balcao de cada NPC.
- RED com 34 falhas na interface e 1 no CHANGELOG em `tools/test_wiki_npcs_headless.cjs`; GREEN 68/68. Cache-busting: `wiki.css?v=20261128_wiki_npcs`, `data/npcs_wiki.js?v=20261128_wiki_npcs` e `wiki.js?v=20261128_wiki_npcs`.

### Corrigido (2026-11-28) -- Circulo da Area Luminosa e controles do lobby

- Removido o circulo central com o rotulo `EVOLUCAO` da Area Luminosa; o ground do Luminous Spring fica visivel sem a sobreposicao.
- O botao ABRIR MAPAS ganhou o id `btn-abrir-mapas` e entrou no grupo `_setControlesSalaVisiveis` de `lobby.js`. A frase `CASA DA EQUIPE` do `lobby-rodape` entrou no mesmo grupo. Os dois so aparecem no lobby, junto com GERENCIAR e ENTRAR NA CIDADE, e somem na cidade, na Area Luminosa e ao abrir os mapas; voltam quando o lobby e restaurado.
- RED com 2 falhas em `test_cidade_modo_headless.cjs` (circulo e rotulo) e 11 entre `test_lobby_controles_modo_headless.cjs` e `test_cidade_lobby_headless.cjs` (visibilidade, frase e cache-busting); GREEN 100/100, 14/14 e 27/27. Validado no navegador: lobby com os tres botoes e a frase, cidade e area sem nenhum, retorno ao lobby restaura todos e console sem erros.
- Cache-busting: `lobby.js?v=20261128_rodape_lobby`.

### Alterado (2026-11-28) -- Fundo da Area Luminosa

- O fundo da Area Luminosa agora e o ground canonico `luminous_spring.rsground`, extraido do prototipo `prototipo-guild-hut-mapa.html` para `assets/grounds/luminous_spring.png` (600x600, tiles de 24 px).
- `desenharFundoArea` desenha o ground com recorte central proporcional na faixa (0, 64, 640, 344), sem distorcer os tiles, e aplica um veu `#07101d` com opacidade 0.28, calibrado apos revisao visual, para manter cards, botoes e textos legiveis sem apagar o ground.
- Se a imagem nao carregar, o fundo volta ao MenuBG do PMDO (9-patch da bolsa quando disponivel). Regras de evolucao, cards e regioes de clique nao mudaram.
- RED com 5 falhas em `test_area_ground_headless.cjs` e 2 em `test_cidade_modo_headless.cjs`; GREEN 8/8 e 100/100 apos a calibracao do veu, suite completa sem falhas. Cache-busting: `cidadeModo.js?v=20261128_ground_luminous`.

### Corrigido (2026-11-28) -- Liberar no gerenciador e elenco da Area Luminosa

- O botao LIBERAR do gerenciador agora tira o Pokemon do time e libera o slot dele: o checkpoint grava o aliado na base, as listas vivas (`window.listaAliados` e `window.baseAliados`) acompanham a mudanca sem recarregar a pagina e o gerenciador e reaberto com o aliado rotulado como BASE. A regra do modal (progresso mantido) continua valendo: nao e exclusao definitiva.
- `CidadeEstado.unirBaseComSave` nao deduplica mais por nome. A comparacao passa a ser por quantidade de ocorrencias de cada nome, preservando individuos distintos da mesma especie (por exemplo, dois Rattata) ao abrir o lobby.
- `mostrarLobby` agora repovoa `window.player` e `window.listaAliados` com o checkpoint quando nao ha sessao de dungeon. A Area Luminosa voltou a mostrar o time salvo apos atualizar a pagina; antes so apareciam os Pokemon da base.
- RED com 5 falhas (3 em `test_gerenciador_liberar_headless.cjs` e 2 em `test_cidade_estado_headless.cjs`) mais 1 falha em `test_cidade_lobby_headless.cjs` para a sincronizacao do refresh; GREEN nos tres e suite completa de 36 testes sem falhas. No navegador, apos atualizar a pagina apareceram Charmander, Bulbasaur, Rattata N5, Rattata N7, Eevee e Squirtle, e liberar Bulbasaur moveu o card para o fim da lista como BASE, sem erros no console.
- Cache-busting: `gerenciadorAliados.js?v=20261128_liberar_slot` e `cidadeEstado.js?v=20261128_base_duplicatas`.

### Adicionado (2026-11-28) -- Protótipo visual de ground maps (todos os .rsground)

- Criado `prototipo-guild-hut-mapa.html` (protótipo descartável, HTML único na raiz) para visualizar todos os 18 arquivos `*.rsground` de `third_party/PMDOSetup/PMDO/Data/Ground` (PMDO v0.8.12) renderizados em tiles 24x24.
- A cena permite selecionar o mapa, com pan (arrastar), zoom (roda/+/-/R/F), reset/ajustar, metadados de camadas/grade e registro de ações.
- Render baseado na extração dos tiles de `third_party/PMDOSetup/PMDO/Content/Tile/*.tile` via `index.idx`, com camadas na ordem do mapa e primeiro frame de animação. Sem sprites/personagens e sem alteração do motor.
- Correção canônica: orientação de grade ajustada para `Tiles[x][y]` (X=coluna, Y=linha), conforme `RogueEssence.Ground.GroundMap`/`MapLayer`; Guild Hut 16x13 (384x312), Luminous Spring 25x25 (600x600). Autotiles não resolvidos são avisados (ex.: `end_moonlit_temple` usa `wish_cave_1_floor/wall`).
- Validação leve: teste RED/GREEN em Node (`test-prototipo-guild-hut.js`, 6 checks) confirmando presença do arquivo, marcadores de Guild Hut, zoom, arrastar, registro e canvas/img.

### Alterado (2026-11-28) -- Cards sem lembrete e EVOLUIR desabilitado

- Removidos os textos `requisito a direita` e `clique para ver o requisito` de dentro dos cards da Area Luminosa. O painel de requisito a direita continua disponivel.
- O botao EVOLUIR agora e pintado em cinza (`#6b6b6b`, com texto `#c9c9c9`) quando a regra nao pode ser atendida: sem evolucao, ja evoluido, `evo_harmony_scarf` equipado, nivel abaixo do exigido ou item ausente na bolsa. Quando o requisito e atendido, permanece verde (`#187b18`). A regra `regraEvoluir` continua validando no clique.
- RED com 3 falhas em `test_cidade_modo_headless.cjs` apos estender o stub com `fillRect`; GREEN 96/96 e suite completa de 35 testes sem falhas. No navegador, Bulbasaur N16 ficou verde e Rattata N5, Eevee sem pedra e Squirtle N6 ficaram cinzas, sem lembretes nos cards e sem erros no console.
- Cache-busting: `cidadeModo.js?v=20261128_botoes_cinzas`.

### Adicionado (2026-11-28) -- Retratos nos cards da Area Luminosa

- Cada card da lista de aliados passou a exibir o retrato do Pokemon, resolvido pelo mesmo dex canonico do gerenciador de aliados: `animDataLoader.obterCaminho(nome)` e `SpriteCollab/portrait/<dex>/Normal.png`.
- Os retratos ocupam 28x28 a 28 pixels da borda esquerda do card; o nome e o nivel foram deslocados para nao sobrepor a imagem. Se o dex nao resolver ou a imagem falhar, o card mostra a inicial do nome como fallback.
- RED com 4 falhas em `test_cidade_modo_headless.cjs` (inclusive com o desenho temporariamente desativado para provar que o teste detecta a ausencia da feature); GREEN com 91/91 e suite completa de 35 testes sem falhas. No navegador, Bulbasaur (0001), Rattata (0019), Eevee (0133) e Squirtle (0007) desenharam retratos 28x28 nas posicoes esperadas, sem erros no console, e o loop da cena redesenha automaticamente apos o carregamento das imagens.
- Cache-busting: `cidadeModo.js?v=20261128_retratos_cards`.

### Corrigido (2026-11-28) -- Base completa ao gravar recruta

- `_persistirRecrutamento` passava `window.baseAliados` direto a `salvarOrganizacao`. Como a memoria dentro da dungeon pode estar incompleta, o save era sobrescrito e apenas o recruta (Bulbasaur) sobrevivia; os demais pokemon da base desapareciam da Area Luminosa.
- Antes de gravar, a base em memoria agora e mesclada com `save.data.baseAliados` por `CidadeEstado.unirBaseComSave` (com fallback local), preservando todos os nomes sem duplicatas. Andar, ouro e inventario do envelope continuam intactos.
- RED com 2 falhas em `test_itens_headless.cjs`; GREEN completo. No navegador, save com Rattata, Eevee e Squirtle mais o recruta Bulbasaur resultou em `['bulbasaur','rattata','eevee','squirtle']`, com andar 9 e ouro 120 preservados. Apos recarregar, os quatro apareceram na lista da Area Luminosa e o console ficou sem erros.
- Cache-busting: `itensChao.js?v=20261128_base_completa`.

### Corrigido (2026-11-28) -- Recruta persistido e borda dos botoes de voltar

- O recruta enviado para a base (ou para o time) no meio da dungeon existia apenas em memoria. Ao recarregar a pagina antes de terminar o mapa, o lobby lia o checkpoint antigo e o Bulbasaur desaparecia da Area Luminosa.
- Novo `GerenciadorItensChao._persistirRecrutamento()` grava time e base com `saveSystem.salvarOrganizacao` imediatamente apos o recrutamento, preservando andar, ouro e inventario do envelope atual. Vale para entrada direta no time, troca de aliado e envio para a base.
- Os botoes `VOLTAR AO LOBBY` e `VOLTAR A CIDADE` receberam a mesma borda 9-patch do MenuBorder usada pela bolsa, com fallback de `strokeRect` verde. A area de clique continua identica ao retangulo pintado.
- RED com 3 falhas em `test_itens_headless.cjs` e 4 em `test_cidade_modo_headless.cjs`; GREEN completo. No navegador, apos gravar e recarregar, a base carregou `bulbasaur`, a lista mostrou `> Bulbasaur  N16`, o andar 9 foi preservado e as duas bordas foram aplicadas via 9-patch.
- Cache-busting: `itensChao.js` e `cidadeModo.js` com `?v=20261128_recruta_persistido`.

### Corrigido (2026-11-28) -- Recruta em memoria na Area Luminosa

- Abrir o lobby sem ter encerrado o mapa fazia `mostrarLobby` substituir `window.baseAliados` pelo checkpoint antigo. Um Bulbasaur recem-recrutado so aparecia para evoluir depois de terminar a dungeon e gravar o save.
- Nova `window.CidadeEstado.unirBaseComSave` mescla a base em memoria com os DTOs do save: a memoria vem primeiro e nomes repetidos nao entram duas vezes. `jogo.html` aplica a mesclagem a `base`, `baseDtos` e `window.baseAliados`.
- RED: `unirBaseComSave is not a function` no teste de estado. GREEN 24/24 no estado, 24/24 no lobby, 82/82 no modo e 13/13 na regressao. No navegador com `ignoreCache`, save com Rattata e recruta Bulbasaur em memoria resultaram em `['bulbasaur','rattata']`, com `Nivel 16 -> Ivysaur` no painel direito e console limpo.
- Cache-busting atualizado para `cidadeEstado.js?v=20261128_recruta_base`.

### Corrigido (2026-11-28) -- Evolucoes canonicas, base e area de clique

- Os requisitos de evolucao deixaram de ser limitados a Charmander, Eevee e Rattata. O novo `data/evolucoes_pmdo.js` transpoe 405 especies dos JSONs canonicos do PMDO (`Object.Promotions`), com `EvoLevel` e `EvoItem`; os tres requisitos aprovados no prototipo foram preservados.
- Bulbasaur agora mostra `Nivel 16 -> Ivysaur` e evolui corretamente no nivel 16; o mesmo vale para os demais pokemon com promocao canonica.
- A Area Luminosa passou a listar tambem os pokemon guardados em `window.baseAliados`, com o mesmo clique de selecao e requisito no painel direito. Ate os dez pokemon permitidos pelo jogo cabem na coluna, com linhas compactas automaticas.
- A area de clique de todas as regioes da cidade deixou de aceitar o pixel imediatamente alem da borda pintada (`<=` virou `<`). No botao VOLTAR A CIDADE, o ultimo pixel verde `(615,455)` responde e `(616,456)` nao responde.
- Cache-busting atualizado para `?v=20261128_evolucoes_base` em `cidadeEstado.js` e `cidadeModo.js`, com o novo arquivo de dados carregado antes da ponte de estado.
- RED com 4 falhas em `tools/test_cidade_estado_headless.cjs` e 2 em `tools/test_cidade_modo_headless.cjs`; GREEN 21/21, 82/82, 23/23 e 13/13 na regressao de estado. Validado no navegador com `ignoreCache`, console limpo.

### Alterado (2026-11-28) -- Tutor, fundo e selecao da Area Luminosa

- A janela do Tutor do Blaziken passou a mostrar `Escamas Coracao: N`, o saldo real de `loot_heart_scale` da bolsa, atualizado depois de cada golpe ensinado.
- A Area Luminosa agora usa o fundo `assets/ui/pmdo/MenuBG.png` com o mesmo 9-patch translucido da bolsa e dos moves, com `drawImage` direto como fallback.
- A coluna da esquerda seleciona o aliado; o painel da direita mostra o requisito daquele aliado, o progresso (nivel atual ou quantidade na bolsa) e a excecao `Cachecol da Harmonia`. O botao EVOLUIR continua na linha do aliado.
- O botao AREA LUMINOSA recebeu a mesma borda 9-patch das faixas. O botao VOLTAR A CIDADE e o botao AREA LUMINOSA passaram a usar as mesmas constantes para o retangulo pintado e a area de clique, cobrindo todos os pontos visiveis dos botoes.
- O indice do aliado selecionado e normalizado no desenho, evitando erro caso o time encolha enquanto uma janela esta aberta.
- Cache-busting de `cidadeModo.js` atualizado para `?v=20261128_tutor_area_fix`.
- Coberto por `tools/test_cidade_modo_headless.cjs` com RED de 6 falhas nas melhorias e 2 na guarda de indice, GREEN 68/68, incluindo os quatro cantos do botao VOLTAR A CIDADE; `tools/test_cidade_lobby_headless.cjs` com RED local de 1 falha e GREEN 22/22. Suite completa: 35 arquivos, zero falhas. Validado no navegador com `ignoreCache`, console limpo.

### Corrigido (2026-11-28) -- Nomes legiveis e borda da bolsa/moves na cidade

- As janelas da cidade passaram a exibir `Semente Reviver`, `Maçã`, `Caixa Luxo` etc. em vez de IDs crus como `seed_reviver`; a resolucao usa `obterNomeItemPorIdioma()`, com fallback para `nomePt`/`nomeEn` do catalogo.
- Compra, venda, troca do Sableye, avaliacao do Voltorb, requisitos da Area Luminosa e as duas linhas do registro no rodape mostram nomes legiveis; os ids continuam sendo usados apenas nas regras e nos cliques.
- As quatro faixas e a moldura das janelas receberam a mesma borda 9-patch do `MenuBorder.png` da bolsa e dos moves, na variante `bordaEstilo`/`bordaFlash` escolhida no menu, com fallback de `strokeRect` verde tambem quando a imagem falha a carregar.
- Cache-busting de `cidadeModo.js` atualizado para `?v=20261128_nomes_bordas_revisao`.
- Coberto por `tools/test_cidade_modo_headless.cjs` com RED de 20 falhas e GREEN 55/55, incluindo o helper canonico em portugues e ingles e o fallback de imagem quebrada; `tools/test_cidade_lobby_headless.cjs` com GREEN 22/22.

### Alterado (2026-11-28) -- ENTRAR NA CIDADE como botao DOM

- `ENTRAR NA CIDADE` deixou de ser um retangulo no canvas e passou a ser um botao `button.btn-poke` em `#lobby-acoes`, ao lado de `ABRIR MAPAS`, com o mesmo estilo de `GERENCIAR`.
- O clique antigo em `208,232,224,44` e o desenho `_desenharBotaoCidade()` foram removidos: ha um unico caminho de entrada.
- `_setControlesSalaVisiveis()` esconde `GERENCIAR` e `ENTRAR NA CIDADE` na cidade e na Area Luminosa e restaura ambos ao voltar ao lobby. `ABRIR MAPAS` continua disponivel na cidade.
- Cache-busting de `lobby.js` atualizado para `?v=20261128_cidade_botao_dom`.
- Coberto por `tools/test_lobby_controles_modo_headless.cjs` e `tools/test_cidade_lobby_headless.cjs` com RED de 8 falhas e GREEN; suite completa: 35 arquivos, 173 asserções, nenhuma falha. Validado no navegador em lobby, cidade, retorno ao lobby, mapas e retorno dos mapas, sem erros de console.

### Corrigido (2026-11-28) -- GERENCIAR restrito ao lobby

- O botao `btn-gerenciador-mesa` passou a ser controlado pelo modo da `LobbyCena`: aparece so no modo equipe e fica oculto na cidade e na Area Luminosa.
- `mostrarLobby()` agora chama `lobbyCena.voltarAoLobby()`: ao voltar dos mapas a sala reabre no modo equipe, sem cidade e sem GERENCIAR sobreposto.
- Cache-busting de `lobby.js` atualizado para `?v=20261128_cidade_controles`.
- Coberto por `tools/test_lobby_controles_modo_headless.cjs` com RED de 5 falhas e GREEN 10/10; validado no navegador em lobby, cidade, Area Luminosa, mapas e retorno. Suite completa: 35 arquivos, 169 asserções, nenhuma falha.
### Corrigido (2026-11-28) -- Revisao da integracao da cidade

- `CidadeEstado.aplicar()` nao reconstrói mais `equipadas` a cada clique: navegacao, troca de aba e SAIR preservam loadout, aprendidos e stacks separados da bolsa. O tutor ensina no primeiro slot livre.
- `equipadoItem` e lido pelo id e escrito pelo `HeldSystem`; tributos equipados do Sableye, `evo_harmony_scarf` e pedras de evolucao passam a funcionar com o formato real do jogo.
- A janela da cidade chama `comprar()` e `vender()` do modulo da loja: a linha comprada sai do estoque, a compra sem espaco e recusada e a venda usa `PRECO_VENDA` sem mudar o preco da UI DOM antiga.
- Cache-busting de `lobby.js` e `kecleonCidade.js` atualizado para `?v=20261128_cidade_jogo`.
- Evolucao permanece como na spec aprovada: troca do nome do aliado, sem recalculo de stats, tipos ou sprite, porque o motor nao tem funcao canonica de evolucao. Estender isso exige nova decisao do dono.
- Coberto por dois testes headless de regressao com RED observado; suite completa: 34 arquivos, 159 asserções, nenhuma falha. `node --check` e `git diff --check` limpos.
### Adicionado (2026-11-28) -- Cidade integrada ao jogo como modo do lobby

- A cidade aprovada no prototipo passou a existir no `jogo.html`: o lobby ganhou o botao `ENTRAR NA CIDADE` e as quatro faixas com portraits e nomes das lojas, a Area Luminosa e o botao de voltar, tudo no mesmo canvas e no mesmo loop do `LobbyCena`.
- As regras do prototipo foram portadas para `src/world/cidadeRegras.js` e operam sobre o estado real por meio de `src/world/cidadeEstado.js`: ouro, bolsa, golpes e aliados do jogo; a cena e as janelas ficam em `src/ui/cidadeModo.js`.
- Compra, venda, tutor, troca, avaliacao e evolucao usam os objetos reais do jogo. Golpes do tutor sao convertidos entre os nomes do prototipo e os IDs numericos de `learnedSkillIds`/`equipadas`. As caixas do Voltorb sao locais, sem persistencia no save, conforme decisao aprovada.
- A loja do Kecleon da cidade vende e compra pelos precos e quantidades do catalogo canonico do prototipo. `comprar()` e `vender()` continuam sendo as operacoes reais: a janela canvas debita estoque, respeita a capacidade da bolsa e usa `PRECO_VENDA` do prototipo; a UI DOM antiga segue com o preco bruto do motor.
- Coberto por cinco testes headless novos (`test_cidade_regras_headless.cjs`, `test_cidade_estado_headless.cjs`, `test_cidade_modo_headless.cjs`, `test_cidade_lobby_headless.cjs` e `test_kecleon_cidade_headless.cjs`), cada um com RED observado antes do GREEN. Suite completa: 32 arquivos, 134 asserções, nenhuma falha; `node --check` e `git diff --check` limpos.
- Spec: `docs/superpowers/specs/2026-11-28-cidade-integracao-jogo-design.md`. Plano: `docs/superpowers/plans/2026-11-28-cidade-integracao-jogo.md`.

### Substituido (2026-11-28) -- Cena da cidade com portraits dos vendedores

- Por decisao do dono, os quatro cards de texto da cidade deram lugar a faixas com a portrait do Pokemon vendedor e o nome da loja ao lado: Kecleon, Blaziken, Sableye e Voltorb, com as imagens de 40x40 de `SpriteCollab/portrait/`. A imagem completa `docs/Referencia Imagem POMD/Base_Town_Full.png` ficou apenas como referencia e nao entrou na cena.
- As faixas mantem as cores e os cliques de antes; titulo `CIDADE`, grid de fundo, Area Luminosa e botao de voltar ao lobby permanecem intactos. Nenhuma regra de Buy, Sell, tutor, troca, avaliacao ou catalogo canonico foi alterada.
- Coberto por `tools/test_cidade_prototipo.cjs`: 157 asserções nomeadas, RED de 11 falhas antes do GREEN; ajustes de teste exigidos pela nova cena registrados como rulings no ledger. Na revisao final, as asserções de abertura das janelas passaram a usar textos exclusivos de cada janela e entrou a prova do botao de voltar ao lobby; RED controlado com 28 e 1 falhas antes dos GREENs. Suite completa 27/27 (23 `.cjs` e 4 `.js`), `git diff --check` limpo e SHA-256 identico entre o HTML e a copia de conferencia. Nenhum arquivo de `src/` foi alterado nesta rodada.
- Spec: `docs/superpowers/specs/2026-11-28-cidade-portraits-vendedores-design.md`. Plano: `docs/superpowers/plans/2026-11-28-cidade-portraits-vendedores.md`.

### Substituido (2026-11-28) -- Catalogo canonico do Kecleon na aba Buy

- Por decisao do dono, os cinco itens fixos da Buy deram lugar ao catalogo gerado das cinco tabelas de `third_party/PMDOSetup/PMDO/Data/Script/origin/common_shop.lua`: 2 essenciais, 1 a 2 municoes, 3 a 4 utilitarios, 1 a 2 orbes e 2 especiais, com `Index`, `Amount` e `Price` preservados. As duplicatas `apricorn_plain` e `orb_escape` viram linhas separadas.
- `gerarCatalogo(semente)` usa PRNG mulberry32 deterministico e so consome aleatorio nas contagens variaveis, como `EndDayCycle`. A semente padrao e a data local `AAAAMMDD`, gerada uma vez ao criar o estado e estavel ao abrir e fechar a janela; `criarEstado(semente)` aceita semente opcional para teste.
- `regraComprarItem` debita o `Price` da linha, credita `Math.max(1, Amount)` unidades conforme `ScriptGameInventory.cs:147` e remove exatamente uma linha do catalogo conforme `base_camp_2/init.lua:740-759`. `PRECOS` saiu da Buy; a aba Sell, `PRECO_VENDA` e `regraVenderItem` permanecem inalterados.
- Coberto por `tools/test_cidade_prototipo.cjs`: 145 assercoes nomeadas, RED de 1 falha na Task 1, RED de 10 falhas na Task 2 e RED de 5 falhas na Task 3 antes dos GREENs; suite completa 27/27 (23 `.cjs` e 4 `.js`), `node --check` e `git diff --check` limpos, SHA-256 identico entre o HTML e a copia de conferencia. Nenhum arquivo de `src/` foi alterado nos commits desta rodada.
- Spec: `docs/superpowers/specs/2026-11-28-kecleon-catalogo-canonico-design.md`. Plano: `docs/superpowers/plans/2026-11-28-kecleon-catalogo-canonico.md`.

### Adicionado (2026-11-28) -- Kecleon com abas Buy e Sell

- Por decisao do dono, a janela do Kecleon passou a ter duas abas: Buy, com os cinco itens que o Kecleon vende e o preco ao lado, e Sell, com os itens da bolsa que tem `Price` no dado canonico, tambem com preco ao lado. A aba inicial e Buy e a compra nao mudou.
- `PRECO_VENDA` reune 12 itens com precos dos JSONs de `Data/Item`: alimentos 10/30/50, pedra de fogo 1000, Harmony Scarf 2500, escala de coracao 100, sedas e pos 800 e gemas 1600. `regraVenderItem` credita o preco cheio e debita uma unidade, conforme `InvItem.cs` citado em `src/world/kecleonCidade.js:5`. Globes e `box_deluxe` ficam fora porque neste prototipo sao itens de caixa, nao itens soltos na bolsa.
- Coberto por `tools/test_cidade_prototipo.cjs`: 125 asserções nomeadas, RED de 1 falha na Task 1 e RED de 6 falhas na Task 2 antes dos GREENs; suite completa 27/27, `node --check` e `git diff --check` limpos, SHA-256 identico entre o HTML versionado e a copia local de conferencia, mantida fora do controle de versao. Nenhuma alteracao em `src/` nos commits da rodada.
- Spec: `docs/superpowers/specs/2026-11-28-kecleon-buy-sell-abas-design.md`. Plano: `docs/superpowers/plans/2026-11-28-kecleon-buy-sell-abas.md`.

### Substituido (2026-11-28) -- Tutor com cards por aliado e opcoes por especie

- Por decisao do dono, a janela do Blaziken passou a ter cards de aliados na esquerda, com o lider ja selecionado, e as opcoes na direita. A lista de golpes deixou de ser fixa: cada aliado mostra quatro golpes retirados da propria learnset, com os custos canonicos de `common_tutor.lua:10/19/25/26/29/51/54/132/215/235`. `COMMON.GetTutorableMoves` (`common.lua:488-528`) e o filtro por aliado em `base_camp_2_tutor.lua:154/165-166` foram a fonte da regra.
- Amostra: Charmander `metal_claw` 2, `bite` 3, `counter` 4, `crunch` 4; Eevee `covet` 2, `charm` 3, `wish` 4, `detect` 5; Rattata `fury_swipes` 2, `me_first` 2, `bite` 3, `counter` 4. `regraEnsinar` recusa golpe fora da learnset da especie sem alterar ouro, bolsa, time ou caixas; custos, limite de quatro golpes e saldo inicial de 10 escalas permanecem.
- Correcoes pos-revisao: `especieTutor` resolve a especie do aliado por `PromoveFrom` (`common.lua:493-525`), eliminando o `TypeError` e a coluna direita vazia apos evoluir; Charmeleon usa a amostra de Charmander, Flareon a de Eevee e Raticate a de Rattata. A resolucao usa `hasOwnProperty` para nao confundir nomes como `constructor` com especies. A asserção de `RELEMBRAR`/`ESQUECER` voltou ao teste e o plano foi alinhado.
- Coberto por `tools/test_cidade_prototipo.cjs`: 106 asserções nomeadas, RED de 7 falhas na Task 1, RED de 9 falhas na Task 2, RED de 4 falhas na correcao do bug e RED de 2 falhas na revisao 2 antes dos GREENs; suite completa 27/27, `node --check` e `git diff --check` limpos, SHA-256 identico entre o HTML versionado e a copia local de conferencia, mantida fora do controle de versao. Nenhuma alteracao em `src/`.
- Spec: `docs/superpowers/specs/2026-11-28-tutor-cards-por-especie-design.md`. Plano: `docs/superpowers/plans/2026-11-28-tutor-cards-por-especie.md`.

### Substituido (2026-11-28) -- Blaziken apenas adiciona golpes

- Por decisao do dono do jogo, o Blaziken da cidade passou a ser somente tutor de adicao de golpes: relembrar, esquecer e o campo `esquecidos` sairam do prototipo, porque o sistema do jogo ja permite tirar e colocar skills a qualquer momento. O tutor cobra escalas de coracao (`bite` 3, `metal_claw` 2, `swift` 5, conforme `common_tutor.lua:19/25/278`), recusa golpes ja conhecidos e respeita o limite de quatro golpes (`common.lua:480`, `ScriptGameCharacters.cs:92-100`).
- A janela do tutor mostra um botao por golpe para cada aliado; nao ha mais botoes de RELEMBRAR ou ESQUECER. Kecleon, Sableye, Voltorb e a Area Luminosa permanecem como na rodada anterior. Nenhum arquivo de `src/` foi alterado.
- Coberto por `tools/test_cidade_prototipo.cjs`: 85 asserções nomeadas, com RED de 6 falhas antes do GREEN; correcoes pos-revisao observadas em RED de 3 falhas antes do GREEN; suite completa 27/27, `node --check` e `git diff --check` limpos, SHA-256 identico entre o HTML e a copia de conferencia.
- Correcoes pos-revisao com teste antes do codigo: o saldo inicial do prototipo passou de 6 para 10 escalas de coracao para exercitar os tres botoes do tutor por clique, sem alterar custos ou limite canonico; a spec nova foi alinhada e a spec da rodada 2 teve os trechos de relembrar/esquecer marcados como historicos.
- Spec: `docs/superpowers/specs/2026-11-28-blaziken-so-tutor-design.md`. Plano: `docs/superpowers/plans/2026-11-28-blaziken-so-tutor.md`. A spec `2026-11-28-cidade-quatro-npcs-design.md` continua valida exceto pela regra do tutor.

### Substituido (2026-11-28) -- Cidade com os quatro atendentes canonicos

- O prototipo `prototipo-cidade.html` trocou os tres balcoes (itens, Juice Shop e TM) pelos quatro atendentes da primeira cidade do PMDO: Kecleon (itens), Blaziken (tutor), Sableye (troca de tesouro) e Voltorb (avaliacao de caixas). A Juice Shop e as regras de suco e TM com ouro sairam do prototipo; a Area Luminosa continua como cena separada. Nenhum arquivo de `src/` foi alterado.
- Especies confirmadas em `third_party/PMDOSetup/PMDO/Data/Ground/base_camp_2.rsground`: `Shop_Owner` = Kecleon, `Tutor_Owner` = Blaziken, `Swap_Owner` = Sableye, `Appraisal_Owner` = Voltorb. A Juice Shop e `Juice_Owner` (Shuckle), separada do quarteto.
- Regras canonicas: loja com os precos de `src/data/precosItensPmdo.js` e venda por `Price * Amount` (`init.lua:651`); tutor com relembrar por 250 de ouro, esquecer gratis e ensinar por escalas de coracao (`init.lua:1427`, `base_camp_2_tutor.lua:203-288`, `common_tutor.lua:19/25/278`); troca com tributos na bolsa ou equipados e custo por raridade (`init.lua:1097`, `init.lua:1212-1221`); avaliacao a 150 de ouro por caixa com entrega do conteudo (`init.lua:828`, `common.lua`); evolucao por `EvoLevel`/`EvoItem`, com consumo do item equipado e bloqueio de `evo_harmony_scarf` (`PromoteBranch.cs:16-80`, `tile_evo.json`).
- `tools/test_cidade_prototipo.cjs` reescrito: 72 asserções nomeadas, com API limpa, tres regras do tutor, troca, avaliacao e camada de tela com quatro balcoes e stub de canvas. RED observado nas cinco tasks antes de cada GREEN.
- Validacao headless aceita pelo dono no lugar do smoke no navegador: teste nomeado (72/72), suite completa (27/27), `node --check`, `git diff --check` e SHA-256 identico entre o HTML e a copia de conferencia. Nenhum commit desta rodada tocou `src/`; o checkout ja trazia alteracoes pre-existentes nessa pasta, preservadas.
- Spec: `docs/superpowers/specs/2026-11-28-cidade-quatro-npcs-design.md`. Plano: `docs/superpowers/plans/2026-11-28-cidade-quatro-npcs.md`. A spec e o plano anteriores (`2026-11-28-cidade-npcs-evolucao-*`) estao marcados como substituidos.

### Adicionado (2026-11-28) -- Prototipo da cidade com NPCs e evolucao

- Novo prototipo descartavel em `prototipo-cidade.html`: cidade propria com Kecleon de itens, Kecleon da Juice Shop e vendedor de TM, entrada pelo lobby, retorno ao lobby e acesso a Area Luminosa. Nenhum arquivo de `src/` foi alterado.
- Regras simuladas com fonte canonica: precos de `src/data/precosItensPmdo.js` e venda por `Price * Amount`; boosts de `base_camp_2_juice.lua` (maçã 100, maçã grande 300, maçã enorme 2500, maçã perfeita 25000 EXP); custos de TM em `common_tutor.lua:19` (bite 3), `:25` (metal_claw 2) e `:278` (swift 5); evolucao por `EvoLevel` e `EvoItem` de `PromoteBranch.cs:16-80`, com item equipado aceito fora de dungeon e consumido primeiro, e bloqueio de `evo_harmony_scarf` conforme `tile_evo.json`.
- A Juice Shop comeca desbloqueada no prototipo; a quest canonica de desbloqueio nao foi simulada. Os dados de aliados e itens sao minimos e ficam embutidos no HTML.
- Coberto por `tools/test_cidade_prototipo.cjs`: 50 asserções nomeadas, incluindo a camada de tela com stub de canvas. RED observado nas cinco tasks antes do GREEN e novamente nas quatro correções pós-revisão; suíte completa com 27 de 27 arquivos verdes e `node --check` limpo.
- Correções pós-revisão com teste antes do código: venda fora do catálogo não corrompe o ouro; evolução aceita e consome o item equipado antes da bolsa; janelas bloqueiam os cliques da cena e evitam vazamento para a Área Luminosa.
- Validacao da camada de tela versionada no teste: lobby, cidade, tres janelas, clique na moldura sem vazar para a area, Area Luminosa, clique de evolucao e volta, sem excecoes. O smoke no navegador nao foi executado porque o dono do jogo informou que nao pode testar no navegador nesta rodada.
- Spec: `docs/superpowers/specs/2026-11-28-cidade-npcs-evolucao-design.md`. Plano: `docs/superpowers/plans/2026-11-28-cidade-npcs-evolucao.md`.

### Corrigido (2026-11-28) -- Validacao de temas

- `tools/test_temas.js`: a extração do corpo de `temaDoAndar()` usava uma regex que parava no primeiro `\n ` e truncava o método quando ele ganhou o bloco da zona ativa. O `new Function` resultante lançava `SyntaxError: Unexpected token ')'` e impedia as seções 4 e 5. A extração agora conta chaves até o fechamento real do método.
- O corpo real passou a consultar `window.zoneLoader`, ausente no headless; o teste agora fornece um `window` vazio para exercitar o fallback legado de rotação.
- As asserções de B1F e do wrap foram atualizadas para `western_cave_1`: o runtime troca o placeholder `_legado` pelo tema canonico desde `f7c114d2`. Os rotulos das secoes de artefato foram ajustados para nao confundir o PNG legado com o tema escolhido no jogo.
- Validacao: `node tools/test_temas.js` termina com 953 checagens aprovadas; suite completa com 26 de 26 arquivos verdes e `node --check` limpo.

### Implementado (2026-11-27) -- Alinhamento canonico de turnos e estados

Implementacao das dez metas do spec `docs/superpowers/specs/2026-11-27-canonicidade-turnos-estados-design.md`, em nove tasks com teste headless proprio. As duas divergencias de Velocidade aceitas pelo dono do jogo permanecem intactas.

- G1: `src/turns/turnos.js` passou a aceitar `MovementSpeed >= 0` no TIER_0 sem exigir `TurnWait <= 0`; Velocidade +2/+3 volta a ter quatro slots apos agir sem andar. Coberto por `tools/test_turnos_headless.cjs`.
- G2: o tick de fim de rodada ignora atores com `dead`, alem de `estaMorrendo`. Coberto por `tools/test_turnos_headless.cjs`.
- G3: a ordem de fim de rodada passou a limpar ordem/fila, processar os eventos de mapa, avancar o contador e so depois reiniciar contadores de ator e regenerar a fila, pelo novo `_resetOrderForMapTurnEnd()`; `resetRound()` manteve assinatura e comportamento publicos. Coberto por `tools/test_turnos_headless.cjs`.
- G4: `SpeedPowerEvent` em `src/combat/battleEventHandlers.js` usa `window.turnos.getMovementSpeed()` com piso 1, em vez da velocidade bruta da especie. Coberto por `tools/test_speed_power_headless.cjs`.
- G5: `src/combat/futureAttacks.js` (novo) agenda o golpe de `FutureAttackEvent` para o proximo turno do alvo, com execucao unica e guarda anti-duplicata. Coberto por `tools/test_future_attack_headless.cjs`.
- G6: `PreserveTurnEvent` e o sinal `TurnCancel` preservam o turno via `ctx.preservarTurno` sem transformar `ctx.cancelado` nesse sinal. Coberto por `tools/test_preserve_turn_headless.cjs`.
- G7: `sleep` decrementa em `OnTurnStarts` pelo novo `tickInicioDeTurno()` de `src/combat/statusEngine.js`, com marcacao de status recem-aplicado para nao consumir o proprio turno. Coberto por `tools/test_status_headless.cjs`.
- G8: fome passiva de 8 pontos por rodada em `src/world/fome.js` (novo), com avisos em 20/10/0 e `barriga` mantido como alias de `belly`; sementes e armadilhas passaram a usar o modulo. Coberto por `tools/test_fome_headless.cjs`.
- G9: `onTurnEnds` e `onTurnStarts` em `src/combat/abilities.js` unificam os ticks de habilidade, removendo a duplicacao de Slush Rush e Dry Skin do coordenador de turnos. Coberto por `tools/test_abilities_turnos_headless.cjs`.
- G10: `totalTurns` e incrementado por rodada e persistido em `data.global.totalTurns`, com migracao de checkpoints antigos; `obterTurnoInicial()` expoe a ordem inicial. Coberto por `tools/test_save_headless.cjs` e `tools/test_turnos_headless.cjs`.

Aproximacoes documentadas: o motor nao tem `HPState` serializavel, entao o dano de `FutureAttackEvent` fica congelado como numero; a barriga usa escala 0..100 em vez de 0..1000 (`Fullness=80` vira `-8`); o `fresh turn` e um metodo, nao um evento; `TimeLimitEvent` e os alertas 300/200/100 ficaram fora do escopo por spec. Os 74 helds do catalogo nao usam `OnTurnEnds`, portanto nao ha divergencia pratica nesse item.

Validacao: 25 suites headless verdes e `node --check` limpo nos arquivos alterados; `tools/test_temas.js` continua vermelho pela falha de linha de base em `:358`, presente antes desta mudanca. Cache-busting final aplicado em `jogo.html` aos dez scripts alterados. O smoke no navegador nao pode ser feito contra este checkout: o servidor local na porta 8002 e o workspace do navegador apontam para a worktree antiga, sem estas alteracoes. O dono do jogo deve testar diretamente em `F:\POMD IDLE` com o cache-busting final.

### Decidido (2026-11-27) -- Divergencias aceitas no sistema de turnos

- Referencia canonica consultada: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Turns/TurnState.cs:135-152` (elegibilidade por tier) e `TurnOrder.cs:8-13` (seis tiers). O motor local mantem as seis faixas/tiers e a formula de `TurnWait`, mas duas condicoes foram deliberadamente divergentes.
- `src/turns/turnos.js:224`: Velocidade -1 continua agindo sempre no TIER_0. No canonico, `MovementSpeed >= 0 || TurnWait <= 0` faz o -1 esperar; aqui a faixa neutra foi ampliada para -1..+1 para que o primeiro estagio negativo de Velocidade nao alterasse o ritmo do jogo. Decisao do dono do jogo, mantida de proposito.
- `src/turns/turnos.js:233`: o TIER_1_2 continua dando turno extra somente para Velocidade +3. No canonico, o tier tambem aceita +1 (`MovementSpeed == 1 || MovementSpeed == 3`). Decisao do dono do jogo para nao conceder um turno extra nos primeiros estagios positivos, tambem mantida de proposito.
- `src/combat/statStages.js:8`: comentario atualizado. O estagio `spd` ja era ±3 com expiracao em 20 turnos desde a fase 1 (`STAT_STAGES_DEF` e `_spdTurnTimeouts`); o texto antigo dizia que estava ±6 uniformizado e estava desatualizado. Nenhum comportamento mudou nesta entrada.

### Identificado (2026-11-27) -- Divergencias e lacunas canonicas restantes

Levantamento somente documental, sem alteracao de codigo. Alem das duas divergencias aceitas e da terceira pendente registradas acima, o cruzamento com o canonico encontrou:

- `src/turns/turnos.js:1103`: o tick de fim de rodada ignora atores com `estaMorrendo`, mas nao verifica `dead`. No canonico, `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneZone.cs:1057` ignora `Dead`; um ator marcado como morto pode seguir recebendo ticks locais.
- `src/turns/turnos.js:1099-1161`: status, map status, regeneracao, habilidades e contadores sao processados antes de `numeroRodada++` e `resetRound()`. No canonico, `DSceneZone.cs:920-922` chama `ResetRound()` antes de `ProcessMapTurnEnd()`.
- `src/combat/battleEventHandlers.js:1873`: `SpeedPowerEvent` compara `user.velocidade` da especie. O canonico usa a velocidade efetiva de batalha, incluindo estagios e bonus de item.
- `src/combat/battleEventHandlers.js:2130-2133`: `FutureAttackEvent` apenas guarda `ctx.futureAttackPendente` e retorna `noop`; nao existe fila temporal que execute o golpe no turno seguinte.
- `PreserveTurnEvent` e `TurnCancel` nao existem no motor local. A unica referencia e um comentario em `src/ui/menuBolsa.js:359`.
- `src/combat/statusEngine.js:15,1539`: os contadores ficam concentrados no fim da rodada. Varios statuses canonicos usam `OnTurnStarts`, o que altera quando o efeito expira e quando um status recem-aplicado consome turno.
- `TotalTurns`, `TimeLimitEvent` e o conceito de `fresh turn` estao ausentes. `numeroRodada` em `src/turns/turnos.js:23` e apenas o equivalente pratico para exibicao, sem limite de tempo.
- Fome passiva ausente: `src/world/itensChao.js:976-985` aplica o `RestoreBellyEvent` de itens, mas nao ha decremento de barriga por turno como no canonico.
- `src/items/heldSystem.js:41,259`: o hook `OnTurnEnds` existe na API de helds, mas nenhum item do catalogo local o utiliza. Habilidades como Regenerator, Hydration e Shed Skin usam `OnTurnEnds` no canonico (`data/gen1_intrinsics_report.json:281,462,962,1083`) e sao aproximadas por ticks explicitos em `src/turns/turnos.js:1129-1135`.

A rodada fora da HUD e do checkpoint ficou de fora deste inventario por ja ter sido aceita pelo dono do jogo. O inventario de outros subsistemas permanece em `docs/PLANO-AUSENTES-ROADMAP-2026-11-14.md` e `docs/RELATORIO-TERMOS-SKILLS-2026-11-14.md`.

### Testado (2026-11-27) -- Cobertura headless do TurnManager

- `tools/test_turnos_headless.cjs`: 104 asserções em quatro grupos temáticos mais o bloco de carregamento — elegibilidade por tier para Velocidade -3..+3, slots e consumo de turno, avanço de facção/tier e regeneração da fila, ciclo e fim de rodada com dependências substituídas por stubs. Nenhum comportamento do motor foi alterado.
- As duas divergências aceitas pelo dono do jogo viraram asserção explícita: Velocidade -1 age no TIER_0 mesmo com `turnWait` positivo, e Velocidade +1 não ganha turno extra no TIER_1_2.
- O teste também registrou um comportamento local adicional encontrado durante a escrita: após agir sem andar, Velocidade +3 perde o TIER_0 porque `turnWait` passa a 1, reduzindo os slots de quatro para três. Trata-se de divergência observada, pendente de decisão do dono do jogo; nenhuma regra foi alterada nesta entrada.
- Validação: `node --check` limpo, arquivo novo com 104/104 asserções aprovadas e suíte com 20 arquivos verdes; único vermelho continua `tools/test_temas.js`, falha de linha de base em `:358`.

### Corrigido (2026-11-27) -- Fase 1 de canonicidade de dano

- `src/combat/combate.js`: a eficácia passou a usar a escala serializada do PMDO (`S_E_2=6`, `NRM_2=4`, `NVE_2=2` sobre 4), ou seja 1,5 / 1,0 / 0,5 e 2,25 no caso duplo; `TypeSuperEvent` também vale 1,5 e o status `inverse` troca 1,5 por 0,5. O STAB passou de 3/2 para 4/3 (`DirectDamageBattleEvent.cs` e `DataInfo.cs:103`). O Tinted Lens saiu do cálculo central e agora é aplicado uma única vez pelos hooks de habilidade.
- `src/combat/statStages.js`: multiplicador de estágio com base 4, conforme `AtkDefLevelTableState` — positivo `(4 + estágio)/4`, negativo `4/(4 + |estágio|)`, limitado a -6..6.
- `src/combat/combate.js` e `src/combat/SkillLogic.js`: taxa de crítico passou a usar `CritLevels = { 0, 3, 4, 6, 12 }` sobre 12 rolagens (`DataInfo.cs`), com `critBoost` limitado a 4. O piso de 1 dano continua valendo para golpes comuns, mas o ataque básico (`idGolpe === 0`, equivalente ao `DefaultSkill`) pode causar 0, como em `DirectDamageBattleEvent.cs:244-245`. O campo opcional `idGolpe` foi incluído no pacote de `SkillLogic.js` e nos dois pacotes de `src/input/controles.js`; a assinatura pública de `calcularDanoFinal` não mudou e chamadas legadas sem o campo mantêm o piso.
- `src/combat/abilities.js`: Pinch e Tinted Lens usam 2,0 e 1,5 respectivamente, Adaptabilidade usa 5/4, Hustle deixou de penalizar a precisão (a penalidade é de dano no canônico) e `modifyAccuracy` perdeu o teto 100, mantendo o piso 1. Os hooks não reintroduzem o piso de dano no ataque básico. `pinchGolpe` continua exportado por compatibilidade, mas não é mais chamado pelo cálculo de dano.
- `src/combat/SkillLogic.js`: `calcularPrecisaoEfetiva` não tem mais o atalho de acerto garantido para o ataque básico. Agora aplica `HitRate -1` como garantia, as tabelas `HitRateLevelTableState` e `EvasionLevelTableState` (`ACC = 105..1680`, `EVA` invertida, neutro 420) com truncate em cada divisão, a razão de velocidade via `getMovementSpeed` com piso 1 e, ao final, `modifyAccuracy` sem teto (`SystemBattleEvent.cs:211` e `DataInfo.cs:71-73`).
- `tools/test_dano_fase1_headless.cjs`: 35 asserções cobrindo eficácia, STAB, inverse, estágios, crítico, piso do ataque básico, habilidades e precisão. `tools/test_skills_headless.cjs` e `tools/test_species_headless.cjs` foram atualizados para os valores canônicos 1,5 e 4/3.
- Cache-busting `?v=20261127_dano_fase1_v1` nas cinco tags de script alteradas (`abilities.js`, `combate.js`, `SkillLogic.js`, `statStages.js` e `controles.js`).
- Validação headless: suíte completa com 19 de 20 arquivos verdes; a única falha é a já conhecida de linha de base em `tools/test_temas.js` (`SyntaxError: Unexpected token ')'`), presente antes desta mudança.

### Corrigido (2026-11-27) -- Revisão da fase 1 de dano

- `src/combat/combate.js`: o campo `idGolpe` agora e propagado para `modifyDamageTaken` e `modifyDamageDealt`. Antes os hooks recebiam apenas a ficha da skill, sem o campo, e reaplicavam o piso de 1 mesmo no ataque basico quando um multiplicador de habilidade reduzia o dano a 0. A conversao de eficacia tambem passou a ser explicita para toda a tabela do canonico (entradas 0, 0,25, 0,5, 1, 2 e 4, com saidas 1,5 e 2,25 para as duas ultimas), em vez de tratar apenas o valor 2,0 da matriz local.
- `tools/test_dano_fase1_headless.cjs`: a asserção que dava falso positivo foi substituida por cinco casos integrados — dano base 1 com `multiscale` e com um `MultiplyCategoryEvent` redutor, cobrindo ataque basico (0), golpe comum (1) e chamada legada sem `idGolpe` (1). O arquivo passou a ter 39 asserções.
- `docs/superpowers/specs/2026-11-27-dano-fase1-design.md`: status atualizado para aprovada e implementada.
- Revisão independente do branch: nenhum problema critico; os dois problemas importantes apontados foram corrigidos e confirmados por regressao controlada (os testes falham quando a correcao e removida). Uma segunda revisao apontou o cache desatualizado de `combate.js`, corrigido com o sufixo `?v=20261127_dano_fase1_v2`; as outras quatro tags seguem em `v1`, pois seus arquivos nao mudaram. Segue como ressalva fora do escopo desta fase o limite de HP do Pinch (`<= 1/3` no motor, `<= 1/4` em `DamageModBattleEvent.cs:398`), que exige decisao do dono do jogo.

### Adicionado (2026-11-27) -- Fase do jogador com a equipe inteira

- Novo ajuste `CONTROLAR EQUIPE` em OPCOES, no menu de pausa, ligado por `window.controlarEquipe`. A opcao comeca desligada, e alternada sem consumir turno; o valor escolhido passa a valer na proxima rodada e volta a desligado ao sair da dungeon. Com a opcao desligada, o comportamento anterior permanece exatamente como hoje (PLAYER -> FRIEND -> FOE, mira e itens no lider).
- Com a opcao ligada, a fase do jogador percorre quatro turnos em ordem fixa: lider, aliado 1, aliado 2, aliado 3. A faixa FRIEND fica vazia e o inimigo so age depois do quarto turno. As teclas 1 a 4 nao entram nesta mecanica e as táticas T/Y continuam alterando `taticaId`, sem efeito pratico enquanto a opcao estiver ligada.
- Câmera, grade, feixe, retículo e barras de vida acompanham o ator da vez. Card principal, retrato, nome, item equipado e HP principal do HUD continuam fixos no lider.
- Mira tática, F e Alt+WASD e as skills usam o ator controlado. `alvoNaVisaoDoOlhar()` continua resolvendo o alvo pela linha de visao do atacante, e nao por `window.alvoMiraAtual`.
- Itens da bolsa e do chao seguem o ator da vez, inclusive arremessos feitos pelo menu GROUND e pela bolsa: `berry_oran` cura o ator controlado, nao o lider.
- Nenhuma persistencia: `controlarEquipe` nao entra no DTO nem no checkpoint. `window.player` segue sendo o lider para save, checkpoint e organizacao da equipe, e `window.heroiHP` continua sendo o espelho do lider.
- Cache-busting unico `?v=20261127_equipe_v1` nas nove tags de script alteradas (`turnos.js`, `controles.js`, `hud.js`, `skillWheel.js`, `menuPausa.js`, `itensChao.js`, `entidades.js`, `player.js` e `menuGround.js`).
- Validacao headless: `tools/test_fase_jogador_equipe_headless.cjs` cobre a opcao, a fila dos quatro turnos, mira, ataque, skills, itens e arremessos; `tools/test_menu_pausa_headless.cjs` foi corrigido para o novo menu. Suite completa executada: 17 de 18 arquivos verdes, com apenas a falha conhecida de linha de base em `tools/test_temas.js` (`SyntaxError: Unexpected token ')'`, presente antes desta mudanca).
- Validacao no navegador: opcao ligada pelo menu de pausa real com equipe de quatro membros em `tiny_tunnel`; observador registrou a ordem Pikachu, Bulbasaur, Charmander, Squirtle, com inimigos apenas entre rodadas. Alternar a opcao nao consumiu turno. O dono do jogo confirmou visualmente camera, mira e itens no ator da vez. Nenhum erro de JavaScript no console; os unicos 404 foram sprites nao versionados do worktree isolado.
- Integracao em `main`: conflito resolvido em `_finishActorTurn()` preservando a ordem estavel de spawn e a chave `_turnMapKey` do trabalho local com o ator controlado da feature. O cache agora e invalidado quando o turno e consumido, evitando fila obsoleta; a suite headless voltou a 17 de 18 arquivos verdes no checkout mesclado.

### Corrigido (2026-11-27) -- Coleta de item pelo ator controlado

- Com a opcao `CONTROLAR EQUIPE` ligada, o membro controlado que nao e o lider agora coleta ao pisar no item, seguindo `ArriveOnTile` do canonico. O item entra na bolsa compartilhada da equipe.
- Lider, dinheiro no chao e aliados NPC com `item_finder` permanecem com o comportamento anterior. Bolsa cheia e item de loja nao abrem prompt para o aliado controlado: o item permanece no chao e nenhum carrinho e registrado.
- `tools/test_coleta_ator_controlado_headless.cjs`: sete asserções cobrindo os sete cenarios. Cache-busting atualizado para `?v=20261127_coleta_ator_v1` em `entidades.js` e `itensChao.js`.

### Adicionado (2026-11-27) -- Item equipado visivel no card do HUD

- `src/ui/PortraitRend.js`: o item segurado passa a aparecer como um quadradinho de 16x16 com o sprite real de `assets/itens/` sobre o retrato do lider e dos 3 aliados. Borda laranja no item normal, borda vermelha quando preso/cursed e tooltip com o nome em PT-BR e o sufixo `[PRESO]`.
- `jogo.html`: cache-busting de `PortraitRend.js` atualizado para `?v=20261127_held_card_visual`.
- `tools/test_held_card_headless.cjs`: 12 asserções cobrindo vazio, item normal, cursed, id sem sprite e save legado sem HeldSystem. Nenhuma regra do HeldSystem foi alterada; o quadradinho apenas reflete o estado ja equipado.

### Corrigido (2026-11-27) -- Testes headless do minimapa e das especies

- `tools/test_minimap_headless.cjs`: a asserção antiga esperava `trap_trip` exposta por um valor fixo anterior à integração canonica das armadilhas. A decisão mais recente do branch (`37cdafbd` e `891ae69d`) alinha os 29 IDs a `exposed:false`, porque os JSONs de Tile nao trazem `Exposed`. O teste agora segue essa decisao e voltou a 48 verificacoes sem falhas.
- `tools/test_species_headless.cjs`: `src/combat/combate.js` aplica variacao de dano de 90 a 100 por cento via `Math.random`, o que tornava as asserções intermitentes. O teste agora fixa o RNG no centro da faixa e passou em 5 execucoes seguidas.
- Suite headless: 14 de 16 arquivos passam. `test_menu_pausa_headless.cjs` e `test_temas.js` ja falhavam no `main` antes deste branch, com o mesmo erro `ctx.strokeRect is not a function` no primeiro.

### Alterado (2026-11-27) -- Item equipado no retrato do prototipo

- `prototipo-held-equipar.html`: o nome do item equipado saiu do card do membro e passou a aparecer como um quadradinho com o sprite real de `assets/itens/` sobre o retrato, sem texto visivel. Item preso ganha borda vermelha e nome no tooltip; a bolsa, o painel Estado do Slot e as regras de held continuam iguais.
- Validacao no navegador: RED com nome no card e sem quadrado, depois GREEN com sprite correto, geometria dentro do retrato, borda vermelha por AutoCurse e por teia, e volta ao padrao apos o Orbe Purificador.

### Adicionado (2026-11-27) -- Guia de aprendizagem de prototipos

- Novo `docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md`: caminho obrigatorio para recriar uma simulacao do jogo em prototipo, na ordem destino (onde a implementacao vai se postar), funcionamento (como a parte funciona no jogo), visual minimo (disposicao e fluxo, nao sprites), simulacao (entrada, acao, regra canonica, estado, tela, registro), validacao e entrega. Cada passo traz o que fazer e como provar.
- Mapa de destino com exemplos reais do projeto: equipes/held, golpes/combate, dungeon/mapa, itens no chao e loja, status e turnos, cada um com os arquivos a consultar e o visual provavel. Seis armadilhas aprendidas nesta sessao e um checklist final copiavel.
- Regra persistente em `AGENTS.md`: antes de todo prototipo novo, ler o guia e seguir os seis passos; se algo nao for sabido ou gerar duvida, perguntar ao dono do jogo antes de prosseguir, sem inventar regra canonica.

### Adicionado (2026-11-27) -- Botao I e bolsa sob demanda

- `prototipo-held-equipar.html`: a bolsa saiu do canto da cena e agora abre so quando o jogador pressiona I ou clica no botao `I - BOLSA` no topo do mapa. A janela fica centralizada sobre a dungeon, como no menu real (`menuBolsa.js` centraliza em relacao ao canvas); I alterna, ESC fecha e ESC dentro da lista de destinatarios volta para os itens. Com a bolsa aberta, cliques em membros, teia e golpes sao ignorados, como o bloqueio de acoes do `controles.js`.
- Correcao do achado menor da revisao final: item com quantidade zero nao pode mais ser equipado. `held_black_belt` comeca equipado no Cyndaquil (x0 na bolsa) e agora recusa ser dado a outro membro, evitando duplicata e quantidade negativa.
- Validacao com TDD no navegador: RED com bolsa visivel e sem botao, depois GREEN com 18 asserções (abertura por botao e tecla, ESC em dois niveis, repeticao de tecla ignorada, submenu dentro da janela, item esgotado bloqueado, cliques bloqueados, Orbe, teia e MoveLock sem regressao), sem erros de console. Espec e plano em `docs/superpowers/specs/2026-11-27-botao-i-bolsa-design.md` e `docs/superpowers/plans/2026-11-27-botao-i-bolsa.md`.

### Adicionado (2026-11-27) -- Prototipo como cena de dungeon

- `prototipo-held-equipar.html` deixou de ser uma vitrine isolada e passou a simular parte do jogo: quatro retratos do time a esquerda, mapa de dungeon ao centro e bolsa sobreposta. O fluxo comeca em abrir a bolsa, escolher um item e escolher qual dos quatro membros recebe; o item aparece no slot do retrato e a acao vai para o registro.
- O Orbe Purificador passou a ser um item da bolsa: ao ser usado, executa o CleanseTeamEvent canonico, limpando o Cursed de todos os membros sem trocar o item equipado, e e consumido. A armadilha de teia no mapa gruda o item do membro selecionado; MoveLock continua registrando o primeiro golpe usado apenas no portador.
- Validacao com TDD no navegador: RED observado antes de cada implementacao, seguido de GREEN com bolsa, destinatario, bloqueio de item preso, orbe, teia e locks restritos ao portador, sem erros de console. Espec e plano em `docs/superpowers/specs/2026-11-27-prototipo-cena-dungeon-design.md` e `docs/superpowers/plans/2026-11-27-prototipo-cena-dungeon.md`.

### Corrigido (2026-11-27) -- Estado preso canonico e prototipo visual

- Consulta canonica: `third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/ItemMetaBattleEvent.cs` (`SetItemStickyEvent.ItemEligible` e `Apply`), `ItemGivenEvent.cs` (`AutoCurseItemEvent`) e os JSONs `Skill/sticky_web.json`, `Tile/trap_sticky.json` e `Item/held_black_belt.json`. `SetItemStickyEvent` e `AutoCurseItemEvent` gravam o mesmo `InvItem.Cursed`; um item como `held_black_belt` (`CannotDrop:false`, `States:[]` na armadilha) pode ser fixado no portador.
- `src/items/heldSystem.js`: `isHeldSticky` passou a ser alias de `isHeldCursed`, ambos lendo `cursed` do item. Saves legados com `itemSticky`/`statuses.itemSticky` sao migrados para `Cursed` na leitura e limpos na remocao; `ignoreSticky` segue aceito como alias de `ignoreCursed`. `canRemoveStuck` (CanRemoveStuck do PMDO) continua liberando a remocao.
- `src/combat/battleEventHandlers.js`: `SetItemStickyEvent` agora marca `cursed` no proprio `equipadoItem` (sem criar flag separada) e Drop/UseFoe/Switch/Beg devolvem o motivo canonico `cursed`. `prototipo-held-equipar.html` troca os botoes STICKY/LIMPAR por TEIA/LIMPAR, mostra um unico estado PRESO com a origem no registro, explicita o alvo selecionado e avisa quando o membro escolhido nao tem item, evitando confundir o portador do Cachecol da Escolha com os demais.
- Ajuste aprovado do MoveLock no prototipo: equipar item de escolha nao marca golpe travado; clicar em um golpe registra o slot e trava os outros tres, como em `SystemBattleEvent.cs`/`RefreshEvent.cs`. O slot registrado aparece como `UNICO PERMITIDO`, o log explica o passo e a marcacao acompanha o portador selecionado.
- Validacao: `node tools/test_held_headless.cjs` com 120/120 asserções (RED observado antes do GREEN), mais `test_itens_canonicos_headless.cjs`, `test_skills_headless.cjs`, `test_save_headless.cjs`, `node --check` e interacoes no navegador sobre o prototipo (teia na Faixa Preta, remocao bloqueada, limpeza, choice lock registrado apenas no portador e sem marcacao antes do primeiro uso), sem erros de console.

### Adicionado (2026-11-27) -- Backend HELD canonico (MVP)

- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/Item/held_*.json` (74 itens), `third_party/PMDODump/DataGenerator/Data/ItemInfo.cs` e o `Character.cs`/`InvItem` do RogueEssence em `third_party/PMDC/`. Os eventos do MVP (`AutoCurseItemEvent`, `MoveLockEvent`, `MultiplyElementEvent`, `MultiplyEffectiveEvent`, `MultiplyCategoryEvent`, `MultiplyDamageEvent`, `HPDrainEvent`, `ChipDamageEvent`, `StatusBattleEvent` e `HitCounterEvent`) foram lidos nos JSONs antes de qualquer transposicao para JavaScript.
- Modelo e dados: `src/items/heldSystem.js` e `data/held_items_pmdo_data.js` sao a unica fonte de verdade de formato e regras. `equipadoItem` canonico e `{id,cursed,hiddenValue,amount,price}`; saves antigos com string e entidades sem item continuam carregando e gerando DTO sem quebrar lider, aliados ou inimigos.
- Integracao: entidades, `Player`, `battleEventHandlers.js`, `itensChao.js` e `jogo.html` passam a usar os helpers do HeldSystem. `getHeldId`/`getHeld`/`setHeld`/`equipHeld`/`unequipHeld`/`swapHeld` normalizam qualquer entrada, respeitam `sticky`/`cursed` e devolvem resultados claros quando o inventario esta cheio ou o item esta ausente.
- Efeitos MVP no combate: black/type belts (elemento), expert belt (efetividade), choice band/specs/scarf (categoria, `AutoCurse`, `MoveLock` e bonus de velocidade), shell bell (`HPDrainEvent`), life orb (`MultiplyDamageEvent` + `ChipDamageEvent`), flame/toxic orb (`StatusBattleEvent` no portador), sticky barb (`HitCounterEvent` com contato + `ChipDamageEvent`) e assault vest (`MultiplyCategoryEvent` + flag `TauntEvent`). Os hooks sao disparados por `combate.calcularDanoFinal`, `_resolverDanoDoStrike` e `_finalizarAction`, no lider, aliados e inimigos.
- Validacao: `node tools/test_held_headless.cjs` com 106 asserções (RED/GREEN por tarefa e pela revisao), mais `test_itens_headless.cjs`, `test_skills_headless.cjs`, `test_save_headless.cjs`, `test_traps.js` e `node --check` nos JS alterados, todos sem regressao. Sem UI, aquisicao, loja ou economia de helds nesta etapa.
- Correcoes da revisao final: `applySaveDTO` nao re-amaldicoa mais um save legado (AutoCurse so em `equipHeld`); `removeHeld` limpa lock/velocidade/taunt residuais e `swapHeld` nao re-amaldicoa na troca, reaplicando `OnRefresh` no novo portador e no rollback; boosters de elemento usam os nomes canonicos do motor (`ÁGUA`, `ELÉTRICO`, `METAL`) e toda a familia `MultiplyElementEvent` entrou no MVP; `BegItemEvent` voltou a respeitar `sticky`; `OnAggressionEvent`/`HitCounterEvent` passam a fase correta aos eventos aninhados; previews de dano e `calcularDanoFinal` recebem atacante/alvo reais; fallback de checkpoint em `entidades.js` tambem normaliza a string legada; `aplicados` registra o tipo sem a assembly `PMDC`; cache-busting unificado em `jogo.html`.
- Integracao real dos efeitos: `SkillLogic.calcularEExecutarAtaque` consulta `HeldSystem.canUseMove`/`registrarMove` (choice lock bloqueia o slot antes de cobrar a acao), `HeldSystem.velocidadeEfetiva` e `turnos.getMovementSpeed` aplicam `AddSpeedEvent`, e `_usarItemEquipavel` equipa pelo `equipHeld` canonico (disparando `OnEquips`).
- Limitacoes documentadas: eventos fora do MVP ficam catalogados com `mvpSupport:false` e nao alteram dano sem crash; a restricao de status moves do `assault_vest` nao cabe no motor atual (apenas a flag `tauntAtivo` e registrada); o PMDO nao tem `held_leftovers.json` nesta versao e nenhum "Leftovers" foi inventado; `IteratePassives` nao e reproduzido integralmente, apenas os hooks MVP testados.

## [Nao Lancado] - 2026-11-26

### Adicionado (2026-11-26) -- Armadilhas canonicas completas

- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/Tile` (`trap_*.json` e `tile_wonder.json`, StepType 3, com `MinimapIcon`, `MinimapColor` e `RevealedInicial`), `third_party/PMDODump/DataGenerator/Data/TileInfo.cs`, os `EffectTile.ID` de `Data/Zone` para spawn e `third_party/PMDC/` com RogueEssence/RogueElements (`SetTrapEvent`, `RemoveTrapEvent`, `InvokeTrapEvent`, `GetTileOwner`, `SpawnList`/`SuccessPercent` e `DirExt.AddAngles`/`Rotate`).
- Dados e exportadores: `data/traps_data.js` passa a exportar 29 definicoes (28 `trap_*` mais `tile_wonder`) com raio, `OneTime`, `RevealedInicial`, alvos, sprite e efeitos; as cinco armadilhas orfas (`trap_pokemon`, `trap_pitfall`, `trap_discord`, `trap_emera_swap`, `trap_emera_crush`) ficam sem spawn e sem efeito, mas continuam registradas e renderizaveis. `data/trap_fx_data.js` traz os 29 efeitos visuais e `data/zone_traps.json` as 50 zonas com as tabelas de spawn por zona, modos `spaced`/`random`, pesos/`SuccessPercent`, min/max e `revealed`.
- Motor: `src/world/trapEngine.js` gera armadilhas por zona a partir das tabelas do `ZoneLoader`, respeita pesos e `SuccessPercent` na escolha de salas e corredores, e implementa o ciclo de vida canonico (`SetTrapEvent`/`RemoveTrapEvent`, dono, `TrapState`, `TriggeringState` e remocao de `oneTime`). Os efeitos das Tasks 7 e 8 seguem os eventos C# e RogueElements, incluindo `LaunchAllEvent` com rotacao por direcao, `SpiteEvent` no ultimo slot do alvo, `TriggerTrapEvent` com `exceptId`, `WarpFoesToTileEvent`, `RestoreBellyEvent`, dano fracionario e limpeza de terrenos com os estados listados.
- Minimap: `src/ui/minimap.js` gera `ICONES_TILE` a partir de `TRAPS_DATA.traps` no carregamento do modulo, com fallback determinstico de 29 IDs quando a exportacao ainda nao esta disponivel. `tile_wonder` usa `ix 2, iy 0` e ciano; as outras 28 usam `ix 2, iy 1` e vermelho. `exposed` e derivado de `revealedInicial === true`, portanto false em todas as entradas, alinhado aos JSONs canonicos de `trap_trip` e `tile_wonder`, que nao trazem `Exposed`. As orfas passam a ser desenhadas quando reveladas, sem alterar o laco de desenho.
- `jogo.html` -- cache-bust unico `20261126_traps_canonicas` nas sete tags de script alteradas (`battleEventHandlers.js`, `trap_fx_data.js`, `ZoneLoader.js`, `traps_data.js`, `trapEngine.js`, `dungeon.js`, `minimap.js`), com `traps_data.js` carregado antes de `trapEngine.js`. Nenhuma outra linha do HTML foi reescrita.
- Validacao: `node tools/test_traps.js final` com 28 asserções (RED antes da implementacao e GREEN depois) e `node tools/test_traps.js` com 88 asserções nas nove partes, incluindo os 29 ícones, fallback sem exportacao, desenho das cinco orfas, `SetTrapEvent` com orfa e `node --check` nos cinco JS envolvidos. Smoke via Playwright em servidor local temporario entrou na dungeon `tiny_tunnel` e confirmou `window.trapEngine.TIPOS` com 29 defs, `window.zoneLoader.trapsPorZona` com 50 zonas, `window.ICONES_TILE` com 32 entradas e 12 armadilhas geradas e sincronizadas. Nao houve erro de JavaScript; os 41 erros de console foram 404 de sprites `SpriteCollab` ausentes no checkout do worktree e os avisos foram de `AnimData`/autoplay, todos preexistentes e sem relacao com as armadilhas. O usuario informou que nao pode testar manualmente no navegador; a evidencia automatizada permanece como validacao principal.

### Corrigido (2026-11-26) -- Revisao final das armadilhas canonicas

- Consulta canonica: `RogueEssence/Dungeon/Characters/CharAction.cs:12-18` (`Alignment.None=0`, `Self=1`, `Friend=2`, `Foe=4`), `PMDC/Dungeon/GameEffects/BattleEvent/HPModBattleEvent.cs:164-184` (`IndirectElementDamageEvent`), `PMDC/Dungeon/GameEffects/BattleEvent/PPModBattleEvent.cs:31-38` (`GrudgeEvent`) e `PMDOSetup/PMDO/Data/Status/grudge.json` (`TransferStatusState` mais `CountDownState` 25).
- `src/world/trapEngine.js` -- `_aplicarEfeito` filtra os atores do raio por `def.alvos` antes de despachar os eventos, com o helper `_alvosPorAlinhamento`. Mascara 7, ausencia ou valor invalido mantem todos; mascara 0 esvazia a lista para eventos que usam alvo. `Self` e o ator por identidade; `Friend`/`Foe` usam `window.player`, `window.listaAliados` e `window.listaInimigos`, com os demais atores tratados como `Foe` quando o time do ator nao pode ser determinado. `LaunchAllEvent`, `WarpFoesToTileEvent` e `TriggerTrapEvent` continuam ignorando a lista.
- `src/world/trapEngine.js` -- `IndirectElementDamageEvent` deixou de cair no `default`: aplica `MaxHP/HPFraction` multiplicado pela efetividade do elemento na tabela de `window.combate`, com som e emitter `Hit_Neutral`. `MagicGuard` (`intrinsic` ou `habilidade`) e multiplicador zero nao causam dano nem VFX. `IndirectDamageEvent`, `CutHPDamageEvent`, explosoes e limpeza de tiles permanecem inalterados.
- `src/combat/statusEngine.js` -- `grudge` entrou em `STATUS_PMDO` como volatil nao-major, contador 25, `tipoImune: []`, icone `Shield_Purple` e cor roxa. `aoReceberDano` executa o `GrudgeEvent` para atacante inimigo, dano maior que zero e slot de golpe valido (`opcoes.slot` ou `_ultimoSlotUsado`, com `slot > 0 && slot < 4`), deduzindo 3 PP de cada skill em `atacante.equipadas` via `skillSchema`. O status nao e consumido no disparo.
- `jogo.html` -- cache-bust `20261126_traps_canonicas` tambem em `src/combat/statusEngine.js`, por substituicao exata da tag. Nenhuma outra tag foi alterada neste wave.
- Validacao: TDD com RED (`efeitos1` falhou em `trap_stealth_rock`, `efeitos2` em `trap_hunger` e `STATUS_PMDO.grudge` estava ausente) e GREEN com `node tools/test_traps.js` passando de 88 para 96 assercoes (efeitos1 10 -> 12, efeitos2 12 -> 18). `node --check` passou em `tools/test_traps.js`, `src/world/trapEngine.js` e `src/combat/statusEngine.js`. Nao houve smoke Playwright neste wave, por instrucao do controlador.

### Corrigido (2026-11-27) -- Primeiro disparo de SFX dinamico silencioso

- Sintoma relatado: as armadilhas de espinhos ativavam sem animacao e sem som.
- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/Tile/trap_spikes.json` (`IndirectDamageEvent` com `HPFraction: 8` e `Sound: ""`), `trap_toxic_spikes.json` (`DUN_Poison_Trap`), `third_party/PMDC/PMDC/Dungeon/GameEffects/SingleCharEvent.cs:5308-5354` (`InvokeTrapEvent.Apply` toca `DUN_Tile_Step`) e `.../BattleEvent/HPModBattleEvent.cs:113-127` (`IndirectDamageEvent.Apply` toca `DUN_Hit_Neutral` e cria `Hit_Neutral`). Instrumentacao no navegador confirmou que o motor chamava os tres sons e o emitter corretamente, mas nenhum `AudioBufferSourceNode.start()` acontecia no primeiro disparo.
- Causa raiz: `tocarSFX()` em `src/audio/audioManager.js` fazia fetch e decodificava o audio sob demanda, mas apenas guardava o buffer em `_buffers`; a chamada que iniciava o carregamento nunca reproduzia. O segundo disparo, sim, tocava.
- `src/audio/audioManager.js` -- novo helper `_tocarBufferSFX(buffer)` e reproducao imediata no `.then()` da decodificacao. Chamadas simultaneas apenas aguardam a promise existente, sem duplicar o som; o cache de buffer continua tocando na hora.
- `tools/test_traps.js` -- nova parte `audio` com 3 asserções (primeiro disparo toca, chamadas simultaneas nao duplicam e cache toca na hora). TDD com RED na primeira asserção e GREEN apos a correção.
- `jogo.html` -- cache-bust `20261127_sfx_primeiro_disparo` em `audioManager.js`.
- Validacao: `node tools/test_traps.js` passou de 98 para 101 asserções e `node --check src/audio/audioManager.js` ficou limpo. Smoke no navegador com servidor temporario realizado apos o cache-bust.

### Corrigido (2026-11-27) -- Disable volta ao normal ao trocar de andar

- Sintoma relatado: uma armadilha desativou uma skill e ela nunca mais voltou, mesmo depois de trocar de andar.
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneZone.cs:38-51` (`ExitFloor` chama `character.OnRemove()` em toda a equipe), `.../Characters/Character.cs:531-550` (`clearStatus(false)` remove todos os status sem mensagem, exceto `CarryOver`), `F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data\Status\disable.json` (`CarryOver: false`, sem `CountDownState`) e os 144 JSONs de Status do PMDO 0.8.12 (nenhum com `CarryOver: true`).
- `src/combat/statusEngine.js` -- novo `limparStatusesAoSairDoAndar(alvo)`: remove em silencio todos os volateis (inclusive `disable` e `grudge`), o status major e os campos auxiliares `contaVinculo`, `leechSeedDe`, `acumulaBiding`, `stockpileCount`/`stockpileTurnsRemaining` e as flags de rodada. Causa raiz: `disable` e volatil sem contador e o motor nunca removia o slot selado ao sair do andar.
- `jogo.html` -- `mudarAndar()` chama a limpeza para o lider e todos os aliados antes de gerar o novo mapa; cache-bust `20261127_disable_floor` em `statusEngine.js`.
- Validacao: TDD com RED (`limparStatusesAoSairDoAndar` ausente) e GREEN com `node tools/test_traps.js` passando de 96 para 98 assercoes (`efeitos2` 18 -> 20), `node --check src/combat/statusEngine.js` limpo e os 2 blocos inline de `jogo.html` compilando sem erro. Teste manual no navegador pendente (Ctrl+F5).

### Adicionado (2026-11-26) -- Armadilhas canonicas completas

- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/Tile` (`trap_*.json` e `tile_wonder.json`, StepType 3, com `MinimapIcon`, `MinimapColor` e `RevealedInicial`), `third_party/PMDODump/DataGenerator/Data/TileInfo.cs`, os `EffectTile.ID` de `Data/Zone` para spawn e `third_party/PMDC/` com RogueEssence/RogueElements (`SetTrapEvent`, `RemoveTrapEvent`, `InvokeTrapEvent`, `GetTileOwner`, `SpawnList`/`SuccessPercent` e `DirExt.AddAngles`/`Rotate`).
- Dados e exportadores: `data/traps_data.js` passa a exportar 29 definicoes (28 `trap_*` mais `tile_wonder`) com raio, `OneTime`, `RevealedInicial`, alvos, sprite e efeitos; as cinco armadilhas orfas (`trap_pokemon`, `trap_pitfall`, `trap_discord`, `trap_emera_swap`, `trap_emera_crush`) ficam sem spawn e sem efeito, mas continuam registradas e renderizaveis. `data/trap_fx_data.js` traz os 29 efeitos visuais e `data/zone_traps.json` as 50 zonas com as tabelas de spawn por zona, modos `spaced`/`random`, pesos/`SuccessPercent`, min/max e `revealed`.
- Motor: `src/world/trapEngine.js` gera armadilhas por zona a partir das tabelas do `ZoneLoader`, respeita pesos e `SuccessPercent` na escolha de salas e corredores, e implementa o ciclo de vida canonico (`SetTrapEvent`/`RemoveTrapEvent`, dono, `TrapState`, `TriggeringState` e remocao de `oneTime`). Os efeitos das Tasks 7 e 8 seguem os eventos C# e RogueElements, incluindo `LaunchAllEvent` com rotacao por direcao, `SpiteEvent` no ultimo slot do alvo, `TriggerTrapEvent` com `exceptId`, `WarpFoesToTileEvent`, `RestoreBellyEvent`, dano fracionario e limpeza de terrenos com os estados listados.
- Minimap: `src/ui/minimap.js` gera `ICONES_TILE` a partir de `TRAPS_DATA.traps` no carregamento do modulo, com fallback determinstico de 29 IDs quando a exportacao ainda nao esta disponivel. `tile_wonder` usa `ix 2, iy 0` e ciano; as outras 28 usam `ix 2, iy 1` e vermelho. `exposed` e derivado de `revealedInicial === true`, portanto false em todas as entradas, alinhado aos JSONs canonicos de `trap_trip` e `tile_wonder`, que nao trazem `Exposed`. As orfas passam a ser desenhadas quando reveladas, sem alterar o laco de desenho.
- `jogo.html` -- cache-bust unico `20261126_traps_canonicas` nas sete tags de script alteradas (`battleEventHandlers.js`, `trap_fx_data.js`, `ZoneLoader.js`, `traps_data.js`, `trapEngine.js`, `dungeon.js`, `minimap.js`), com `traps_data.js` carregado antes de `trapEngine.js`. Nenhuma outra linha do HTML foi reescrita.
- Validacao: `node tools/test_traps.js final` com 28 asserções (RED antes da implementacao e GREEN depois) e `node tools/test_traps.js` com 88 asserções nas nove partes, incluindo os 29 ícones, fallback sem exportacao, desenho das cinco orfas, `SetTrapEvent` com orfa e `node --check` nos cinco JS envolvidos. Smoke via Playwright em servidor local temporario entrou na dungeon `tiny_tunnel` e confirmou `window.trapEngine.TIPOS` com 29 defs, `window.zoneLoader.trapsPorZona` com 50 zonas, `window.ICONES_TILE` com 32 entradas e 12 armadilhas geradas e sincronizadas. Nao houve erro de JavaScript; os 41 erros de console foram 404 de sprites `SpriteCollab` ausentes no checkout do worktree e os avisos foram de `AnimData`/autoplay, todos preexistentes e sem relacao com as armadilhas. O usuario informou que nao pode testar manualmente no navegador; a evidencia automatizada permanece como validacao principal.

### Corrigido (2026-11-26) -- Revisao final das armadilhas canonicas

- Consulta canonica: `RogueEssence/Dungeon/Characters/CharAction.cs:12-18` (`Alignment.None=0`, `Self=1`, `Friend=2`, `Foe=4`), `PMDC/Dungeon/GameEffects/BattleEvent/HPModBattleEvent.cs:164-184` (`IndirectElementDamageEvent`), `PMDC/Dungeon/GameEffects/BattleEvent/PPModBattleEvent.cs:31-38` (`GrudgeEvent`) e `PMDOSetup/PMDO/Data/Status/grudge.json` (`TransferStatusState` mais `CountDownState` 25).
- `src/world/trapEngine.js` -- `_aplicarEfeito` filtra os atores do raio por `def.alvos` antes de despachar os eventos, com o helper `_alvosPorAlinhamento`. Mascara 7, ausencia ou valor invalido mantem todos; mascara 0 esvazia a lista para eventos que usam alvo. `Self` e o ator por identidade; `Friend`/`Foe` usam `window.player`, `window.listaAliados` e `window.listaInimigos`, com os demais atores tratados como `Foe` quando o time do ator nao pode ser determinado. `LaunchAllEvent`, `WarpFoesToTileEvent` e `TriggerTrapEvent` continuam ignorando a lista.
- `src/world/trapEngine.js` -- `IndirectElementDamageEvent` deixou de cair no `default`: aplica `MaxHP/HPFraction` multiplicado pela efetividade do elemento na tabela de `window.combate`, com som e emitter `Hit_Neutral`. `MagicGuard` (`intrinsic` ou `habilidade`) e multiplicador zero nao causam dano nem VFX. `IndirectDamageEvent`, `CutHPDamageEvent`, explosoes e limpeza de tiles permanecem inalterados.
- `src/combat/statusEngine.js` -- `grudge` entrou em `STATUS_PMDO` como volatil nao-major, contador 25, `tipoImune: []`, icone `Shield_Purple` e cor roxa. `aoReceberDano` executa o `GrudgeEvent` para atacante inimigo, dano maior que zero e slot de golpe valido (`opcoes.slot` ou `_ultimoSlotUsado`, com `slot > 0 && slot < 4`), deduzindo 3 PP de cada skill em `atacante.equipadas` via `skillSchema`. O status nao e consumido no disparo.
- `jogo.html` -- cache-bust `20261126_traps_canonicas` tambem em `src/combat/statusEngine.js`, por substituicao exata da tag. Nenhuma outra tag foi alterada neste wave.
- Validacao: TDD com RED (`efeitos1` falhou em `trap_stealth_rock`, `efeitos2` em `trap_hunger` e `STATUS_PMDO.grudge` estava ausente) e GREEN com `node tools/test_traps.js` passando de 88 para 96 assercoes (efeitos1 10 -> 12, efeitos2 12 -> 18). `node --check` passou em `tools/test_traps.js`, `src/world/trapEngine.js` e `src/combat/statusEngine.js`. Nao houve smoke Playwright neste wave, por instrucao do controlador.


### Ajustado (2026-11-26) -- Ordem de turno mais canônica (aproximação PMDO)

- Referência canônica: `DSceneZone.RegenerateTurnMap()` monta FOE por ordem de `MapTeams` e `TurnState.LoadTeamTurnMap()` carrega líder/outros/guests (`third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneZone.cs`, `.../Dungeon/Turns/TurnState.cs`).
- `src/turns/turnos.js` -- `regenerateTurnMap()` atribui `_ordemSpawnTurno` estável e ordena FOE/FRIEND por ordem determinística (aproximação canônica ao nosso modelo sem `MapTeams` explícitos para selvagens). `moveToUsableTurn()` passa a regenerar a `TurnToChar` apenas quando muda rodada/facção/tier (`_turnMapKey`), preservando reordenações de `_organizarMovimentoIA()` dentro do mesmo tier, mais próximo do PMDO.
- `src/debug/dev.js`, `src/world/shopSystem.js` -- spawns definem `_ordemSpawnTurno` no cadastro.
- `jogo.html` -- cache-bust `turnos.js?v=20261126_turno_canonico_key`.
- Nota: ordem continua estável/determinística (não por proximidade). Mudança no fluxo de regeneração é sensível; validar turnos de aliados/inimigos, troca de tier, fim de rodada e ausência de travamentos.

### Adicionado (2026-11-26) -- Título de andar na entrada/troca de piso

- Referência canônica: `FloorNameDropZoneStep` (`third_party/PMDOSetup/PMDO/Data/Zone/*.json`, nome `B{0}F`), `MapTitleDropStep`/`FadeTitleEvent` (PMDC) e `TitleFadeFX` em `RogueEssence/Scene/FadeEffect.cs`, que desenha o título com `GraphicsManager.DungeonFont` (`Content/Font/banner.font`).
- `src/ui/hud.js` -- novo overlay `mostrarTituloAndar()`/`desenharTituloAndar()` com fade in/out, exibindo nome da dungeon e rótulo do andar (`B1F`/`1F`) no canvas; e transição de tela preta (`iniciarTransicaoAndar`/`finalizarTransicaoAndar`/`desenharTransicaoAndar`) para esconder sprites ainda não carregadas entre andares.
- `jogo.html` -- hook de desenho da transição e do título no loop de render; transição preta + gatilho do título na entrada inicial da dungeon e em `mudarAndar()` após troca de piso; cache-bust `hud.js?v=20261126_floor_title_transicao`.
- Implementação usa texto em canvas (`Press Start 2P`) como simplificação visual; não faz parsing bitmap do `banner.font` do PMDO. Validação: `node --check src/ui/hud.js` OK; pendente teste visual no navegador (Ctrl+F5).

### Corrigido (2026-11-26) -- Blast Seed remove paredes e varinhas consomem turno

- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/Item/seed_blast.json` (`OnHitTiles` com `RemoveTerrainStateEvent` e `States = [WallTerrainState, FoliageTerrainState]`) e `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/Character.cs` (`HitTile()` dispara `OnHitTiles` uma vez por tile atingido).
- `src/world/itensChao.js` -- o handler `explosao` do Blast Seed despacha `RemoveTerrainStateEvent` nos tiles do raio ja usado pelo dano (Chebyshev 1) e reaproveita o handler canonico registrado em `src/combat/battleEventHandlers.js`. Paredes internas viram chao, paredes de borda (`unbreakable`) permanecem intactas e `FoliageTerrainState` e no-op fiel ao mapa binario. Dano, VFX, log e PP permanecem inalterados.
- `src/world/itensChao.js` -- `usarWand()` deixou de decidir o sucesso antes do `onLanding` do projetil. Com efeito implementado, o item e o turno sao consumidos no disparo e o efeito e aplicado no landing; `wand_totter` (`IndisponivelEvent`) continua sem consumir item nem turno. Antes, usar uma varinha pela bolsa nao fechava o menu, nao registrava turno e nao consumia o item.
- `jogo.html` -- cache-bust `20261126_paredes_turno_varinhas` em `src/world/itensChao.js`.
- `src/world/itensChao.js` -- revisao posterior preservou o timing original de `wand_totter`: com projetil, o landing continua sendo o unico aplicador do evento `IndisponivelEvent`, sem log sincrono, sem consumo de item e sem turno. Varinhas com efeito implementado continuam consumindo no disparo.
- Validacao: `test-blast-seed-parede.js` (RED sem despacho e com parede intacta; GREEN com 9 despachos, parede removida, borda preservada e dano 10 inalterado), `test-varinha-turno.js` (RED com `wand_fear` sem turno e sem consumo; GREEN com as tres varinhas no esperado e landing confirmado), `test-timing-totter.js` (RED com log sincrono indevido; GREEN com log apenas no landing), `test-wand-com-alvo.js` (efeito `flinch` aplicado uma unica vez no landing de um inimigo real, sem log duplicado) e `test-blast-warnings.js` (9 eventos todos tratados, zero avisos relevantes), todos no navegador via Playwright, `node --check src/world/itensChao.js` sem erros e zero erros de console. O usuario informou que nao pode testar manualmente; a validacao automatizada permanece como evidencia.

### Adicionado (2026-11-26) -- Parametros canonicos ausentes no motor

- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/CharAction.cs` (`DashAppearance`/`CharAnimProcess`) e `third_party/PMDC/RogueEssence/RogueEssence/Content/Animation/Emitters/SwingSwitchEmitter.cs` com `SwingAnim.cs`.
- `src/combat/skillSchema.js` -- novo `obterAppearanceMod()` varre os eventos canonicos e expoe `appearanceMod` (0..4) em `hitbox` e na ficha plana. `src/combat/CombatAction.js` transporta o campo.
- `src/combat/SkillLogic.js` -- `_definirAnimacaoDeGolpe()` passa a honrar `AppearanceMod`: 1=Sink, 3=Hop (Sky Drop 507), 4=LeapForth. Fallback documentado: 0 (Normal) e 2 (Invisible, sem sprite) mantem o comportamento atual.
- `src/entities/entidades.js` -- novo `poseParaHitCharAction()` resolve `AnimOverride`/`Process` do `hitCharAction` canonico (1=Twirl, 2=HitGround, 3=Float, 4=Hop) e e consumido por `receberDano()`. `AnimOverride: 0` continua caindo em Hurt; `noHurt`/`Process: -1` mantem a pose; `ActionType`/`anim` antigos continuam funcionando.
- `src/effects/effectManager.js` -- handler `SwingSwitchEmitter` gera exatamente dois arcos parabólicos (ida e volta) pela primitiva de arco existente, com `AxisRatio` e `RotationTime` do dump. `Offset` e deslocamento espacial (`Dir.GetLoc() * Offset`, em tiles), nao atraso; `Amount`/`StreamTime` nao sao usados no `Update` canonico e nao duplicam os arcos. O introFX achatado da skill 285 (Confuse Ray) e substituido, nao duplicado. Sem sprite, o emitter retorna sem erro.
- `jogo.html` -- cache-bust `20261126_parametros_ausentes` em `SkillLogic.js`, `skillSchema.js`, `effectManager.js` e `entidades.js`.
- Validacao: cinco testes (RED observado antes da implementacao e GREEN depois; um exercita `receberDano()`, outro o hook real de `playSkillVfx(285)` com 1 handler canonico e 2 arcos, e o novo `test-skills-ponta-a-ponta.js` inicia a dungeon com checkpoint real e dispara as skills pelo fluxo de combate: Sky Drop 507 -> pose `Hop`, Confuse Ray 285 -> 2 arcos `Confuse_Ray`, Tackle 33 -> `ActionType` 5 sem arcos, zero erros), smoke final com 15 etapas aprovadas, `node scripts/validar-parametros-skills.js` com 0 falhas e `node --check` sem erros nos cinco arquivos alterados. Revisao fresca corrigiu a semantica de `Offset`/`Amount` e o cache-bust de `CombatAction.js`. O usuario informou que nao pode testar no navegador; a validacao automatizada permanece como evidencia. A validacao visual (paridade estetica do arco com o PMDO) continua dependente de referencia externa, perdida no incidente de 2026-11-17.

### Adicionado (2026-11-26) -- Gerenciador de aliados no lobby

- `src/ui/gerenciadorAliados.js` (novo) e `jogo.html` -- botao provisorio `GERENCIAR` sobre a mesa do lobby abre um canvas overlay com time, base, lider, parceiro e favoritos. A ficha direita traz informacoes, golpes com learnset paginado e atributos com subabas ATRIBUTOS e BOOSTS; a liberacao devolve o aliado para a base preservando o progresso.
- `src/ui/gerenciadorAliados.js` -- os cards e o painel desenham os retratos reais de `SpriteCollab/portrait/<dex>/Normal.png`, com o dex resolvido por `animDataLoader.obterCaminho(nome)` e redesenho automatico apos o carregamento. Antes aparecia apenas a inicial do nome. O fallback `0000`, que nao tem retrato, foi descartado para evitar 404 com nomes nao mapeados.
- `src/ui/gerenciadorAliados.js` -- `painel()` usa o 9-patch canonico de `MenuBG.png` + `MenuBorder.png`, com a variante de borda escolhida no menu de itens (`bordaEstilo`/`bordaFlash`), o mesmo padrao dos baloes do prototipo aprovado. O contorno verde simples so permanece como fallback.
- `jogo.html` -- cache-bust do gerenciador atualizado para `20261126_retratos_borda2`.
- Validacao: `test-retratos-borda.js` (RED com zero desenhos de imagem; GREEN com dex 0001/0004/0025/0273, retratos nos cards e no painel, borda e fundo presentes), `test-pixels-retratos.js` (comparacao por pixel: 91,5% de coincidencia com `Normal.png` no card e no painel, 16 cores, cantos da moldura iguais a `MenuBorder.png`), `test-smoke-final.js`, `test-review-focus.js` e suites task1 a task4 com `aprovou=true` e zero erros de console. `node --check` sem erros; zero caracteres fora de Latin-1. O botao continua provisorio, sem ponto de entrada definitivo.

### Corrigido (2026-11-26) -- Icones da wiki recortados pelo conteudo visivel

- `src/wiki/wiki.js` -- `drawPokemonIcon()` agora calcula a bbox do conteudo visivel do frame (alpha > 0) em um canvas temporario e desenha apenas essa regiao no canvas 40x40 da wiki, com pequena margem e ancoragem na base. Antes o desenho usava o frame inteiro (`fw/fh`), incluindo padding transparente, o que fazia alguns sprites (ex.: Sunkern #191, Nidoran F #029, Nidoran M #032) parecerem pequenos/deslocados/quebrados; outros ficavam normais por terem menos padding.
- `wiki.html` -- cache-bust do script da wiki atualizado para `20261126_wiki41`.
- Validacao: verificacao por pixel no navegador (Playwright) confirmou aumento de preenchimento dos icones apos a correcao (Sunkern 191: 186 -> 666 px nao transparentes; Nidoran 29: 229 -> 554; Nidoran 32: 227 -> 882). Pendente validacao visual do usuario no navegador (Ctrl+F5).

### Adicionado (2026-11-26) -- Gen 2 e Gen 3 habilitadas nos mapas

- Consulta canonica: `third_party/PMDODump/DataGenerator/Data/IntrinsicInfo.cs` e os JSONs em `third_party/PMDOSetup/PMDO/Data/Intrinsic/` para os 10 intrinsics que faltavam. Os eventos de referencia foram `StealItemEvent`, `ChangeMoveElementEvent`, `CategoryAddRangeEvent`, `PoisonHealState`, `BoostCriticalEvent` e `MoodyEvent`.
- `data/gen1_intrinsics_data.js` -- adicionados `huge_power`, `pickpocket`, `speed_boost`, `normalize`, `prankster`, `poison_heal`, `pure_power`, `solid_rock`, `moody` e `super_luck` (132 -> 142 intrinsics). `normalize` nao precisou de efeito novo: `elementoSkillParaPt()` ja converte `none` em `NORMAL`.
- `src/combat/abilities.js` -- `pickpocket` rouba o item equipado do atacante em contato; `moody` aplica +2 em um estagio e -1 em outro por turno; `statusRangeBonus()` devolve +2 para `prankster`. `huge_power`, `pure_power`, `solid_rock` e `speed_boost` ja tinham fallback direto e apenas passaram a constar na tabela.
- `src/combat/SkillLogic.js` -- `super_luck` aplica `critBoost` no pacote do golpe. `src/combat/statusEngine.js` -- `poison_heal` cura 1/8 do HP maximo por turno em vez de causar dano de veneno, com cura direta para ignorar `ajustarCura`. `src/entities/aiChoices.js` e `src/entities/pokemonai.js` -- `ranges.statusRange` recebe o bonus de `prankster`.
- `SpriteCollab/portrait/0305/Normal.png` -- portrait do Lairon obtido do SpriteCollab upstream; o `AnimData.xml` ja existia e so a imagem faltava para a especie aparecer em `copper_quarry/Copper Quarry`.
- `data/zone_spawns.json` -- 338 campos `chave` preenchidos de forma cirurgica a partir do dex/nome, sem executar o gerador completo; `geracoesAtivas` passou a `[1, 2, 3]`. `src/data/ZoneLoader.js` -- `GERACOES_ATIVAS = [1, 2, 3]` e cache-bust do `zone_spawns.json` atualizado.
- `jogo.html` -- cache-bust `20261126_gen23` nos oito arquivos alterados. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros nos sete arquivos de codigo/dados alterados. Validador temporario com `[1, 2, 3]`: 28 dungeons, 568 entradas ativas, 289 dex unicos (gen1 230/115, gen2 141/76, gen3 197/98) e zero faltas de `chave`, `anim`, `portrait`, `stats`, `intrinsic` e `golpe`. Teste funcional dos efeitos: 9 verificacoes OK. Suites `test_status_headless.cjs`, `test_skills_headless.cjs`, `test_itens_canonicos_headless.cjs` e `test_regen_headless.cjs` sem regressao. `test_species_headless.cjs` segue com a falha pre-existente do caso `FOGO STAB x2` (o teste espera 16..18 e o motor do HEAD usa `stab = 3/2`); `src/combat/combate.js` nao foi alterado nesta tarefa.

### Alterado (2026-11-26) -- Painel do seletor com texto reduzido

- `src/ui/seletorMapas.js` -- o rotulo `NIVEL PMDO` foi trocado por `NIVEL RECOMENDADO`. As linhas `TEMA:` e `ESPECIES ATIVAS:` foram removidas do balao superior direito, que agora mostra apenas o nome do mapa e teve a altura reduzida de 70 para 34 px. Com o espaco liberado, `NIVEL RECOMENDADO` e `ANDARES` subiram para `y=84/98`, o titulo `POKEMON DO MAPA` para `y=114`, a grade de retratos comecou em `y=124` (passo 33) e o rodape `+ N OUTROS` em `y=224`. A funcao `temaLegivel()` foi removida por ficar sem uso; a previa continua usando os tiles reais do tema.
- `jogo.html` -- cache-bust do seletor atualizado para `20261126_painel_enxuto`. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros. Varredura linha a linha dos pixels do painel confirmou que o balao termina em `y=75` e que nao ha mais nenhum texto de tema/especies: as unicas linhas de tinta sao o nome (50-59), `NIVEL RECOMENDADO` (83-89), `ANDARES` (97-103) e `POKEMON DO MAPA` (113+). Os 8 retratos e o `+ 31 OUTROS` continuam aparecendo, sem erros de console. Suites `test_organizacao_headless.cjs` e `test_minimap_headless.cjs` (48 verificacoes, 0 falhas) sem regressao.

### Alterado (2026-11-26) -- ID do mapa removido do painel do seletor

- `src/ui/seletorMapas.js` -- a linha `ID` foi removida do painel superior direito. Com o espaco liberado, o titulo `POKEMON DO MAPA` subiu para `y=150`, o limite da grade passou de 6 para 8 retratos (3 colunas por 3 linhas, passo vertical 31 px a partir de `y=160`) e o rodape `+ N OUTROS` foi reposicionado para `x=551, y=233`, alinhado a direita da ultima coluna.
- `jogo.html` -- cache-bust do seletor atualizado para `20261126_sem_id_mapa`. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros. No navegador, a faixa onde ficava o ID (`y=146..158`) ficou com zero pixels da cor do texto cinza; `secret_garden` desenhou 8 retratos e o rodape `+ 31 OUTROS` (158 pixels), enquanto `tiny_tunnel` mostrou apenas seus 3 retratos e nenhum excedente, sem erros de console. Suites `test_organizacao_headless.cjs` e `test_minimap_headless.cjs` (48 verificacoes, 0 falhas) sem regressao.

### Adicionado (2026-11-26) -- Portraits do SpriteCollab na lista de pokemons do mapa

- `src/ui/seletorMapas.js` -- a lista `POKEMON DO MAPA` do painel superior direito agora mostra o portrait de cada especie ao lado do nome: uma grade de 3 colunas por 2 linhas com retratos de 30x30 e nome abreviado. A imagem vem de `SpriteCollab/portrait/<dex com 4 digitos>/Normal.png` (40x40 RGBA, mesma fonte usada pelo Kecleon da cidade em `kecleonCidade.js`). `pokemonsDaDungeon()` passou a devolver `{ nome, dex }` e tambem exige `chave`, igual a `_estaAtiva()` do `ZoneLoader`. Carga unica por dex com redesenho so quando a dungeon aberta continua a mesma; se o arquivo faltar, aparece um quadrado de reserva. O painel superior foi compactado (detalhes 70 px, nivel/andares/ID em 120/134/148) para abrir espaco para os retratos.
- `jogo.html` -- cache-bust do seletor atualizado para `20261126_portraits_lista`. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros; os 115 dex das especies ativas tem `Normal.png` conferidos no disco. No navegador, `secret_garden` carregou os retratos 0010/0013/0050/0066/0043/0023 e `tiny_tunnel` acrescentou 0021/0048/0019 com redesenho automatico; amostragem de pixels mostrou 15 cores no retrato (contra 2 do quadrado de reserva), sem erros de console. Suites `test_organizacao_headless.cjs` e `test_minimap_headless.cjs` (48 verificacoes, 0 falhas) sem regressao.

### Alterado (2026-11-26) -- Baloes do seletor com informacao enxuta

- `src/ui/seletorMapas.js` -- os baloes da lista da esquerda agora mostram apenas o nome do mapa e `LV <nivel>`; a faixa de andares (`B<n>F`) foi removida. No painel superior direito, abaixo do ID, foi acrescentada a lista `POKEMON DO MAPA` com as especies ativas da dungeon. A lista vem de `window.zoneLoader.obterZonaPorId(id).equipe` filtrada por `GERACOES_ATIVAS` (a mesma regra de `listarDungeonsSelecionaveis()`), com nomes duplicados removidos porque a mesma especie aparece em varios pisos. Mostra ate 9 nomes em ate 3 linhas e, quando ha mais, um rodape `+ N OUTROS`.
- `jogo.html` -- cache-bust do seletor atualizado para `20261126_lista_pokemon`. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros. No navegador, `secret_garden` (39 especies unicas) desenhou as 3 linhas e o rodape de excedente; `tiny_tunnel` (Spearow, Venonat, Rattata) desenhou apenas os 3 nomes. Contagem de pixels confirmou rotulo e linhas, sem erros de console; paginacao e selecao continuam funcionando.

### Corrigido (2026-11-26) -- Borda do preview alinhada ao painel superior

- `src/ui/seletorMapas.js` -- o painel da previa passou a comecar em `x=314`, o mesmo `x` do painel de detalhes acima (`painel(314, 32, 314, 230)`), com a mesma largura de 314 px. Antes ficava 8 px deslocado para a esquerda (`x=306`). O rotulo com o nome do tema no rodape do balao inferior foi removido; o nome continua no painel superior, na linha `TEMA:`.
- `jogo.html` -- cache-bust do seletor atualizado para `20261126_previa_borda_alinhada`. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros. Amostragem de pixels no navegador confirmou que as bordas esquerda dos dois paineis teem a mesma cor em `x=314` (74,189,74) e que `x=306` e fundo nos dois (13,23,40); zero pixels do antigo rotulo na faixa inferior, sem erros de console.

### Corrigido (2026-11-26) -- Previa do seletor usa os tiles reais do tema

- Consulta canonica: `tools/preview_temas.html:63-163` (POS/POSQ/POSB/POSR, tabela `PAPEL_PAREDE`, `mascaraParede`, `chaveChao`, ReNoise murmur3 x64 128 e `desenhaMock`), `src/world/dungeon.js:234-297` (`_extrairTilesDeImagem`) e `:313-337` (`temaDoAndar`), `src/data/ZoneLoader.js:77-86,168-189` (`temaDoAndarDaZona`/`temaBaseDaZona`) e `assets/tiles/temas/temas.js` (`window.TEMAS_MANIFEST`, versao `20261110_mascaras_raras_variantes`).
- `src/ui/seletorMapas.js` -- a previa abstrata por hash foi substituida pela renderizacao com os tiles reais do mini-sheet `assets/tiles/temas/<temaId>.png`. Porta exata da logica de autotiling de `tools/preview_temas.html`: mascara de 26 papéis da camada de parede, bocas de corredor no chao, variantes V1/V2 escolhidas pelo ReNoise com seed fixa `20261110n` e recorte 24x24 do sheet (origem 9,163; pitch 25; saltos 75/300). O mock 12x5 e um recorte do MOCK canonico (sala com quinas e corredor vertical). O tema vem de `d.temaId` (B1F) fornecido pelo proprio `ZoneLoader`; o nome exibido passou a ser o nome do manifesto. Carga assincronamente com cache por id e redesenho so quando o tema selecionado continua o mesmo; se o PNG falhar, aparece `PREVIA INDISPONIVEL`.
- `jogo.html` -- cache-bust do seletor atualizado para `20261126_previa_tema_fix`. As duas linhas pendentes do usuario continuaram fora do commit.
- Validacao: `node --check` sem erros; os 155 temas do manifesto e seus PNGs conferidos, incluindo os 28 destinos da jornada. No navegador, `secret_garden` carregou `western_cave_1.png` e `tiny_tunnel` carregou `tiny_meadow.png` com redesenho automatico; amostragem de pixels na area da previa passou de 4 cores fixas para 15-16 cores texturizadas, sem erros de console. Suites `test_organizacao_headless.cjs` e `test_minimap_headless.cjs` (48 verificacoes, 0 falhas) sem regressao.

### Alterado (2026-11-26) -- Seletor de mapas em lista com preview

- `src/ui/seletorMapas.js` (novo) -- implementacao jogavel do prototipo 2: lista paginada de 8 dungeons a esquerda, painel com nome/tema/especies/nivel/andares/ID e previa do tema a direita (inicialmente abstrata, depois substituida pelos tiles reais na secao Corrigido abaixo). Botoes ANTERIOR/PROXIMA/ENTRAR/JORNADA/VOLTAR desenhados no canvas com a moldura verde canonica de `MenuBorder.png` (variante 0,0, 9-patch de 8 px sobre `MenuBG.png`).
- `jogo.html` -- `#dungeon-lista` passa a abrigar o canvas `dungeon-canvas`; titulo e botoes externos da tela de selecao ficam ocultos porque o canvas ja contem titulo e acoes. `mostrarSelecaoDungeon()` deixou de criar botoes `.btn-dungeon` e chama `window.seletorMapas.abrir(lista, origem)`. Cache-bust `20261126_seletor_lista_preview` em `organizacaoEquipe.js` e `20261126_seletor_clique_round` no novo modulo. As duas linhas pendentes do usuario no HTML foram preservadas.
- `src/ui/organizacaoEquipe.js` -- `alternarVisibilidade()` mantem `#dungeon-acoes` oculto e alterna o titulo da tela somente quando o painel de organizacao abre, evitando acoes duplicadas sobre o canvas.
- Validacao: `node --check` nos dois JS e suites `test_organizacao_headless.cjs` e `test_minimap_headless.cjs` (48 verificacoes, 0 falhas) sem regressao. Smoke no navegador com 28 dungeons, selecao por clique (inclusive na borda da linha), paginacao 0/1/0, ENTRAR abrindo o painel, retorno do painel e botoes JORNADA/VOLTAR do canvas, com 0 erros de console.

### Adicionado (2026-11-26) -- Prototipos visuais do lobby e da selecao de mapas

- `docs/prototipos-ui-comum.js` (novo) -- base compartilhada dos prototipos, nao carregada pelo jogo: dados reais das 28 dungeons da jornada (`src/data/ZoneLoader.js` / `data/zone_spawns.json`), sprites de `assets/object/` e retrato do Kecleon, e moldura verde canonica desenhada por 9-patch de 8 px de `assets/ui/pmdo/MenuBorder.png`, variante verde (0,0) com `BorderStyle=0` e `BorderFlash=0`, sobre `MenuBG.png` com opacidade 0.78. Baloes, botoes e painel reaproveitam a mesma moldura.
- `docs/prototipo-lobby-1-baloes-estacao.html`, `docs/prototipo-lobby-2-painel-lateral.html` e `docs/prototipo-lobby-3-hub-destinos.html` (novos) -- tres propostas clicaveis para o lobby: baloes nas estacoes da sala, menu lateral de acoes e hub com ligacoes a partir do lider. A sala mantem os sprites e as posicoes de `src/ui/lobby.js`.
- `docs/prototipo-mapas-1-grade-cards.html`, `docs/prototipo-mapas-2-lista-preview.html` e `docs/prototipo-mapas-3-constelacao.html` (novos) -- tres propostas para escolher mapas: grade paginada de cards, lista com preview do tema e constelacao agrupada por nivel. As tres usam os 28 destinos reais com nome, nivel, andares, tema e especies ativas.
- Validacao: lista embutida comparada com `data/zone_spawns.json` (28 dungeons, zero divergencias); os seis HTMLs foram abertos no navegador com o helper, 12 imagens carregadas e canvas renderizado, e cliques sem erro de script. O unico erro do console foi `favicon.ico` 404 do servidor estatico temporario usado na validacao, sem relacao com os prototipos.

### Adicionado (2026-11-26) -- Loja do Kecleon da cidade e protecao canonica do lojista

- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/Script/origin/ground/base_camp_2/init.lua:651-825` (`Shop_Action`: Comprar/Vender/Info/Sair), `common.lua:1327-1370` (`SV.base_shop`), `common_shop.lua:6-91` (categorias e precos), `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/InvItem.cs:136-146` (`GetSellValue = Price * Amount`), `DSceneAction.cs:676-711` (`GetMatchup`) e `event_misc.lua:28-45` (`SetShopkeeperHostile`). O lojista da cidade e um `GroundChar`, sem `Faction`/`Alignment` de batalha; na dungeon ele pertence a `Faction.Friend` ate o roubo.
- `src/world/kecleonCidade.js` (novo) -- modulo independente com `window.KecleonCidade`/`window.kecleonCidade`: estoque sorteado das categorias canonicas, `comprar()` debita o preco do catalogo e entrega os itens, `vender()` credita `Price * Amount` e remove a pilha. Nao reaproveita `shopSystem.js`, que e a loja de dungeon (carrinho, tapete e divida). `criarNpc()` devolve um NPC marcado com `_lojistaCidade` que NAO e colocado em nenhum mapa, lobby ou lista de criaturas.
- `src/entities/pokemonai.js` -- `ehAlvoHostilParaIA()` centraliza o equivalente do `GetMatchup`: lojista pacifico e NPC da cidade sao Friend e nunca alvo; apos `shopSystem.thief` o lojista volta a ser Foe. `obterAlvosAceitaveis()` passou a usar o predicado.
- `src/turns/turnos.js` -- o fallback de `ATTACK` do turno dos aliados tambem filtra o alvo com o predicado. Era por esse caminho que o aliado atacava o Kecleon ao chegar perto, mesmo depois de a IA ter descartado o lojista como alvo.
- `jogo.html` -- script `kecleonCidade.js` carregado com cache-bust `20261126_loja_cidade`. As duas linhas pendentes do usuario no HTML foram preservadas.
- Validacao: `node --check` nos tres arquivos JS e testes headless temporarios confirmaram compra (ouro debitado, item na bolsa, estoque decrementado), venda (credito de `Price * Amount` e item removido), estado/UI da loja e o ataque do aliado (nenhum ataque ao lojista pacifico; ataque liberado apos `thief`).

### Corrigido (2026-11-26) -- Exploracao persistente do minimapa e botao TIME da organizacao

- `src/ui/minimap.js` -- `atualizar()` agora chama `reiniciar()` antes de atribuir `refPlayerVisto`. Como `reiniciar()` zera o detector, a ordem antiga criava um loop que apagava `tilesRevelados`/`tilesHinted` a cada quadro; os tiles ja visitados permanecem marcados enquanto a mesma partida continua. Trocar a instancia de `window.player` continua reiniciando a partida.
- `src/ui/organizacaoEquipe.js` -- `paraTime()` nao aplica mais o limite total de 10 aliados. Mover um membro da base para o time e uma transferencia entre listas e nao cria aliado; a checagem antiga bloqueava o botao TIME justamente depois de mandar alguem para a base quando o total ja era 10. O unico bloqueio restante e o do canonico `AssemblyMenu.CanChooseAssembly`: time com 4 membros. Nenhuma troca automatica foi adicionada, pois ela nao existe no PMDO. Titulo da GUILD mostra reservas/capacidade reais e `confirmar()` continua gravando a organizacao mesmo sem checkpoint anterior.
- `jogo.html` -- botao `RECRUTAR` e o seletor `prompt-especie` foram removidos a pedido; nao ha criacao de pokemon na tela de organizacao. Cache-bust mantido em `20261126_minimap_persistencia` para `minimap.js` e atualizado para `20261126_time_sem_limite_total` em `organizacaoEquipe.js`.
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Menu/Team/AssemblyMenu.cs:129-190` (`ChooseTeam`/`ChooseAssembly` movem entre Players e Assembly) e `:153-165` (`CanChooseAssembly` so verifica o tamanho do time ativo).
- Validacao: `tools/test_minimap_headless.cjs` (48 verificacoes), `tools/test_organizacao_headless.cjs` (inclusive a sequencia BASE -> TIME com 10 aliados), `test_itens_canonicos_headless.cjs` (169), `test_itens_headless.cjs` e `test_save_headless.cjs` passaram sem falhas. Smoke test no navegador com 0 erros de console: com 10 aliados, mandar A para a base e clicar TIME em Base1 colocou Base1 no time e A na base, com o checkpoint salvo; `RECRUTAR` e `prompt-especie` nao existem mais no DOM.

### Adicionado (2026-11-26) -- Minimapa com os tiles canonicos do Map.png

- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DungeonScene.cs:1095-1286`, `Content/GraphicsManager.cs:497`, `Content/TileSheet.cs:130-136`, `Settings.cs:46-51,104,218-221,234`, `Dungeon/Maps/Map.cs:46-51,515-534`, `TileMetaBattleEvent.cs:457-521` e `third_party/PMDOSetup/PMDO/Data/Tile/*.json`. Nenhuma cor, icone ou regra de visibilidade foi inventado.
- `assets/ui/Map.png` -- copia da folha canonica 20x8 (10 tiles de 4x4) usada pelo `GraphicsManager.MapSheet`.
- `src/ui/minimap.js` -- reescrito com tile 4x4, `DiscoveryState` None/Hinted/Traversed, bordas de parede por `TerrainBlocked`, EffectTiles pelo `MinimapIcon`/`MinimapColor` do JSON, itens ciano `(3,0)`, inimigos pela skin (normal vermelho, shiny magenta), aliados de mapa verde, convidados laranja e lider branco com o frame `(3,1)` alternado a cada 10 quadros. Removidos o fundo proprio, o preenchimento cinza do chao, o X das armadilhas e o raio fixo de 8 SQMs. Paletas White/DarkGray, Black e Blue com `mapVis` configuravel.
- `src/world/itensChao.js` e `src/combat/battleEventHandlers.js` -- `MapOutEvent`/`MapOutRadiusEvent` marcam Hinted (so geografia); `RevealFloorEvent`/Scanner continuam marcando Traversed. Corrigido o acesso ao minimapa (`window.minimap`, antes `window.miniMap`, que nao existia em runtime).
- `jogo.html` -- cache-bust `20261126_minimap_map_png` em `minimap.js`, `itensChao.js` e `battleEventHandlers.js`.
- `docs/preview-minimap.html` -- previa atualizada para o desenho canonico: 168x128 px, 4 px por SQM, tiles do `Map.png`, neblina Hinted/Traversed e sem X de armadilha.
- Validacao: `tools/test_minimap_headless.cjs` (novo) passou com 42 verificacoes cobrindo dimensoes, descobrimento, cores, EffectTiles, personagens e eventos de revelacao; `tools/test_itens_canonicos_headless.cjs` permaneceu em 169 verificacoes e 0 falhas. Demais suites headless passaram, exceto `test_menu_pausa_headless.cjs`, que ja falhava no HEAD por taticas e `ctx.strokeRect`.

### Adicionado (2026-11-26) -- Itens usaveis canonicos e icones de espada

- Consulta canonica: `third_party/PMDODump/DataGenerator/Data/ItemInfo.cs`, `third_party/PMDOSetup/PMDO/Data/Item/seed_*.json`, `wand_*.json`, `orb_*.json` e `third_party/PMDOSetup/PMDO/Data/Status/` (emoticons `Sword_*`, `InverseEvent`, `CleanseTeamEvent`, `CounterCategoryEvent`). Nenhuma formula ou contador foi inventado: IDs, eventos e `Released` foram lidos dos JSONs antes da transposicao.
- `src/world/itensChao.js` -- `EFEITOS_SEMENTES` reescrito com os valores canonicos: barriga +3 (Hunger Seed -35), Doom -5, Joy +1, Golden +3, Sleep/Ice counter 20 e Vile -6 em def/spDef. Subida de nivel usa `Player.subirNivel()` / `Personagem.subirNivelAliado()` (os metodos `ganharExperiencia`/`obterExpParaProximoNivel` nao existem no motor); `seed_spreader`, `seed_training`, `seed_vanish` e `wand_totter` viram placeholders `Released=false`.
- `src/world/itensChao.js` -- todas as 38 orbs e 13 wands tem efeito e metadados de alvo/alcance, com os eventos canonicos (`DisableBattleEvent`, `TypeWeatherEvent`, `RemoveTerrainStateEvent`, `DevolveEvent`, `ItemizerEvent`, `MugItemEvent`, `ChangeToAbilityEvent`, `LureEvent`, `SwitcherEvent`, `ReverseStateStatusBattleEvent`, `AdNihiloEvent`, `RemoveStateStatusBattleEvent`, `TransformEvent`, `RestoreHPEvent`). `orb_cleanse` usa `CleanseTeamEvent` (desgruda itens, nao limpa status) e `wand_path` usa `ProjectileAction` com 8 tiles e `StopAtWall=false`.
- `src/world/itensChao.js` -- `usarOrb`/`usarWand` separados de `Lancar` no menu; arremessar orb ou wand causa dano fisico 30, nao ativa o efeito de uso e derruba o item no tile atingido (`LandItemEvent`). Stats invalidos normalizados para `spd`/`eva`/`acc`.
- `src/combat/statusEngine.js` -- 12 statuses canonicos adicionados (`pierce`, `sure_shot`, `counter`, `mirror_coat`, `metal_burst`, `area_counter`, `magic_coat`, `type_converted`, `invisible`, `endure`, `super_mobile`, `blinker`); `mini_counter` corrigido para volatil, icon `Sword_Shield_Blue` e counter 50. Contadores decrementam no fim da rodada e `aoReceberDano` reflete o dano com guarda contra recursao.
- `src/entities/entidades.js` e `src/entities/player.js` -- `receberDano` respeita `endure` e mantem o portador com 1 PS; `src/combat/SkillLogic.js` -- `sure_shot` fixa precisao efetiva em 101; `src/world/mapStatus.js` e `src/combat/combate.js` -- `inverse` e `scanner` implementados, com inversao NVE/S_E/S_E conforme `InverseEvent`.
- `src/ui/statusIcons.js` -- registros dos emoticons `Sword_*` conferidos com os JSONs; `invisible` e `super_mobile` permanecem sem icone porque o canonico usa `Emoticon` vazio.
- `jogo.html` -- cache-busts atualizados para `20261126_itens_canonicos` em `statusIcons.js`, `statusEngine.js`, `SkillLogic.js`, `mapStatus.js`, `itensChao.js`, `combate.js`, `entidades.js` e `player.js`.
- Validacao: `node --check` passou nos arquivos editados e `tools/test_itens_canonicos_headless.cjs` (novo) passou com 169 verificacoes cobrindo seeds, wands, orbs, statuses, arremesso como dano fisico 30 e `inverse`. Suides existentes sem regressao; `test_menu_pausa_headless.cjs`, `test_species_headless.cjs` e `test_temas.js` ja falhavam no HEAD por motivos alheios a esta alteracao.

### Adicionado (2026-11-26) -- Aliados coletam dinheiro ao pisar no tile

- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneMap.cs:227-257` (`ArriveOnTile`) permite que qualquer membro da `ExplorerTeam` colete um item `IsMoney`, sem exigir espaco na bolsa nem abrir prompt; a restricao de espaco so vale para itens comuns.
- `src/world/itensChao.js` -- novos `possuiDinheiroNo(x, y)` e `coletarDinheiroNo(x, y)`: soma `amount` a `window.ouro`, atualiza `#txt-ouro`, registra o log e remove o item do chao.
- `src/entities/entidades.js` -- no aterrissagem (`_atualizarMovimento`), aliados ativos em `window.listaAliados` coletam dinheiro antes do ramo que equipa itens de NPC; itens comuns continuam com o comportamento anterior.
- `jogo.html` -- cache-busts de `itensChao.js` e `entidades.js` atualizados para `20261126_aliado_coleta_dinheiro`.
- Validacao: teste headless confirmou aliado coletando 25 Poke (10 -> 35), lider continuando a coletar (35 -> 40) e item comum permanecendo no chao.

## [Nao Lancado] - 2026-11-25

### Corrigido (2026-11-25) -- Entrada no corredor sem rota alternativa

- Consulta canonica: `AIPlan.cs:485-518` (`GetPaths`) so chama `BlockedByChar` quando `respectPeers` e true, e `FollowLeaderPlan.cs:57` sempre passa `false`. Companheiros nunca entram no grafo do A*, mesmo com a fila ainda se formando; o bloqueio so ocorre no `tryDir` (`FollowLeaderPlan.cs:109-147`), conforme `preThink`.
- `src/entities/pokemonai.js` -- novo `_tileCaminhavelSemAtores` no A* do `FollowLeaderPlan`, substituindo `ai.podePisarTileIA` (que chama `dungeon.verificarChaoCaminhavel` e transforma qualquer ator em obstaculo). Parede, armadilha revelada e restricao de mobilidade continuam bloqueando.
- `jogo.html` -- cache-bust do `pokemonai.js` atualizado para `20261125_follow_nopath_peers`.
- Validacao: teste headless reproduziu a entrada no corredor com via paralela em y=6; antes `aliado2 -> (9,6)`, depois `aliado1 -> (10,5)`, `aliado2 -> (9,5)`, `aliado3 -> (8,5)`. Fila invertida e posicoes finais `11,5 | 10,5 | 9,5 | 8,5` continuaram passando.

### Corrigido (2026-11-25) -- Fila de seguidores no corredor (OrganizeAIMovement)

- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneZone.cs:944-945` chama `OrganizeAIMovement` antes de cada turno de IA; `DSceneZone.cs:1014-1049` obtem a intencao com `preThink: true` e, quando o `Move` mira um tile ocupado por ator ainda elegivel na fila, puxa esse bloqueador para a frente da fila, recursivamente. O `ProcessAI` da linha 149 so executa com `preThink: false` depois, com o tile ja desocupado.
- `src/turns/turnos.js` -- novo `_organizarMovimentoIA(depth)` espelha `OrganizeAIMovement`: reordena `turnToChar` e usa o ator reorganizado tanto no batch rapido quanto no fluxo normal. Respeita `IsEligibleToMove` (tier/faccao/turno) e mantem motor local em cache para o caso de o turno disparar antes de `window.aiInimigo` existir. Sem isso, o aliado de tras decidia com `preThink: true` e reavaliava com `preThink: false` enquanto a frente ainda ocupava o tile, caindo nos desvios de 45 graus e procurando rota alternativa no corredor.
- `src/entities/pokemonai.js` -- `processarIAAliado` volta a decidir uma unica vez na fase de acao (`preThink: false`); removida a reavaliacao artificial que fazia o aliado desistir da fila.
- `jogo.html` -- cache-busts de `pokemonai.js` e `turnos.js` atualizados para `20261125_follow_organize_queue`.
- Validacao: `node --check` e simulacao headless com fila invertida (`aliado3 | aliado2 | aliado1`) mostrando a reordenacao para `aliado1 | aliado2 | aliado3` e as posicoes finais `11,5 | 10,5 | 9,5 | 8,5`, sem desvio lateral. As demais suites headless passaram; `test_menu_pausa_headless.cjs` segue falhando por stub de canvas sem `strokeRect` (preexistente).

### Corrigido (2026-11-25) -- Seguidores em fila como o PMDO

- Consulta canonica: `third_party/PMDC/PMDC/Dungeon/AI/FollowLeaderPlan.cs:27-107` percorre `MemberTeam.IterateByRank()`, coleta companheiros visiveis e tenta o primeiro alvo alcancavel; `tryDir` (linhas 109-147) retorna `Wait` quando o destino e o tile do alvo escolhido e ignora pares no `preThink`. `AIPlan.cs:192-225` aplica `yieldToTeam` so na fase de acao.
- `src/entities/pokemonai.js` -- `FollowLeaderPlan` reescrito: alvos por ordem de rank (lider, aliado 1, 2, 3), filtro da janela de 7x5 tiles do `GetGlobalSightDims`, A* com `freeGoal` e `respectPeers: false`, e desvios diagonais/de 45 graus antes de passar ao proximo companheiro. Removidos os atalhos `dist <= 1`, `distanciaIdeal` e o `WAIT` imediato do commit `348c88b1`, que parava a fila ao encontrar aliado no proximo passo.
- `src/entities/pokemonai.js` -- `processarIAAliado` decide em duas fases: `preThink` (companheiros nao bloqueiam e somente ranks superiores entram na lista) e reavaliacao na fase de acao se o tile ainda estiver livre, reproduzindo o movimento simultaneo do RogueEssence.
- `jogo.html` -- cache-bust do `pokemonai.js` atualizado para `20261125_follow_rank_prethink`.
- Validacao: `node --check`, simulacao headless da fila (lider e tres aliados alinhados apos o avanco do lider) e as suites `test_organizacao_headless.cjs`, `test_itens_headless.cjs`, `test_skills_headless.cjs` e `test_status_headless.cjs` passaram. O teste `test_menu_pausa_headless.cjs` ja falhava no HEAD por stub de canvas sem `strokeRect` (pendencia preexistente, fora desta alteracao).

### Corrigido (2026-11-25) -- Janela de recrutamento com a equipe cheia

- **`src/world/itensChao.js`** -- com a equipe cheia, a janela para trocar ou mandar o recruta para a base so aparece depois do brilho de sucesso (`Emote_Glowing` com 60 frames de delay). O callback fica registrado antes e a pendencia do turno termina 250 ms depois da abertura, para nenhum turno avancar durante a animacao.
- **`src/ui/organizacaoEquipe.js`** -- `promptRecrutamentoEquipe` aceita `opcoes.atrasoMs`: monta a lista e o callback na hora, mas só mostra o overlay apos o atraso; timers pendentes sao cancelados ao resolver ou ao abrir outro prompt.

### Adicionado (2026-11-25) -- Animacao de subida do caster no charge do Fly e Bounce

- **`src/entities/entidades.js`** -- `iniciarSubidaCharge(pico, ticks)` e `_atualizarSubidaCharge()` implementam a elevacao gradual do sprite (`alturaVoo`) do caster ao longo do turno de charge de skills aereas (Fly, Bounce). O status `flying`/`bouncing` so e aplicado apos o sprite atingir o pico de altitude (900 px), reproduzindo o `DrawEffect=4` canonico.
- **`src/entities/entidades.js`** -- `atualizarEAnimar` ampliado: status `bouncing` tratado igual ao `flying` no bloco de subida gradual.
- **`src/combat/SkillLogic.js`** -- Turno 2 (release) de Fly e Bounce: apos remover o status de charge, chama `iniciarDescentePraAtaque(900, 24, 'Attack')` para ambos os status aereos, reproduzindo a queda visual canonica antes de acertar o golpe.
- **`src/combat/statusEngine.js`** -- `bouncing.oculto` corrigido de `false` para `true` (canonico PMDO: `DrawEffect=4` em `bouncing.json`, igual ao `flying`).

### Adicionado (2026-11-25) -- Organizacao de equipe antes da dungeon e base de aliados

- **`jogo.html`** -- ao escolher uma dungeon ou JORNADA, abre o painel de organizacao com o time ativo e a base. O painel e o balao de recrutamento usam a variante de `MenuBorder.png` escolhida no menu (`bordaEstilo`/`bordaFlash` de `menuBolsa`).
- **`src/ui/organizacaoEquipe.js`** -- novo modulo com reordenacao, troca de lider, movimentacao entre time e base e limite de 10 aliados; time ativo com ate 4 membros (lider + 3, `ExplorerTeam.MAX_TEAM_SLOTS`).
- **`src/ui/organizacaoEquipe.js`** -- cards com retrato dos Pokemon (`PortraitRend` + `AnimDataLoader`), clique no retrato para promover ou puxar da guild, slots vazios ate completar o time e a guild, e titulo `GUILD` com os 10 aliados.
- **`src/ui/PortraitRend.js`** -- `desenharRetrato(canvas, entidade)` exposto para desenhar em canvas ja existente; aceita id ou elemento.
- **`jogo.html`** e **`src/ui/organizacaoEquipe.js`** -- time ativo em quatro retratos de mesmo tamanho alinhados em linha reta; painel e balao usam o 9-patch canonico do PMDO (`MenuBase.DrawMenuPiece`), reaproveitando `desenhar9Patch` da bolsa e das habilidades.
- **`src/ui/lobby.js`** e **`jogo.html`** -- a casa da equipe mostra o elenco completo: lider, aliados do time e integrantes da guild/base (`baseAliados`/`save.data.baseAliados`), com posicoes proprias para ate 11 sprites e etiquetas dos membros da base em cor distinta.
- **`jogo.html`** -- fora da dungeon o checkpoint passa a ser a fonte de verdade do lobby: `save.data.aliados` e `save.data.baseAliados` sao lidos mesmo quando a memoria da JORNADA traz apenas o time ativo; corrige o caso de 9 Pokemon do save aparecerem como 5.
- **`jogo.html`** -- entrar na dungeon pela JORNADA (sem checkpoint) agora restaura `baseAliados` do checkpoint atual, preservando a guild quando `salvar()` grava o resultado da expedicao.
- **`src/ui/lobby.js`** -- nomes repetidos (por exemplo tres Spearow) deixam de ser removidos como duplicados; a casa agora mostra todas as criaturas do checkpoint.
- **`src/ui/menuBolsa.js`** -- ao ciclar a borda, o painel e o balao de recrutamento atualizam para a mesma variante de `MenuBorder.png` (inclusive a verde classica do menu).
- **`src/core/saveSystem.js`** -- campo `baseAliados` no checkpoint, migracao de saves antigos e metodo `salvarOrganizacao()` que troca a composicao sem apagar o progresso; `_coletar()` grava a base.
- **`src/world/itensChao.js`** -- captura com time cheio abre prompt para trocar com um aliado ou mandar o recruta para a base; o substituido vai para a base e nao e excluido.
- **`src/input/controles.js`** e **`src/turns/turnos.js`** -- teclado e turnos bloqueados enquanto o prompt de recrutamento esta aberto.
- **`src/debug/dev.js`** -- cheat de aliado respeita os limites de time e base e envia o excesso para a base.
- **`tools/test_organizacao_headless.cjs`** e **`tools/test_itens_headless.cjs`** -- testes das regras de organizacao, persistencia e troca na captura com time cheio.

# Changelog

Todas as mudanças notáveis neste projeto serão documentadas neste arquivo.

O formato é baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.0.0/),
e este projeto adere ao [Versionamento Semântico](https://semver.org/lang/pt-BR/).

> **Regra de implementação:** TODAS as entradas do Changelog — novas e existentes — devem trazer a data **ao lado do cabeçalho** da seção ou do bloco, nunca abaixo dele. Entradas cuja data não foi registrada ficam no **topo** da seção `[Não Lançado]`, em blocos com o marcador `(sem data)`. Formato canônico (igual ao `## [0.1.0] - 2026-11-04`):
> - `## [Não Lançado] - 2026-11-12`
> - `## [0.2.0] - 2026-11-20`
> - `### Adicionado (2026-11-12)`
> - `### Corrigido (2026-11-12)`
> - `### Removido (2026-11-12)`
> - `### Estado Inicial do Projeto (2026-11-04)`
> - `### Adicionado (sem data)` ← entradas sem data conhecida, no topo da seção

---

## [Não Lançado] - 2026-11-16

### Corrigido (2026-11-25) - PP recarregado no inicio de novo mapa e skill sem PP nao gasta turno
- `jogo.html`: `iniciarPartidaComDungeon` chama `restaurarCargas()` do lider e dos aliados somente na entrada de um novo mapa (`!checkpoint` ou `checkpoint.motivo === 'novo_mapa'`). Retomar checkpoint e descer andar continuam preservando o PP gasto, como no cânone PMDO (`FullStateRestore` ao encerrar a expedicao anterior e `maintainMaximums` bloqueado por `MidAdventure`).
- `src/input/controles.js`: a recusa por `sem_pp` retorna antes de `registrarAcaoJogador`, entao o turno nao e consumido e o jogador pode escolher outra acao. Bloqueios por Taunt, Encore, Disable e status continuam gastando turno. O fallback sem `skillSchema` recebe a mesma regra.
- `tools/test_skills_headless.cjs`: testes de `restaurarCargas()` e do gate de skill sem PP no controle manual.

### Corrigido (2026-11-25) - Voltar dos mapas retorna ao lobby
- `jogo.html`: a tela de selecao de dungeons agora registra a origem da abertura. Quando aberta por `ABRIR MAPAS` no lobby, o botao `VOLTAR` chama `mostrarLobby()` e reativa a cena da casa. Quando aberta no fluxo inicial de escolha do lider, o botao continua voltando para a selecao do lider.
- `jogo.html`: `mostrarSelecaoDungeon(origem)` recebe explicitamente `lider` no fallback inicial e `lobby` no botao do lobby; `voltarSelecaoLider` mantem compatibilidade com o nome antigo e apenas decide o destino pela origem registrada.

### Corrigido (2026-11-25) - Captura com Purple Apricorn
- Consulta canonica: `third_party/PMDC/PMDC/Dungeon/GameEffects/BattleEvent/RecruitmentBattleEvent.cs:194-218` calcula `(JoinRate + RecruitBoost) * (2*HPmax - HP) / HPmax` e usa `Rand.Next(100) < totalRate`; `RecruitmentBattleEvent.cs:83-91` da `+40` quando o tipo bate; `third_party/PMDOSetup/PMDO/Data/Item/apricorn_purple.json:120-149` mira Poison/Psychic; `third_party/PMDOSetup/PMDO/Data/Monster/nidoran_m.json:39,321` tem `JoinRate 70` e tipo Poison. Assim, Nidoran macho com HP cheio tem taxa 110 e captura garantida.
- `jogo.html` e `src/world/respawn.js`: spawn e reposicao passam a usar o campo logico `especie` de `zone_spawns.json` (`nidoran_m`/`nidoran_f`) em vez do alias de sprite (`nidoran_halo`/`nidoran`). Isso tambem corrige `polywag`, `dudodo`, `magnetron` e `mrmime`.
- `src/entities/entidades.js` e `src/world/itensChao.js`: normalizacao de nomes passa a preservar underscores das chaves canonicas (`nidoran_m`, `mr_mime`) e a resolver aliases antigos (`nidoran_halo`, `nidoran`, `polywag`, `dudodo`, `magnetron`, `mrmime`). Os rotulos PT de `tiposElementais` sao convertidos para os IDs EN canonicos antes de comparar com o Apricorn. Com isso, o bonus de Poison/Psychic e aplicado; sem a correcao, a taxa ficava `10 - 50 = -40` e a recusa era deterministica.
- `tools/test_itens_headless.cjs`: novo teste cobre `Nidoran_m` e `Nidoran_halo` + `apricorn_purple`, verificando joinRate 70, bonus +40, tipo VENENOSO no spawn e transicao para `listaAliados`. Validacao: `node --check` e teste headless passaram. Cache-bust atualizado para `20261125_captura_apricorn`.

### Corrigido (2026-11-25) - Derrotar inimigo nao restaura PP
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/DSceneAction.cs:141-148` deduz 1 carga antes da execucao da skill; `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/Character.cs:890-922` e `Character.cs:710-731` preservam as cargas na morte (`RestoreForm(false)` com "old use count"); `third_party/PMDOSetup/PMDO/Data/Universal.json:725-773` nao inclui evento de PP. `RestorePPEvent` aparece apenas em itens como Leppa Berry, Elixir e Max Elixir, e `DeepBreathEvent` em itens exclusivos.
- `src/entities/player.js` e `src/entities/entidades.js`: `ganharExp()` nao chama mais `restaurarCargas()`. O level up continua dando cargas cheias apenas as skills recem-aprendidas, como no canonico.
- `tools/test_skills_headless.cjs`: teste atualizado para exigir que `ganharExp(1500)` preserve o PP consumido. Validacao: `node --check` e teste headless passaram. Cache-bust atualizado para `20261125_pp_ko_fix`.

### Ajustado (2026-11-25) - Apenas um baú na tela do lobby
- `src/ui/lobby.js`: removido o baú da direita (512,312); resta apenas o baú normal em (72,144), que continua clicável e abre o armazenamento de itens.
- `jogo.html`: cache-bust atualizado para `20261125_bau_unico`. Validacao: `node --check` e teste headless confirmando um unico retangulo clicavel passaram.

### Ajustado (2026-11-25) - Bau do lobby sem distinção de lider
- `src/ui/lobby.js`: o baú da direita deixou de ser identificado como `BAU DO LIDER`; os baús passaram a ter a mesma etiqueta `BAU` e abrir o mesmo armazenamento normal de itens.
- `src/ui/menuBau.js`: titulo simplificado para `BAU` e subtitulo para `GUARDE E RETIRE ITENS`, sem referencia a lider.
- `jogo.html`: cache-bust unificado para `20261125_bau_comum` (posteriormente atualizado para `20261125_bau_unico`). Validacao: `node --check` e testes headless de clique e deposito passaram.

### Adicionado (2026-11-25) - Bau clicavel no lobby para guardar itens
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Team.cs:396-407` define `ExplorerTeam.Storage` e `BoxStorage`; `Team.cs:508-582` implementa `TakeItems`/`StoreItems`, sem limite proprio para o storage; `Lua/ScriptGameInventory.cs:232-326` expoe contagem, deposito, retirada e `DepositAll`; `Data/Script/origin/common.lua:1008-1050` liga o objeto `Storage` do base camp ao menu da equipe.
- `src/ui/lobby.js`: os baús do lobby passaram a ter hit-test via `pointerdown`, realce no cursor e etiqueta `BAU`. O clique abre o menu de armazenamento. O modal passa a ser desenhado pelo proprio loop da casa e a caminhada dos atores pausa enquanto ele esta aberto.
- `src/ui/menuBau.js`: modulo novo com janelas em 9-patch do PMDO, duas colunas (bolsa e baú), paginacao, selecao por clique, guardar 1, guardar tudo, retirar 1 e fechar com ESC. O storage e ilimitado como no canonico; a retirada reusa `itensChaoManager.adicionarAoInventario` para respeitar os 20 slots da bolsa.
- `src/core/saveSystem.js`: `global.armazenamento` agora faz parte do checkpoint, com migracao para saves antigos. `jogo.html`: carrega o storage no boot e ao retomar, preserva alteracoes feitas no lobby antes de continuar o save e limpa o baú em nova partida. Cache-busts atualizados para `20261125_bau_lobby`, `20261125_bau_clicavel` e `20261125_bau_storage`.
- Validacao: `node --check` dos arquivos alterados passou; instrumentacao headless confirmou clique no retangulo 72,144, desenho dos botoes, deposito, retirada e persistencia no checkpoint. Teste visual no navegador pendente.

### Adicionado (2026-11-25) - Icones de tipagem no menu de habilidades
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Data/BattleData.cs:72-77` define o campo `Element` e `SkillData.cs:99` o mantem em `Data`; `SkillData.cs:125-134` monta `GetIconName()` com o simbolo do elemento antes do nome, e `Menu/Skills/SkillSummary.cs:46-56` mostra esse valor no menu de skills. Os PNGs por elemento sao o mecanismo do editor (`RogueEssence.Editor.Avalonia/DevDataManager.cs:66-75` e `:267-277`, com fallback `none`), correspondendo aos 19 arquivos `assets/ui/type_icons/Type_*.png` ja presentes no projeto.
- `src/ui/menuHabilidades.js`: `ficha.element` (chave canonica `fire`, `electric`, `none` etc.) agora escolhe `Type_<Elemento>.png`. Os icones 54x54 sao desenhados em 14 px a frente do nome em EQUIPADAS, APRENDIDAS e na linha de descricao; o antigo chip colorido com texto foi removido das linhas. Ha mapeamento para rotulos PT e fallback para `Type_None.png`, além de um quadrado colorido enquanto a imagem nao carrega.
- `tools/test_skills_headless.cjs`: testes do mapeamento de chaves, dos caminhos dos PNGs e do desenho real, incluindo Ember gerando `Type_Fire.png`.
- `jogo.html`: cache-bust do menu de habilidades atualizado para `20261125_icones_tipagem`.
- Validacao: `node --check` e `node tools/test_skills_headless.cjs` passaram; a instrumentacao headless capturou quatro chamadas de icone com `assets/ui/type_icons/Type_*.png`.

### Ajustado (2026-11-25) - Balao de taticas expandido
- `src/ui/menuPausa.js`: ao abrir TATICAS, o balao de nome da dungeon, andar e dinheiro nao e desenhado e a lista passa a ocupar `larguraCanvas - 24` (616 px em uma tela de 640 px), evitando que `NOME : TATICA` dos aliados fique cortado. O balao INFO inferior continua visivel.
- `tools/test_menu_pausa_headless.cjs`: teste extra confirma que a subtela desenha o titulo e nao emite `JORNADA`, `DUNGEON` ou `BnF`.
- `jogo.html`: cache-bust do menu atualizado para `20261125_taticas_largas`.
- Validacao: instrumentacao do desenho mostrou apenas as caixas 616x156 (taticas) e 280x132 (INFO), sem a caixa 300x96 da dungeon.

### Adicionado (2026-11-25) - Taticas no menu ESC
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Menu/Team/TacticsMenu.cs:21-70` monta uma linha por membro, com o lider primeiro e a tatica atual como valor, e `BaseSettingsMenu.cs:45-68` alterna a opcao com esquerda/direita. `third_party/PMDODump/DataGenerator/Data/AIInfo.cs:21-89` e `AIInfo.cs:430-436` definem as seis táticas atribuiveis; os rotulos pt-BR estao em `Data/AI/*.json` e `strings.pt.resx` (`MENU_TACTICS_TITLE = Táticas`).
- `src/ui/menuPausa.js`: nova opcao TATICAS entre MOVES e OPCOES. A subtela mostra o nome do lider em azul na primeira linha, os aliados vivos abaixo com a tatica atual e a linha VOLTAR. ENTER (igual ao submenu OPCOES) e as setas A/D alternam a tatica do aliado destacado, usando `AITactic.ciclarTaticaEquipe` e `definirTaticaAliado` — a mesma ordem e efeito das teclas T/Y. O cursor tambem sincroniza `indiceAliadoTaticaSelecionado` com o atalho de teclado.
- `tools/test_menu_pausa_headless.cjs`: novos testes da opcao TATICAS, da linha do lider e da troca por ENTER e por seta horizontal; indices das opcoes seguintes ajustados para a lista de sete itens.
- `jogo.html`: cache-bust do menu atualizado para `20261125_taticas_menu`.
- Validacao: `node --check`, `node tools/test_menu_pausa_headless.cjs` e instrumentacao do desenho confirmaram lider em `#5aa9ff` e aliados como `BULBASAUR : FIQUEM JUNTOS` e `CHARMANDER : ESPEREM AI`.

### Ajustado (2026-11-25) - Opacidade e posicoes dos baloes do menu ESC
- `src/ui/menuPausa.js`: fundo dos baloes agora usa `globalAlpha = 0.78`, o mesmo valor da bolsa, e o veu escuro global foi removido. A moldura `MenuBorder.png` continua opaca e desenhada por cima de tudo.
- Balao de equipe removido; apenas o balao `INFO` permanece na parte inferior direita. O balao de opcoes foi movido para o topo a esquerda e o nome da dungeon, andar e dinheiro para o topo a direita.
- `jogo.html`: cache-bust do menu atualizado para `20261125_layout_opcoes_esq`.
- Validacao: `node --check src/ui/menuPausa.js` e `node tools/test_menu_pausa_headless.cjs` passaram.

### Corrigido (2026-11-25) - Borda do menu ESC restaurada no layout atual
- `src/ui/menuPausa.js`: mantido o layout de quatro caixas (info, menu, equipe e descricao) e restaurada a moldura `MenuBorder.png` 9-patch por cima de todos os elementos, com `globalAlpha = 1` para nao herdar a transparencia do fundo. O caminho sem sprite carregada tambem desenha a moldura, agora com `fillRect` para funcionar no canvas headless. Corrigida tambem a variavel `descY` ausente, que impedia o desenho da secao de descricao.
- `jogo.html`: cache-bust do menu atualizado para `20261125_borda_restaurada`, garantindo a recarga da versao corrigida.
- Validacao: `node --check src/ui/menuPausa.js` e `node tools/test_menu_pausa_headless.cjs` passaram, incluindo o teste `desenho do menu funciona com a moldura fallback`.

### Adicionado (2026-11-25) - Visão limitada por andar (Map.SightRange.Dark)
- Consulta canonica: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Maps/Map.cs:22-44` define `Any=-1`, `Clear=0`, `Dark=1`, `Murky=2`, `Blind=3`; `MapDataStep.cs:73-94` aplica `TileSight`/`CharSight` e raios por andar; `Fov.cs` e `DSceneMap.VisionBlocked` definem o shadowcasting; `DSceneMap.CanTeamSeeLoc/CanTeamSeeChar` usam a uniao dos membros vivos e `DungeonScene.PostDraw` desenha o escuro com alpha 0.5. Isso e distinto do MapStatus `fog`, que continua apenas cosmético.
- `scripts/gerar_zone_spawns.cjs` e `data/zone_spawns.json`: novo campo `visao` por piso, extraido de `MapDataStep` nos JSON canonicos (960 andares em 49 zonas; `guildmaster_island` nao tem o step). Raios ausentes nos JSONs viram `-1`, como no construtor C#. Os 829 spawns, 747 escadas e demais campos versionados foram preservados.
- `src/data/ZoneLoader.js`: `visaoDoAndar(zona, andar)` resolve o piso 0-indexado com o mesmo clamp de `reposicaoDoAndar`; fallback `0/0` (comportamento legado). Cache-bust do JSON e do loader atualizados.
- `src/world/visao.js`: modulo novo com `SIGHT`, `definirVisao`, `calcularFOV` (shadowcast em 8 octantes, paredes bloqueiam), `podeVer` (TileSight para terreno/escada, CharSight para personagens, mesmo time sempre visivel), `visiveisDaEquipe` e `desenharEscuridao` (alpha canonico 0.5).
- `src/world/dungeon.js`: aplica a visao do andar junto com a resolucao da escada; `jogo.html` reaplica apos carregar o `zone_spawns`, inclui o modulo, desenha a escuridao dentro da camera (abaixo do tint de clima e do HUD) e atualiza cache-busts de `dungeon.js`, `minimap.js` e `pokemonai.js`.
- `src/entities/pokemonai.js`: deteccao de alvos, planos que usavam `_mesmaSala`, visibilidade da escada em `FleeStairsPlan` e `ThiefPlan` passam a consumir `podeVer`. As correcoes recentes de shopkeeper pacifico e status sem dano nao foram alteradas.
- `src/ui/minimap.js`: com `TileSight = Dark`, revela o FOV da equipe em vez da sala inteira e nao mostra inimigos fora do `CharSight` corrente, mesmo em tiles ja explorados.
- Validacao pendente no navegador: `node --check` e `git diff --check` apos integracao; cenario de zona escura (ex.: `bravery_road` com `1/1`, `castaway_cave` com `0/1`) a confirmar pelo teste do usuario.

### Adicionado (2026-11-25) - MapStatus `fog` canonico do PMDO
- Consulta canonica: `third_party/PMDOSetup/PMDO/Data/MapStatus/fog.json` define `**Fog` como MapStatus inativo (`Released: false`) com `OverlayEmitter` (`AnimIndex: "Fog"`, `Color: 51,51,51,102`, `Layer: 4`), `MapWeatherState`, contador de 50 turnos e logs `MSG_FOG_START`/`MSG_FOG_END`. Nenhuma zona do PMDO 0.8.12 aplica `fog`; o clima por andar vem de `DefaultMapStatusStep`, e a escuridao real de `MapDataStep.CharSight/TileSight`.
- `assets/particle/Fog.png`: PNG extraido de `third_party/PMDOSetup/PMDO/Content/BG/Fog.dir` (128x128, 1 frame), o mesmo BGAnim usado pelo `OverlayEmitter` de `fog.json`.
- `src/world/mapStatus.js`: `fog` passa a ter definicao propria, mensagens de inicio/fim em portugues e entra em `MAP_WEATHER_IDS`, para `Defog`/`clear` remove-lo como no canonico (`ReplaceStatusGroupEvent` sobre `MapWeatherState`). O desenho usa o padrao `Fog` repetido com a cor canonica `51,51,51` e alpha `102/255`; enquanto a imagem carrega, cai no tint cinza equivalente. Sem efeito em acerto, visibilidade ou IA, exatamente como o `fog.json` original.
- `jogo.html`: cache-bust de `mapStatus.js` atualizado para `20261125_fog_mapstatus`.
- Validacao: `node --check`, `git diff --check`, testes headless de menu/save e cenario no navegador com `mapStatus.aplicar('fog')`, overlay/tint ativo, expiracao por contador e `limpar()` removendo o status.

### Corrigido (2026-11-25) - Aliado nao ataca o Kecleon enquanto ele e lojista
- `src/entities/pokemonai.js`: `obterAlvosAceitaveis` exclui `_shopkeeper` enquanto `shopSystem` esta ativo e `thief` e falso; `_ehAlvoHostil` tambem e usado no arremesso de item (`ammo_stick`) e na contagem de pressao do `orb_rebound`.
- Antes, o aliado via o lojista como `listaInimigos` e o escolhia como alvo (inclusive com fogo concentrado). Com a correcao, ele so vira alvo apos roubo (`shopSystem.thief = true`), mesmo criterio ja usado por `controles.js`, `turnos.js` e `entidades.js:receberDano`.
- `jogo.html`: cache-bust de `pokemonai.js` atualizado para `20261125_ia_shopkeeper_pacifico`.
- Validacao: `node --check`, `git diff --check`, testes headless de menu/save e console sem erros.

### Corrigido (2026-11-25) - IA nao repete status sem dano de longe (Leer/Growl/Focus Energy)
- `src/entities/aiChoices.js`: `hasOffensivePotential` ignora moves de status puro (categoria Status/None ou `basePower` 0), entao `Leer`, `Growl` e `Focus Energy` nao contam como "potencial ofensivo". Novos auxiliares `_ehStatusSemDano` e `choiceEhStatusSemDano`; `escolher` aceita `apenasOfensivos` para preferir dano quando ha ataque disponivel.
- `src/entities/pokemonai.js`: quando nao ha potencial ofensivo alcancavel, `AttackFoesPlan.executar` caminha em vez de gastar o turno repetindo status sem dano; quando ha ataque ofensivo, prefere o dano ao status.
- Range do Leer verificada contra o canonico: `third_party/PMDOSetup/PMDO/Data/Skill/leer.json` tem `Range: 8` e `StatusStackBattleEvent(mod_defense, Stack -1)`. O hitbox do motor (`ProjectileAction`) respeita a direcao (`linha`) e paredes (`stopAtWall`), entao o alcance real e 8 tiles em linha reta livre, interrompido por paredes.
- `jogo.html`: cache-bust de `aiChoices.js` e `pokemonai.js` atualizado para `20261125_ia_status_spam`.
- Validacao no navegador: Rattata com `[116, 33]` decidiu `ATTACK/116` uma vez, `MOVE` nos tres turnos seguintes e `ATTACK/33` ao ficar adjacente. Spearow com `[43, 64]` decidiu `MOVE` a 4, 3 e 2 tiles e `ATTACK` ao ficar adjacente, sem repetir `Leer` de longe. `node --check`, `git diff --check`, blocos inline, testes headless e console com 0 erros.

### Corrigido (2026-11-25) - IA nao repete Focus Energy e volta a atacar
- `src/entities/aiChoices.js`: `valorMove` avalia buffs de Self/Friend no proprio usuario (canonico `AIPlan.cs:GetTargetBattleDataEffectWithRangeLimit`), nao no oponente; `calcularValorStatus` tambem reconhece volateis em `alvo.volateis` como status ja ativo.
- Antes, `Focus Energy` mantinha peso 100 mesmo depois de aplicado, entao `wander_normal` (`RandomAttack`) escolhia aquele buff todo turno e `AttackFoesPlan` nunca caminhava. Com a correcao, o inimigo usa o buff uma vez, aproxima-se e ataca.
- `jogo.html`: cache-bust de `aiChoices.js` atualizado para `20261125_ia_selfbuff_alvo` (posteriormente unificado para `20261125_ia_status_spam`).
- Validacao no navegador: Rattata com `[116, 33]` a 4 tiles do lider decidiu `ATTACK/116` uma vez, `MOVE` nos tres turnos seguintes e `ATTACK/33` ao ficar adjacente. `node --check`, blocos inline, testes headless e console com 0 erros.

### Corrigido (2026-11-25) - Retratos do lider e aliados no refresh
- `jogo.html`, `src/ui/lobby.js`, `src/ui/PortraitRend.js`: cards laterais passam a usar os atores da cena do lobby como fallback quando `window.player`/`window.listaAliados` ainda nao existem apos recarregar a pagina, e sao redesenhados apos o carregamento das folhas de sprite.
- Validacao com save injetado e recarga: `PIKACHU Nv 5` e `CHARMANDER Nv 5` com pixels nao-fundo (136 e 248); cards persistiram ao entrar e sair da dungeon.

### Adicionado (2026-11-25) - Escadas de subida conforme o PMDO
- `scripts/gerar_zone_spawns.cjs`: extrai dos GenSteps canonicos (`MapTileStep` e `FloorStairsStep`) o `Tile.ID` `stairs_go_up` / `stairs_go_down` de cada piso e grava o campo `escadas` por zona. O `Key.str` do GenStep e a prioridade do step, nao o piso; o piso vem do indice de `Floors`.
- `data/zone_spawns.json`: campo `escadas` inserido nas 45 zonas com geracao de escada (747 entradas), preservando todos os demais campos versionados.
- `src/data/ZoneLoader.js`: `direcaoEscadaDoAndar(zona, andar)` resolve subida/descida pelo piso 0-indexado do PMDO; cache-bust do JSON atualizado.
- `src/world/dungeon.js`: carrega `Stairs_Up.png` e `Stairs_Down.png`, grava `direcao` em `mapaAtual.escada` / `window.escadaGrid` e desenha a sprite correta.
- `jogo.html`: `mudarAndar(delta)` generaliza a transicao; `descerAndar` e `usarEscada` avancam sempre o indice do andar (canonico `NextFloorEvent`), concluindo no ultimo andar tanto em dungeons ascendentes quanto descendentes. `rotuloAndarPMD` mostra `1F/2F` nas ascendentes e `B1F/B2F` nas descendentes. Cache-busts atualizados.
- `src/ui/menuGround.js`: menu da escada mostra `Subir` nas dungeons ascendentes e a descricao indica corretamente o andar final; confirmar usa `usarEscada`.
- `src/input/controles.js`, `src/ui/hud.js`, `src/debug/dev.js`: hotkey F, modo automatico, HUD e cheat de proximo andar passam a usar a escada e o rotulo canonico.
- Validacao no navegador: `wisdom_road` comeca em `1F`, usar escada leva a `2F` sem salvar, ultimo andar `12F` conclui com checkpoint; `secret_garden` permanece `B1F -> B2F`. Somas de pixels da escada divergem entre as duas sprites (25792 vs 35680). Console com 0 erros e 0 avisos; `node --check`, blocos inline e testes headless passaram.
### Alterado (2026-11-24) - Loja Kecleon: pegar no tapete, pagar ao falar e sem ataque no F
- `src/world/shopSystem.js`: checkout da loja passa a considerar itens nao pagos na bolsa (`shopUnpaid`) e venda de itens sem preco colocados no tapete. `interagirComKecleon` inicia conversa/pagamento: cobra itens pegos, vende itens no tapete e registra log do Kecleon. `getCartPrice` prioriza total nao pago.
- `src/world/itensChao.js`: item de loja no chao nao e cobrado automaticamente ao pisar; ao pisar abre menu da loja, e ao escolher Pegar o item vai para a bolsa como nao pago (`shopUnpaid/shopPrice`). `adicionarAoInventario` aceita metadados de item de loja.
- `src/ui/menuGround.js`: contexto `item_loja` mostra apenas `Pegar` e `Sair`, com texto indicando pagamento ao falar com o Kecleon.
- `src/input/controles.js`: F sobre item de loja abre o menu `item_loja`; F perto/voltado para Kecleon lojista (sem estado `thief`) inicia conversa/pagamento em vez de atacar. Mira nao trava no Kecleon lojista enquanto nao e ladrao.
- `src/entities/entidades.js`: Kecleon lojista nao recebe dano enquanto a loja nao esta em estado `thief`.
- `jogo.html`: cache-bust dos scripts de loja/input/item/menu/entidades.
- `src/world/shopSystem.js`: `reset()` limpa `mapStatus` de thief/shopping ao trocar de andar, evitando vazar estado de roubo para a loja do andar seguinte.
- `src/world/renderer.js`: sombra dourada de equipe n?o ? aplicada a `_shopkeeper/_shopGuard` neutros.

### Corrigido (2026-11-24) - VFX canonico ao usar Orbs
- `data/orb_use_fx_data.js`: mapa gerado a partir de `third_party/PMDOSetup/PMDO/Data/Item/orb_*.json` com PreActions/ActionFX/HitFX canonicos dos Orbs.
- `src/world/itensChao.js`: `usarOrb` reproduz VFX canonicos do item (pre/action no usuario, hit no alvo/usuario conforme o caso) em vez de aplicar sem feedback visual.
- `src/effects/effectManager.js`: `playEffect` aceita parametros canonicos extras (frameTime, alpha, layer, locHeight, cycles, totalTime, animDir, sound).
- `jogo.html`: inclui `orb_use_fx_data.js` e atualiza cache-bust de itens/efeitos.

### Corrigido (2026-11-24) - VFX do Water Gun e fallback de sprite por nome
- `src/effects/effectManager.js`: particulas direcionais com `dirs <= 1` em movimento agora rotacionam pelo `dir` do projetil, corrigindo Water Gun/Hydro Pump usando a mesma sprite em todas as direcoes.
- `src/data/AnimDataLoader.js`: normalizacao de nome de especie (acentos, pontuacao, simbolos F/M) e fallback por dex em `MONSTER_STATS/MONSTERS_GEN1`, evitando cair em `substitute` para nomes como Mr. Mime, Farfetch'd, Ho-Oh, Porygon-Z e Type: Null.
- `jogo.html`: cache-bust de `effectManager.js` e `AnimDataLoader.js`.
- Validacao: `node --check` nos arquivos alterados; teste visual no navegador pendente.

### Ajustado (2026-11-24) - Clique no canvas do lobby nao retoma mais o save
- `jogo.html`: removido o listener de clique em `#lobby-canvas` que chamava `continuarSave()`; o canvas voltou a ser apenas a cena da casa, sem cursor de clique.
- O lobby segue com apenas `ABRIR MAPAS`. Nivel e EXP continuam preservados ao iniciar outro mapa.
- Validacao no navegador: apos fugir com 7 EXP, clicar no canvas manteve o lobby aberto e `jogoIniciado = false`; abrir mapas e escolher dungeon manteve Nv 5 com 7 EXP. Console com 0 erros e 0 avisos; blocos inline verificados.

### Corrigido (2026-11-24) - Nivel e EXP preservados ao iniciar outro mapa
- `jogo.html`: `selecionarDungeon` e `selecionarModoJornada` passam o checkpoint salvo para `iniciarPartidaComDungeon`, com motivo `novo_mapa`, andar 1 e a dungeon escolhida. O Save.ActiveTeam canonico (nivel/EXP, skills, aliados, inventario e ouro) atravessa dungeons; o mapa e sempre gerado de novo.
- `jogo.html`: a entrada em novo mapa grava o checkpoint com motivo `novo_mapa`, mostra o nivel preservado na mensagem de entrada e nao indica retomada de checkpoint.
- Validacao no navegador: apos subir para o Nv 6 com 9 EXP e fugir, escolher TROPICAL PATH e depois SECRET GARDEN manteve Nv 6 com 9 EXP, andar 1 e o `dungeonId` correto no save. Console com 0 erros e 0 avisos; blocos inline verificados.

### Corrigido (2026-11-24) - EXP preservada na fuga e lobby sem botoes de CONTINUAR/VOLTAR
- `jogo.html`: `sairDaDungeon` registra no log o nivel e o EXP gravados no checkpoint, deixando explicita a preservacao da progressao tanto no FUGIR do menu quanto no Orbe de Fuga da bolsa. O texto do lobby passa a mostrar o EXP salvo ao lado do nivel.
- `jogo.html`: removidos os botoes `CONTINUAR` e `VOLTAR` do lobby; um clique no canvas da casa retoma o checkpoint (`continuarSave`). O botao `ABRIR MAPAS` continua disponivel.
- Validacao no navegador: apos ganhar 7 EXP, o Orbe de Fuga gravou `Nv 5 - 7 EXP` no checkpoint e o lobby mostrou o mesmo texto; o clique no canvas retomou o andar com 7 EXP. No FUGIR do menu, 4 itens viraram 2 e 101 ouro virou 50, com `Nv 5 com 7 EXP preservados` no log. Console com 0 erros e 0 avisos; blocos inline e testes headless passaram.

### Alterado (2026-11-24) - Troca da borda do menu movida para OPCOES
- `src/ui/menuPausa.js`: o submenu OPCOES ganhou a entrada `BORDA: <variante>`; confirma-la chama `menuBolsa.ciclarBorda()` e registra o novo nome no log. O rotulo mostra a variante atual, calculada a partir de `BorderStyle` (0..4) e `BorderFlash` (0..2) do MenuBase.cs, sem depender do botao do DevToolkit.
- `jogo.html`: botao `BORDA` e a secao `Menu Debug`, que ficou vazia, removidos do DevToolkit; cache-bust de `menuPausa.js` atualizado.
- `tools/test_menu_pausa_headless.cjs`: submenu OPCOES passou a incluir a borda; o teste verifica a rotacao do estilo e o log da nova variante.
- Validacao no navegador: o botao do DevToolkit nao existe mais, OPCOES listou `BORDA: VERDE CLÁSSICO` e, ao confirma-la, o estilo passou de 0 para 1, o rotulo virou `BORDA: AÇO NOTURNO` e o log registrou a troca. Console com 0 erros e 0 avisos; `node --check`, blocos inline e testes headless passaram.

### Corrigido (2026-11-24) - Opções FUGIR e SAIR do Menu de pausa
- `src/ui/menuPausa.js`: `SAIR` agora apenas fecha o menu e mantem o jogador no andar atual, sem confirmacao e sem perda. `FUGIR` sai da dungeon sem exigir Orbe e passa `penalidade: true` para a integracao; a antiga subtela `confirmar_sair` e a exigencia de Orbe foram removidas.
- `jogo.html`: `sairDaDungeon(motivo, opcoes)` aplica a penalidade de metade dos itens e do ouro somente quando `opcoes.penalidade === true`. O Orbe de Fuga da bolsa continua chamando `sairDaDungeon('fugir')` sem essa opcao e mantem o resultado Escaped canonico, sem perda. O checkpoint e regravado depois da penalidade.
- `src/core/penalidadeSaida.js`: comentario atualizado para descrever a nova ligacao com `FUGIR` e a excecao do Orbe.
- `tools/test_menu_pausa_headless.cjs`: testes reescritos para FUGIR com penalidade (com e sem Orbe) e para SAIR que apenas fecha o menu. Todos passando.
- Validacao no navegador: `SAIR` fechou o menu com partida ativa, andar 1 e ouro 101 intactos; `FUGIR` sem Orbe voltou ao lobby com 4 itens -> 1 e ouro 101 -> 50, checkpoint com motivo `fugir` e nivel 6/EXP 9; o Orbe pela bolsa voltou ao lobby com ouro 101 preservado. Console com 0 erros e 0 avisos; `node --check`, blocos inline de `jogo.html` e testes headless passaram.

### Corrigido (2026-11-24) - Orbe de Fuga pela bolsa e progresso de nível no mapa
- `src/world/itensChao.js`: `usarOrb` tinha um bloqueio explícito para `ExitDungeonEvent` (`ainda não tem efeito implementado neste modo`). Agora `orb_escape` consome 1 unidade e chama `sairDaDungeon('fugir')`, preservando itens e ouro conforme o resultado canônico `Escaped`. Os demais orbes com `ExitDungeonEvent` continuam bloqueados.
- `src/ui/menuBolsa.js`: `confirmarAcaoItem` não registra turno extra quando o item usado é `orb_escape`, pois o evento canônico marca `TurnCancel.Cancel`.
- `src/entities/player.js` e `src/entities/entidades.js`: `ganharExp` passou a regravar o checkpoint com nível e EXP atuais. Antes, o progresso só entrava no checkpoint ao descer para o próximo andar ou ao sair da dungeon, então fechar o mapa antes disso fazia `CONTINUAR` restaurar o nível antigo. O `Player` tem um `ganharExp` próprio, diferente de `Personagem`, por isso os dois pontos foram ajustados.
- `src/core/saveSystem.js` e `jogo.html`: `resumo()` inclui nível e EXP, e o lobby agora mostra `SAVE: nome Nv X - BnF`, para deixar visível o progresso salvo.
- Canônico consultado: `ItemChosenMenu.cs:92-116` e `:226-231` (menu oferece apenas `Usar` e fecha antes da ação), `DSceneAction.cs:73-101` e `:163-182` (`ProcessUseItem` e consumo de 1 unidade), `SystemBattleEvent.cs:396-412` (cópia de `UseAction`/`UseEvent` para o contexto), `BattleEvent.cs:520-548` (`ExitDungeonEvent` chama `EndSegment(Escaped)`), `GameProgress.cs:1256-1257` (`Escaped` não sofre penalidade) e `DSceneZone.cs:21-30`/`Map.cs:352-359` (a equipe da dungeon é o próprio `Save.ActiveTeam`, que já carrega nível e EXP).
- Validação: smoke test real com Pikachu em Tropical Path, B1F. Ganho de 300 EXP gerou nível 7/EXP 82 já no checkpoint; usar o Orbe pela bolsa voltou ao lobby, consumiu 1 Orbe e manteve nível/EXP; `CONTINUAR` restaurou nível 7; a conclusão do mapa gravou nível 8/EXP 83 com motivo `concluida`; `FUGIR` do menu consumiu 1 Orbe sem penalidade e `SAIR` manteve a penalidade de 50% (ouro 101 para 50). Console com 0 erros e 0 avisos; `node --check`, blocos inline de `jogo.html`, testes headless do Menu e do Save passaram.

### Adicionado (2026-11-24) - Botão PROXIMO ANDAR e progresso de Lv/EXP ao voltar ao lobby
- `src/debug/dev.js`: novo `executarCheatProximoAndar()` no DevSandbox. Exige partida ativa, chama `window.descerAndar()` e registra no log a transição `BnF -> Bn+1F`, avisando quando o andar atual é o último (a próxima descida conclui a dungeon).
- `jogo.html`: botão `PROXIMO ANDAR` adicionado ao DevToolkit ao lado de `MAPA DEBUG 30x30`; cache-bust de `dev.js` atualizado para `20261124_prox_andar`.
- `jogo.html`: `sairDaDungeon` passou a regravar o checkpoint em TODOS os motivos (`fugir`, `sair` e `concluida`), não só em `sair`. Antes da mudança, `FUGIR` e a conclusão mantinham o checkpoint antigo e a EXP/nível ganhos na dungeon podiam ser perdidos ao usar `CONTINUAR`. A penalidade de 50% continua exclusiva de `SAIR`.
- Canônico consultado: a equipe da dungeon é o próprio `Save.ActiveTeam` (`DSceneZone.cs:21-30`, `Map.cs:352-359`), o ganho de EXP acontece nesse objeto (`DSceneMap.cs:803-823`), e `MainProgress.EndGame` grava o save principal com `SaveMainGameState()` (`GameProgress.cs:1303-1319`). `FullStateRestore` (`GameProgress.cs:957-975`) não toca em Level/EXP, e a penalidade só altera dinheiro/itens (`debug_tools/init.lua:135-161`). Por isso nível e EXP são preservados em `Cleared`, `Escaped` e `GaveUp`.
- Validação: `node --check` em `dev.js`, blocos inline de `jogo.html`, `git diff --check`, testes headless do Menu e do Save passando. Smoke test no navegador: botão presente e funcional (B1F -> B2F com checkpoint `escada`), FUGIR gravou nível 13/EXP 55 com Orbe consumido, SAIR gravou nível 15/EXP 77 com penalidade (101 -> 50 de ouro), conclusão gravou nível 11/EXP 99 com motivo `concluida`; 0 erros e 0 avisos no console.

### Corrigido (2026-11-24) - Retorno ao lobby ao concluir a dungeon
- `jogo.html`: ao tentar descer do último andar, o código apenas exibia `DUNGEON CONCLUÍDA!` e retornava, mantendo `jogoIniciado = true` e o jogador preso no mapa. O ramo de conclusão agora chama `sairDaDungeon('concluida')`, que faz a transição explícita para o lobby reaproveitando a saída já usada por FUGIR e SAIR, sem penalidade e sem apagar ou regravar o checkpoint.
- `sairDaDungeon`: motivo normalizado em `motivoNormalizado`; só `sair` aplica a penalidade de 50%, e `concluida` não emite o log genérico `SAIU DA DUNGEON` para não duplicar a mensagem de conclusão.
- Canônico consultado: `SingleCharEvent.cs:4710-4719` dispara `EndSegment(Cleared)`; `GameManager.cs:956-982` apenas delega a cena via `SceneOutcome`; `Zone.cs:360-369` executa o callback Lua; `common.lua:1291-1324` (`COMMON.EndDungeonDay`) chama `GAME:EndDungeonRun` e depois `GAME:EnterZone(..., -1, ...)`, e `ScriptGameAdventure.cs:133-136`/`GameManager.cs:752-793` fazem a troca efetiva para `GroundScene`. Ou seja, a mensagem final sozinha não troca de cena: o destino precisa ser definido explicitamente.
- Validação: smoke test no navegador com dungeon fictícia de 2 andares confirmou `jogoIniciado = false`, tela do lobby aberta, log apenas com a conclusão, ouro 77, item `potion:5` e checkpoint `motivo: escada`/andar 2 preservados; FUGIR com Orbe continuou voltando ao lobby sem penalidade (ouro 100, 1 Orbe consumido). Console com 0 erros e 0 avisos desde o recarregamento; blocos inline de `jogo.html` e `git diff --check` sem falhas.

### Alterado (2026-11-24) - Penalidade de 50% na opção SAIR do Menu
- `src/core/penalidadeSaida.js`: novo módulo para a saída garantida. Cada pilha do inventário fica com metade da quantidade (arredondando para baixo); pilhas que chegam a zero são removidas; itens sem `qtd` e metadados são preservados. O ouro também é reduzido pela metade com arredondamento para baixo, atualizando `#txt-ouro`.
- `jogo.html`: `sairDaDungeon('sair')` aplica a penalidade, registra a perda no log e regrava o checkpoint do mesmo andar (`motivo: 'sair'`) para que `CONTINUAR` não devolva itens ou ouro perdidos. `FUGIR` com Orbe continua sem penalidade.
- `src/ui/menuPausa.js`: descrições de SAIR e da confirmação passam a avisar a perda de 50% dos itens e do dinheiro.
- Consulta canônica: o PMDO original não possui regra de 50%. `GameProgress.EndGame` (`GameProgress.cs:1256`), `LuaEngine.OnLossPenalty` (`LuaEngine.cs:1982`) e o handler `DebugTools:OnLossPenalty` (`Data/Script/origin/services/debug_tools/init.lua:135`) aplicam perda total (dinheiro zerado, slots inteiros e equipados removidos, exceto `CannotDrop`), apenas quando `Stakes == Risk` e o resultado não é `Escaped`. Aqui foi mantida a regra de 50% pedida pelo usuário, registrando a divergência.
- Validação: `node --check` no módulo novo e no teste, blocos inline de `jogo.html` sem falhas, `tools/test_menu_pausa_headless.cjs` e `tools/test_save_headless.cjs` passando, `git diff --check` limpo. Smoke test no navegador: 6 itens viraram 2 e 101 de ouro virou 50 ao SAIR, com checkpoint B3F preservado e log de penalidade; FUGIR manteve 80 de ouro, consumiu 1 Orbe e preservou o checkpoint B4F; 0 erros e 0 avisos no console.

### Adicionado (2026-11-24) - Menu de pausa (Esc) e saída antecipada da dungeon
- `src/ui/menuPausa.js`: novo Menu de pausa aberto com `Esc` somente quando nenhum outro menu/overlay está na tela; seis opções na ordem pedida: BOLSA, TIME, MOVES, OPCOES, FUGIR e SAIR. Cabeçalho mostra o tipo (DUNGEON ou JORNADA), o nome da zona ativa e o andar atual (`BnF`), para identificar qual mapa foi escolhido mesmo após descer muitos andares. Moldura 9-patch e cursor piscante reaproveitados do HUD da Bolsa; borda desenhada por último, como no `MenuBase.Draw` canônico.
- `src/input/controles.js`: `Esc` no topo da pilha de input. Com o Menu aberto, W/S navegam, Enter/F confirmam, `Esc` volta de submenu ou fecha; qualquer outro menu/prompt mantém sua prioridade (o `Esc` fecha/volta nele, sem abrir o Menu por cima). Bolsa e Golpes continuam sendo abertos de dentro do Menu e ao fechar retornam ao jogo; `processarLoopAutomatico` e o loop de movimento contínuo respeitam `menuPausaAberto`.
- Canônico consultado: `MainMenu.cs` (`SetupChoices` com Skills/Inventory/Tactics/Team/Ground/Others e `EngineServiceEvents.MenuButtonPressed` só sem menus na pilha) e `orb_escape.json` (`UseAction SelfAction`, `OnHits -> PMDC.Dungeon.ExitDungeonEvent`, teleporte imediato sem perder itens/dinheiro).
- `FUGIR` consome exatamente 1 Orbe de Fuga do inventário via `itensChaoManager.removerDoInventario('orb_escape', 1)`; se não houver Orbe, avisa e permanece no Menu. `SAIR` volta ao lobby com confirmação explícita (padrão em `NAO`) e sem exigir item, com a penalidade de 50% descrita na entrada seguinte. Ambos preservam o checkpoint de entrada de andar.
- `jogo.html`: `window.sairDaDungeon(motivo)` fecha menus/prompts, cancela corrida livre e teclas mantidas, desliga o modo automático, para a cena da dungeon, esconde o painel do líder e abre o lobby sem apagar save; `window.alternarModoJogo` exposto para o submenu OPCOES. loop de desenho agora se reagenda mesmo com `jogoIniciado = false`, para o `CONTINUAR` voltar a desenhar depois de sair.
- `src/ui/hud.js`: barra superior passa a mostrar o nome da dungeon/zona ativa logo abaixo da barra de status, mantendo o `ANDAR BnF`.
- `tools/test_menu_pausa_headless.cjs`: novo teste headless (permanente) cobrindo prioridade de `Esc`, cabeçalho de zona/andar, navegação e submenus, modo automático e idioma, FUGIR com/sem Orbe, confirmação de SAIR, preservação do checkpoint e desenho com moldura fallback.
- Validação: `node --check` em `src/ui/menuPausa.js`, `src/input/controles.js`, `src/ui/hud.js` e no teste; checagem sintática dos blocos inline de `jogo.html`; `tools/test_menu_pausa_headless.cjs` e `tools/test_save_headless.cjs` passando; smoke test no navegador e `git diff --check` validados.

### Adicionado (2026-11-24) - Checkpoint de entrada de andar (Save/Load)
- `src/core/saveSystem.js`: novo SaveSystem com chave `pomd_idle_save_v1`, envelope `saveVersion`/`gameVersion`/`savedAt`/`motivo`/`data`, validação, migração e preservação de saves corrompidos em chave separada. Nenhum `visibilitychange`, `beforeunload` ou timer de gravação.
- `src/entities/entidades.js` e `src/entities/player.js`: `toSaveDTO()`/`aplicarSaveDTO()` em `Personagem`, `InimigoSelvagem` e `Player`; `skillInstances` é a fonte de verdade dos PP, `skillCharges` fica espelhado, o learnset salvo não é recalculado na carga e `window.heroiHP` é sincronizado com o HP aplicado.
- `jogo.html`: `iniciarPartidaComDungeon(dungeonId, save = null)`, `reancorarEquipeNoSpawn()` extraído da descida de escada, âncoras `salvar("inicio")`, `salvar("escada")` e `salvar("continuar")` sempre antes de `gerarNovoMapa(42, 32)`, botão `CONTINUAR` no lobby (desabilitado sem save) e funções `continuarSave()`/`novaPartida()`.
- `src/debug/dev.js`: seção Save no DevToolkit com `SALVAR CHECKPOINT` e `APAGAR SAVE` (com confirmação). Cache-bust atualizado em `entidades.js`, `player.js`, `dev.js` e novo `saveSystem.js`.
- Não são salvos mapa, fog, inimigos, itens no chão, armadilhas, loja, turnos nem aliados mortos. Na carga, o mapa do andar salvo é regenerado e a equipe entra pelo spawn.
- Com checkpoint existente, a inicialização ignora a tela de escolha de líder e abre o lobby direto com o líder e os aliados salvos, como um login de jogo online; sem save, a escolha de líder permanece como antes. O lobby visual não foi alterado, apenas a origem da equipe.
- `pomd_idle_lider_v1`: cache gravado no instante da escolha do líder, lido antes da tela de seleção. Recarregar abre o lobby com o líder escolhido mesmo sem ter entrado na dungeon; `resumo()` e `CONTINUAR` também funcionam com esse cache. `apagar()` remove checkpoint e cache; o checkpoint de andar permanece independente.
- Validação: `node --check` nos arquivos alterados e nos blocos inline de `jogo.html`, `git diff --check` nos arquivos alterados, `tools/test_save_headless.cjs` com DTOs reais, cache de líder e casos negativos, e smoke test no navegador: save `inicio` ao começar, `escada` ao descer para B2F, recarga com `CONTINUAR` restaurando andar/dungeon/HP, escolha de líder seguida de recarga abrindo o lobby direto (cache sem checkpoint), `CONTINUAR` iniciando jornada no B1F, `APAGAR SAVE` removendo as duas chaves, 0 erros e 0 avisos no console.

### Adicionado (2026-11-24) - Casa da equipe (lobby visual) antes da selecao de dungeon
- `src/ui/lobby.js`: novo `LobbyCena` com sala no estilo PMD (piso de madeira, mesa de toco, cadeiras, baú, quadro de missões, vaso e casa ao fundo), sprites reais via `Renderer` e animações reais via `Personagem`/`AnimDataLoader`; lider e aliados vivos caminham em passos de uma casa sem atravessar móveis.
- `jogo.html`: nova tela `#tela-lobby` entre a escolha do lider e a seleção de dungeon, com botões `ABRIR MAPAS` e `VOLTAR`; `escolherLiderInicial()` abre a casa; `mostrarSelecaoDungeon()`, `iniciarPartidaComDungeon()` e `voltarSelecaoLider()` escondem e param a cena.
- O lobby lê aliados vivos de `window.listaAliados`. No inicio da jornada aparece somente o lider; aliados recrutados no mapa passam a aparecer na casa. Nenhum save é gravado nesta etapa.
- `docs/PLANO-SAVE-LOAD-CHECKPOINT-2026-11-24.md`: plano do checkpoint de entrada de andar, com o lobby visual como etapa preparatória; `CONTINUAR` e o SaveSystem ficam para a próxima etapa.
- Validação: `node --check` em `src/ui/lobby.js`, checagem sintática dos blocos inline de `jogo.html`, `git diff --check` sem problemas; smoke test headless: casa desenhada, lider sozinho no inicio, recrutamento de `Bulbasaur` no mapa e retorno ao lobby com `Pikachu` e `Bulbasaur` andando, `ABRIR MAPAS` e `VOLTAR` funcionando, 0 erros no console.

### Corrigido (2026-11-24) - Fly: subida com Hop, oculta??o no topo e pouso com Attack
- `src/entities/entidades.js`: charge `flying` agora inicia subida visual com anima??o `Hop` (loop), pico em 900px e 48 ticks, ocultando o Pok?mon ao atingir o topo; ao liberar o status, desce e toca `Attack` ao pousar. `_atualizarDescentePraAtaque` passou a descer continuamente e aceitar anima??o de pouso.
- `src/turns/turnos.js`: `_npcTemAcaoOuResolucaoPendente` n?o bloqueia mais o turno 1 do charge quando o status de charge j? est? aplicado (`temStatus`), permitindo o turno terminar ap?s o Fly ocultar o caster; o release autom?tico no turno seguinte permanece pelo fluxo de `acaoChargePendente`.
- `src/combat/SkillLogic.js`: release do `flying` inicia descida com `iniciarDescentePraAtaque(900, 24, 'Attack')`.
- Valida??o: `node --check` em `src/entities/entidades.js`, `src/combat/SkillLogic.js` e `src/turns/turnos.js`; smoke test l?gico de subida/oculta??o/descida; confirmado pelo usu?rio no jogo.

### Corrigido (2026-11-24) - Encoding do jogo.html
- `jogo.html`: BOM removido e acentos/textos de UI e log restaurados para UTF-8 após conversão parcial; sem mudança de comportamento.

### Corrigido (2026-11-24) - TM: aprendizado na lista Q, compatibilidade por espécie e não-consumo em falha
- `src/world/itensChao.js`: `_usarTM` resolve a skill do TM por nome, adiciona em `learnedSkillIds` (visível em APRENDIDAS no menu Q), inicializa PP/instância e equipa em slot livre; falhas não consomem o item.
- `src/world/itensChao.js`: nova validação `_podeAprenderTM` usa `window.SKILLS_TM_COMPAT`, espelhando `PMDC MonsterFormData.CanLearnSkill` (LevelSkills + TeachSkills + SharedSkills + SecretSkills). Se o Pokémon não pode aprender, o uso é cancelado e o TM permanece na bolsa; se já conhece o golpe, também não consome.
- `tools/export_tm_compatibility.js`: novo exportador canônico lendo `third_party/PMDOSetup/PMDO/Data/Monster/*.json` (1011 arquivos, 1428 formas, 102992 entradas mapeadas para IDs Released; 156 nomes não-Released descartados).
- `data/skill_tm_compatibility.json` e `data/skill_tm_compatibility_data.js`: tabela gerada para 1010 espécies, com chave normalizada igual a `Player._chaveLearnset`.
- `jogo.html`: carrega `skill_tm_compatibility_data.js?v=20261124_tm_learnset` e atualiza cache-bust de `itensChao.js`.
- Validação headless: 124 TMs testados no Pikachu (34 compatíveis aprendem e consomem; 90 incompatíveis não aprendem e não consomem); golpe já conhecido não consome; `node --check` OK. Limitação documentada: sem UI de escolha/substituição de slot; com 4 slots cheios a skill entra em APRENDIDAS e o TM é consumido (no PMDO, cancelar o menu não consumiria).

### Corrigido (2026-11-24) - Sombra dourada para aliados e NPCs não hostis
- `src/world/renderer.js`: a sombra pixel-art e o fallback procedural passam a usar sombra dourada também para aliados (`ehAliado`/`ehEquipe`/`listaAliados`) e NPCs não hostis (`ehInimigo === false`, como lojista pacífico); inimigos hostis mantêm sombra preta.
- `jogo.html`: cache-bust atualizado para `src/world/renderer.js`.

### Adicionado (2026-11-23) - Selecao de dungeon e temas por andar (PMDO)
- jogo.html: adicionada tela de selecao de dungeon apos escolher o lider, com opcao "Jornada" (ciclagem legada) e lista de dungeons de data/zone_spawns.json mostrando bioma/tema, andares, Nv PMDO e quantidade de Pokemon; fluxo load -> lider -> dungeon/Jornada -> partida; cap de andar final quando a dungeon selecionada atinge seu limite.
- src/data/ZoneLoader.js: carrega data/zone_floor_themes.json; adiciona estado de dungeon selecionada, listarDungeonsSelecionaveis(), definirDungeonSelecionada(), obterDungeonSelecionada(), maxAndarDaZona(), 	emaBaseDaZona() e 	emaDoAndarDaZona(); zonaDoAndar() respeita dungeon selecionada.
- src/world/dungeon.js: resolve tema por zona+andar via ZoneLoader.temaDoAndarDaZona(); com zona conhecida, nao usa rotacao global por indice de andar; sem zona conhecida, preserva fallback legado.
- data/zone_floor_themes.json: novo mapeamento de tema por andar por zona, gerado de 	hird_party/PMDOSetup/PMDO/Data/Zone (MapTextureStep.GroundTileset) e normalizado para ssets/tiles/temas/temas.js; inclui overrides locais documentados para coerencia visual/nome.
- src/ui/menuGround.js: descricao da escada indica dungeon selecionada/Jornada.
- jogo.html: cache-busts atualizados para ZoneLoader.js, dungeon.js, menuGround.js.

### Corrigido (2026-11-23) - Loja e itens nao aparecem na sala da escada
- src/world/shopSystem.js: geracao da loja exclui tiles da escada e toda a sala da escada; salas candidatas da loja tambem excluem sala da escada e sala do spawn do lider; guards aleatorios de roubo evitam escada/sala da escada. Guarda deliberado na escada para resposta de roubo/fuga mantido.
- src/world/itensChao.js: _tileLivreParaItem rejeita tile da escada e toda a sala da escada, impedindo item cair em cima/na sala da escada.
- jogo.html: cache-busts atualizados para shopSystem.js e itensChao.js.
### Corrigido (2026-11-23) - Sprites de itens usando PNG específico
- `src/data/itensPmdo.js`: 21 itens corrigidos para usar sprite PNG específica existente em `assets/itens/` (ex.: `evo_magmarizer` `Machine_Pink` -> `Magmarizer`, Deep Sea Scale/Tooth, Electirizer, King's Rock, Prism Scale, Protector, Razor Claw/Fang, Reaper Cloth, Up-Grade, Blank Plate, Mental/Power Herb, Griseous Orb, gems XCL).
- `jogo.html`: cache-bust de `itensPmdo.js` atualizado.

### Corrigido (2026-11-23) - Investida/Dash: quina de parede e pouso em aliado
- `src/combat/attackArea.js`: `calcularRotaDash`, `linhaCanonica` e `_tilesLinha` passam a bloquear diagonal apenas quando ambos ortogonais estão fechados (canto real), permitindo acertar/passar pela quina de parede.
- `src/combat/attackArea.js`: pouso do dash verifica ocupação real do tile (`window.dungeon.obterAtorEm`, fallback `vivos`) para não terminar no mesmo SQM de aliado/ator.

### Alterado (2026-11-23) - Hitbox/skill schema: ajustes de área e burst
- `src/combat/attackArea.js`: OffsetAction usa `GetLanding` canônico aproximado (avança até range e para em tile bloqueado); normalização de `TileAlignment` para burstTiles; AttackAction wideAngle/front-corners separado; linha/projétil com `blockedDiagonal` explícito.
- `src/combat/skillSchema.js`: `burstTiles` normalizado para 0/1/2 (None/Wall/Any).

### Adicionado (2026-11-23) - Roubo de loja e Wiki
- `src/world/itensChao.js`: `tentarRoubarItemLoja` rouba item da loja sem pagar, remove do chão e marca `shopSystem.thief`.
- `src/ui/menuGround.js`: opção `Roubar` no contexto de item de loja.
- `src/world/shopSystem.js`: ajustes no spawn/identificação de lojista e guardas (Kecleon válido, sem spawn sem config).
- `src/turns/turnos.js`: lojista pacífico não ataca adjacente enquanto `shopSystem.thief` é falso; dedupe de logs de turno/dev.
- `src/entities/entidades.js`: fallback de animação quando PNG declarado no `AnimData.xml` está ausente no SpriteCollab.
- `wiki.html`, `src/wiki/wiki.css`, `src/wiki/wiki.js`: wiki inicial do projeto; lista de Pokémon exibe ícone do primeiro frame Idle (dir. baixo-esquerda/SO, row 7) extraído do SpriteCollab em runtime via canvas lazy-load; resolve `CopyOf` do AnimData e faz fallback de direção quando a sheet não tem row 7; usa manifesto `data/wiki_pokemon_icons.json` para evitar fetch de XML por ícone; carrega ícones em ordem da lista (topo para baixo) com concorrência limitada; `Iniciar-Jogo.cmd` abre wiki; `jogo.html` cache-busts atualizados.

### Adicionado (2026-11-23) - Wiki: pr?via de mapa e ?cones de Pok?mon
- `src/wiki/wiki.js`, `src/wiki/wiki.css`, `wiki.html`: modo Mapas mostra pr?via do tema usando sprites de tiles (`assets/tiles/temas/<tema>.png`, tema via `data/zone_floor_themes.json`), com parede/ch?o preenchendo o quadro e abertura horizontal de corredor (saltoParede 75 no sheet), fallback para ch?o quando o tema n?o tem bloco 3x3 de parede, e ?cones de Pok?mon (primeiro frame Idle SO) na tabela de spawns do mapa.

### Adicionado (2026-11-23) - Wiki: aba de Mapas
- `wiki.html`, `src/wiki/wiki.js`, `src/wiki/wiki.css`: novo modo "Mapas" na wiki listando zonas do `data/zone_spawns.json`; ao selecionar um mapa, a aba principal mostra Pok?mon que podem aparecer e a segunda aba mostra itens que podem aparecer (`data/item_spawns.json`), com busca por nome/id.

### Removido (2026-11-23) - HUD/DevTool: Ouro Recolhido e botão Testar VFX
- `jogo.html`: removida a exibição `OURO RECOLHIDO` do painel inferior, área do `#log` expandida para ocupar o espaço, e removido o botão `TESTAR VFX` do DevTool.
- `src/debug/dev.js`: removida a função `executarCheatTestarVfxAleatorio()` sem referências restantes.

### Corrigido (2026-11-23) - Sprite do lojista Kecleon invisível (só sombra)
- `src/world/shopSystem.js`: corrigida ordem de argumentos em `new InimigoSelvagem(...)` no spawn do lojista e dos guardas da loja. Antes passava `andarAtual` como `xmlConfigFunc` e o config de animação como `tatica`, fazendo o `Personagem` carregar sem folhas de animação (`sheetAtual` nulo) e exibir apenas a sombra procedural. Agora passa `() => xml` como config, `'shopkeeper'` como tática e `andarAtual` como nível.
- `jogo.html`: cache-bust de `shopSystem.js` atualizado.

### Corrigido (2026-11-23) - AnimDataLoader sem mapeamento para Nidoran/aliases
- `src/data/AnimDataLoader.js`: adicionados mapeamentos `nidoran`, `nidoran_f`, `nidoran_m`, `nidoran_halo` para `SpriteCollab/sprite/0029`/`0032`.
- `src/data/AnimDataLoader.js`: `obterCaminho` agora faz fallback por `id/dex` em `window.MONSTER_STATS`/`window.MONSTERS_GEN1`, cacheia o caminho e evita warning/substitute para espécies válidas fora do mapa hardcoded.
- `jogo.html`: cache-bust de `AnimDataLoader.js` atualizado.

### Alterado (2026-11-23) - Gen 2 e Gen 3 habilitadas no spawn
- `src/data/ZoneLoader.js`: `GERACOES_ATIVAS` agora inclui `[1,2,3]` (sprites disponíveis em SpriteCollab).
- `data/zone_spawns.json`: preenchidas chaves (`chave`) para entradas Gen 2/3, permitindo ativação pelo ZoneLoader.
- `jogo.html`: cache-bust de `ZoneLoader.js` atualizado.

### Corrigido (2026-11-23) - Correções de headless de skills/status/espécies/regen
- `src/entities/entidades.js`: adiciona `idleAnimName`, aliases compatíveis de HP (`hp`/`hpMaximo`/`vidaMaxima`) sincronizados com `hpAtual`/`obterVidaMaxima()`, sincronização de aliases em set/spawn; `InimigoSelvagem` deriva nível pelo andar quando nível não é informado (`2 + andar`) e expõe `expRecompensa`.
- `src/entities/player.js`: inicializa `hpAtual`/`window.heroiHP` com vida máxima real e sincroniza aliases de HP.
- `src/combat/statusEngine.js`: ao acordar/descongelar, força retorno para Idle (`forcar: true`) e limpa flags visuais de ação.
- `src/combat/combate.js`: STAB ajustado para `3/2` (alinhado à expectativa canônica do teste de dano).
- `tools/test_hitbox_headless.cjs`: compatibilizado com API atual `action/CombatAction`, carrega dados de hitbox/schema, aplica dano pendente de forma determinística no headless e ajusta caso Ember ao dado canônico (AreaAction cone, hitArea 1, range 2, targetAlignments 4).
- `tools/test_status_headless.cjs`: asserção de log de substituição de major status robusta a encoding.
- Validação: `node --check` nos arquivos JS tocados; `test_species_headless.cjs`, `test_regen_headless.cjs`, `test_status_headless.cjs`, `test_hitbox_headless.cjs` passando.



### Alterado (2026-11-23) - SpriteCollab como unica fonte de sprites
- `src/data/AnimDataLoader.js`: mapeia Gen 1-3 por nome para `SpriteCollab/sprite/<dex>`; fallback de `Substitute` em `SpriteCollab/sprite/0000`. Remove dependencia de `data/pokemon/`.
- `tools/import_spritecollab.py`: importacao salva direto em `SpriteCollab/sprite/<dex>/` e `SpriteCollab/portrait/<dex>/Normal.png` (layout por numeracao).
- `SpriteCollab/`: importadas/sincronizadas sprites Gen 2-3 (0152-0386) com AnimData.xml/offsets e retratos; `0000` para Substitute.
- `src/debug/dev.js`, `jogo.html`: referencias/cache-bust atualizados para SpriteCollab.

### Alterado (2026-11-23) - Kecleon usa sprite próprio no mercado
- `src/world/shopSystem.js`: lojista agora prioriza `Kecleon` (sprite canônico) em vez de fallback Ditto de teste; nome exibido como `Kecleon`.
- `tools/import_spritecollab.py`: corrigido `download_file` ausente para permitir download remoto quando o acervo local não tem o sprite.

### Corrigido (2026-11-23) - Kecleon não ataca antes de roubo; item desconhecido não é consumido
- `src/entities/pokemonai.js`: `WaitUntilMapStatusPlan` invertido para semântica canônica - enquanto o status de mapa não está ativo, retorna `WAIT`; quando ativo, libera os planos seguintes. Corrige lojista Kecleon atacando ao se aproximar antes de `thief`.
- `src/world/itensChao.js`: `_usarConsumivelGenerico` agora recusa IDs que não existem em `window.ITENS_PMDO`, evitando consumo de item desconhecido.
### Corrigido (2026-11-22) - Imunidade de tipo Planta a golpes de pó/sporo
- `src/combat/battleEventHandlers.js` e `src/combat/SkillLogic.js`: alvos do tipo Grass/Planta agora são imunes a golpes de pó/sporo (cotton_spore, magic_powder, poison_powder, powder, rage_powder, sleep_powder, spore, stun_spore). `powder_snow` não é tratado como pó.
- Aplicado nos handlers de status (StatusBattleEvent/State/Stack/Give) e no fluxo de dano do SkillLogic, com mensagem de imunidade.
### Adicionado (2026-11-22) - Tela de carregamento de áudio antes da seleção de líder
- `jogo.html`: adicionada `#tela-load` antes da tela de seleção de líder. O carregamento inicia automaticamente e, ao concluir, libera a seleção.
- `src/audio/audioManager.js`: novo `preparar()` aguarda `AudioContext` running, fetch/decode dos sons ativos e criação de BlobURLs; `_criarContexto()` ficou idempotente.
- Objetivo: reduzir falhas de áudio no início da partida por autoplay/corrida de decode.
### Corrigido (2026-11-22) - Vitaminas com aumento permanente
- `src/world/itensChao.js`: `boost_*` (Calcium/Protein/Iron/Zinc/Carbos/HP Up/Nectar) agora aplicam aumento permanente de stat base (+4, aproximação PMDO VitaminEvent), em vez de stage temporário.
- `src/entities/player.js`, `src/entities/entidades.js`: campo `velocidade` (stat Speed base) inicializado/recalculado por espécie/nível; Carbos aumenta `velocidade` permanentemente (+4), canônico `VitaminEvent(Stat.Speed,4)`. 


### Adicionado (2026-11-22) - Itens faltantes: consumíveis genéricos, caixas, TMs, equipáveis, apricorns, elixires
- `src/world/itensChao.js`: cobertura pragmática para itens que antes retornavam "ainda não pode ser usado".
- Consumíveis genéricos (`berry_`, `food_`, `herb_`, `gummi_`, `boost_`, `medicine_`, `elixir`): `EFEITOS_GENERICOS` gerado dos dados PMDO (cura, PP, full heal, status, stages, vitamina, gummi/EXP aproximado, level). Fallback seguro consome com mensagem quando sem efeito mapeado.
- `box_*`: abre e dá 1-2 itens aleatórios (pool pragmático). `tm_*`: usa `_usarTM` existente. `apricorn_*`: arremessável com mensagem segura (recrutamento não implementado). `machine_*`: mensagem segura. `held_`/`xcl_`/`evo_`/`key_`/`loot_`/`lost_`/`egg_mystery`/`empty`: equipar/usar seguro (aproximação).
- `elixir`/`max_elixir` adicionados aos efeitos genéricos de PP.
- `key` (id sem sufixo) incluído como item equipável/seguro.
- Validação: `node --check src/world/itensChao.js`; smoke headless (box, held equip, apricorn, berry genérica) OK.
### Corrigido (2026-11-22) - IA parada por verificação de armadilha
- src/entities/pokemonai.js: corrigido podePisarTileIA() que chamava 	ileBloqueadoPorArmadilhaRevelada() inexistente; o 	ry/catch fazia todos os tiles serem tratados como não pisáveis, impedindo ExplorePlan/vadiagem e fazendo inimigos caírem em WAIT. Adicionado método 	ileBloqueadoPorArmadilhaRevelada() para bloquear apenas armadilhas reveladas/visíveis/expostas.
- jogo.html: cache-bust de pokemonai.js atualizado para carregar a correção.

### Ajustado (2026-11-22) - Moeda no chão sem balão de valor
- `src/world/itensChao.js`: removido o balão/quantidade desenhado sobre moedas (`Money`) no chão; a coleta continua funcionando.

### Corrigido (2026-11-22) - Nome da Fruta Oran
- `src/data/itensPmdo.js` e `src/world/itensChao.js`: `berry_oran` renomeada de "Fruta Laran" para "Fruta Oran".


### Adicionado (2026-11-22) - Orbes de chão/utilidade e Pounce Wand
- `src/world/itensChao.js`: orbes de chão/utilidade implementadas (aproximação pragmática): `orb_trap_see` (revela armadilhas), `orb_trapbust` (remove armadilhas), `orb_luminous`/`orb_scanner` (revela layout do andar), `orb_trawl` (puxa itens), `orb_rollcall` (reúne aliados), `orb_weather` (clima aleatório, aproximação), `orb_invert` (limpa status de mapa, aproximação).
- `wand_pounce`: teleporta usuário para perto do alvo atingido.
- Fallback seguro/não implementado: `orb_escape`, `orb_fill_in`, `orb_one_room`.
- Validação: `node --check src/world/itensChao.js`; smoke headless floor orbs/pounce OK; `tools/test_itens_headless.cjs` passou.

### Adicionado (2026-11-22) - Orbes e Varinhas (base utilizável)
- `src/world/itensChao.js`: `orb_*` e `wand_*` reconhecidos como itens de **Usar** (não comestíveis, não duplicam Lançar). Adicionados handlers `usarOrb`, `usarWand`, resolução de alvos por TargetAlignments/range e mapeamento pragmático de efeitos.
- **Orbes com efeito mapeado**: petrify, slumber, totter, freeze, foe_hold, slow, halving, one_shot, spurn, stayaway, all_aim, all_dodge, endure, invisify, mobile, pierce, mirror, all_protect, cleanse (escape/sem efeito seguro: não consome).
- **Varinhas com efeito mapeado**: fear, slow, totter, vanish, warp, whirlwind, lob. Demais wands/orbes sem mapeamento retornam mensagem segura e não consomem.
- `jogo.html`: cache-bust `itensChao.js?v=20261122_orb_wand`.
- Validação: `node --check src/world/itensChao.js`; smoke headless orb_petrify (paralyze área) e wand_fear (flinch no alvo) OK.

### Adicionado/Ajustado (2026-11-22) - Sementes e ações de item
- `itensChao.js`: menu de ações evita redundância - ammo/arremessáveis simples mostram **Lançar** (não "Usar" duplicado); "Usar" fica para itens como orbes/TMs/wands; comestíveis mostram **Comer**.

### Adicionado (2026-11-22) - Sementes comestíveis e arremessáveis
- `src/world/itensChao.js`: sementes (`seed_*`) agora são **comestíveis e lançáveis** (PMDO: EdibleState/SeedState, UsageType 4). `podeComerInventario`/`podeLancarInventario` reconhecem sementes.
- Efeitos de sementes implementados (mapeamento pragmático): status (sleep/blinker/decoy/freeze), stat drops (vile: def/spDef -6), level +/- (doom/joy/golden), warp (warp/pure), e fallback seguro com mensagem para sementes complexas (blast/ban/last_chance/plain/reviver/spreader/training/vanish/hunger).
- Arremesso de semente aplica o efeito no alvo; comer aplica no usuário. Ammo continua sendo arremessado pelo "Usar".
- `jogo.html`: cache-bust `itensChao.js?v=20261122_throw_seed`.
- Validação: `node --check src/world/itensChao.js`; smoke headless 19 sementes (comer/lançar/efeitos sleep+vile) OK.

### Adicionado/Alterado (2026-11-22) - Itens arremessáveis (ammo) e remoção de Potion
- `src/world/itensChao.js`: `podeLancarInventario()` habilita lançamento para itens `ammo_*` (canônico PMDO: AmmoState/UsageType Throw). `obterAcoesItemInventario`/`lancarItemDoInventario` agora habilitam e executam "Lançar" para qualquer ammo, não só `ammo_stick`.
- `src/world/itensChao.js`: `usarItemArremessado()` generaliza `usarAmmoStick` (sprite do item, consumo inventário/equipado, dano aproximado BasePower 50 + flinch como fallback seguro PMDO). Mantida compatibilidade com `usarAmmoStick`.
- Removida `medicine_potion` dos efeitos consumíveis/TABELA de chão (`itensChao.js`), do teste headless e de `tools/traducoes_itens_pt.json`.
- Limitação: sementes/orbes/wands/apricorns e outros itens jogáveis canônicos ainda não têm semântica completa de arremesso/efeito ao acertar alvo.
- Validação: `node --check src/world/itensChao.js`; `node tools/test_itens_headless.cjs` (passou); smoke headless de ammo (9 tipos lançáveis, consumo/dano ok).

### Adicionado (2026-11-22) - Intrinsics Gen 1 (base canônica PMDO)
- `data/gen1_intrinsics_data.js`: dados compactados das 132 intrinsics usadas pelos 151 Pokémon da Gen 1, extraídos dos JSONs canônicos `third_party/PMDOSetup/PMDO/Data/Intrinsic/*.json` (PMDO 0.8.12), para uso em runtime.
- `data/gen1_species_intrinsics.js`: mapa Gen 1 espécie -> `Intrinsic1/2/3` canônicos, usado como fallback para atribuir intrinsic ao player/inimigos.
- `src/combat/abilities.js`: reescrito como motor data-driven de intrinsics Gen 1 (hooks de status, dano recebido/causado, precisão/acerto, contato/afterBeingHit, fim de rodada, queda de estágio, KO, clima/velocidade). Cobre eventos comuns do dump (Pinch, Multiply/Absorb/TypeImmune, PreventStatusCheck, StatChangeCheck, HitCounter etc.) com fallback seguro/no-op para eventos sem equivalente no motor.
- `src/combat/statusEngine.js`, `src/combat/statStages.js`, `src/combat/combate.js`, `src/combat/SkillLogic.js`: integração dos hooks de intrinsics (imunidade/bloqueio de status, queda de estágio, modificadores de dano/precisão, canHit).
- `src/entities/entidades.js`: registra `_ultimoAtacante`, dispara `onFoeFainted` ao morrer inimigo e preserva hooks `sturdySegura`/`afterBeingHit`.
- `src/entities/player.js`: resolve intrinsic natural do líder pelo mapa Gen 1 (fallback para mapeamento explícito dos starters).
- `src/turns/turnos.js`: aplica `tickEndTurn` das habilidades no fim da rodada.
- `jogo.html`: carrega os novos data scripts de intrinsics e atualiza cache-bust dos módulos de combate/entidades/turnos.
- Validação: `node --check` OK nos arquivos alterados. Limitação: cobertura pragmática; eventos específicos de mapa/IA/proximidade/itens ainda podem exigir hooks dedicados. Pendente validação manual no navegador (`Ctrl+F5`).

### Adicionado (2026-11-22) - Roadmap IQ / IQ Skills
- `ROADMAP.md`: novo item **8. Implementação de IQ / IQ Skills** (L), com explicação de IQ, ganho por Gummis/Nectar/Wonder Gummi/IQ Booster/Spinda Café, exemplos de IQ Skills (Grupo C/Charmander), impacto em jogador vs IA/aliado, contexto de Sentry Duty e plano de implementação por fases; numeração dos itens seguintes ajustada.

### Ajustado (2026-11-22) - Status do Roadmap
- `ROADMAP.md`: adicionada coluna **Status** no índice ranqueado; marcados como ✅ Concluído (3 Armadilhas, 5 Aliado seguidor), 🟡 Parcial/Em andamento (7 Inventário, 9 Refinamento Skills, 12 Dinheiro+loja); demais itens permanecem ⬜ Pendente.

### Adicionado (2026-11-22) - Tema do dungeon na HUD externa
- `src/world/dungeon.js`: `_aplicarPaletaHUDExterna` extrai paleta do tema aplicado e define CSS vars (`--hud-*`) no `documentElement`, sincronizando a HUD/layout fora do canvas com o tema do andar; fallback `_classico` restaura defaults.
- `jogo.html`: CSS vars/defaults e overrides para body, h1, canvas, log, faixa-comandos, minimap e painel externo; cache-bust de `dungeon.js`.
- Validação: `node --check` OK; smoke Playwright confirmou `data-tema-hud` e vars aplicadas.

### Ajustado (2026-11-22) - Fases 6/7/8 completas (escopo prático)
- **Fase 6:** TileEmitter best-effort em `playSkillTileFx`; HitCharAction/AbsoluteDelay/timing já integrados; limitações visuais por cenário documentadas.
- **Fase 7:** heurística leve de conservação de PP na seleção de skills; gates/posicionamento/geometria já integrados; limitações de calibração por cenário documentadas.
- **Fase 8:** `scripts/smoke-fase8-browser.js` adicionado; relatório auto de cobertura e validação estática mantidos.
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: Fases 6/7/8 marcadas completas (escopo prático/canônico).
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (Falhas: 0); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 8 (relatório auto de cobertura)
- `scripts/validar-parametros-skills.js`: gera `docs/RELATORIO-COBERTURA-FASE8-AUTO.md`.
- Relatório de cobertura atual registrado (138 tipos, 0 ausentes, 11 handlers aproximados, falhas 0).
- Validação: script OK.

### Ajustado (2026-11-22) - Fase 7 (IA imunidade)
- `src/entities/aiChoices.js`: golpes com efetividade 0 retornam valor 0 (evita escolher move imune).
- `jogo.html`: cache-bust `aiChoices.js`.
- Validação: `node --check` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 6 (HitCharAction ActionType/Process)
- `src/entities/entidades.js`: `receberDano` resolve `hitCharAction.ActionType/Process/anim` com fallback Hurt seguro.
- `jogo.html`: cache-bust `entidades.js`.
- Validação: `node --check` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 6 (HitCharAction hook)
- `src/entities/entidades.js`: `receberDano` aceita `opcoes.hitCharAction` (override seguro de pose); `_resolverDanoDoStrike` repassa `hitCharAction` da ficha.
- `jogo.html`: cache-bust `entidades.js`.
- Validação: `node --check` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 completa (escopo prático)
- `src/combat/battleEventHandlers.js`: redução de aproximações (44→13 flags / 11 handlers únicos) com melhorias em item/elemento/clima/status/disable/knock/map/judgment/transform-fluxos; remanescentes documentados por subsistemas ausentes.
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: Fase 5 marcada como completa (escopo prático/canônico).
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 0 ausentes, NOOP_SEGURO vazio, 11 handlers aproximados); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 8 (validação ampliada)
- `scripts/validar-parametros-skills.js`: reporta aproximações por handler, checa wiring Fase 6/7 (absoluteDelay/screenMovement/STAB/gate) e resumo de falhas.
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: status Fase 8 atualizado.
- Validação: script OK (Falhas: 0); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 7 (IA dano esperado)
- `src/entities/aiChoices.js`: pontuação ofensiva inclui precisão, STAB e strikes (aprox. leve) além de BP*efetividade.
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: Fases 6/7 atualizadas.
- `jogo.html`: cache-bust `aiChoices.js`.
- Validação: `node --check` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 6 (BattleFX delay/AbsoluteDelay em intro/hit/explosion intro)
- `src/effects/effectManager.js`: `introFx` e `explosion.introFx` respeitam `delay/absoluteDelay` com acumulação segura; `hitFx` aplica `delay/absoluteDelay` sobre `lagBehind`.
- `jogo.html`: cache-bust `effectManager.js`.
- Validação: `node --check` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 6 (BattleFX AbsoluteDelay)
- `src/effects/effectManager.js`: PreActions e ActionFX respeitam `absoluteDelay` (offset absoluto vs relativo); ActionFX screenMovement/sound/emitters agendados pelo delay calculado.
- `tools/export_emitter_fx.js`: exporta `absoluteDelay` em PreActions.
- `jogo.html`: cache-bust `effectManager.js`.
- Validação: `node --check` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (refinos pequenos)
- `src/combat/battleEventHandlers.js`: `SetItemStickyEvent` limpa sticky sem item; `SynchroTypeEvent` expõe `ctx.syncedTypeMatch`.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (ChipDamageEvent)
- `src/combat/battleEventHandlers.js`: `ChipDamageEvent` suporta `Silent`, fallback `hp` e passa opções ao `receberDano`.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (habilidades: change/reflect/swap/remove)
- `src/combat/battleEventHandlers.js`: ChangeTo/Reflect/Swap/RemoveAbilityEvent sincronizam `intrinsic/ability/habilidade` e usam fallback seguro de alvo.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (SpiteEvent)
- `src/combat/battleEventHandlers.js`: `SpiteEvent` sincroniza PP via `skillSchema.definirSlotSkill` quando disponível.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (KnockMoneyEvent)
- `src/combat/battleEventHandlers.js`: `KnockMoneyEvent` também tenta reduzir dinheiro em alvo não-líder quando campos `ouro/dinheiro/money` existem; líder continua usando `window.ouro`.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 44 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (Mimic/Sketch)
- `src/combat/battleEventHandlers.js`: `MimicBattleEvent` e `SketchBattleEvent` sincronizam PP/instância via `definirSlotSkill` ao copiar move.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 43 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (UseFoeItem respeita sticky)
- `src/combat/battleEventHandlers.js`: `UseFoeItemEvent` bloqueia quando item do holder é sticky.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 43 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (Bestow/LandItem)
- `src/combat/battleEventHandlers.js`: `BestowItemEvent` respeita `itemSticky` do usuário e limpa flag ao transferir; `LandItemEvent` mantido com fallback seguro.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 43 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (CounterDisableBattleEvent)
- `src/combat/battleEventHandlers.js`: `CounterDisableBattleEvent` tenta `statusEngine.aplicarStatus(disable, {slot})` antes do fallback por instância.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 43 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (item sticky em fluxos de item)
- `src/combat/battleEventHandlers.js`: Drop/Knock/Steal/Destroy/SwitchHeld/Beg respeitam `itemSticky` (retorno `item_sticky`); helper `_itemSticky/_removerItemEquipado` centraliza checagem.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 42 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (Prepare/PassJudgment melhorados)
- `src/combat/battleEventHandlers.js`: `PrepareJudgmentEvent` lê TypePair e escaneia equipado/inventário para montar `ctx.judgmentElements` e strikes; `PassJudgmentEvent` aplica elemento por strike com fallback seguro.
- `jogo.html`: cache-bust `battleEventHandlers.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK (138/138, 42 aproximações); smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 5 (invoked move + telemetria)
- `src/combat/SkillLogic.js`: invoked move preserva `invokedMoveOriginalId` e marca `ctx.invokedMove`; PP permanece cobrado da skill original (sem double-charge, aproximação documentada).
- Telemetria `battleEventDispatcher.relatorioCobertura()` validada em smoke Playwright.
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: Fase 5 atualizada com progresso e pendências restantes (42 handlers aproximados).
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 3/4 (fidelidade param-a-param, escopo prático)
- `src/combat/attackArea.js`: AreaAction aplica HitOffset no centro (alvos/tiles); ThrowAction respeita Coverage (Single/Line/WideAngle) em alvos e tiles; suporte a centro HitOffset em cone/cross/sides.
- `src/combat/SkillLogic.js`: timing inclui `lagBehind` do hitbox e `linger`; atraso de dano considera linger; Dash snapBack respeita rota/invest/ficha.hitbox além do statusEngine.
- Fase 4: BEFORE_EXPLOSIONS/ON_HIT_TILES já despachados; handlers de RemoveItem/RemoveTrap/RemoveTerrain/RemoveTerrainState presentes; interações cobertas por fallback seguro.
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: Fases 3/4 atualizadas para completas (escopo prático/canônico), com lacunas visuais/timing fino delegadas à Fase 6/8.
- `jogo.html`: cache-bust de `attackArea.js` e `SkillLogic.js`.
- Validação: `node --check` OK; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.

### Ajustado (2026-11-22) - Fase 1 completa (fluxos forçados/item + matriz)
- `src/combat/skillSchema.js`: `podeUsarSkill` aceita `forcado/ignorarRestricoes/ignorarStatus`; fluxos forçados ignoram restrições de instância/voláteis quando explícito, sem permitir skill inexistente/não liberada.
- `src/combat/SkillLogic.js`: gate unificado recebe opções forçadas; fallback legado respeita opções forçadas.
- `src/world/itensChao.js`: restauração de PP sincroniza via `definirSlotSkill`; adicionado TM mínimo (`_usarTM`) com resolução por nome, ensino, sincronização de instância/PP e equipagem em slot livre.
- `docs/MATRIZ-CAMPOS-SKILL-CANONICO-INTERNO-FALLBACK.md`: matriz expandida para cobertura completa canônico→interno→fallback (metadados, BattleData, SkillStates, TargetAlignments, Hitbox/Explosion, runtime/forçados/itens, eventos/FX).
- `docs/PLANO-IMPLEMENTACAO-PARAMETROS-SKILLS-2026-11-15.md`: Fase 1 marcada como completa no escopo solicitado; load/save descartado por decisão do usuário.
- `jogo.html`: cache-bust de `SkillLogic.js`, `skillSchema.js` e `itensChao.js`.
- Validação: `node --check` nos JS alterados; `scripts/validar-parametros-skills.js` OK; smoke Playwright sem erros de console.




### Ajustado (2026-11-21) - Fase 3 hitbox (Wave wide, parcial)
- `src/combat/attackArea.js`: WaveMotionAction com `wide` agora aplica aproximacao de area lateral (alvos/tiles adjacentes perpendiculares) em obterAlvosAfetados e tilesDoHitbox.
- `jogo.html`: cache-bust de `attackArea.js`.
### Ajustado (2026-11-21) - Auditoria Fase 3/4 (hitbox/explosao, parcial)
- `src/combat/skillSchema.js`: normalizacao passa a preservar `wide`, `linger`, `hitOffset` e `snapBack` do hitbox full (Fase 3).
- Auditoria: `attackArea.js`/SkillLogic ja cobrem boa parte de TargetAlignments, Area/Projectile/Dash/Throw/Offset, rays/boomerang/stopAtHit/stopAtWall/wideAngle/lagBehind, ExplosionData range/speed/hitTiles/targetAlignments e ON_HIT_TILES/BEFORE_EXPLOSIONS. Faltam fidelidade completa de timing/FX/TileEmitter/PreActions/ActionFX/HitOffset em todos os subtipos e bateria de cenarios.
### Ajustado (2026-11-21) - Parametros de skills Fase 1 (usabilidade canonica unica)
- `src/combat/skillSchema.js`: adicionada `podeUsarSkill` unificada (enabled/sealed/released/PP + volateis taunt/encore/disable via statusEngine), com retorno `ok/pode/motivo`.
- `src/combat/SkillLogic.js`, `src/input/controles.js`, `src/entities/entidades.js`, `src/entities/aiChoices.js`: passaram a usar a checagem unificada para gate de uso/seleção de skill.
- UI: `src/ui/menuHabilidades.js` e `src/ui/skillWheel.js` exibem estado de usabilidade (PP/SEL/OFF/N-A/TAUNT/ENC/DIS/BLOQ) pelo mesmo gate.
- `jogo.html`: cache-busts atualizados.
- Validacao: `node --check` nos arquivos alterados.

### Ajustado (2026-11-21) - Fase 1/8 (slots runtime e telemetria)
- `src/combat/skillSchema.js`: adicionados helpers `obterSlotSkill`/`definirSlotSkill` (modelo incremental SkillNum/Charges/Enabled/Sealed por instância).
- `src/entities/player.js`, `src/entities/entidades.js`: inicializam `skillInstances`.
- `src/combat/battleEventDispatcher.js`: `relatorioCobertura()` para telemetria de handlers/fallbacks (Fase 8).
- `src/combat/SkillLogic.js`: `actionFxDelay` (hitbox/fx) somado ao intro timing canonico (aproximacao segura).
- `src/combat/battleEventHandlers.js`: GroupEvent despacha BaseEvents; 14 tipos ausentes receberam fallback seguro; semântica real adicionada para SetAccuracyEvent, SingleStrikeEvent, NoPierceEvent e MultiplyDamageEvent (aproximação segura). Script `scripts/validar-parametros-skills.js` (138/138 tipos Event registrados).
- Fase 1: `SkillLogic._cobrarCargas` sincroniza `skillCharges/skillInstances`; player/entidades/itensChao sincronizam cargas em instâncias; gate unificado já cobre Enabled/Sealed/PP/voláteis.
- Fase 3/5: `SkillLogic` aplica `ctx.hitboxOverrides` (ex.: NoPierceEvent) no cálculo de hitbox/AoE sem mutar ficha compartilhada.
- Fase 3: `attackArea.calcularRotaDash` respeita overrides de `stopAtHit/stopAtWall/wideAngle` da ficha/hitbox.
- Fase 5: handlers aproximados para Drop/Knock/Steal/DestroyItemEvent usando `equipadoItem` e `itensChaoManager.largarItemNoChao`.
- Fase 5: semântica aproximada para RemoveAbilityEvent, RemoveElementEvent e KnockMoneyEvent (safe fallback quando sem suporte).
- Fase 5: semântica aproximada para ChipDamageEvent, PainSplitEvent e SpiteEvent.
- Fase 5: semântica aproximada para ChangeToElementEvent, SynchroTypeEvent, WeatherDifferentEvent, SwitcherEvent, RandomWarpEvent, SpeedSwapEvent e SwapAbilityEvent (fallbacks seguros).
- Fase 5: semântica aproximada para ItemRestoreEvent, BestowItemEvent e LandItemEvent (equipado/inventário/chão, com guards).
- Fase 3/4: `attackArea` passa a expor `lagBehindTime/snapBack/wideAngle` na rota do Dash e aplica `HitOffset` em `AttackAction` (offset absoluto do usuário, quando presente).
- Fase 5: aproximação para MirrorMoveEvent, StrongestMoveEvent e RandomMoveEvent (ctx.invokedMoveId/invokedFicha; invocação real ainda pendente).
- Fase 7: `aiChoices.valorMove` agora penaliza friendly-fire também em moves de status que atingem inimigos (retorna 0 se AoE atingir aliado).
- Fase 5: `SkillLogic` consome `ctx.invokedMoveId/invokedFicha` (aprox.) para trocar a skill durante o pipeline; PP já cobrada da skill original (limitação documentada).
- Fase 5: `UseFoeItemEvent` aproximado via `itensChaoManager.usarItemEquipado` com guarda/restauração de item equipado.
- Fase 5: `FoulPlayEvent` aproximado - usa Atk/SpAtk e estágios do alvo no cálculo de dano (flag temporária limpa por strike).
- Fase 5: `SwitchHeldItemEvent` aproximado - troca `equipadoItem` entre usuário e alvo com guards.
- Fase 5: `BegItemEvent` aproximado - rouba item do alvo, substitui equipado do usuário e larga item anterior no chão.
- Fase 5: `WarpAlliesInEvent` aproximado - teleporta aliados próximos para tiles livres ao redor do usuário.
- Fase 5: `CounterDisableBattleEvent` aproximado - desabilita último slot/skill usado no alvo via `skillInstances`.
- Fase 5: `MapOutRadiusEvent` aproximado - revela tiles no minimap dentro do raio.
- Fase 5: `SetItemStickyEvent` aproximado - marca `itemSticky` no alvo quando há item equipado.
- Fase 5: `ElementDifferentUseEvent` aproximado - aplica NewData/Hitbox/Explosion no contexto quando o usuário tem o elemento.
- Fase 5: `BideOrReleaseEvent` aproximado - integra com `acumulaBiding` existente (carregar/liberar).
- Fase 5: `PrepareJudgmentEvent/PassJudgmentEvent` aproximados (sem sistema de placas; contexto seguro).
- Fase 5: `ReflectElementEvent` aproximado - usuário adota tipos elementais do alvo.
- Fase 5: `NatureElementEvent` aproximado - altera tipo do usuário conforme TerrainPair/map status.
- Fase 5: `NatureSpecialEvent` aproximado - seleciona evento por TerrainPair/NaturePair e despacha via aplicarUmEvento.
- Fase 5: `NatureMoveEvent` aproximado - seleciona move por TerrainPair/NaturePair e usa ctx.invokedMoveId.
- Fase 5: `HeldItemMoveEvent` aproximado - move item equipado para ctx.item e desequipa usuário.
- Fase 5: `SkyDropStatusBattleEvent` aproximado - aplica status principal e alternativo via aplicarStatusEm.
- Fase 5: `MimicBattleEvent` aproximado - copia último move do alvo para slot atual do usuário.
- Fase 5: `SketchBattleEvent` aproximado - copia último move do alvo para slot atual do usuário (marcado sketched).
- Fase 5: `TransformEvent` aproximado - copia tipos/sprite/nome de referência do alvo (aproximação segura).
- Fase 5: `ChargeCustomEvent` aproximado - registra dados alternativos de carga no contexto.
- Fase 5: `SkillLogic` consome dados alternativos de contexto (Weather/ElementDifferent/ChargeCustom) para element/category/hitRate/basePower/hitbox/explosion.
- Fase 5/8: `NOOP_SEGURO` limpo (0 entradas) e `scripts/validar-parametros-skills.js` ampliado com checagens de wiring/aproximações.
- Fase 3/4: `OffsetAction` aplica `HitOffset` absoluto quando sem alvo principal.
- `jogo.html`: cache-busts atualizados.
- Validacao: `node --check` nos arquivos alterados; smoke Playwright sem erros de console.

### Ajustado (2026-11-21) - Parametros de skills Fase 5 parcial (battle events/BEFORE_HITS) (commit e9da862)
- `src/combat/battleEventHandlers.js`: adicionados handlers canonicos/fallback seguros (PMDC/RogueEssence) para eventos faltantes de maior impacto: `StatusNeededEvent`, `WeatherRequiredEvent`, `DistanceOnlyEvent`, `FlipCategoryEvent`, `HiddenPowerEvent`, `ItemPowerEvent`, `StatusPowerEvent`, `MajorStatusPowerEvent`, `HPBasePowerEvent`, `WeightBasePowerEvent`, `BrineEvent`, `AcrobaticEvent`, `RevengeEvent`, `TipPowerEvent`, `DistanceDropEvent`, `AllyBasePowerEvent`, `SpeedPowerEvent`, `WeightCrushBasePowerEvent`. Eventos complexos/raros sem suporte completo recebem fallback seguro rastreavel (`noop`, `fallback_seguro_pendente`) para reduzir `semHandlerPorTipo` sem quebrar combate.
- `src/combat/SkillLogic.js`: dispatch de `BEFORE_HITS` em `calcularDanoDeStrike`, permitindo que handlers ajustem `basePower`/cancelamento de acerto por contexto; guardas `basePowerInline`/`hpBasePowerInline` evitam dupla aplicacao com modificadores ja tratados inline.
- Cobertura de tipos: varredura em `data/skills_battle_data.json` indica 122/122 `$type` de battle events com handler registrado em `battleEventHandlers.js` (parte com semantica completa, parte com fallback seguro `noop`/aproximacao rastreavel: ChangeToAbility/ReflectAbility/SwapAbility, FutureAttack, RepeatStrike, KnockOutNeeded etc.).
- Limitacoes: presenca de handler nao significa paridade semantica completa. `SkillLogic` nao despacha `ON_HITS/AFTER_ACTIONS/ELEMENT_EFFECTS` em todos os pontos (entidades.js ja despacha parte no fluxo de acao); basePower scaling em BEFORE_HITS e aproximacao linear. Faltam Fases 1-4/6-8: modelo unico de skill/PP/usabilidade, matriz hitbox/explosao param-a-param, BattleFX/emitters/poses completos, consumo IA e bateria de regressao. Validacao: `node --check src/combat/battleEventHandlers.js src/combat/SkillLogic.js src/entities/entidades.js`.


﻿### Adicionado (2026-11-20) - Táticas/planos de IA canônicos faltantes (PMDO 0.8.12/PMDC, aproximações fiéis)
- `src/entities/pokemonai.js`: adicionadas/compostas táticas e planos canônicos faltantes com integração ao motor existente (`AITactic`/`processarTurno`, `AIChoiceEngine`, `AttackFoesPlan`/Explore/Follow): `wander_smart`, `slow_wander`, `patrol`, `slow_patrol`, `fleeing`, `fleeing_legendary`, `super_flee_stairs`, `lurker`, `stalker`, `loot_guard`, `mission_target`, `lead_boss`, `boss` (separada de `staged_boss`), `shuckle`, `tit_for_tat`, `shopkeeper`, `moon_dance`. Novos planos: `WaitPeriodPlan` (`turnos.numeroRodada % Turns == 0`), `StayInRangePlan` (âncora `_iaHomeGrid`, MAX_RANGE 4), `AvoidFoesCornerPlan`/`AvoidAlliesPlan`, `PreBuffPlan`/`LeadSkillPlan` (aproximações por `last_used_move_slot`/slot utilizável), `StalkerPlan` (suspeita por `last_targeted_by`/dano; DarkRange), `FleeStairsPlan` (`window.escadaGrid`/`dungeon.mapaAtual.escada`, HP*Factor<MaxHP), `WaitUntilMapStatusPlan` (aproximação: só bloqueia se `mapStatus`/flag existir; sem suporte real de `thief` não trava), `CultDancePlan` (aproximação: orbita item `evo_moon_stone` se existir no chão; sem item/infra cai para planos seguintes).
- `src/entities/pokemonai.js`: `WaitUntilAttackedPlan` agora distingue `last_targeted_by` (`foiAlvejado`) de `was_hurt_last_turn` (`_foiFeridoUltimoTurno`) para `tit_for_tat`.
- `src/entities/entidades.js`: inicializa âncora/flags canônicas de IA (`_iaHomeGrid`, `_foiFeridoNesteTurno`, `_foiFeridoUltimoTurno`, `_ultimoSlotUsado`); `receberDano` marca `_foiFeridoNesteTurno`.
- `src/turns/turnos.js`: rotação de dano por turno no fim da rodada (`_foiFeridoUltimoTurno = _foiFeridoNesteTurno; _foiFeridoNesteTurno = false`), preservando `foiAlvejado` como `last_targeted_by` sticky.
- `jogo.html`: cache-bust atualizado para `turnos.js`, `entidades.js` e `pokemonai.js`.
- Limitações/aproximações: `shopkeeper` sem economia/loja real; `mission_target`/`loot_guard` sem missão/resgate completo; `CultDancePlan` depende de item-âncora; `WaitUntilMapStatusPlan` depende de suporte de `mapStatus`/flag (`thief` não implementado); `PreBuffPlan`/`LeadSkillPlan` são aproximações conservadoras (sem classe C# local no third_party); mobilidade restrita secundária de `mission_target/super_flee_stairs` não modelada totalmente.

### Ajustado (2026-11-22) - Drop de itens no ch?o mais robusto (PMDO, aproxima??o)
- `scripts/gerar_item_spawns.cjs` + `data/item_spawns.json`: extra??o can?nica de `ItemSpawnZoneStep`/`MoneySpawnZoneStep`/`TerminalSpawnStep(MoneyDivSpawner)` dos `Data/Zone` do PMDO (48 zonas), com categorias/rates/faixas por piso e par?metros de dinheiro.
- `src/data/ZoneLoader.js`: carrega `data/item_spawns.json` em best-effort e exp?e `itemSpawnsDoAndar(zona, andar)`.
- `src/world/itensChao.js`: `spawnDoAndar` usa spawn can?nico por zona/piso quando dispon?vel; fallback local mant?m compatibilidade. Itens sorteados por categoria/rate/faixa de piso; dinheiro spawna como pilhas `Money_Yellow` no ch?o e ? coletado ao pisar (+Poke, atualiza HUD). Render mostra valor das pilhas.
- `jogo.html`: cache-bust `ZoneLoader.js` e `itensChao.js`.
- Valida??o: `node --check` OK; `node tools/test_itens_headless.cjs` OK (fallback compat?vel). **Aproxima??o:** DueSpawnStep/RandomSpawnStep/TerminalSpawnStep de coloca??o por sala/conectividade n?o reproduzidos 1:1; quantidade alvo e pilhas de dinheiro s?o heur?sticas jog?veis; ModStates de dinheiro ignorados.

### Ajustado (2026-11-22) - Loja (B1F, tapete can?nico e NPC teste SpriteCollab)
- `src/world/shopSystem.js`: loja pode aparecer no andar 1 (`andar >= 1`, chance 22%) para facilitar testes; lojista usa fallback priorizando `Ditto` do SpriteCollab (`SpriteCollab/sprite/0132`) quando Kecleon n?o tem asset local, mantendo flags `_shopkeeper/team/taticaId` (teste visual; can?nico final deve usar Kecleon real).
- `src/world/dungeon.js`: overlay da loja agora desenha `assets/object/Tile_Shop.png` (tapete `area_shop`, refer?ncia PMDO `Data/Tile/area_shop.json`/`ShopStep.cs`) com fallback visual.
- `jogo.html`: cache-bust de `shopSystem.js` e `dungeon.js`.
- Valida??o: `node --check` OK; smoke Playwright OK (boot, gera??o de loja B1F, lojista presente, compra sem/com ouro, menu `item_loja`, mapStatus shopping/thief, tick de loja sem crash).

### Adicionado (2026-11-21) - Loja can?nica m?nima vi?vel (PMDO/PMDC, aproxima??o)
- `src/world/shopSystem.js` (novo): sistema m?nimo de loja inspirado em `ShopStep.cs`, `shop_security.json`/`shopping.json`/`thief.json`, `InitShopPriceEvent`/`EndShopEvent` e scripts `ThiefCheck`/`ShopCheckout`/`SetShopkeeperHostile`. Mant?m ?rea de loja, itens com pre?o, carrinho (`amount/cart`), compra ao coletar, detec??o de sa?da sem pagar, estado `thief`, hostiliza??o do lojista Kecleon e spawn de guardas Kecleon.
- `src/data/precosItensPmdo.js` (novo, gerado): tabela de pre?os can?nicos `Price>0` extra?da de `third_party/PMDOSetup/PMDO/Data/Item/*.json` (2438 itens).
- `src/world/dungeon.js`: overlay visual simples da ?rea da loja sobre o piso (`_desenharLoja`), aproximando `area_shop` enquanto n?o h? EffectTile engine completa.
- `src/world/itensChao.js`: coleta em tile de loja verifica ouro/pre?o, cobra compra, abre contexto `item_loja` quando aplic?vel e preserva rollback em falha.
- `src/entities/entidades.js`: l?der notifica `shopSystem.onLiderMove` ap?s pickup/movimento para integrar entrada/sa?da da ?rea de loja.
- `src/turns/turnos.js`: tick de fim de rodada chama `shopSystem.tickFimRodada` para spawn peri?dico de guardas durante `thief`.
- `src/entities/pokemonai.js`: lojista Kecleon n?o ? tratado como inimigo antes de `thief` (aproxima??o para NPC de loja no motor atual).
- `src/ui/menuGround.js`: novo contexto `item_loja` com op??o de compra e exibi??o de pre?o.
- `src/ui/hud.js`: HUD mostra carrinho da loja quando ativo.
- `src/world/mapStatus.js`: aceita estados simples `shop_security`/`shopping`/`thief` para integra??o com IA/UI m?nima.
- `jogo.html`: wiring/cache-bust dos novos scripts e gera??o da loja ap?s spawn de itens/armadilhas ao iniciar/descer andar.
- **Limita??es/aproxima??es**: sem EffectTile `area_shop` real no motor de tiles; sem `ShopStep` completo/temas de cat?logo PMDO; checkout autom?tico simplificado (compra imediata ao coletar; sa?da sem pagar marca `thief`); venda limitada/indireta; sem di?logo completo de lojista/menus de compra-venda can?nicos; guardas usam spawn simplificado de Kecleon; sem persist?ncia completa de `ShopSecurityState/MapIndexState`; valida??o manual no navegador pendente (`Ctrl+F5`).

### Corrigido (2026-11-20) - HP do líder dessincronizado em cura/dreno (Leech Seed)
- Corrigida dessincronia entre `window.heroiHP` (HUD/global) e `hpAtual`/`hp` do líder que podia fazer curas e drenagens (ex.: Leech Seed curando o usuário) recalcularem o HP a partir de um valor stale/incorreto, resultando em queda abrupta de vida em situações intermitentes (inclusive após reviver/restaurar estado).
- `src/entities/entidades.js`: `_hpAtualDe` passa a priorizar o espelho canônico do líder (`window.heroiHP`) e ressincroniza `hpAtual`/`hp` quando há divergência; `_setHP` mantém o espelhamento consistente.
- `src/entities/player.js`: `receberDano` passa a descontar dano a partir do HP canônico atual (`_hpAtualDe`) em vez de subtrair diretamente de um espelho possivelmente stale.
- `src/combat/statusEngine.js`: `curarAlvo` aplica defesa contra leitura stale do HP do líder antes de calcular/aplicar a cura.
- `src/combat/skillEffects.js`: leitura/escrita de HP alinhadas ao valor canônico do líder.
- `jogo.html`: cache-bust de `statusEngine.js`, `skillEffects.js`, `entidades.js` e `player.js`.
- Validação: `node --check` em `src/entities/entidades.js`, `src/entities/player.js`, `src/combat/statusEngine.js`, `src/combat/skillEffects.js`. Pendente validação no navegador (`Ctrl+F5`) no cenário reportado (Leech Seed com HP baixo, inclusive após reviver).
- `src/turns/turnos.js`: correção de compatibilidade na checagem de resoluções de ação pendentes (`_temResolucaoAcaoPendente` -> `temResolucaoAcaoPendente` com fallback) para evitar erro em runtime durante monitoramento de conclusão de turno/NPC. Validação: `node --check src/turns/turnos.js`.
- `src/entities/aiChoices.js`: correção em `AIRangeCalculator.fillRangeTargets` (chamada incorreta `AIChoiceEngine.canHitTarget` -> `AIRangeCalculator.canHitTarget`) que impedia o cálculo de tiles de posicionamento tático. Validação: `node --check src/entities/aiChoices.js`.
- `jogo.html`: cache-bust atualizado para `turnos.js` e `aiChoices.js` (`v=20261120_fase4_teste_fix`).

### Corrigido (2026-11-20) - Turno aguarda resolução completa de ataques/projéteis
- `src/entities/entidades.js`: adiciona rastreamento de resoluções assíncronas de ação no ator (`_resolucoesAcaoPendentes`, `iniciarResolucaoAcaoPendente`/`concluirResolucaoAcaoPendente`/`temResolucaoAcaoPendente`), com inicialização e limpeza no ciclo de vida, para que o turno só avance quando impactos/efeitos em voo concluírem.
- `src/combat/SkillLogic.js`: `_dispararArremessoDeGolpe` passa a registrar pendência ao disparar arremesso/projétil e a concluir no `onLanding` (com `finally` e fallback se o disparo falhar), mantendo sincronizado o encerramento do efeito com a aterrissagem.
- `src/turns/turnos.js`: conclusão de turno de NPCs/aliados e do jogador passa a considerar ação de combate/projétil pendente (`action` não aplicada, `travadoNoAtaque`, animação/estado de ataque, charge/dash e resoluções assíncronas). Aliados não liberam mais o turno imediatamente quando há ataque/efeito pendente (ex.: projétil como String Shot), aguardando o impacto antes do próximo ator agir, sem snap do walk do aliado quando não aplicável e com fallback de segurança contra travas.
- `jogo.html`: cache-bust de `SkillLogic.js`, `turnos.js` e `entidades.js` (`20261120_turno_resolucao_acao`).
- Validação: `node --check` em `src/entities/entidades.js`, `src/combat/SkillLogic.js` e `src/turns/turnos.js`. Pendente validação no navegador (`Ctrl+F5`) para projéteis/arremessos (aliado e inimigo), multi-hit, *miss*, *charge/dash* e ausência de regressões/travas de turno e animação.

### Ajustado (2026-11-20) - Ritmo de turnos mais rápido sem inimigos por perto
- `src/turns/turnos.js`: acelera o avanço de turnos fora de perigo e, em especial, movimentos puros de NPCs (andar sem usar skill/ataque e sem resolução pendente): conclui em milissegundos (snap imediato de inimigos quando seguro; aliados avançam o turno sem snap visual). Ações/skills, projéteis/hits em resolução, charge/dash e situações de ameaça imediata continuam aguardando a conclusão correta.
- `jogo.html`: cache-bust de `turnos.js` (`20261120_turno_andar_ms`).
- Validação: `node --check src/turns/turnos.js`. Pendente validação no navegador (`Ctrl+F5`) para fluidez fora de combate e ausência de regressões na resolução de ataques/projéteis.

### Ajustado (2026-11-20) - Turnos de movimento puro em lote (fast-batch canônico)
- `src/turns/turnos.js`: fora de perigo/ameaça imediata (`_podeAvancoRapidoGlobal`), turnos de NPC que resultam em movimento/espera trivial (sem skill/ataque, sem `action` pendente, sem `travadoNoAtaque`, sem charge/dash e sem resolução assíncrona/projétil) passam a ser resolvidos em lote no mesmo ciclo (`processNext`), sem monitor/RAF/`setTimeout` por ator e sem spam de log por ator, aproximando o ritmo do PMDO/RogueEssence. O lote para e volta ao fluxo normal ao chegar no turno do jogador ou ao encontrar ação/efeito que exija espera; fechamento de rodada, tiers/facções e consumo de turno preservados.
- `jogo.html`: cache-bust de `turnos.js` (`20261120_turno_batch_ms`).
- Validação: `node --check src/turns/turnos.js`. Playwright (B1F, Bulbasaur, 5 inimigos + 1 aliado, sem inimigos por perto/ameaça, só wait/andar, 10 ciclos, rodadas 1→11): ciclo médio **~11,44 ms** (mín. 2,1 ms, máx. 17,8 ms), **60/60 turnos de NPC** concluídos em lote/imediato (0 em espera/monitor), todos triviais (movimento/espera sem ação pendente), sem erros de console. Validação em navegador real pelo usuário ainda recomendada, inclusive para cenários com skill/projétil/combate.
- **Correção visual (2026-11-20):** inimigos visíveis/relevantes (`_npcEhRelevanteVisualmente`) não são mais *snapados* em movimentos puros concluídos em lote/rápido — o turno avança logicamente em milissegundos, mas a animação de walk é preservada em paralelo (snap mantido apenas para inimigos fora de relevância visual e nunca para aliados). `jogo.html` cache-bust `turnos.js?v=20261120_turno_batch_walkvis`. Pendente validação visual no navegador.

### Corrigido (2026-11-20) - SelfStatusRange canônico no wander_normal
- `src/entities/pokemonai.js`: `AITactic.WANDER_NORMAL` (AttackFoesPlan) passa a usar `statusRange: 0` e `selfStatusRange: 4`, conforme `Data/AI/wander_normal.json` do PMDO (v0.8.12) e semântica do PMDC (`SelfStatusRange`: self-buffs só considerados quando há oponente dentro do alcance configurado, salvo `AbandonRangeOnHit`). Corrige uso de skills de auto-buff (ex.: Harden em Metapod/Kakuna) quando o líder/oponente está longe.
- `src/entities/entidades.js`: `_escolherSkillDeCombate` agora respeita gates de range da tática (self/status/attack range, incluindo `selfStatusRange`) também nos fallbacks, evitando que self-buffs como Harden sejam escolhidos quando o oponente está fora do range canônico.
- `jogo.html`: cache-bust de `pokemonai.js` (`20261120_selfstatusrange_canonico`) e `entidades.js` (`20261120_selfstatusrange_fallback`).
- Validação: `node --check src/entities/pokemonai.js src/entities/entidades.js`. Pendente validação no navegador.

### Ajustado (2026-11-21) - Paridade IA: mobilidade restrita e gates de planos
- `src/entities/pokemonai.js`: planos/pathing respeitam `restrictedMobilityTypes`/`restrictMobilityPassable` (PMDC `AIPlan`) quando presentes; `podePisarTileIA` centraliza chão caminhável, armadilha revelada e restrição de mobilidade (fallback para terrenos futuros `water/lava/abyss/void`/`mobility`/`blockType`). `ExplorePlan`, `WaitPlan`, `FollowLeaderPlan`, `StayInRangePlan`, `StalkerPlan`, `FleeStairsPlan`, `CultDancePlan`, `FindItemPlan`, `RetreaterPlan`, `ThiefPlan`, `AvoidPlan`, `AttackFoesPlan` e BFS/A* passam o plano ativo. `ThiefPlan` foge só com item diferente do original; `FleeStairsPlan` aceita `stairIds/omniscient` e usa escada conhecida com visibilidade sala/LoS (aprox.); `WaitUntilMapStatusPlan` usa `mapStatus.isStatusAtivo/obterId`.
- `src/world/mapStatus.js`: API `isStatusAtivo(id)` e `obterId()` para gates de IA/map status.
- `jogo.html`: cache-bust `pokemonai.js?v=20261121_ia_paridade_mobilidade`.
- Limitações: sem infra real de thief/loja-economia/missão-resgate/luz por tile/âncora `evo_moon_stone`/rotas dedicadas; `PreBuffPlan`/`LeadSkillPlan` seguem aproximações conservadoras. Pendente validação no navegador (`Ctrl+F5`).

### Ajustado (2026-11-21) - Regeneração fora de combate também para aliados
- `src/combat/regen.js`: `aplicarRegeneracaoRodada` passa a incluir `window.listaAliados` (além de líder e inimigos), com deduplicação de alvos. A aplicação em entidades não-player foi tornada genérica (`obterVidaMaxima`/`_hpAtualDe`/`_setHP`/`hpAtual`/`hp`), preservando o gate canônico de fora de combate (`estaEmCombate` / sem inimigos no raio 5 do líder) e o tick 1/16 HP.
- `jogo.html`: cache-bust de `regen.js` (`20261121_regen_aliado`).
- Validação: `node --check src/combat/regen.js`. Pendente validação no navegador.
### Alterado (2026-11-20) - Fase 4 da IA tática de inimigos (seleção de skill, alvo e posicionamento)
- `src/entities/aiChoices.js`: filtros de uso de skill consideram bloqueios de status/PP e acerto real no alvo/alcance (`podeAtingirAgora`, geometria via `hitboxEngine`/`attackArea`), evitam fogo amigo em área, expõem potencial ofensivo utilizável (`hasOffensivePotential`, `canUseAnyMoveNow`) e mantêm fallback de ataque básico apenas quando válido.
- `src/entities/pokemonai.js`: `AttackFoesPlan` prioriza skill utilizável no turno (dano/status conforme avaliação), posiciona por `AIRangeCalculator.fillRangeTargets`/`bestAttackTile` quando precisa alinhar/entrar em alcance (melee/ranged/linha/área) e aproxima como fallback; escolha de alvo pondera acerto imediato, valor e potencial ofensivo. `PreparePlan`, `PrepareWithLeaderPlan`, `SpamAttackPlan` e seleção de alvos de aliados passam a usar a decisão tática; ações propagam `skillId`, alvo, direção e `posicaoDesejada` para execução no turno.
- `src/entities/entidades.js`: fallback de `_escolherSkillDeCombate` prefere skills utilizáveis no alvo no momento.
- `jogo.html`: cache-bust de `entidades.js`, `aiChoices.js` e `pokemonai.js` (`20261120_fase4_ia_tatica`).
- Validação: `node --check` em `src/entities/aiChoices.js`, `src/entities/pokemonai.js`, `src/entities/entidades.js` e `jogo.html`. Pendente validação manual no navegador (`Ctrl+F5`) para comportamento tático, posicionamento e ausência de regressões/travas de turno.

### Ajustado (2026-11-20) - IA evita armadilhas reveladas
- `src/entities/pokemonai.js`: IA passa a evitar pisar em armadilhas `revelada` (visíveis/conhecidas) ao calcular movimento/caminho; armadilhas ocultas permanecem elegíveis. Adiciona checagem de armadilha revelada em `FollowLeaderPlan` (passo e A* de seguimento do líder), em `calcularProximoPasso`/`obterPassoVadiagem` e nos planos de movimento/posicionamento (`AttackFoesPlan`, `RetreaterPlan`, `ThiefPlan`, `AvoidPlan`).
- `jogo.html`: cache-bust de `pokemonai.js` (`20261120_evitar_trap_revelada`).
- Validação: `node --check src/entities/pokemonai.js`. Pendente validação no navegador.

### Adicionado (2026-11-20) - Geração procedural de armadilhas por andar (molde inspirado no PMDO)
- `src/world/trapEngine.js`: implementa geração de `EffectTile`/armadilhas por andar com "molde" configurável (insp. `TileSpawnZoneStep`/`SpacedRoomSpawnStep`/`RandomRoomSpawnStep`/`AddSingleTrapStep` do PMDO): quantidade sorteada (`min`/`max`), pool de tipos com pesos, filtro de área (salas vs. incluir corredores/halls), espaçamento mínimo entre armadilhas no modo espaçado e passo extra opcional de `tile_wonder` (revelado por padrão). Mantém restrições de colocação (chão válido, sem escada/item/ator/armadilha, fora da sala/área de spawn e visão do líder).
- `src/data/ZoneLoader.js`: adiciona `armadilhasDoAndar(zona, andar)` para leitura de configuração/molde opcional por zona/piso (`armadilhas`/`traps`/`spawnArmadilhas`) quando disponível nos dados, com normalização e fallback para `null`.
- `src/world/trapEngine.js`: resolução de configuração por andar via `ZoneLoader.armadilhasDoAndar` (quando carregado) com fallback para molde padrão por andar (faixa e pool), preservando compatibilidade com a chamada existente.
- `src/world/dungeon.js`: atualiza comentário/estado da estrutura de armadilhas para refletir a geração por andar via `TrapEngine`.
- `jogo.html`: cache-bust de `trapEngine.js` (`20261120_trap_gen_molde`). Geração já acionada na criação do andar e na descida (`trapEngine.gerar(...)`).
- Validação: `node --check src/world/trapEngine.js`, `node --check src/data/ZoneLoader.js`, `node --check src/world/dungeon.js`. Pendente validação no navegador (distribuição/visibilidade/ativação das armadilhas por andar).

### Ajustado (2026-11-20) - IA de aliado: movimento do FollowLeaderPlan para seguir o líder (aproximação canônica PMDC)
- `src/entities/pokemonai.js` (`FollowLeaderPlan`): reimplementado o movimento de “ir atrás do líder” inspirado em `third_party/PMDC/PMDC/Dungeon/AI/FollowLeaderPlan.cs`.
  - Direção principal obtida pelo avanço em caminho A* até o tile do líder (tile do líder aceito como destino terminal, sem transitar por ele), com fallback para direção direta aproximada (`_dir8Aproximada`) quando não há caminho.
  - Tentativa de passo com validação de passabilidade (`_podeMoverPara`): chão livre, sem ocupar outro ator, bloqueio de “corte de quina” em diagonal e, se o destino for o tile do líder, retorna `WAIT` (não pisa no aliado/líder).
  - Fallbacks de direção como no canônico: diagonal tenta componentes horizontal/vertical priorizando o eixo de maior distância; cardinal tenta offsets laterais adjacentes (`±45°`).
  - Mantém adjacência/`distanciaIdeal` (se definido e dentro da distância, cede para outros planos) e retorna `null` quando não há passo viável.
- Cache-bust em `jogo.html`: `pokemonai.js` (`20261120_followleader_canonico`).
- Validação: `node --check src/entities/pokemonai.js`. Pendente validação comportamental no navegador.

### Alterado (2026-11-20) - Dar item da bolsa para aliado
- `menuBolsa.js`/`controles.js`: a ação `Dar` no submenu da bolsa abre uma seleção de aliados vivos; confirmar entrega o item ao aliado (usa `equipadoItem`, respeitando que a IA usa apenas o item equipado) e consome turno apenas em sucesso. Se o aliado já segura um item, ocorre troca (item antigo volta para a bolsa); `Esc` volta do seletor de aliado para as ações.
- `itensChao.js`: habilita `Dar` quando há aliados vivos, adiciona `darItemInventarioParaAliado` (remove da bolsa, entrega/troca no `equipadoItem` do aliado, registra log) e mantém bloqueios de segurança (inventário/aliado inválido, falha de troca).
- `jogo.html`: cache-bust (`dar_aliado`).
- Referência canônica consultada: scripts de menu/origem em `third_party/PMDOSetup/PMDO/Data/Script/origin/menu` (InventorySelectMenu/Team) e comportamento de item equipado (`equipadoItem`) usado pela IA; não havia implementação explícita de "Give item" de dungeon nesses scripts, então o fluxo foi implementado de forma consistente com o modelo de item segurado do projeto.
- Validação: `node --check` em `src/ui/menuBolsa.js`, `src/world/itensChao.js` e `src/input/controles.js`. Pendente validação no navegador (`Ctrl+F5`).

### Corrigido (2026-11-20) - Menu no chão apenas com bolsa cheia
- `controles.js`: `F` sobre item no chão **não** abre mais o menu de ações do item quando a bolsa tem espaço (o item é coletado ao pisar/auto-pickup e `F` segue como ataque direcional). O menu GROUND do item só abre quando a **bolsa está cheia** (`item_cheio`, opções canônicas como Lançar/Substituir/Comer/Sair). O menu GROUND de **escada** e demais contextos permanecem inalterados.
- `jogo.html`: cache-bust de `src/input/controles.js` (`dar_aliado_bolsa_cheia`). Validação: `node --check src/input/controles.js`. Pendente teste no navegador (`Ctrl+F5`).

### Alterado (2026-11-20) - Submenu de ações do item na bolsa (inventário)
- `menuBolsa.js`: ao confirmar um item da bolsa (Enter/F) abre um submenu de ações do item (estilo canônico), em vez de usar o item diretamente; Esc volta para a lista de itens e I/ESC fecha a bolsa quando fora do submenu.
- Opções do submenu: `Comer`/`Usar` (conforme o item), `Dar`, `Lançar`, `Largar`; opções indisponíveis ficam desativadas (apagadas e não selecionáveis). Para itens não comestíveis (ex.: Stick/Graveto), `Comer` aparece desativado e `Lançar` habilitado quando aplicável (arremesso); itens utilizáveis não comestíveis exibem `Usar`.
- `itensChao.js`: adiciona helpers de ações do inventário (`obterAcoesItemInventario`, `executarAcaoItemInventario`, `largarItemDoInventario`, `lancarItemDoInventario`, `podeComerInventario`/`podeUsarInventario`), com consumo de turno apenas em ação bem-sucedida e bloqueios básicos (ex.: não largar se já houver item no tile).
- `controles.js` e `jogo.html`: navegação/confirmação do submenu da bolsa e cache-bust (`bolsa_acoes_item`).
- Validação: `node --check` em `src/ui/menuBolsa.js`, `src/world/itensChao.js` e `src/input/controles.js`. Pendente validação no navegador (`Ctrl+F5`).

### Alterado (2026-11-20) - Menu de item no chão (GROUND) com opções canônicas
- `input/controles.js`: ao pressionar F sobre um item no chão, abre o menu GROUND do item (em vez de atacar diretamente); sem item no tile, mantém o ataque direcional.
- `menuGround.js`: novo contexto `item_chao` com opções `Comer`, `Dar`, `Lançar` e `Largar`; `Comer` fica desativado para itens não comestíveis (ex.: Stick) e opções desativadas são exibidas esmaecidas e não selecionáveis; `Dar` permanece indisponível por enquanto com feedback.
- `itensChao.js`: adiciona utilitários `obterItemEm`, `ehComestivel` e `removerDoChao` para suportar interação/menu do item no chão.
- `jogo.html`: cache-bust de `menuGround.js`, `itensChao.js` e `controles.js` (`item_chao_opcoes` / `ground_item_menu`).
- Validação: `node --check` em `src/world/itensChao.js`, `src/ui/menuGround.js` e `src/input/controles.js`. Pendente validação no navegador (`Ctrl+F5`).

### Corrigido (2026-11-20) - Arremesso de item (Stick) sem visual e sem consumo de turno
- `itensChao.js`: corrige `usarAmmoStick` para disparar o projétil corretamente via `effectManager.dispararArremesso` usando `spriteItem` (`Stick_Brown.png`) e callback `onLanding` (antes usava parâmetros incompatíveis, o que impedia o item de aparecer em voo e aplicava o efeito fora do fluxo de aterrissagem); o impacto/dano/flinch passa a ocorrer no pouso do arremesso, com guarda contra aplicação duplicada.
- `input/controles.js`: ao usar item pela bolsa com sucesso (F/Enter), fecha o menu da bolsa e consome o turno do jogador (`registrarAcaoJogador(false, { walked: false, action: true })`), evitando uso sem avanço de turno.
- `jogo.html`: cache-bust de `itensChao.js` e `controles.js` (`throw_fix`).
- Validação: `node --check` em `src/world/itensChao.js`, `src/input/controles.js` e `src/effects/effectManager.js`. Pendente validação no navegador (`Ctrl+F5`).

### Corrigido (2026-11-20) - IA de aliado: uso restrito ao item equipado (held item)
- `pokemonai.js`: `_tentarUsarItemTatico` deixa de consultar a bolsa compartilhada (`inventarioJogador`/`usarItemDoInventario`) e passa a considerar apenas `aliado.equipadoItem` (item equipado/segurado do proprio aliado), em conformidade com o comportamento de IA de aliado no PMDO; aliados sem item equipado utilizavel nao consomem itens da equipe.
- `itensChao.js`: adiciona `usarItemEquipado(ator, idForcado)` e adapta `usarOrbRebound`/`usarAmmoStick` para atuar a partir do usuario aliado (consumindo o item equipado quando aplicavel), em vez de assumir sempre o lider/bolsa.
- `pokemonai.js`: mantem o uso tatico com criterio anti-desperdicio para itens equipados suportados (`orb_rebound` apenas com pressao/protecao insuficiente no alcance; `ammo_stick` apenas com inimigo valido na linha de arremesso), consumindo o turno apenas em uso bem-sucedido.
- `jogo.html`: cache-bust de `itensChao.js` e `pokemonai.js` (`item_equipado_aliado`).
- Validacao: `node --check` em `src/world/itensChao.js`, `src/entities/pokemonai.js`, `src/entities/entidades.js`, `src/input/controles.js` e `src/turns/turnos.js`. Pendente validacao no navegador (`Ctrl+F5`).

### Implementado (2026-11-18) - Fase 4 e Fase 5: selecao de alvo, posicionamento tatico e polimento de IA/moveset
- `pokemonai.js`: inimigos passam a escolher alvo entre jogador e aliados vivos/visiveis (`obterAlvosAceitaveis`/`escolherAlvoFoe`), priorizando alvo atacavel agora, valor da acao, menor distancia e menor fracao de HP; alvos ocultos (`oculto`) e fora de visao/sala sao ignorados. `processarIAInimigo` registra `ultimoAlvoIA` e continua executando a tatica (Explore/Wait) mesmo sem alvo valido, em vez de travar no jogador fixo.
- `turnos.js`: o turno FOE usa o `ultimoAlvoIA` decidido pela IA para executar a skill; se o jogador cair, o inimigo passa a atacar aliados vivos e a batalha continua. O alvo consumido e preservado para feedback/consistencia do turno.
- `pokemonai.js`/`aiChoices.js`: `PrepareWithLeaderPlan` considera inimigos visiveis com prioridade para alvos atacaveis; `AIRangeCalculator` passa a ser exportado em `window` para habilitar o posicionamento por tile de ataque (fill range/best attack tile) usado pelo `AttackFoesPlan`; guarda de `canAttackTarget` no plano evita quebra quando o motor de escolha nao estiver disponivel.
- `aiChoices.js`: moves de status sem ganho util (status ja ativo, estagio no limite etc.) retornam valor 0 para evitar spam improdutivo; `canAttackTarget` reconhece tambem ofensivas utilizaveis sem base power direto quando o valor da acao for positivo, ajudando na aproximacao/decisao.
- `entidades.js`: ao aprender skills alem dos 4 slots, o moveset equipado faz rotacao (remove o mais antigo e equipa o recem-aprendido), mantendo os 4 golpes mais recentes do learnset/carga do monstro em vez de travar nos 4 primeiros.
- `jogo.html`: cache-bust de `turnos.js`, `entidades.js`, `aiChoices.js` e `pokemonai.js` (`fase4_fase5`).
- Validacao: `node --check` em `pokemonai.js`, `aiChoices.js`, `entidades.js` e `turnos.js`; harness dedicado de selecao de alvo/export/valor de status/rotacao de moveset com 8/8 assercoes.

### Corrigido (2026-11-18) - Fase 3: ajustes pos-teste da 3a leva (Rest, Facade, Rollout/Ice Ball, Teleport)
- `TipPowerEvent`/`DistanceDropEvent`: `calcularDanoDeStrike` agora aceita `{ origem }` e o dash (Rollout 205, Ice Ball 301) grava `rushPendente.strikeStartTile` antes de `iniciarInvestida`; a distancia passa a ser medida do tile de origem (`DSceneAction.PreProcessAction`), nao da posicao apos o rush. O leitor aceita tanto `{ x, y }` quanto `gridX/gridY` (o formato anterior zerava a origem e aplicava o multiplicador errado).
- `RandomGroupWarpEvent` (Teleport 100): alvo e aliados do 3x3 usam `Personagem.teleportarPara`, reposicionamento instantaneo sem animacao `Walk`/`OnWalk`, como `Character.CharLoc = loc + WarpNear`; fallback para `moverPara` so se o metodo nao existir.
- `Rest` (156) revalidado com a classe `Player` real nos dois caminhos do jogador (com e sem alvo na mira): troca o major anterior por `sleep`, restaura `MaxHP` e atualiza `heroiHP`/HUD.
- `Facade` (263) revalidado: o poder dobra com qualquer status major; com `burn` o dano final fica ~1.33x por causa do `MultiplyCategoryEvent` 2/3 canonico do burn sobre o ataque fisico.
- Validacao: `harness_leva3_fix.cjs` 26/26 (dash por distancia, teleporte instantaneo com aliado, Rest no fluxo real, Facade com/sem status); bateria de 25 harnesses sem regressao; `node --check` em `SkillLogic.js`, `entidades.js`, `battleEventHandlers.js` e `player.js`.

### Implementado (2026-11-18) - Fase 3: 3a leva de eventos de combate (WeightBasePower, StatusPower, MajorStatusPower, TipPower, DistanceDrop, Rest, CrashLand, HPActionCheck, RandomGroupWarp)
- Fonte canonica: `PMDC/Dungeon/GameEffects/BattleEvent/{BasePowerBattleEvent.cs, DamageModBattleEvent.cs, StatusBattleEvent.cs, RecoilBattleEvent.cs, CancelBattleEvent.cs, DisplaceBattleEvent.cs}` e os JSONs de `Data/Skill/` (67, 447, 138, 265, 358, 419, 474, 839, 205, 301, 222, 263, 506, 844, 156, 187, 100, 26, 136, 853)
- `tools/export_monster_weight.js` gera `data/monster_weight_data.js` (`window.MONSTER_WEIGHTS`) a partir de `Data/Monster/*.json` (`Object.Forms[0].Weight`, 1011 especies); `speciesData.pesoDeEspecie(nome)` expoe o peso normalizado (ex.: bulbasaur 6.9, snorlax 460, onix 210)
- `SkillLogic._modsDePoderDaSkill` le os eventos direto da ficha (`battle.events.beforeHits/onActions`), com cache por id e leitor local como fallback, sem depender do load order do dispatcher; `WeightBasePowerEvent` aplica as faixas canonicas (200:160, 100:120, 50:100, 25:80, 10:60, senao 40) antes da guarda de base power 0 (Low Kick 67/Grass Knot 447)
- `StatusPowerEvent` dobra o base power quando a fonte tem o status (`AffectTarget` decide alvo/usuario; inclui volateis via `statusEngine.temVolatil`; `was_hurt_last_turn` usa `foiAlvejado`, Avalanche 419); `MajorStatusPowerEvent` aplica `Power *= Num / Den` uma unica vez com qualquer `MajorStatusState` (Facade 263 usa o usuario, Hex 506 e Infernal Parade 844 usam o alvo)
- `TipPowerEvent` (Rollout 205/Ice Ball 301) dobra o dano por SQM alem do primeiro e `DistanceDropEvent` (Magnitude 222) divide por 2, pela distancia Chebyshev atacante->alvo (GetClosestDist8), aplicados junto ao `repeatMult` do RepeatHitEvent
- `RestEvent` (156): aplica sleep silencioso (o status check roda antes, entao safeguard/imunidade bloqueiam tudo), troca o major anterior, cura `MaxHP` cheio e registra `ctx.damageHealedTarget`; `CrashLandEvent` (26/136/853, afterActions) causa `max(1, MaxHP/HPFraction)` so se `ctx.acertos == 0`, bloqueado por Rock Head/Magic Guard
- `HPActionCheckEvent` (187, onActions) marca `ctx.cancelado` quando `HP <= MaxHP/HPFraction`; o ramo de status de `SkillLogic.calcularEExecutarAtaque` consome o turno sem animar/VFX, e o ramo de dash cancela antes de mover o corpo
- `RandomGroupWarpEvent` (100): warpa o alvo (`AffectTarget`) para um SQM aleatorio conectado dentro de `Distance` (BFS 8-direcoes, como `Map.FindNearLocs`) e leva os aliados do quadrado 3x3 de origem para perto do novo local (`WarpNear`); `AnchorState` (ingrain) bloqueia alvo e aliados
- Cache-bust em `jogo.html`: `SkillLogic.js`, `battleEventHandlers.js`, `speciesData.js` e o novo `monster_weight_data.js` (`fase3_leva3`/`pesos`)
- Validacao: `harness_fase3_leva3.cjs` 23/23; mods conferidos contra os dados reais da ficha (67/447 weight, 474/839 poison+poison_toxic, 138/265/358 sleep/paralyze, 419 was_hurt_last_turn, 263/506/844 majorStatus, 205/301 tip, 222 drop); bateria completa de 23 harnesses sem regressao; `node --check` nos arquivos alterados
- Pendencias justificadas (nao implementadas): `KnockMoneyEvent` e `DropItemEvent` (sem economia de dinheiro/itens derrubados no recorte), `MirrorMoveEvent` e `ElementDifferentUseEvent` (exigem copia de ficha/skill alternativa fora do pipeline atual); `CounterDisableBattleEvent`/`cooldown` ficam para a Fase 5 se Gigaton Hammer 919 entrar no recorte

### Implementado (2026-11-18) - Fase 3: 2a leva de status volateis (immobilized, ingrain, chasing, enraged, exposed, follow_me, safeguard, destiny_bond, decoy)
- Fonte canonica: `Data/Status/{immobilized,ingrain,chasing,enraged,exposed,minimized,defense_curl,follow_me,safeguard,destiny_bond,decoy}.json` (PMDO 0.8.12); C# de `PMDC/Dungeon/GameEffects/{RefreshEvent.cs, ElementEffectEvent.cs, CounterBattleEvent.cs, BystanderBattleEvent.cs, StatusState.cs, BattleEvent/StatusBattleEvent.cs}`
- `immobilized` Counter 5: `BeforeStatusAdds TypeCheck ghost` (imune), `OnRefresh ImmobilizationEvent` (CantWalk) e `OnActions SnapDashBackEvent`; `ingrain` Counter 10: CantWalk + `AnchorState`, `OnTurnEnds FractionHealEvent HPFraction 6` (cura MaxHP/6) e `TypeVulnerableEvent ground` (imunidade a Terra vira neutro)
- `chasing` Counter 5: `Targeted` (TargetChar = alvo do golpe, usado por `block`/`pursuit` com `AffectTarget=false`) + `PursuitEvent`: quando o alvo anda, o portador warpa para um tile adjacente livre; `AnchorState`/`CantWalk` bloqueia o warp
- `enraged` Counter 10: `AfterBeingHits OnHitEvent RequireDamage` concede +1 de Ataque a cada dano de golpe (DoT/terreno sem atacante nao dispara)
- `exposed` Counter 30: `NoImmunityEvent` + `NoResistanceEvent` convertem imunidade (0.0) e resistencia (0.5) em neutro no `combate.calcularDanoFinal` (0.25 de resistencia dupla fica intacto) e `IgnoreHaxEvent` faz a precisao efetiva 101; tambem grava `alvoExpuesto`
- `follow_me` Counter 3 (raio 3, `DrawFrom Friend`) e `decoy` Counter 15 (raio 1, `DrawFrom Foe|Friend`): `DrawAttackEvent` reancora o alvo do golpe no portador; o redirecionamento ocorre antes da checagem de alcance, como no `BeforeExplosions` canonico
- `safeguard` Counter 15: `ExceptInfiltratorStatusEvent` + `StateStatusCheck BadStatusState`; bloqueia status negativos, mas o `infiltrator` do `ContextState` das skills 498/533 atravessa (declarado em `window.CONTEXT_STATES`)
- `destiny_bond` Counter 4 + `Targeted`: `AfterBeingHits DestinyBondEvent` replica o dano recebido no alvo do vinculo, com guarda de reentrancia para nao refletir de volta; `OnWalks RemoveEvent` encerra ao andar
- `minimized`/`defense_curl`: apenas `TransferStatusState` (marcadores de combo); o efeito real vem dos `StatusStackBattleEvent` (`mod_evasion`/`mod_defense`) da skill e eles nao expiram por contagem, pois o JSON nao tem `CountDownState`
- Motor: `alvo.volateis` passou a receber estes 10 status + `decoy`; `aplicarStatus` aceita `targeted`, `infiltrator` e filtra `safeguard`; `naoPodeAndar`/`snapDashBack` novos; `aoReceberDano` (AfterBeingHits), `aoMover` (OnWalks/TargetPassive) e `redirecionarAlvo` (BeforeExplosions) integrados a `entidades.js`, `player.js`, `combate.js`, `SkillLogic.js`, `pokemonai.js` e `controles.js`
- Corrigido: guardas de `window.statusEngine.ehCharge` em `pokemonai.js`/`controles.js`, que quebravam quando o motor de status ainda nao estava carregado (`node --check` nao pegava o erro de runtime)
- Emoticons reais extraidos para `assets/statusico/`: `Exclaim_DarkBlue` (chasing), `Fist_Yellow` (enraged), `Exposed_Yellow` (exposed), `Exclaim_Pink` (follow_me), `Shield_Tan` (safeguard) e `Skull_DarkBlue` (destiny_bond), registrados em `statusIcons.js`
- Cache-bust em `jogo.html`: `statusEngine.js`, `statusIcons.js`, `battleEventHandlers.js`, `SkillLogic.js`, `combate.js`, `entidades.js`, `player.js`, `pokemonai.js` e `controles.js` (`fase3_leva2`)
- Validacao: `harness_fase3_leva2.cjs` 74/74; bateria completa de 22 harnesses sem regressao; `node --check` nos arquivos alterados
- VFX: quando o `destiny_bond` replica o dano, a particula `Destiny_Bond` estoura sobre o tile do alvo vinculado (`playEffect`), deixando visivel a origem do dano refletido; o C# canonico so chama `InflictDamage` (log + pose Hurt), entao a particula e uma leitura visual do vinculo\n- Limitacoes documentadas: `safeguard` conta no fim da rodada embora o JSON use `OnTurnStarts`; o redirecionamento de `follow_me`/`decoy` troca apenas o alvo primario (golpes de area mantem os demais alvos); `disable`/`cooldown` continuam sem contador, pois o JSON nao tem `CountDownState`


- Fonte canonica: `Data/Status/{flinch,taunted,encore,disable,yawning,nightmare}.json` (PMDO 0.8.12) e `PMDC/Dungeon/GameEffects/{RefreshEvent.cs, SingleCharEvent.cs, BattleEvent/StatusBattleEvent.cs}`
- Os seis sao `BadStatusState + TransferStatusState` (nao-major) e agora vivem em `alvo.volateis`, campo proprio que coexiste com o slot unico `alvo.statusAtual` e com os demais volateis
- `flinch` Counter 2: `OnTurnStarts CountDownRemoveEvent` + `BeforeActions PreventActionEvent [2,0]`; bloqueia 1 acao via `podeAgir` (decremento unico por turno) e toca `Emote_Exclaim` no `OnStatusAdds`
- `taunted` Counter 15 e `encore` Counter 5: contam no `OnTurnEnds`; `TauntEvent` sela categoria 3 e `MoveLockEvent LockOthers:true` trava todos os slots menos o ultimo usado. `SkillLogic` grava `_ultimoSlotUsado`/`_ultimaSkillUsada` logo apos a cobranca de PP (equivalente ao `PreActionEvent`/`last_used_move_slot`)
- `disable` (JSON sem `CountDownState`): novo handler `DisableBattleEvent` sela o slot de `last_used_move_slot`; sem historico sorteia um slot habilitado (`RandomFallback` e declarado UNUSED no C#) e so falha se nao houver slot
- `yawning` Counter 3: ao zerar o `CountDownEvent`, remove o yawning e aplica `sleep` Counter 10; o sleep recem-nascido nao perde o turno no mesmo `OnTurnEnds`
- `nightmare` Counter 25: `NightmareEvent Denominator:8` drena 1/8 do MaxHP por turno somente enquanto o alvo esta com `sleep`
- Prevencoes canonicas: `SameStatusCheck`; `OKStatusCheck` do yawning (falha com major); `sleepless` bloqueia sleep/yawning e remove os dois se ja estiverem ativos (`ThisStatusGivenEvent`); `crafty_shield` bloqueia status categoria 3
- `RemoveStateStatusBattleEvent` (Heal Bell/Aromatherapy/Refresh) limpa os volateis (sao `BadStatusState` fora do slot unico) e o parse de `States` aceita a forma com assembly (`..., PMDC`)
- Jogador (`controles.js`), escolha de skill (`_escolherSkillDeCombate`) e IA (`AIChoiceEngine.escolher`/`canAttackTarget`) filtram as skills seladas; execucao recusada mostra o motivo canonico
- Emoticons reais extraidos para `assets/statusico/`: `Fist_DarkBlue` (taunted), `Exclaim_Pink` (encore), `Yawn` (yawning) e `Skull_Pink` (nightmare), registrados em `statusIcons.js`; `flinch` e `disable` tem `Emoticon` vazio no JSON
- Cache-bust em `jogo.html`: `statusEngine.js`, `statusIcons.js`, `battleEventHandlers.js`, `SkillLogic.js`, `entidades.js`, `aiChoices.js` e `controles.js` (`fase3_volateis`)
- Validacao: `harness_fase3_volateis.cjs` 44/44; bateria completa de 20 harnesses sem regressao; `node --check` nos arquivos alterados

### Implementado (2026-11-18) - RemoveTrapEvent (T3.4) ligado ao pipeline de tiles atingidos
- Fonte canonica: `PMDC.Dungeon.RemoveTrapEvent` (`TileMetaBattleEvent.cs:193`) remove a armadilha de `context.TargetTile` quando o tile e `Trap`, sem checar `Revealed`; o raio/area vem do `OnHitTiles`, despachado por tile pelo `ReleaseExplosion` do RogueEssence
- O handler `RemoveTrapEvent` e a infra de armadilhas (`dungeon.js` + `trapEngine.js`) ja existiam; faltava validar o caminho das 14 skills do dado canonico. `SkillLogic._despacharTilesAtingidos` aciona `OnHitTiles` quando a ficha tem `hitTiles` (89, 90, 91, 229, 432, 523, 563, 866) ou quando ha explosao (120, 121, 153, 402, 434, 443), e `battleEventHandlers` remove a trap do tile
- `SetTrapEvent` recusa parede e tile ocupado; `RevealTrapEvent` revela a trap do tile; skill 85 (sem evento de remocao) preserva a trap
- Validacao: `harness_t34_removetrap.cjs` 73/73; `harness_traps.cjs` 33/33; `harness_traps_vfx.cjs` 65/65; bateria completa sem regressao

### Implementado (2026-11-18) - VFX canonico das armadilhas (InvokeTrapEvent)
- Antes as traps nao tinham particula: `EffectTile` nao trazia o VFX e o `trapEngine` so tocava um som generico. Agora cada trap dispara o efeito do `InvokeTrapEvent` transposto do PMDO.
- `tools/export_trap_fx.js` (novo) le `Data/Tile/trap_poison, trap_spikes, trap_trip, trap_explosion, trap_slow, trap_mud, tile_wonder` e gera `data/trap_fx.json` + `data/trap_fx_data.js` (`window.TRAPS_FX`), normalizando `HitboxAction.Emitter`, `ActionFX` (som, emitter, `ScreenMovement`), `ExplosionData` e `ExplodeFX`
- `src/world/trapEngine.js`: `_emitirVfx(def, armadilha, ator)` chamado antes de `_aplicarEfeito`, na ordem canonica `InvokeTrapEvent.Apply` (som `DUN_Tile_Step` + revelacao -> `ActionFX` -> hitbox -> explosao); sons duplicados removidos de `_aplicarEfeito` (`DUN_Mud_Bomb`, `DUN_Wonder_Tile`, `DUN_Light_Screen`, `DUN_Trapbust_Orb`, `DUN_Self-Destruct`)
- `src/effects/effectManager.js`: `BetweenEmitter` (DrawLayer.Back 1 com `HeightBack` / DrawLayer.Front 3 com `HeightFront`, `Offset` na direcao do olhar), `ColumnAnim` (modo `column` no `_beamFx`, head centrado + body repetido para cima como `BeamSheet.DrawColumn`) e `LocHeight` por anim do `SingleEmitter` no `_dispararCircleSquareEmitter`
- Efeitos canonicos por trap: `trap_poison` `Poison_Trap_Spike` a 24 px (FrameTime 1, `ParticlesPerTile` 1.4, Range 1, Speed 8) + `DUN_Poison_Trap`; `trap_slow` `Column_Pink` (Alpha 192, FrameTime 3) + `DUN_Light_Screen`; `trap_mud` `Sticky_Brown_Back` (36 px) / `Sticky_Brown_Front` (20 px) + `DUN_Mud_Trap`; `trap_explosion` `Explosion` (Range 2, Speed 7, `ParticlesPerTile` 0.5) + `DUN_Self-Destruct`; `trap_trip` `DUN_Trapbust_Orb` + tremor 6/30 ticks; `tile_wonder` `Event_Gather_Sparkle` (sobe 20 px/s, deriva 15) sem som; `trap_spikes` sem emitter de area, com `Hit_Neutral` e `DUN_Hit_Neutral` no alvo (`IndirectDamageEvent`)
- Sons novos em `assets/sound/Battle/`: `DUN_Tile_Step.ogg`, `DUN_Poison_Trap.ogg`, `DUN_Mud_Trap.ogg` (copiados do PMDO)
- Cache-bust em `jogo.html`: `trap_fx_data.js`, `effectManager.js` e `trapEngine.js` (`traps_vfx`)
- Validacao: `harness_traps_vfx.cjs` 65/65; `harness_traps.cjs` 33/33; bateria completa de 18 harnesses sem regressao

### Implementado (2026-11-18) - Troca de lugar com aliado ao andar contra ele (ProcessWalk)
- Fonte canonica: `RogueEssence/Dungeon/DSceneMap.cs` (`ProcessWalk`): a direcao so e descartada quando o char do tile esta `CantWalk` ou o matchup e `Foe`; char da mesma equipe libera a direcao, o lider completa o passo para o tile dele e o `switchedChar` recebe `ProcessDir(CharDir.Reverse())` e anda para o tile de origem; os dois passam por `OnWalk`/`ArriveOnTile` (portanto os dois acionam `ActivateTraps`)
- `src/input/controles.js`: `obterAliadoParaTroca()` (parceiro + `listaAliados`, ignora inimigos, exige aliado sem animacao de passo e sem `CantWalk`/status bloqueante), `executarTrocaComAliado()` (troca atomica de grid, mesma velocidade de passo, devolve o lider se o aliado falhar) e o branch novo em `executarRodadaJogo`
- Corrida livre: `_motivoCancelarCorridaLivre` e o loop continuo aceitam tile ocupado por aliado elegivel em vez de cancelar por `bloqueio`
- Efeitos colaterais canonicos: os dois acionam armadilhas ao chegar; o lider ainda coleta o item do tile de destino
- Cache-bust em `jogo.html`: `controles.js` (`swap_aliado`)
- Validacao: `harness_swap_aliado.cjs` 25/25; teste CDP no jogo real (tecla D, lider 18,7 -> 19,7 e aliado 19,7 -> 18,7, ambos com destino em pixel e olhares 2/6, passo concluido e turno devolvido); bateria completa de 17 harnesses sem regressao

### Implementado (2026-11-18) - Status Confuso (confuse.json) e emoticon Confuse
- Causa do "sem emoticon": `confuse` nao existia em `STATUS_PMDO`, entao `aplicarStatus` rejeitava com motivo `invalido` antes de gravar `statusAtual`; o registro em `statusIcons.js` ja existia, mas nunca era acionado
- Fonte canonica: `Data/Status/confuse.json` (Emoticon "Confuse"; BadStatusState + TransferStatusState + CountDownState Counter 10; OnRefresh -> MovementScrambleEvent; OnActions -> TraitorEvent)
- `src/combat/statusEngine.js`: `STATUS_PMDO.confuse` (major false, counter 10), `temConfuse()`, `embaralharPasso()` e `aplicarTraicao()`; ao expirar, loga "se recuperou da confusao"
- `MovementScrambleEvent`: no passo, sorteia entre [direcao, +45, -45] e descarta as bloqueadas (como `DSceneMap.TryWalk`); aplicado ao lider (`controles.js`), aos inimigos e ao aliado (`pokemonai.js`)
- `TraitorEvent`: `candidatosPorAlinhamento` e `alvoNaVisaoDoOlhar` (`attackArea.js`) somam Friend quando o atacante confuso mira Foe e vice-versa
- Emoticon: `assets/statusico/Confuse.png` (128x32 = 4 frames de 32x32) desenhado acima da cabeca pelo `statusIcons.js`
- DEV Toolkit: botao CONFUSAO (`executarCheatInfligirStatus('confuse')`)
- Limitacao conhecida: o motor guarda um unico `statusAtual`, entao aplicar confusao substitui o status atual (mesma limitacao de `protect`/`detect`/`pausado`)
- Cache-bust em `jogo.html`: `statusEngine`, `statusIcons`, `attackArea`, `pokemonai` e `controles` (`confuse`)
- Validacao: `harness_confuse.cjs` 23/23; teste CDP no jogo real (status aplicado, contador 10, emoticon 128x32 carregado, 536 pixels alterados no canvas, scramble so nas diagonais livres, traicao 4->6 e 2->6, expiracao no contador) e bateria de 17 harnesses sem regressao

### Corrigido (2026-11-18) - Armadilha oculta agora desenha os 4 triangulos (Trap_Hidden)
- Fonte canonica: `BaseDungeonScene.PrepareTileDraw` desenha o tile normal quando a `EffectTile` nao esta revelada; o `DefaultTile` e `none` (`StartParams.xml`) e `none.json` usa `AnimIndex: Trap_Hidden` (quatro triangulos nos cantos do SQM)
- `src/world/trapEngine.js`: `SPRITE_OCULTA = 'Trap_Hidden'`; `_imagemArquivo()` generico (sprite do tipo ou do DefaultTile); trap oculta desenha `assets/object/Trap_Hidden.png`; `_desenharTriangulosOcultos()` como reserva vetorial enquanto o PNG nao carrega
- Cache-bust em `jogo.html`: `trapEngine.js` (`trap_hidden`)
- Validacao: `harness_traps.cjs` 33/33 (trap oculta chama `drawImage` com `Trap_Hidden`, fallback vetorial sem a imagem); diff de pixels no canvas real mostrou 608 pixels alterados exatamente nos 4 cantos do SQM, e a bateria completa de 16 harnesses passou sem regressao

### Implementado (2026-11-18) - Mais duas armadilhas canonicas e sprites reais do PMDO
- `src/world/trapEngine.js`: `trap_slow` (Slow Trap) e `trap_mud` (Mud Trap) transpostos de `Data/Tile/trap_slow.json` e `trap_mud.json`
- `trap_slow`: AreaAction raio 1, `StatusStackBattleEvent(mod_speed, Stack -1)` em Self/Friend/Foe; som `DUN_Light_Screen`
- `trap_mud`: AreaAction raio 1, `AffectHighestStatBattleEvent(Stack -2)`; escolhe o maior BaseStat entre Atk/Def/SpAtk/SpDef (`speciesData`) e baixa o estagio correspondente; som `DUN_Mud_Bomb` (nao existe `DUN_Mud_Trap.ogg` no projeto)
- As duas entram no sorteio comum com peso 10, como as demais traps aleatorias
- Render: as armadilhas reveladas agora usam as sprites 24x24 de `assets/object/` (`Trap_Poison`, `Trap_Spikes`, `Trap_Trip`, `Trap_Explosion`, `Trap_Slow`, `Trap_Mud`, `Tile_Wonder`) com cache de imagens e marcador vetorial apenas como reserva enquanto o PNG nao carrega
- Cache-bust em `jogo.html`: `trapEngine.js` (`traps_sprites`)
- Validacao: `harness_traps.cjs` 31/31, incluindo slow/mud no raio 1, escolha do maior base stat e `drawImage` da sprite; bateria completa de 15 harnesses sem regressao

### Corrigido (2026-11-18) - Aliado seguidor piscava entre SQMs (snap do turno)
- Causa: `_monitorNpcCompletion` considerava qualquer ator irrelevante quando nao havia inimigos a ate 6 SQMs do lider e chamava `_snapMovimentoAtor`, que cola o sprite no destino e corta o Walk. Para o aliado, que fica sempre no enquadramento da camera, o resultado era o sprite saltando de SQM em SQM
- `turnos.js`: novo `_ehAliado`; aliado e sempre relevante visualmente; o monitor nao segura a rodada esperando o Walk dele (a animacao roda em paralelo em `atualizarEAnimar`) e os branches de snap por foco/velocidade passam a excluir FRIEND
- `pokemonai.js`: `processarIAAliado` respeita `OccupiedwithAction` — com `estaAndando`/`movendo` ativo nao recalcula destino, evitando reiniciar o passo no meio da animacao
- `turnos.js`: o watchdog global de 500 ms tambem nao interrompe o Walk do aliado
- Cache-bust em `jogo.html`: `turnos.js` e `pokemonai.js` (`aliado_sem_blink`)
- Validacao: `harness_turnos_aliado.cjs` 8/8 (sem snap no aliado, snap preservado para inimigo fora de foco, guard de movimento) e `harness_aliado.cjs` 13/13

### Implementado (2026-11-18) - Armadilhas de dungeon (EffectTile canonico)
- Fonte canonica: `third_party/PMDOSetup/PMDO/Data/Tile/trap_poison.json`, `trap_spikes.json`, `trap_trip.json`, `trap_explosion.json`, `tile_wonder.json`; cadeia `EffectTile.LandedOnTile` -> `TriggerUnderfootEvent` -> `QueueTrap` -> `ActivateTraps` -> `InvokeTrapEvent` (`SingleCharEvent.cs`) e `RemoveTrapEvent` na explosao
- `src/world/trapEngine.js` (novo): geracao de 4 a 6 armadilhas comuns + 1 Tile Maravilhoso por andar; evita escada, sala e spawn do lider, itens do chao, tiles com armadilha e atores; armadilha oculta nao aparece no mapa nem no minimapa
- Efeitos transpostos: veneno em raio 1 (`StatusBattleEvent` poison), espinhos com `max(1, MaxHP/8)` e remocao por `OneTime`, tropeco derrubando item + pose `Hurt`, explosao com `max(1, HP/2)` e `RemoveTrapEvent` no raio 2, Tile Maravilhoso zerando estagios de atributo
- Revelacao inicial fiel ao dado: `trap_trip` e `tile_wonder` nascem revelados; os demais so aparecem quando ativados
- `src/world/dungeon.js`: infraestrutura `armadilhas` e `obterArmadilha`/`definirArmadilha`/`revelarArmadilha`/`removerArmadilha`
- `entidades.js`: ao concluir o passo, dispara `trapEngine.pisar` no SQM destino
- `battleEventHandlers.js`: `SetTrapEvent`, `RemoveTrapEvent` e `RevealTrapEvent` ressincronizam `window.listaArmadilhas`
- `minimap.js` e `jogo.html`: desenho de armadilhas reveladas sob os personagens; minimapa mostra apenas o que foi revelado em tiles ja percorridos
- Cache-bust em `jogo.html`: `trapEngine.js` (`traps_render`), `minimap.js`, `battleEventHandlers.js`, `entidades.js`, `turnos.js`, `pokemonai.js` e `dev.js` (`traps_aliado`)
- Validacao: `harness_traps.cjs` 20/20 (geracao, revelacao, raios, dano, remocao, reentrada) e harnesses existentes sem regressao

### Implementado (2026-11-18) - Aliado seguidor com a tatica canonica stick_together
- Fonte canonica: `third_party/PMDOSetup/PMDO/Data/AI/stick_together.json`, `PreparePlan.cs` (`PrepareWithLeaderPlan`), `FollowLeaderPlan.cs`, `Map.cs` e `RecruitmentBattleEvent.cs`
- `pokemonai.js`: `PrepareWithLeaderPlan` (segue o lider a 1 SQM e, sem passo, ataca inimigo alcancavel), `AITactic.STICK_TOGETHER` com a ordem de planos do JSON e `processarIAAliado` reaproveitando a mesma execucao de acao dos NPCs
- `turnos.js`: turno de faccao FRIEND (`listaAliados`) passa a usar `processarIAAliado`; ataque do aliado sai pela rotina comum de combate
- `dev.js`: `DevSandbox.adicionarAliado` remove o Pokemon de `listaInimigos`, insere em `listaAliados`, marca `ehInimigo = false`/`ehAliado = true` e aplica a tatica depois do spawn
- `jogo.html`: um parceiro entra na equipe no B1F da jornada (uma vez por jornada, nao volta se cair) e todos os aliados sao reposicionados junto com o lider ao descer de andar, antes do povoamento
- Cache-bust em `jogo.html`: `pokemonai.js`, `turnos.js` e `dev.js` (`traps_aliado`)
- Validacao: `harness_aliado.cjs` 12/12 (tatica resolvida, seguimento, nao atacar o lider e classificacao de faccao)

### Corrigido (2026-11-18) - Walk completa o ciclo da folha apos chegar ao SQM
- Fonte canonica: `CharAnimation.cs` (`CharAnimWalk.ActionDone` termina quando `ActionTime >= FINISH_TIME * MidLocs.Count / SpeedMult`, mas `WantsToEnd` exige tambem `ActionTime >= AnimTotalTime`), `CharAction.cs` (`WantsToEnd`) e `Character.cs` (`Update` troca para `CharAnimIdle` somente quando `WantsToEnd`)
- Antes, chegar ao SQM chamava `definirAnimacao('Idle')` direto em `_atualizarMovimento`, cortando o ciclo no meio. Agora a troca so acontece em `_avancarAnimacao` quando o tempo da pose fecha (`actionTimeTicks >= totalTimeTicks`)
- `entidades.js`: ramo `loop` passa a tratar `Walk` como `WantsToEnd` quando o movimento parou e a folha completou; as demais poses em loop seguem sem fim automatico
- `harness_walk_tempo.cjs`: 14 assercoes cobrindo Durations cruas, acumulo entre passos e persistencia da pose ate `AnimTotalTime`
- Cache-bust em `jogo.html`: `walk_wants_end`
- Validacao visual pelo dono do jogo (2026-11-18): o andar ficou "bem mais liso" apos o alinhamento a 12 ticks/SQM, Durations cruas, acumulo do tempo entre passos e fim do ciclo antes de voltar a Idle

### Corrigido (2026-11-18) - Walk alinhado ao canonico RogueEssence (12 ticks/SQM)
- Fonte: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/CharAnimation.cs` (`CharAnimWalk.FINISH_TIME = 12`, `FrameMethod` com `PrevActionTime`), `Content/CharSheet.cs` (`TrueFrame`) e `FrameTick.cs`
- `entidades.js`: deslocamento normal passou de 3 px/tick (8 ticks/SQM) para 2 px/tick (12 ticks/SQM), exatamente o `FINISH_TIME` canonico
- `entidades.js`: remetida a escala 1/3 das `Durations` do `Walk` aplicada na revisao anterior -- o canonico usa `_getTotalTime`/`TrueFrame` com os valores crus do AnimData (Squirtle: 12,8,12,8 = 40 ticks por ciclo)
- `entidades.js`: mantida a correcao que nao reinicia `actionTimeTicks`/`coluna` quando a pose em loop ja e a atual; equivale ao `PrevActionTime` canonico, que acumula o tempo entre passos e faz os 4 frames aparecerem ao longo de varios SQMs
- Cache-bust em `jogo.html`: `walk_canonico12`

### Corrigido (2026-11-18) - DashAction e locomocao: destino do lunge e tempo do Walk (escala 1/3 REVERTIDA)
- `SkillLogic.js`: o lunge visual passa a usar `rota.tileFinal` (ultima SQM livre) em vez de `rota.tileContato` (SQM do alvo). Com alvo a 2 SQM e a SQM intermediaria ocupada, `passos` cai a 0 e o antigo destino fazia o sprite do atacante entrar no tile do outro monstro. O golpe continua disparando no fim da ida
- `entidades.js`: `_grupoDeAcao` escala as duracoes do `Walk` por 1/3. O deslocamento leva 8 ticks por SQM, mas o AnimData traz 24 a 40 ticks por ciclo; o sprite nao chegava ao frame 1 antes de parar. Os dados canonicos `data/pokemon/*/AnimData.js` permanecem intactos
- `entidades.js`: `definirAnimacao` nao reinicia `actionTimeTicks`/`coluna` quando a pose em loop ja e a atual. `moverPara` e chamada a cada SQM e zerava o relogio da animacao a cada passo, travando o sprite no frame 0
- Pose `Walk` restaurada na corrida do dash (a tentativa de pose unica `Attack` deste mesmo dia foi revertida: resolvia a transicao de poses, mas removia a animacao de andar pedida)
- Cache-bust em `jogo.html`: `SkillLogic.js` e `entidades.js` (`walk_sqm`)

### Corrigido (2026-11-18) - DashAction: elimina a segunda animacao do Tackle (REVERTIDA)
- `entidades.js`: `iniciarLungeVisual` deixa de usar a pose `Walk` e passa a iniciar a propria pose do golpe (Attack para Tackle), que ja contem `rushFrame`/`hitFrame`/`returnFrame` na mesma folha -- canonico do `DashAction`/`GFXParams.xml`
- `SkillLogic.js`: `_definirAnimacaoDeGolpe` nao reinicia a pose quando o lunge ja a iniciou; `_finalizarInvestida` sinaliza isso com `_manterPoseDeGolpeDaInvestida` e limpa a flag no fim
- Cache-bust em `jogo.html`: `entidades.js` e `SkillLogic.js` (`pose_unica`)

### Corrigido (2026-11-18) - DashAction: golpe dispara no contato, nao apos o recuo
- `entidades.js`: `_finalizarInvestida` passou a ser chamado no fim da fase `ida` (ToLoc), junto com a pose Attack e o VFX. Antes era chamado apos a fase `volta` (RecoilLoc), o que fazia a corrida e o golpe aparecerem como duas animacoes separadas. A volta agora e apenas o recuo visual e nao reaplica o golpe
- Cache-bust em `jogo.html`: `entidades.js` (`lunge_contato`)

### Corrigido (2026-11-18) - DashAction: o corpo nao avancava ate o alvo adjacente
- `attackArea.js`: `calcularRotaDash` agora devolve `tileContato` (o ToLoc canonico, a SQM do primeiro personagem na reta) sem confundi-lo com `tileFinal` (o RecoilLoc, ultima SQM livre). Com `StopAtHit` e alvo a 1 SQM, `passos` continua 0, mas o rush visual passa a ter um destino
- `SkillLogic.js`: o branch DashAction nao exige mais `passos > 0`. Com alvo adjacente ele dispara `iniciarLungeVisual` ate `tileContato` e volta ao RecoilLoc; com alvo a 2+ SQM mantem o `iniciarInvestida` que ja movia o corpo. Isso reproduce o `BeginAction`/`RecoilLoc` de `DashAction.cs` sem colocar dois personagens na mesma SQM
- `entidades.js`: novo `iniciarLungeVisual(x, y, afterImage)` — avanca o sprite 24 px por SQM, emite afterImage quando a skill tem, retorna a posicao original e so entao chama `_finalizarInvestida` (dano, pose e VFX)
- `turnos.js`: `_monitorNpcCompletion` recalcula `emCharge`/`emDash` a cada frame; antes o valor capturado no inicio mantinha o turno preso mesmo depois do fim do dash
- Cache-bust em `jogo.html`: `attackArea.js`, `SkillLogic.js`, `entidades.js` e `turnos.js` (`lunge_adjacente`)

### Corrigido (2026-11-18) - DashAction: Tackle de inimigo acertava o ar
- `attackArea.js`: `calcularRotaDash` usava `alvosVivos()` (somente `window.listaInimigos`) para procurar alvos na reta. Com um inimigo atacando, o jogador nunca entrava na rota: o Tackle (DashAction, range canonica 2) gastava o PP e terminava em `return false` sem causar dano, mesmo a 1 SQM de distancia
- `attackArea.js`: a rota passou a usar `candidatosPorAlinhamento(atacante, TargetAlignments)`, a mesma selecao por faccao ja usada por `obterAlvosAfetados` e `alvoNaVisaoDoOlhar`. O bloqueio `StopAtHit` e a hitbox agora enxergam o alvo da faccao oposta; o dash do jogador contra inimigos segue inalterado
- Validacao: harness `harness_dash_facacao.cjs` 8/8 (inimigo adjacente, parada no alvo, hitbox, regressao do jogador, fora do range e aliado ignorado por FA=4)
- Cache-bust em `jogo.html`: `attackArea.js` (`dash_facacao`)

### Implementado (2026-11-18) - Fases 1/2 do plano de inimigos e T3.3/T3.9 do roadmap
- `entidades.js`: `InimigoSelvagem` passou a usar `speciesData.statsDeEspecie(nome, nivel)` para HP, ataque, ataque especial, defesas e `expYield`, em vez dos valores fixos HP 20 / atk e def 10. O log de learnset de spawn so aparece com DevKit ligado
- `SkillLogic.js`: `_cobrarCargas` desconta PP de qualquer combatente (lider, aliado ou inimigo), conforme `Character.cs` `LoseSkillCharges`; continuam isentos o modo METRONOME, `ppInfinito` e a skill 0
- `aiChoices.js` e `entidades.js`: IA nao oferece skills esgotadas; `MobSpawnWeak` aplica metade do PP com teto (`MobSpawnExtra.cs:37`) e `_skillTemPP` bloqueia cargas 0
- `turnos.js`: fallback de ataque do NPC trocado de dano fixo 5/veneno 30% pela skill 0 canonica via `calcularEExecutarAtaque`; `_startNpcAction` respeita `OccupiedwithAction()`; `_monitorNpcCompletion` e o watchdog reconhecem `acaoChargePendente`, `rushPendente` e `estaAndando`; charge pendente no fim da rodada vale para qualquer combatente
- `statusEngine.js`: T3.3 - adicionadas as barreiras canonicas reflect (10), light_screen (10), mist (15), wide_guard (5), quick_guard (5) e all_protect (3), com counters lidos dos JSONs do PMDO; `estandoProtegido` passou a ler as flags da definicao em vez de lista hardcoded
- `battleEventHandlers.js`: T3.3 - `removerStatusEm` tambem solta vinculos `bind/wrap/clamp/salt_cure` em `contaVinculo`; T3.9 (RemoveItemEvent/MapItemBattleEvent) confirmado como correto: remove item do tile, nao hold item
- Documentacao: `docs/PLANO-INIMIGOS-SKILLS-STATUS-IA.md` registrou Fases 1 e 2 concluidas; `docs/PLANO-AUSENTES-ROADMAP-2026-11-14.md` marcou T3.3 e T3.9 concluidos e T3.4 adiado por falta de infra de armadilhas
- Validacao: `node --check` nos seis arquivos alterados; harness Fases 1/2 13/13, harness T3.3 19/19, bateria de harnesses de VFX/tiles/raios/onda11/alignment/condicionais sem regressao
- Cache-busts em `jogo.html`: `SkillLogic.js` (`pp_inimigo`), `aiChoices.js` (`fase1_pp`), `entidades.js` (`fase1_stats_pp`), `turnos.js` (`fase2_charge`), `statusEngine.js` (`barreiras_t33`) e `battleEventHandlers.js` (`vinculos_t33`)

### Corrigido (2026-11-18) - VFX: erro de skill, Thunder, Aromatherapy e Swift
- `entidades.js`: quando a rolagem de precisao falha, o texto `Miss` agora sobe sobre o **alvo** pelo mesmo sistema de numeros flutuantes de dano/cura; o log `<NOME> errou!` continua e o dano e cancelado
- `tools/export_emitter_fx.js`: o ramo `SingleEmitter` do `TileEmitter` passou a exportar `UseDest` do dado canonico em vez de fixar `true`. Isso corrige 30 `tileFx` que caiam no caster (Thunder, Toxic, Sludge, Magma Storm, Soak, Wing Attack etc.); `thunder.json:83` define `UseDest: false`, entao o raio `Lightning_RSE` passa a descer sobre o alvo
- `tools/export_emitter_fx.js`: `StreamEmitter` agora exporta `StartFrame`/`EndFrame` dos `Anims` (34 streams). Aromatherapy passa a nascer com `LocHeight: 20` e frames 3..30; Scald tambem e corrigido (`LocHeight: 5`)
- `effectManager.js`: `_dispararStream` repassa `locHeight`, `startFrame` e `endFrame` ao cfg do emitter (antes eram descartados, fazendo as petalas de Aromatherapy nascerem no chao no frame 0)
- `effectManager.js`: ajuste visual do projeto para `Swift_RSE` (id 129): escala 3 na `areaFX` e no `hitFx` (a escala 2 ficou pequena na conferencia do dono). O sprite canonico e 16x16 e ficava pequeno nos blocos de 24px; o dump nao tem campo `Scale`, entao a escala e aplicada apenas nesse sprite (Swift/Stored Power)
- `effectManager.js`: Aromatherapy (312) ganhou um override visual segundo a referencia de PMD RB enviada pelo dono: `Petal_Dance_Back` e `Petal_Dance_Front`, com `Petal_Dance_Flower_Pink` no meio, nascem no caster, sobem cerca de 20px e descem devagar ate tocar o caster novamente (arco parabolico do motor, pico em `LocHeight=20`). As tres camadas sao sincronizadas para pousar e desaparecer juntas. O dump canonico do PMDO traz apenas `Petal_Dance_Front` no StreamEmitter (Back e Flower Pink aparecem em Petal Dance e Floral Healing), entao o caminho RB e especifico da skill 312 e nao altera os dados canonicos
- `battleEventHandlers.js`: `RemoveStateStatusBattleEvent` agora respeita `Msg.Key` do dump. Aromatherapy (312) exibe a mensagem canonica `MSG_CURE_ALL` (`{0} foi curado de seus problemas de estado!`, de `Strings/stringsEx.pt.resx`) em vez da mensagem generica de remocao de status. Eventos sem `Msg` mantem o comportamento anterior
- `effectManager.js`: `sfx` e `actionFx.sound` sao gerados do mesmo `ActionFX.Sound` pelo exportador e estavam sendo tocados duas vezes; o som do intro so é tocado quando nao ha `actionFx.sound`
- Validacao no navegador: beam do Thunder em (204,132) = alvo (caster em (180,132)); `Petal_Dance_Front` com `locHeight=20`, `startFrame=3`, `endFrame=30`; `Swift_RSE` com `scale=3` nos nove emitters; `Miss` com deslocamento `dx=0`, acima da cabeca do alvo e HP inalterado; pétalas de Aromatherapy sobem de 0 a 20px (tick 22) e pousam juntas no caster (tick 44); `MSG_CURE_ALL` exibido e som `DUN_Aromatherapy_2` tocado uma unica vez. Console com 0 erros apos carga limpa
- Regressao: harnesses 27/27, 14/14, 19/19, 12/12, 51/51, raios, onda11 e alignment OK; `node --check` em `export_emitter_fx.js`, `effectManager.js`, `battleEventHandlers.js` e `entidades.js`
- Auditoria completa do dado canonico de Aromatherapy: nenhum efeito funcional falta (cura de `BadStatusState` e `CureAttack` implementados). Divergencias restantes documentadas: `AddContextStateEvent/CureAttack` exportado em `beforeActions` em vez de `beforeTryActions` e implementado por tabela hardcoded em `SkillLogic.js` (comportamento correto); `BurstTime 20` do StreamEmitter substituido pelo disparo simultaneo das tres camadas da referencia RB; campos inofensivos nao exportados (`AbsoluteDelay` de PreActions, `ScreenMovement` zerado, `HitCharAction.ActionType: 0`)
- Cache-busts em `jogo.html`: `skills_emitter_fx_data.js` (`usedest_streamframes`), `effectManager.js` (`aroma_arco20_som1`), `battleEventHandlers.js` (`msg_cure_all`) e `entidades.js` (`miss_flutuante`)

### Corrigido (2026-11-18) - Bateria final da Fase 8 no navegador
- `SkillLogic.calcularDanoDeStrike` agora retorna 0 quando `basePower <= 0`: golpes de dano fixo (Sonic Boom, Night Shade, OHKO, Endeavor, Psywave, Super Fang, Dragon Rage, Self-Destruct/Explosion) nao somam mais o dano minimo da formula generica e entregam o dano apenas pelo evento canonico do `OnHits`
- `combate.js`: a linha `FANTASMA -> NORMAL` voltou a `1.0` (ROM/PMDO nao tem imunidade de Normal contra Fantasma); sem isso Night Shade e os golpes do tipo Ghost eram cancelados pelo `multiplicadorDeTipo` dos handlers de dano fixo
- `battleEventHandlers.js`: os 16 `ElementEffectEvent` de `PMDC/GameEffects/ElementEffectEvent.cs` (PreTypeEvent, NormalizeEvent, InverseEvent, TypeSuperEvent etc.) passaram a ser no-op, porque alteram eficacia em `PreTypeEvent` e nao sao BattleEvents. Isso elimina o falso `semHandlerPorTipo` de `NormalizeEvent` no Self-Destruct/Explosion
- `statusEngine.js`: registrado o status `roosting` a partir de `third_party/PMDOSetup/PMDO/Data/Status/roosting.json`, para que o `StatusBattleEvent` do Roost nao seja descartado
- Validacao real em `http://127.0.0.1:8001/jogo.html` (dummy isolado, 0 erros de console): Sonic Boom 5, Night Shade 5, Dragon Rage 7, Super Fang 10, Endeavor 9, Psywave 2, Guillotine/Fissure OHKO; Sunny Day 50 turnos, Growth +1/+2, Recover/Roost/Moonlight/Morning Sun/Synthesis, Tail Whip/Growl/Thunder Wave/Protect, Self-Destruct e Explosion (metade para alvo e usuario), Circle Throw (empurra 4), Splash (salta 2) e U-turn (salta 3 para tras). Telemetria final: 0 sem handler e 0 erros
- Regressao: harnesses 27/27, 14/14, 19/19, 12/12, 51/51 e raios/onda11/alignment OK; `node --check` em `SkillLogic.js`, `combate.js`, `battleEventHandlers.js` e `statusEngine.js`
- Cache-busts em `jogo.html`: `SkillLogic.js` (`dano_fixo_sem_formula`), `combate.js` (`ghost_normal`), `battleEventHandlers.js` (`element_effects`) e `statusEngine.js` (`roosting`)

### Corrigido (2026-11-18) - IA usa a decisao canonica e telemetria de fallback
- Fase 7: `InimigoSelvagem._escolherSkillDeCombate` (usado no turno NPC quando a IA nao definiu `ultimaSkillIA`) deixou de sortear uniformemente e passou a chamar `AIChoiceEngine.escolher` com `attackPattern`, `attackRange`, `statusRange`, `selfStatusRange` e `abandonRangeOnHit` do plano da tatica. Com isso a escolha considera efetividade, valor de status, cura, AoE que atinge aliado e `TargetAlignments`; o sorteio por alcance fica apenas como fallback se a engine nao estiver carregada
- Fase 8: `battleEventDispatcher` ganhou telemetria por tipo (`obterStats().semHandlerPorTipo`, `zerarStats()`); `DamageFormulaEvent` foi registrado como tratado externamente (`SkillLogic.calcularDanoDeStrike`) para nao aparecer como lacuna
- `BoostCriticalEvent` corrigido para o canonico: soma `AddCrit` em `ctx.estado.CritLevel` (PMDC `AdditionalEffectBattleEvent.cs`) em vez de aplicar o status `focus_energy` no alvo
- `combate.js`: Dry Skin usava `M` antes da declaracao (ReferenceError em golpes de Fogo) e Galvanize reatribuia `const tipoAtaque` (TypeError). Dry Skin agora aplica x3/2 depois da efetividade composta e `tipoAtaque` e `let`
- Validado no browser (0 erros novos): Fogo 19 -> 28 com Dry Skin; Normal contra Agua 19 -> 38 com Galvanize; turno real de Pikachu contra o lider com 1 evento despachado/tratado e 0 sem handler

### Corrigido (2026-11-18) - Fallbacks de pose por indice do GFXParams
- `entidades.js` trocou o mapa manual de fallback por nome pela tabela canonica por indice (`GFX_FALLBACKS_POR_INDICE`), extraida de `third_party/PMDOSetup/PMDO/Base/GFXParams.xml` (38 acoes com `<Fallback>`)
- A tabela por indice corrige os nomes repetidos (25 Appeal e 26 Dance tem cadeias diferentes) e as cadeias que faltavam: Shake -> FlapAround -> Hover -> Charge, Dance -> FlapAround -> Hover -> Rotate, Sing -> Sound -> Shoot -> Charge, Sound -> Shoot -> Charge, Emit -> Shake -> Shoot -> Charge, Shock -> Emit -> Charge, Gas/SpAttack -> Shoot -> Charge, FlapAround -> Hover -> Charge, Hover -> Charge
- Efeito nas skills de cura: Healing Wish (361, ActionType 25) e Lunar Dance (461, ActionType 26) caiam em Idle quando o sprite nao tinha Appeal/Dance; no Squirtle agora tocam Rotate, como o GFXParams
- Medicao no browser: Squirtle sem Dance/Shake/Twirl/FlapAround/Hover/Sound/Emit; poses 25 e 26 -> Rotate, 29/30/33/35/36 -> Shoot, 19/32/34/38/44 -> Charge, 7 -> Shoot
- Cache-bust em `jogo.html`: `entidades.js` -> `v=20261118_gfxparams`

### Corrigido (2026-11-18) - Stomp e ActionFX de queda nascem no tile do alvo
- O Stomp (23) usava `actionFx` com `Print_Foot` (`MoveTo` 24 -> 0, `useDest = false`) e caia no proprio caster. No PMDO o `PassEmitter` (`CharAction.cs`) emite o `ActionFX` em `owner.MapLoc + HitOffset`, ou seja, no SQM do usuario
- Regra do dono do jogo (2026-11-18): particle `MoveTo` descendente deve cair no tile do alvo, coerente com a regra da direcao Down ja aplicada. `effectManager._dispararListEmitters` forca `positions.dstPos` para todo emitter `MoveTo` com `heightEnd < heightStart`, independente de `useDest`
- `playSkillVfx`: quando o `actionFx` contem `MoveTo` descendente, o bloco passa `{ srcPos, dstPos, atacante }` em vez de `actionFxPos` (que fixa o destino no caster). Cobre Stomp (23, `Print_Foot` 24 -> 0), Hammer Arm (359, `Hammer_Arm_Fist` 80 -> 0), Crush Grip (462, `Crush_Grip_Hand` 80 -> 0) e Gigaton Hammer (893, `Gigaton_Hammer_PMDO` 32 -> 10); os demais `ActionFX` continuam no caster
- Sem regressao no Karate Chop (2), que ja usava `hitFx` e caia no alvo; os `hitFx` 136 e 335 tambem seguem no tile atingido
- Medicao real (Playwright, 0 erros de console): caster em (132, 396) olhando para oeste (6) e alvo em (156, 396); `Print_Foot` criada em x = 156, y = 396, `dir = 0` (antes nascia em 132, 396). Hammer Arm, Crush Grip e Gigaton Hammer tambem entregam `dst` no tile do alvo
- Regressao: harnesses 27/27 (tiles), 14/14 (integracao), 19/19 (condicionais) e 12/12 (alignment); `node --check` em `effectManager.js`
- Cache-bust em `jogo.html`: `effectManager.js` (-> `v=20261118_stomp_queda`)

### Ajustado (2026-11-18) - Clima e terreno canonicos (Counter 50, tick a cada 5 rodadas, dano 1/12)
- `GiveMapStatusEvent` dos 13 golpes do dump tem `Counter = 0`, que significa "usar o `MapCountDownState.Counter` do MapStatusData" (50 nos climas/terrenos), nao duracao 5. `tools/export_skill_effects.js` passou a ler o Counter do JSON de `Data/MapStatus` e `data/skill_effects.json` / `data/skill_effects_data.js` foram regenerados
- `mapStatus.js`: `MAP_STATUS_TURNOS_PADRAO = 50`; o mesmo clima reaplicado estende pela regra do `MapStatusRefreshEvent` (so aumenta, Counter -1 nunca e sobrescrito); Trick/Wonder/Magic Room seguem o `MapStatusToggleEvent` e desligam ao reaplicar; trocar de clima reseta o `MapTickState`
- Tick canonico (`SingleCharEvent.MapTickEvent`): `MapTickState.Counter = (Counter + 1) % 10` por rodada; `WeatherDamageEvent`/`WeatherHealEvent` so atuam quando `Counter % 5 == 0`. O motor antes aplicava dano de areia/granizo e cura do Grassy Terrain em toda rodada
- Dano do clima corrigido de `MaxHP / 16` para `MaxHP / 12`, com minimo 1, e Grassy Terrain cura `MaxHP / 12` (exceto tipo Voador); a duracao do clima agora cai 1 por rodada
- Defog (case `clear`) so dissipa MapStatus com `MapWeatherState` (climas e os quatro terrenos); Gravidade e as Salas nao tem esse estado e permanecem, como no `ReplaceStatusGroupEvent`
- `combate.js`: multiplicadores de clima/terreno do dump (`MultiplyElementEvent`) completos: Sol (Fogo 3/2, Agua 1/2), Chuva (Agua 3/2, Fogo 1/2), Grassy (Planta 3/2, Terra 1/2), Electric (Eletrico 3/2), Psychic (Psiquico 3/2) e Misty (Dragao 1/2). Antes os terrenos usavam `Math.max(stab, 3/2)` e Sol/Chuva nao existiam
- Medicao real (Playwright, 0 erros de console): com dano base 28, Sol leva Fogo a 42 e Agua a 14; Chuva o inverso; Grassy leva Planta a 42 e Terra a 14; Electric/Psiquico 42 no tipo; Misty reduz Dragao a 14. Areia com `MaxHP = 999999` causa 83333 nas rodadas 1, 6 e 11, nada nas demais, e `turns` cai de 50 para 38 em 12 rodadas; Trick Room reaplicada desliga; Defog nao remove Trick Room
- Cache-busts em `jogo.html`: `mapStatus.js`, `skillEffects.js`, `combate.js` e `skill_effects_data.js` (-> `v=20261118_mapstatus_canonico`, `v=20261118_clima_dano`, `v=20261118_mapstatus_counter50`)

### Ajustado (2026-11-18) - Particula que desce usa sempre a direcao Down (0)
- Regra do dono do jogo: toda particle `MoveTo` que DESCE (`heightEnd < heightStart`) com `animDir = -1` (herda a direcao) deve ser desenhada na pose frontal (Dir8.Down = 0), como se o caster estivesse olhando para baixo. No PMDO o `ExplodeFX` herda `user.CharDir` (`ExplosionData.cs: SetupEmit(tile, user.MapLoc, user.CharDir)`), e `MoveToAnim` usa essa direcao quando `AnimData.AnimDir` e None; o resultado era a sprite da queda girando conforme o olhar do caster
- `effectManager.js` (`_dispararEmitter`): calcula `dirEfetiva` uma unica vez; `animDir` fixo do dump continua mandando, `-1`/indefinido herda `pos.dir`, e a descida `MoveTo` forca `0`
- Cobertura: Healing Wish (361, `Healing_Wish_Projectile` 128 -> 0), Stomp (23, `Print_Foot` 24 -> 0), Karate Chop (2, `Print_Hand` 24 -> 1), High Jump Kick (136), Block (335), Hammer Arm (359), Crush Grip (462) e Gigaton Hammer (893). A subida da Healing Wish (`animDir` fixo 4) segue inalterada
- Medicao real (Playwright, 0 erros de console): caster olhando direita (2), esquerda (6), baixo (0) e cima (4) sempre resulta em `dirFinal = 0` na descida e `dirFinal = 4` na subida; Stomp com olhar 6 desce `Print_Foot` em 0 e o dano segue normal (800 -> 733)
- Regressao: harnesses 27/27 (tiles), 14/14 (integracao), 19/19 (condicionais) e 12/12 (alignment); `node --check` em `effectManager.js`
- Cache-bust em `jogo.html`: `effectManager.js` (→ `v=20261118_queda_dir`)

### Corrigido (2026-11-18) - Origem das particulas (PassEmitter/ExplodeFX) e fila de strikes concorrente
- A primeira particula da Healing Wish (`Healing_Wish_Projectile` da subida) nascia 1 SQM a frente do caster porque `playSkillVfx` sobrescrevia `dstPos` para `AreaAction` e os emitters do `ActionFX` (sem `useDest`) usavam esse `dstPos`. O `PassEmitter` canônico (`CharAction.cs`) emite em `owner.MapLoc + HitOffset`, o proprio SQM do caster
- `effectManager.js`: removida a sobrescrita de `dstPos` para `AreaAction`; os emitters do `ActionFX` passam a receber `actionFxPos = { srcPos, dstPos: srcPos }` (Judgment 449 mantem o offset da mao, agora com origem e destino no caster); o `dstPos` volta a ser o tile do alvo (ou o tile a frente quando nao ha alvo)
- `effectManager._origemExplosaoCanonica`: `ExplodeFX` nasce no tile atingido (`ExplosionData.ReleaseExplosion(tile)`); com alvo, no tile do alvo; sem alvo, no `groundZero` do `HitboxAction` (`AreaAction`/`AttackAction`/`SelfAction` = caster, `OffsetAction` = frente)
- `_dispararExplosaoSkill` monta `{ srcPos: caster, dstPos: tile da explosao }`, fiel a `SetupEmit(tile, user.MapLoc)` do dump: `SingleEmitter` com `UseDest=true` toca no caster e `UseDest=false` no tile (antes o par estava duplicado e o `UseDest=true` caia no tile)
- `entidades.js`: a fila de strikes agora e concorrente, como a `CircleSquareHitbox` (`TilesToHit` com tempo por tile). Cada item guarda `_resolvido`/`_explosaoDisparada`/`_esperaEfeitos` e e resolvido no proprio `delay`; antes um alvo esperava o pouso da explosao do alvo anterior (24 + 2 ticks por alvo), atrasando e desalinhando a Healing Wish com varios alvos. `_resolverDanoDoStrike(pend, item)` recebe o item e `_filaIndex` virou contador de itens resolvidos
- Medicao real (Playwright, 0 erros de console) da Healing Wish 361 com 3 aliados a distancias 1, 2 e 1: subida no caster em t=36; explosoes independentes em t=71 (dist 1, duas) e t=77 (dist 2); hits em t=96 e t=102; caster com `hpAtual = hp = heroiHP = 1`. Teste isolado: alvo a direita (subida no caster 804,396; descida no alvo 828,396) e alvo abaixo (subida 804,396; descida 804,420)
- Regressao: harnesses 27/27 (tiles), 14/14 (integracao), 19/19 (condicionais) e 12/12 (alignment); Tackle 800 -> 451, Swift 800 -> 738, Double Kick 800 -> 536 (2 hits) e a fila sempre finaliza; `node --check` em `effectManager.js` e `entidades.js`
- Cache-busts em `jogo.html`: `effectManager.js` e `entidades.js` (→ `v=20261118_particulas_origem`)

### Corrigido (2026-11-18) - Tempo canonico da Healing Wish e sincronizacao do HP
- O ramo de skill de status (categoria 3) montava a fila de alvos com atraso 0: a cura, o HitFX e o `HPTo1` caiam no `ActionPassed` da pose (~6 ticks), antes das PreActions (30), sem o `LagBehindTime` (30), sem a expansao por `Speed` e sem o pouso da explosao (`ExplodeFX.Delay` = 24). No status a explosao tambem era pulada (`pularExplosao`), entao o projetil descendente nunca aparecia
- `SkillLogic.js`: novo `_tempoCanonicoDeSkill` combina a ficha do `SkillDataBank` (`explosion.emitter`/`explodeFX`, sem o `Delay`) com o dump `SKILLS_EMITTER_FX` (`emitters`, `anim`, `emittersDelay`) e devolve `introTicks`, `lagBehind`, `speed` e `delayExplosao`; o ramo status define `atrasoPorAlvo = introTicks + lagBehind + dist*60/speed` e `action.delayExplosao`
- `entidades.js`: a fila (`_processarPassoAction`) dispara `playSkillExplosao` quando chega no alvo (projetil comeca a cair) e espera `delayExplosao` ticks para resolver cura/HitFX/OnHits; `_explosaoDisparada` evita disparo duplicado e o HitFX cai com `semLag` quando a fila ja contou o `LagBehindTime` e o pouso
- `effectManager.js`: `PassEmitter`/`ActionFX` e o bloco de explosao somam os ticks restantes ate o `ActionPassed` da pose (`hitTimeTicks - actionTimeTicks`), como `Character.PerformBattleAction`; o visual do `ExplodeFX` nao e mais atrasado (o `Delay` pertence a hitbox da explosao, nao ao emitter)
- Sincronizacao de HP: `hp_to_1` alterava apenas os espelhos `heroiHP`/`hp` e o motor le `hpAtual` (fonte de verdade). `skillEffects._hpAtualDe`/`_setHP`, `statusEngine.curarAlvo`, `entidades._setHP` e `Player.receberDano`/`restaurarVidaCompleta` agora mantem `hpAtual`, `hp` e `heroiHP` no mesmo valor (cura de aliado/inimigo e dano do lider conferidos no navegador)
- Medicao real (Playwright, 0 erros de console) da Healing Wish 361 contra um alvo adjacente: som + `Healing_Wish_Charge` em t=1; `Healing_Wish_Projectile` sobe (0 -> 128, 24 ticks) em t=36; explosao em t=70; projetil desce (128 -> 0, 24 ticks) em t=71; `Healing_Wish_Hit` + `DUN_Healing_Wish_2` + cura em t=95/96; caster com `hpAtual = hp = heroiHP = 1` em t=96
- Cache-busts em `jogo.html`: `SkillLogic.js`, `effectManager.js`, `entidades.js`, `player.js`, `skillEffects.js` e `statusEngine.js` (→ `v=20261118_healing_wish_tempo*`)

### Corrigido (2026-11-18) - VFX do Hyper Beam: o proprio beam desenhado pela BeamSweepHitbox
- O `WaveMotionAction` do PMDO nao usa emitters de particulas: o golpe e o sprite de feixe (`BeamAnimData`) desenhado pela `BeamSweepHitbox` (`Hitbox.cs` + `BeamSheet.DrawBeam`). O motor so tinha beams verticais ("descend"/"settle"), entao o Hyper Beam 63 so tremia a tela e destruia a parede
- `tools/export_hitbox_full.cjs` exporta `anim` (animIndex, frameTime, startFrame, endFrame, animDir, animFlip, alpha), `wide` e `linger` do HitboxAction; `data/skills_hitbox_full.json` e `data/skills_hitbox_full_data.js` regenerados (883 skills)
- `effectManager._dispararBeamHorizontal` e o novo modo `sweep` em `_atualizarBeams`/`_desenharBeams`: cauda 1 SQM a frente do centro do caster, corpo esticado ate `DistanceTraveled - TileSize/2` e cabeca na ponta, com a direcao de `atacante.linha`
- Velocidade canonica `Speed` em tiles/segundo convertida para `Speed * TileSize / MAX_FPS` px/tick (10 = 4 px/tick a 60fps); frame alternado a cada `FrameTime` ticks; apos alcancar o `Range`, o feixe permanece imovel por `Linger` ticks e e removido
- `playSkillVfx` dispara o beam ao fim do OnIntro (`introTicks`), como a `ReleaseHitboxes` canonica; cobre Hyper Beam 63, Solar Beam 76, Light of Ruin e as demais skills com `WaveMotionAction`
- Validacao no navegador em `http://127.0.0.1:8001/jogo.html` sem erros de console; teste no canvas offscreen: beam criado no primeiro tick, 4 px/tick, 192 px em 48 ticks, 5605 pixels pintados na direcao correta e removido depois do `Linger`

### Adicionado (2026-11-17) - Fase 4: tiles atingidos, terreno, armadilhas e itens no chao
- Handlers reais em `battleEventHandlers.js` para `RemoveTerrainStateEvent`, `RemoveTerrainEvent`, `ChangeTerrainEvent`, `ShatterTerrainEvent`, `SetTrapEvent`, `RemoveTrapEvent`, `RevealTrapEvent` e `RemoveItemEvent`; eles saem de `NOOP_TYPES_SKIPPED` e passam a operar em `window.dungeon`
- `dungeon.js` ganha `terrenoTipo`, `terrenoEstados`, `alterarTerreno`, `obterArmadilha`, `definirArmadilha`, `removerArmadilha`, `revelarArmadilha` e o mapa `armadilhas`; parede interna e `wall` com `WallTerrainState`, borda e `unbreakable` (nunca alteravel) e chao e `floor` sem estados
- `RemoveTerrainStateEvent` so remove o tile quando o estado listado existe (Foliage em skill de grama nao escava parede); `ShatterTerrainEvent` destroi o tile e os quatro vizinhos cardeais do mesmo tipo; `SetTrapEvent` so cria em chao passavel sem armadilha; `RemoveTrapEvent` e `RevealTrapEvent` respeitam a armadilha existente
- `RemoveItemEvent` segue `MapItemBattleEvent`: `BlockedByTerrain=true` so remove em `floor`; item com `CannotDrop` permanece no chao e dinheiro sempre e removido
- `SkillLogic._despacharTilesAtingidos` dispara `BeforeExplosion` uma vez e `OnHitTiles` por tile, com `ctx.tile = {x,y}` e `ctx.tiles`; aceita chaves `"x,y"` da explosao e objetos `{x,y}` do hitbox/caminho do rush; cobre tambem o ramo de skill de explosao sem alvo direto
- `attackArea.js` inclui o tile de parede na linha de projetil/feixe e nao corta a cobertura em `StopAtWall` (coerente com `CircleSweepHitbox`/`BeamSweepHitbox`), mantendo `StopAtHit`
- `AlignmentDifferentEvent` implementado em `beforeHits`: quando o alvo casa com `Alignments` (Self=1, Friend=2, Foe=4), a ficha efetiva vira o `NewData` para o restante do hit, com `suprimirDano` e acerto forcado quando `HitRate < 0`; Present (cura 1/3), Uproar, Smelling Salts, Wake-Up Slap, Sparkling Aria, Pollen Puff e Freezy Frost passam a aplicar o efeito de aliado
- `tools/gerarItensPmdo.js` grava `cannotDrop: true` quando o dataset tem `CannotDrop` e `src/data/itensPmdo.js` foi regenerado (2000 itens Released, 1573 protegidos)
- Removido o atalho morto `explode_aoe` de `skillEffects.js` e de `aiChoices.js` (nenhuma skill usava; Self-Destruct/Explosion usam `CutHPDamageEvent` em `OnHits`)
- Validacao: harnesses temporarios Node com 27 assercoes de tile/terreno/itens, 14 de integracao `SkillLogic` (feixe atravessa parede, explosao 3x3, BeforeExplosion) e 12 de `AlignmentDifferentEvent`, alem dos 19 de condicionais da onda 12; `node --check` nos arquivos alterados

### Adicionado (2026-11-17) - Boomerang, Rays e StopAtHit na geometria dos golpes
- ProjectileAction.RayCount do dump vira `rays` em `data/skills_hitbox_full.json` e no `hitbox` de `skillSchema.js`; `attackArea.js` multiplica as linhas pelo mapeamento canonico (0=One, 1=Three, 2=FourCross, 3=Five, 4=Eight) e aplica `AddAngles` como soma modular de 45 graus no Dir8
- 9 skills com Rays conferidas no dump: Air Cutter 314, Blast Burn 307, Ceaseless Edge 845, Fire Blast 126, Hidden Power 237, Pin Missile 42, Power Gem 408, Psycho Cut 427 e Thunderbolt 85
- Boomerang (Bonemerang 155) equivale a StopAtHit=false: a ida e a volta percorrem a mesma linha, entao todos os alvos do caminho sao atingidos uma unica vez por strike
- `StopAtHit` e `StopAtWall` do ProjectileAction agora sao honrados por `linhaCanonica`: 82 das 112 skills com projetil param no primeiro alvo e no bloqueador; AttackAction e WaveMotionAction mantem o piercing anterior via `_linhaAteAlvo`
- `_alvosProjetil` calcula as direcoes por raio, deduplica alvos repetidos e devolve as linhas para o VFX; exports globais `window.direcoesDosRaios` e `window.linhaCanonica`
- `tools/export_hitbox_full.cjs` exporta `stopAtHit`, `stopAtWall`, `rays` e `boomerang`; regenerados `data/skills_hitbox_full.json` e `data/skills_hitbox_full_data.js` (883 skills)
- Conferido: 155 com boomerang=true, 126 com rays=3, 85 com rays=4, e 314/42/408/427/845 com rays=1

### Adicionado (2026-11-17) - Fase 6: FX fino de area (delays e emitters restantes)
- `tools/export_area_fx.js` generalizado para todas as familias de emitter: 95 skills em `data/skill_area_fx.json` / `data/skill_area_fx_data.js`, com `emitterType`, `animsDetalhe` (frameTime, totalTime, estatico, startFrame, endFrame, animDir, animFlip, frameOffset, cycles, alpha) e campos por familia
- Distribuicao por hitboxType: AreaAction 65, ProjectileAction 14, DashAction 8, OffsetAction 5, AttackAction 2 e ThrowAction 1
- `effectManager._dispararAreaFx` despacha por `emitterType` para a semantica canonica de cada `.cs`: CircleSquareReleaseEmitter, CircleSquareAreaEmitter, CircleSquareSprinkleEmitter, CircleSquareFountainEmitter, FiniteReleaseEmitter, FiniteReleaseRangeEmitter, AttachReleaseEmitter, AttachReleaseRangeEmitter, AttachAreaEmitter, FiniteAreaEmitter, SqueezedAreaEmitter, StaticAreaEmitter e MultiCircleSquareEmitter (recursivo nos sub-emitters)
- `CircleSquareAreaEmitter` corrigido para `CreateStatic` com `LocHeight`, `endRange = Range*TileSize + TileSize/2 + RangeDiff` e particulas paradas no anel crescente
- `CircleSquareSprinkleEmitter` corrigido para `CreateParticle` com `StartHeight`, `HeightSpeed` e `SpeedDiff`
- `CircleSquareFountainEmitter` implementado: `Bursts x ParticlesPerBurst` a cada `BurstTime`, nascimento ate `StartDistance` limitado ao Range, `resultRange` em Range..Range+RangeDiff, pico `HeightRatio*resultRange` e arco parabolico aproximado no render (`opts.arco`)
- Bug de fator 24 corrigido: `Speed` do hitbox e tiles/s e vira px/s no `SetupEmit`; antes o anel era calculado como se ja estivesse em px/s
- Angulos por setor canonicos: Cone (90 graus a frente de 45*Dir+45), Cross (eixos com deslocamento de meio tile), Sides (perpendicular com 135 nas diagonais e 90 nas cardinais) e Full (circulo completo), com cobertura dos 8 setores antes de repetir
- Fidelidade extra dos CircleSquare: escolha aleatoria de `Anims[Rand.Next(Anims.Count)]` (nao round-robin), filtro `0 <= dist <= Range` do SprinkleEmitter apos o desconto de meio tile do Cross/Sides e `animDir` do dump convertido do enum PMDO para o enum de recorte do projeto (involucao 8-x; `Dir8.None=8` herda a direcao do golpe)
- Centro do `HitboxAction.Emitter` resolvido por tipo: atacante em AreaAction/AttackAction, `GetLanding` (Range SQMs a frente, parando no bloqueador) em OffsetAction e trajeto nos emitters Attach*
- `_dispararStreamsCanonicos` emite um stream por direcao de raio e, em Boomerang, agenda o retorno dst->src apos o tempo de voo
- Rampa de shake canonica (`ScreenMover.cs`): `divShake = MinShake + MaxShake * (t/ShakeTime)`, com relogio de inicio/fim em `acionarShake`/`obterShake`; `MinShake` deixa de ser ignorado
- Aproximacoes declaradas: emitters Attach* sao emitidos em bursts ao longo do trajeto, `ResultAnim` nao e renderizado e `AbsoluteDelay` segue como no-op verificado (nao ha velocidade de batalha configuravel no motor atual)
- Validacao: harness Node temporario com 51 assercoes (streams por raio/boomerang/alcance, rampa de shake, dispatcher, helpers de direcao, contagens por emitterType, duracao do anel, fountain parabolico e centro por hitboxType); `node --check` em `effectManager.js`, `attackArea.js` e `skillSchema.js`; navegador em `http://127.0.0.1:8001/jogo.html` sem erros de console

### Alterado (2026-11-17) - Migracao dos caminhos canonicos para third_party
- Todos os caminhos `C:\Users\Derus\Documents\Codex\2026-10-09\vam\outputs\PMD-Idle-Workspace\PMDOSetup\PMDO` passam a apontar para `F:\POMD IDLE\third_party\PMDOSetup\PMDO`
- O dump `PMDODump-0.8.12` passa a apontar para `F:\POMD IDLE\third_party\PMDODump` em regras, docs e tools
- 39 arquivos atualizados com 64 substituicoes em tres passadas: 31 arquivos por prefixo absoluto, 7 para restos relativos e legados, e 7 para mencoes textuais (alguns arquivos receberam mais de uma passada)
- `tools/import_spritecollab.py` passa a resolver o banco de monstros em `third_party/PMDOSetup/PMDO/Data/Monster` e o candidato legado do prototipo em `third_party`
- `docs/MAPA-DE-REFERENCIAS.md` agora aponta para `third_party/PMDODump` e `third_party/PMDOSetup/PMDO`, e a coluna do prototipo usa `data/pokemon/` do projeto atual
- Referencias perdidas no incidente de 2026-11-17 mantidas como pendencia, por decisao do dono do projeto: `Referencia Imagem POMD` (12 PNGs e `Diagrama Do PMDO.md`), `mapa-completo-dos-dados-pmdo.md` e `third_party/_Item_Icon_alias.json`
- `scripts/verificar-apagar.ps1` mantem `C:\Users\Derus\Documents\Codex` na lista de alvos proibidos de forma intencional (nao e caminho de dados)
- Validacao: `tools/export_skill_effects.js` leu a fonte migrada e regenerou `data/skill_effects.json` sem diff; `node --check` nos 21 JS/CJS alterados e `ast.parse` nos dois Python alterados passaram

### Adicionado (2026-11-17) - Onda 11: ExplorerImmune, ThrowBack, WeatherHP, HPTo1 e WatchOrStrike
- ExplorerImmuneEvent (PMDC DamageModBattleEvent): handler em beforeHits marca o alvo da equipe do jogador (lider/parceiro/aliados) como imune; entidades.js consome a marca e zera o dano do golpe, sem cancelar os demais eventos do hit
- skillEffects.ohko: equipe do jogador nunca recebe ohko (ExplorerImmuneEvent) e continua imune por tipo (pedra/metal/fantasma)
- ThrowBackEvent: coberto pelo banco de efeitos regenerado; Seismic Toss (69) e Night Shade (101) causam dano fixo igual ao nivel (LevelDamageEvent), e o empurrao do ThrowBack segue no efeito knockback
- WeatherHPEvent corrigido para a formula canonica do PMDC: MaxHP*HPDiv/12, dobrando no clima favoravel (WeatherPair=true) e reduzindo a metade no desfavoravel; sem clima usa o valor base (Morning Sun 4/12, Synthesis 6/12, Moonlight 3/12, Floral Healing 3/12)
- MaxHPDamageEvent passa a usar o MaxHP do alvo do evento (Sonic Boom/Fling), nao o do atacante; Belly Drum continua pagando o custo no proprio usuario
- UserHPDamageEvent: Reverse=true usa MaxHP-HP (Dragon Rage 82) e Reverse=false usa o HP atual (Final Gambit 515)
- HPTo1Event: aplicado uma unica vez no fim do ataque (Memento/Healing Wish/Lunar Dance), sem duplicar com o disparo por hit
- WatchOrStrikeEvent: ciclo de 2 turnos conduzido pelo chargeInfo do SkillLogic (turno 1 aplica o status e nao ataca; turno 2 remove o status e ataca) e FollowUpEvent implementado no statusEngine
- FollowUpEvent (PMDC BystanderBattleEvent): Retaliate (raio 1) e Fire/Water/Grass Pledge (raio 4) ficam em guarda por 6 turnos (CountDownState do dump) e revidam quando um inimigo no raio acerta um golpe com dano > 0; o contra-ataque nao cobra PP e nao encadeia outro follow-up; quando o alvo esta fora do alcance normal, o golpe e resolvido direto (o motor nao tem HitOffset)
- Retaliate/Pledges removidos do CHARGE_FORCE (nao sao ForceMoveEvent; a guarda nao obriga a agir)
- tools/export_skill_effects.js: fonte canonica prioriza third_party/PMDOSetup/PMDO/Data/Skill; novos tipos level_damage e weatherPair/hpDen; regeneracao de data/skill_effects.json (6 skills alteradas, 390 inalteradas)

### Alterado (2026-11-17) - Apagamento Seguro: NUNCA exclusao definitiva; sempre Lixeira
- Regras globais (regras-apagamento-seguro.md) reescritas: o assistente nunca exclui definitivamente; todo item que sai de lugar vai para `C:\Users\Derus\.local\share\opencode\trash-pomd-<AAAAMMDD-HHMMSS>\`, com data e hora
- Exclusao definitiva so acontece pelo usuario, na Lixeira do Windows, quando ele quiser; o assistente nunca executa `Remove-Item -Force`, `rm -rf`, `del`, `rd /s` ou `git clean -fd`, sob qualquer justificativa
- Script `scripts/verificar-apagar.ps1` reescrito: a unica acao destrutiva disponivel e MOVER para a lixeira (padrao `-Mover`); removido o modo `-ApagarDeVez` e qualquer chamada `Remove-Item` do script
- `AGENTS.md` e `.gemini/rules/pmd-rules.md` (secao 6) alinhados a Verificacao 3 = SEMPRE lixeira
- Testado: sem `-Mover` so lista inventario e nao toca nada; com `-Mover` preserva o conteudo integro e move para a lixeira datada; alvos proibidos abortam como antes

### Adicionado (2026-11-17) - Apagamento Seguro: 3 verificacoes + releitura 3x (global e projeto)
- Regras globais criadas: `C:\Users\Derus\.config\opencode\regras-apagamento-seguro.md` (carregadas em TODAS as sessoes e projetos via `~/.config/opencode/opencode.json`)
- Verificacao 1 (Releitura do codigo, 3 vezes): ler o comando/script final 3 vezes antes de executar; releitura 1 identifica variavel por variavel + escapes e variaveis vazias (causa raiz do incidente de 2026-11-17 que apagou o repositorio e a raiz de F:); releitura 2 confere inventario (contagem/bytes) contra a lista aprovada pelo usuario na ultima mensagem; releitura 3 confirma que o texto executado e exatamente o aprovado
- Verificacao 2 (Alvo proibido): abortar e perguntar para raiz de unidade, diretorio do projeto, .git/, third_party/ inteiros, Documents/Downloads/Users/Desktop inteiros ou qualquer ancestral do CWD; sem wildcards em diretorios amplos
- Verificacao 3 (Backup + confirmacao dupla): mover por padrao para `C:\Users\Derus\.local\share\opencode\trash-pomd-<data>\`; exclusao definitiva so com autorizacao expressa e separada do usuario, com a lista nominal exata vista e aprovada
- Script obrigatorio do projeto: `scripts/verificar-apagar.ps1 -Alvo <caminho>` (aborta para alvos proibidos e mostra inventario: contagem + bytes + fim de entrega)
- MDs atualizados: AGENTS.md (secao "Apagamento Seguro"), .gemini/rules/pmd-rules.md (secao 6), referencias cruzadas para as regras globais e o script

### Adicionado (2026-11-17) - StatusPowerEvent canonico: basePower dobrado se alvo esta com o status
- PMDC StatusPowerEvent (antesHits): dobra o base power se o alvo estiver com o StatusID referenciado
- Dump: Dream Eater(138)sleep; Smelling Salts(265) paralyze; Wake-Up Slap(358) sleep; Venoshock(474) poison/poison_toxic; Barb Barrage(839) poison/poison_toxic; Avalanche(419) wasHurtLastTurn (affects AoE caster)
- Implementado inline em calcularDanoDeStrike (antes do pack ser montado):
  * 474 Venoshock / 839 Barb Barrage: (Sleep/Paralyze/Poison/Poison_Toxic) afetam o ALVO->BP dobrado
  * 138 Dream Eater / 358 Wake-Up Slap: sleep no ALVO->BP dobrado
  * 419 Avalanche: wasHurtLastTurn (atacante.foiAlvejado) -> AffectTarget=false -> BP do atacante dobrado
- Validado no browser: Venoshock em alvo envenenado d� BP=100 (dano 22); em alvo normal BP=50 (dano 6)
- Cache-bust: SkillLogic.js em jogo.html (v=20261117_statuspower)

### Alterado (2026-11-17) - Wish: particulas nascem em tempo canonico do dump (4.5s), nao mais em 0.18s
- O usuario optou por manter o can�nico literal: as 4 particulas do CircleSquareAreaEmitter nascem nos ticks 135, 191, 233 e 270 do dump (Speed=8 px/s, MAX_FPS=60)
- Antes, o motor usava durationTicks=floor(endRange/speedPx*FPS) levando tudo para ~11 ticks (~0.18s); as 4 particulas nasciam praticamente ao mesmo tempo
- EffectManager._tick roda a 60 ticks/s (confirmado: ~60.2 medido) - trata 1 tick como 1 frame 60fps, como o resto do projeto
- Novos calculos (CircleSquareAreaEmitter.Update canonico):
  durationTicks = ceil(endRange * 60 / Speed)            // Wish: 270 ticks
  ticks(n) = floor(radius(n) * 60 / Speed)               // 135, 191, 233, 270
  radius(n) = sqrt((n + 1) / TotalParticles) * endRange // 18.0, 25.5, 31.2, 36.0 px
- Validado no browser com logs de tick: particula 1 em T0+135 (225,572), 2 em T0+190 (466,572), 3 em T0+233 (413,533), 4 em T0+270 (233,590)
- Sleep Powder, Poison Powder, Stun Spore continuam corretos (59 particulas cada, BorderRadius=60px, speed=5)
- Cache-bust: effectManager.js em jogo.html (v=20261117_sprinkle_dur270)

### Alterado (2026-11-17) - VFX CircleSquareAreaEmitter canonico: anel expansivo, nao tiles
- O_PMD canonico (CircleSquareSprinkleEmitter/AreaEmitter) emite as particulas em um anel de raio crescente (CurrentRadius = ActionTime.FractionOf(Speed, FPS)), distribuindo TotalParticles = Round(ParticlesPerTile * pi * Range_px^2 / TileSize^2) de acordo com o quadrado do raio
- Antes o POMD IDLE derramava particulas em TODOS os tiles de uma vez, com bursts artificiais, dando ~54 particulas para o Wish quando o dump pede 4
- _dispararSprinkleArea reescrito pelo can�nico: calcula EndRange (Range*TileSize + TileSize/2 + RangeDiff), TotalParticles e as emite em ticks proporcionais a sqrt(n/total) ao longo do tempo de efeito; as particulas nascem em cada tick no anel corrente
- Validado no browser:
  * Wish: 4 particulas (canonico exato) em ticks crescentes
  * Sleep Powder/Stun Spore/Poison Powder: 59 particulas (cada Powder: ppt=3, endRange=60px) - correto
  * Swift (Cone): 20 particulas - correto
  * Ember: 8 particulas (Bursts=4 x 2 do dump) - correto
- Angulo do cone (AreaLimit=Cone) usa a formula do dump: (45*Dir + 45) + rand*90; Full 360; Cross eixos cardinais; Sides perpendiculares
- Cache-bust: effectManager.js em jogo.html (v=20261117_sprinkle_anel_expansion)

### Corrigido (2026-11-17) - Overlay canonico (FiniteOverlayEmitter) cobre a viewport inteira
- Bug: o overlay "White" da Wish (preActions com FiniteOverlayEmitter) estava desenhando em coordenadas do mundo (translacao da camera), deixando o canvas intacto (preto) - a tela nao escurecia
- Corrigido: _desenharOverlays com tinta agora faz ctx.setTransform(1,0,0,1,0,0) antes do fillRect, cobrindo o canvas inteiro (viewport); save/restore consistente (o opaco preto do dump)
- Conteudo registrado em SKILLS_EMITTER_FX[273]: layer=0 (DrawLayer.Back), tinta "0, 0, 0, 255" (preto opaco), RepeatX/Y
- Cache-bust: effectManager.js em jogo.html (v=20261117_overlay_fix)

### Corrigido (2026-11-17) - Skills de aliados/equipment agora respeitam TargetAlignments (nao a direcao de olhar)
- Bug: _linhaAteAlvo filtrava por quem estivesse na SQM da frente do ator; skills de aliados com HitTiles=false e Range>1 (Morning Sun Range 4, Milk Drink Range 2, Healing Wish Range 4, Wish Range 1) devolviam lista VAZIA, nunca acertavam o aliado
- Causa raiz: o can�nico do PMDO determine o alvo por IsTargeted (alignment check), nao por linha reta do olhar; a direcao so ordena a distancia
- Corrigido: obterAlvosAfetados com HitTiles=false segue agora o alignment (igual o PMDO), tanto para Range>1 (_areaAoRedor centrado no caster) como para Range<=1 (alvo elegivel ou primeiro candidato)
- O fallback do tipo AREA preservou _areaCone/_areaCross/_areaSides/_areaAoRedor para HitTiles=true e Cone/Cross/Sides
- Como validar no browser: SPAWN DUMMY (ALIADO) + USAR SKILL para Mist, Wish, Refresh, Heal Bell, Morning Sun, Healing Wish, Milk Drink - o aliado e encontrado
- Validado no browser: Healing Wish retorna [SUBSTITUTE]; Milk Drink retorna [SUBSTITUTE]; Morning Sun [Bulbasaur, SUBSTITUTE]; Wish retorna [SUBSTITUTE]; Refresh retorna [SUBSTITUTE]; Ember e Swift continuam encontrando o alvo na direcao que o ator aponta
- Cache-bust: attackArea.js em jogo.html (v=20261117_aliados_alignment2)

### Adicionado (2026-11-17) - ParticleAnim canonico PMDO exportado e honrado (5 campos de animacao)
- Pela ordem do dono do jogo: exportar os 5 parametros do ParticleAnim do dump e honrar nos motores: startFrame, endFrame, animDir, animFlip, frameOffset (mais cycles, ja respeitado pelo lifeTicks=TotalTime)
- tools/export_area_fx.js: passa a exportar tambem startFrame, endFrame, animDir, animFlip, frameOffset, cycles; data/skill_area_fx_data.js regenerado (62 skills, todas com os 5 campos)
- effectManager.js: entry de emitter carrega startFrame/endFrame/animDir/animFlip/frameOffset; strip/grid consome frLo/frLen/frOff conforme o dump (StartFrame/EndFrame limitam a fatia da anim; FrameOffset desloca a leitura)
- animFlip: XOR com o flip do _recorteDir (bit0 = FlipHorizontal, XNA SpriteEffects bitfield)
- _dispararSprinkleArea passa todos os 5 parametros para o emitter; _dispararReleaseConeCanonico (Ember) idem
- Validado no browser: Sleep Powder (cycles=0, startFrame=-1, endFrame=-1, animDir=-1) dispara com os campos corretos; Feather Dance (animDir=2), Heal Block (startFrame=0,endFrame=2,totalTime=14), Snarl (startFrame=1,endFrame=1), Ion Deluge (cycles=2), 405 Bug Buzz (dispara no ActionPassed, 0 erros)
- Cache-bust: effectManager.js e skill_area_fx_data.js em jogo.html

### Alterado (2026-11-17) - Sprinkle (Powders) fiel ao PMDO: SpeedDiff como velocidade e RangeDiff exportado/honrado
- Solicitado pelo dono do jogo: "vamos pelo canonico" para SpeedDiff e RangeDiff
- SpeedDiff (CircleSquareSprinkleEmitter.SpeedDiff): cada particula passa a nascer com velocidade horizontal aleatoria no intervalo [-SpeedDiff, +SpeedDiff] px/s (randDiff do dump: Rand.NextDouble()*2-1 * SpeedDiff); o deslocamento horizontal agora depende do tempo de vida da particula sobre a altura com HeightSpeed
- Vida das particulas do sprinkle: lifeTicks = TotalTime do dump (Cycles=0 -> vida exata, ex.: 60 ticks para o Sleep Powder) em vez de frames*frameTime*Cycles
- Altura: a queda calcula a partir de HeightSpeed (negativa cai): alturaCaida = -HeightSpeed * vidaSeg
- RangeDiff (CircleSquareAreaEmitter/FountainEmitter.RangeDiff): exportador tools/export_area_fx.js passa a exportar rangeDiff; SKILLS_AREA_FX regenerado com o campo; _dispararSprinkleArea honra o raio final (endRange/TILE) em effRange
- Validado no browser: Sleep Powder 450 particulas, vida=60, drift medio 7.6px max 15px; Perish Song, Mud Sport, Water Spout, Water Sport, Synchronoise - 0 destinos invalidos, 0 erros
- Cache-bust: effectManager.js e skill_area_fx_data.js em jogo.html

### Corrigido (2026-11-17) - VFX AreaFX: particulas caem nos tiles canonicos da area (Full/Cone/Cross/Sides)
- Solicitado pelo dono do jogo na revisao do Sleep Powder: a Skill acerta em area, mas a particula saia em cone na frente do caster
- _dispararSprinkleArea passou a usar o novo helper _tilesDaArea(cx, cy, range, hitArea, dir): HitArea 0 (Full) = 5x5 (25 tiles, com circulo range*2); HitArea 1 (Cone) = linhas a frente largura 2t+1; HitArea 2 (Cross) = eixos cardinais; HitArea 3 (Sides) = laterais perpendiculares ao olhar
- Sleep Powder (e VFX Full geral: Poison Powder, Stun Spore, Spore, Powder...) validado no browser: 450 particulas caindo em todos os 25 tiles do grid 2x2; Drift SpeedDiff=15 esporadicamente empurra particulas para tile vizinho fora da borda (canonico)
- Swift (Cone) revalidado: 8 tiles 3+5 a frente, 0 destinos invalidos
- Helper usa a mesma normalizacao vRaw -> {x, y} do vetorDoOlhar (o bug {dx, dy} vs {x, y} havia quebrado o Swift - corrigido no mesmo commit)
- Cache-bust: effectManager.js em jogo.html (v=20261117_vfx_full_tiles)

### Corrigido (2026-11-17) - HitArea Full (AreaAction) cobre 5x5 canonico (25 tiles) em Range 2
- Solicitado pelo dono do jogo na revisao da Sleep Powder: ela NAO e Cone (HitArea 0 = Full)
- dump canonico sleep_powder.json: AreaAction, HitTiles, HitArea 0 (Full), Range 2, HitRate 70, Category Status, grass, Speed 5, LagBehindTime 30, TargetAlignments 4, Sound DUN_Stun_Spore, Emitter CircleSquareSprinkleEmitter Spores_RSE_Green (FrameTime 6, Cycles 0, TotalTime 60), ParticlesPerTile 3, StartHeight 24, HeightSpeed -15, SpeedDiff 15, Layer 2; OnHits: StatusBattleEvent sleep
- dump conf: IsInSquareHitbox AreaLimit.Full com range=2 -> quadrado +-2 + circulo raio 4 => 25 tiles
- POMD IDLE _areaAoRedor usava r = range - 1 (Range 2 -> 1, so 3x3); corrigido para r = range (Range 2 -> 2 = 5x5)
- Afeta todas as skills HitArea Full (Poison Powder, Stun Spore, Sleep Powder, Powder, Rage Powder, etc.) e o fallback OffsetAction Area
- Validado no browser: _areaAoRedor(p, null, fake24, 2) retorna 24/24 alvos nas coordenadas esperadas (-2..2, tudo menos o caster)
- Cache-bust: attackArea.js em jogo.html (v=20261117_full_quadrant)

### Alterado (2026-11-17) - AreaFX de TODAS as skills do fallback: so sai no ActionPassed (canonico PMDO)
- confirmado pelo dono do jogo que o comportamento do Ember estava certinho (AreaFX no frame de contato da pose)
- Primeiro: relaxada a checagem (loop= false) por pose de golpe - pose de suporte/status tambem avanca actionTimeTicks (Idle com loop respeitado pelo contato)
- Descoberta no scan: 19 das 62 skills ainda disparavam no frame 0 porque usam actionAreaFx direto (SKILLS_EMITTER_FX) - esse caminho nao tinha a espera
- Corrigido: ramo 2.5 (actionAreaFx direto) passa a agendar com introTicks + ticksAtePassedArea, igual ao fallback de SKILLS_AREA_FX
- Resultado do scan no browser: 59 de 62 skills com AreaFX so no ActionPassed do atacante; 3 saem durante a pose de charge (Razor Wind, 16, 791) - comportamento do dump (Carga de 2 turnos/Fountain)
- 0 excecoes em calcularEExecutarAtaque para as 62 skills; nenhuma regressao no cone 3+5
- Cache-bust: effectManager.js em jogo.html (v=20261117_areafx_actionpassed3)

### Alterado (2026-11-17) - Ember (52): AreaFX so sai no ActionPassed da pose (canonico PMDO)
- No PMDO (Character.PerformBattleAction): OnIntro -> BeginAction -> WaitUntil(ActionPassed) -> ReleaseHitboxes - as particulas so saem quando a pose de ataque do Pok�mon chega ao frame de contato
- No POMD IDLE o playSkillVfx disparava as particulas no frame 0/1 da pose (dt=8-9ms, antes da pose terminar)
- Corrigido SO para o Ember (52): o fallback CircleSquareReleaseEmitter agenda as particulas em introTicks + (hitTimeTicks - actionTimeTicks) da pose atual do atacante
- Detector de pose de golpe: currentAction nao-loop com hitTimeTicks > 0 (nao depende de major, que a pose de ataque do jogo nao recebe)
- Validado no browser: emissao no dt=188ms desde o clique, poseTicks=12/12 (frame de contato canonico)
- Dano ja era aplicado em ActionPassed; agora a VFX acompanha o mesmo ponto do PMDO
- Apenas Ember por enquanto; se aprovado pelo dono do jogo, estender para as outras 62 skills do fallback (reavaliar o mesmo agendamento p/ demais AreaAction)
- Cache-bust: effectManager.js em jogo.html (v=20261117_ember_fx_actionpassed2)

### Alterado (2026-11-17) - Ember (52): particula vive ate totalTime do dump (CreateParticle PMDO)
- Vida da Fire_Spin_Fireball no PMDO = TotalTime do CreateParticle (Cycles=0), calculado como totalTime = (RangePx - dist) * MAX_FPS / SpeedPx/s ~ 14-15 ticks - NAO a soma frames x frameTime
- No POMD IDLE a particula morria aos 7 frames completos (frames x frameTime x cycles) - metade da vida canonica e metade do arco visivel
- Motor (_dispararEmitter): novo campo lifeTicks por emissao; update descarta a particula quando lifetime >= lifeTicks; minLife passa a respeitar lifeTicks
- _dispararReleaseConeCanonico (Ember): passa lifeTicks = totalTime em cada particula (como o CreateParticle(totalTime) do PMDO)
- Validado no browser com trace em setInterval(20ms): janela de visibilidade ~509ms; maxVida observada = 14 ticks (canonico: totalTime)
- Fire_Spin_Fireball continua ciclando os 7 frames durante todo o trajeto; outras skills inalteradas (lifeTicks=0 usa o caminho antigo)
- Cache-bust: effectManager.js em jogo.html (v=20261117_ember_life_totaltime2)

### Corrigido (2026-11-17) - Ember (52): direcao do cone do ReleaseEmitter canonico (conversao linha -> Dir8)
- Constatado pelo dono do jogo: a formula do dump "angleBase = (45 * Dir + 45)" usa o enum Dir8 do RogueElements (0=Down,1=DownLeft,2=Left,3=UpLeft,4=Up,5=UpRight,6=Right,7=DownRight), enquanto a linha PA do jogo usa numeracao propria (0=Baixo,1=SE,2=Direita,3=NE,4=Cima,5=NO,6=Esquerda,7=SO)
- Aplicar a formula com a linha PA fazia o cone ser acertado so em Baixo(0) e Cima(4) (os unicos indices coincidentes) e espelhado horizontalmente nas demais direcoes (este/oeste trocados)
- Corrigido: _dispararReleaseConeCanonico converte linha PA -> Dir8 PMDO via pmdoDir = (8 - linha) & 7 antes de aplicar a formula canonica; part�cula recebe dir = pmdoDir (nao tem efeito visual: Fire_Spin_Fireball e grid dirs=0)
- Validado no browser nas 8 direcoes: todas as particulas com dist>0 saem no cone de 90 graus a frente da direcao apontada; as com dist=0 (nascem sobre o caster, como o Rand(0..4) do dump) nao dependem da direcao
- Cache-bust: effectManager.js em jogo.html (v=20261117_ember_dir8_canonico)

### Corrigido (2026-11-17) - Fallback SKILLS_AREA_FX (emitter) das skills de area
- Descoberto que NENHUMA das 62 skills com SKILLS_AREA_FX usa actionAreaFx no jogo: todas caem no caminho fallback de effectManager.js (_dispararSprinkleArea a partir do centro)
- Fallback construia um objeto "frente" lendo v.x/v.y de vetorDoOlhar (que devolve {dx, dy}) -> v.x/v.y sempre undefined, "frente" resolvia para a propria SQM do caster (funcionava por acidente, pois o arco para a frente e calculado internamente no _dispararSprinkleArea)
- Corrigido: fallback passa o atacante (centro) direto; removido objeto "frente" obsoleto; comentario ajustado
- Validado no browser (scan das 62 skills emitindo com hook em _dispararEmitter): 100% emitem; 0 destinos NaN/invalidos; 0 excecoes em calcularEExecutarAtaque
- Cone (hitArea=1) usa o cone canonico 3+5 para as duas linhas a frente; demais hitAreas mantem o miolo anterior; o arco sai da SQM a frente do caster
- Cache-bust: effectManager.js em jogo.html (v=20261117_areafx_fallback_frente)

### Corrigido (2026-11-17) - Swift/Swift_RSE e skills Cone: particles cobrem o cone canonico 3+5
- Usuario verificou no PMDO real (jogando): o AreaAction Cone (HitArea=1, Range=2) do Swift/Ember atinge 3 SQMs na linha da frente + 5 SQMs na segunda linha (8 SQMs de dano); a SQM do caster conta por HitTiles=true, mas TargetAlignments=4 impede dano no caster
- Confirmado no codigo-fonte canonico RogueEssence (tredje_party/PMDC): CharAction.cs:661 chama Hitbox.IsInCircleSquareHitbox(targetLoc, loc, range * 2, range, hitArea, dir); Hitbox.cs IsInSquareHitbox aplica cone de 90 graus (dot products contra as duas linhas do cone) sobre o quadrado +/-Range; Ember/Swift sao AreaAction com HitArea=1 (Cone), Range 2 - 3+5 SQMs e o resultado canonico
- Aprendizado de processo: o DevSandbox.executarCheatSpawnMob reposiciona o spawn em espiral (raio 1-6) quando o SQM pedido nao e caminhavel; testes de acerto que dependem de posicoes exatas de spawn devem levar isso em conta
- effectManager.js (_dispararSprinkleArea): cone canonico 3+5 para hitArea=1 (dkLimit = dy + 1: dy=0 -> 3 SQMs, dy=1 -> 5 SQMs); demais hitAreas mantem o miolo anterior
- Particulas nascem na SQM a frente do caster e caem em arco no tiles do cone; validado no browser: destinos relativos = (-1,1) (0,1) (1,1) e (-2,2) (-1,2) (0,2) (1,2) (2,2), 0 destinos invalidos
- Dano do Swift/Ember/Cone permanece canonico (_areaCone, IsInSquareHitbox); validado anteriormente no browser
- Varias iteracoes de geometria foram feitas a pedido do dono do jogo e revertidas ao se confirmar o can�nico via PMDO (commit 5b03d3f)
- Cache-bust: effectManager.js em jogo.html (v=20261117_cone_3mais5_restaurado)

### Adicionado (2026-11-17) - MobSpawnWeak (PP pela metade / fullness 35) e Intrinsic por spawn aplicados
- data/zone_spawns.json regenerado com intrinsic e spawnFeatures por equipe (829 entradas): intrinsic resolvido para 174 spawns (ex.: Purrloin nasce com unburden, Magic Guard nos Golems); spawnFeatures: 829 MobSpawnWeak, 820 MobSpawnMovesOff, 25 MobSpawnItem, 87 MobSpawnUnrecruitable, 5 MobSpawnExclFamily, 1 MobSpawnExclAny
- PMDO can�nico (MobSpawnExtra.cs, MobSpawnWeak.ApplyFeature): o monstro nasce com Fullness = 35 e PP PELA METADE de cada skill (DivUp(BaseCharges, 2)). POMD IDLE n�o tem sistema de fome para NPCs: fullness � guardado como refer�ncia (this.fullness = 35) e o corte de PP � aplicado em _aplicarSpawnFeatures() ap�s aprender as skills
- entidades.js: InimigoSelvagem aceita intrinsic e spawnFeatures (par�metros 8 e 9); _aplicarSpawnFeatures() executa o DivUp(BaseCharges, 2) can�nico
- jogo.html (povoarAndar), respawn.js e DevSandbox.adicionar/executarCheatSpawnMob repassam intrinsic e spawnFeatures
- POMD IDLE ainda n�o tem sistema de habilidades de inimigo: intrinsic � apenas armazenado (this.intrinsic) para refer�ncia/log futuro, sem efeito em combate
- Validado no browser: inimigos do povoarAndar e spawns por DevTool nascem com PP pela metade (Peck 24->12, Leer 16->8, Tackle 22->11, String Shot 16->8) e fullness 35
- Cache-bust: entidades.js, dev.js, respawn.js em jogo.html

### Adicionado (2026-11-17) - Auto-pickup de item por NPC ao pisar no SQM
- Nova API itensChaoManager.coletarItemNoChao(x, y): retira o item do chao e devolve o objeto (sem tocar no inventario do lider)
- entidades.js (_atualizarMovimento): apos o NPC chegar no destino, se a tatica inclui FindItemPlan (item_finder) E o NPC nao segura item (DontWantItem canonico), equipa o item do chao (equipadoItem = item.id) + log "[IA] <b>X</b> pegou <b>Y</b>!"
- WanderNormal/wander_dumb CONTINUAM sem pegarem nada (canonico: so quem tem FindItemPlan pega item pisa)
- NPC que ja segura item NUNCA troca por outo pisa (bug corrigido: uma brecha de sobrescrita estava no primeiro patch)
- Validado no browser: Clefairy (item_finder) pisou na berry e a berry passou a ser this.equipadoItem ("berry_oran"); introl. Walmmand list demonstra a cadeia esta operante
- Cache-bust: entidades.js, itensChao.js em jogo.html.

### Corrigido (2026-11-17) - _areaCone reescrito segundo IsInSquareHitbox/AreaLimit.Cone canonico
- A heuristica de 45� estava diridade/com constantes, falhando em dire��es diagonais e dois cantos
- Nova implementa��o id�ntica a IsInSquareHitbox/Cone: cone1 = DIR8(dir+1), cone2 = DIR8(dir-1), ortho1 = -cone2, ortho2 = cone1; SQM v�lido se dot1 <= 0 e dot2 >= 0 (mesmo predicado do PMDO RogueEssence)
- Validado no browser: lider na linha 7 (SW) com inimigos em Sul, SE, Leste, Oeste, Norte; cone retorna apenas Sul (31,25) e Oeste (29,24)/cols  exatamente o 90� frontal SW
- Cache-bust: attackArea.js em jogo.html.

### Adicionado (2026-11-17) - HitArea canonico (AreaAction / OffsetAction) integrado ao motor de atingao
- Novo exportador tools/export_hitbox_full.cjs: gera data/skills_hitbox_full.json + data/skills_hitbox_full_data.js (window.SKILLS_HITBOX_FULL): 883 skills com hitArea, hitArea(tipe bruto do dump), burstTiles, hitArea, wideAngle, speed, lagBehindTime, preActionsCount, explosionTileEmitters, tileEmitter, actionFxSound/Delay, etc.
- Exemplo: full
- attackArea.js: HitboxEngine agora le _hitAreaCanonico(ficha) e respeita:
  * AreaAction 0=Full   -> _areaAoRedor (ja mantido)
  * AreaAction 1=Cone   -> _areaCone (cone frontal)
  * AreaAction 2=Cross  -> _areaCross (eixo X/Y)
  * AreaAction 3=Sides  -> _areaSides (perpendicular ao olhar)
  * OffsetAction 0=Tile -> apenas alvo
  * OffsetAction 1=Sides-> alvo + perpendiculares
  * OffsetAction 2=Cross-> alvo + cardinais
  * OffsetAction 3=Area -> alvo + todos adjacentes
- 52 skills tem TileEmitter nao vazio (Giga Drain, Absorb, Confusion, Fissure...) - importacao registrada; o VFX de tile ja e tocado a partir de skills_emitter_fx_data
- Validado no browser: window.SKILLS_HITBOX_FULL carregou 883 skills; skillSchema.obter(33).hitbox expoe hitArea/wideAngle/burstTiles/tileEmitter; obterAlvosAfetados retorna os alvos corretos para AreaAction e OffsetAction; console limpio
- Nao altera moves lineares (ATTACK/DASH/THROW/PROJECTILE/WAVE): comportamento mantido
- Cache-bust: attackArea.js em jogo.html.

### Adicionado (2026-11-17) - Abilities das fases Rapidas/Elementais/Condicionadas do dump gen 1
- Rapidas: Hustle (fisico x4/3 e -1 alcance via _rangeAtaqueOfensiva), Skill Link (multi-strike acerta sempre, calcPrecisao=101), Keen Eye (bloqueia baixa de Accuracy via StatStage check), Defiant (+2 Atk ao ter stat baixada - checado em aplicarEstagio), Natural Cure (HP cheio limpa status; tick em finalizarRodadaCompleta), Regenerator (fora de combate, +1/16 MaxHP/turno; nao precisa de inimigo em Range 5), Compound Eyes (+1 alcance via _rangeAtaqueOfensiva)
- Elementais (tabelas de imunidade/boost em calcularDanoFinal): Levitate (imune a TERRA), Lightning Rod (imune a ELETRICO +1 stage spAtk), Flash Fire (imune a FOGO + boostTipoFire x2 de fogo - predicao simplificada do type_boosted do dump)
- Condicionadas: Dry Skin (dano de Fogo x3/2; imune a AGUA; tick de rodada sunny -1/16 HP, chuva +1/16 HP em finalizarRodadaCompleta), Galvanize (Normal -> Eletrico no tipo de efetividade), Slush Rush (+1 stage SPEED no fim da rodada sob hail/neve), Sand Veil (50% evadao de golpes com alcance > 1 sob sandstorm)
- Clima nova: sandstorm adicionado a CLIMAS (30% de chance de ser sorteado pelo andar, como os outros 4) - efeitos atomic padraos do climaEngine rodados normalmente
- Pack inclui attackRange para habilidades que dependem dele (Sand Veil, etc.), intrinsicDefensor para immunity checks
- Validado no browser: Hustle phys 4->5 dmg; Levitate imuni TERRA (0 dmg); Skill Link = 101; Keen Eye bloqueia stat-drop; Defiant sobe atk +2; Compound Eyes, Lightning Rod, Flash Fire (set boostTipoFire) + Regenerator HP tick no final da rodada (10->12)
- Nao implementados nesta versao (precisam de camadas que o motor nao tem): Infiltrator (requer barrier de campo), Neutralizing Gas (requer suppression de ability), Soundproof (requer marcar moves sonoras), Unnerve (irrelevante - sem comida de NPC)
- Cache-bust: turnos.js, statStages.js, combate.js, pokemonai.js, climaEngine.js, SkillLogic.js em jogo.html; tag mapStatus.js lixo-reparada

### Adicionado (2026-11-17) - FindItemPlan canonico: NPC com tattica item_finder equipa o item do chao
- FindItemPlan: o monstro encosta no item (Chebyshev === 0) -> equipamento canonico: EquippedItem nao vazio depois do PickUp; o item e removido do chao e vira this.equipadoItem
- DontWantItem canonico: se o NPC ja segura um item (this.equipadoItem), nao coleta outro item ate morrer (dropping no SQM ja implementado em morrer())
- WanderNormal/WanderDumb permanecem sem FindItemPlan (correto): passes por cima de item IGNORA e continua vagueando/atacando, como no PMDO
- Log dupes: "<b>NOME</b> pegou <b>ITEM</b>!" no console + DevLog
- Validado no browser: processo ITEM_FINDER.planos[1].executar devolve MOVE para o item mais proximo; ao encostar, equipadoItem setado; itensNoChao diminui
- Cache-bust: pokemonai.js em jogo.html

### Adicionado (2026-11-17) - Item inicial de NPC + drop ao morrer + ThiefPlan canonico + Intrinsic/abilities do lider
- MobSpawnItem DO SPAWN canonico: data/zone_spawns.json regenerado com itemSpawn (25 entradas, 829 ao todo com 0 erro): criaturas gen 1 com sprite ativo que nascem com item - Farfetch'd, Persian, Charizard, Weezing, Magneton, Abra (TM), etc. Peso por "Rate" canonico
- InimigoSelvagem: campo equipadoItem (sorteio ponderado por Rate no spawn). Ao morrer, o NPC larga o item no SQM (largarItemNoChao em itensChao.js) + log "<b>X</b> derrubou Y!"
- ThiefPlan canonico: transcrito de ThiefPlan.cs/AvoidPlan.cs/DumbAvoid: o ladrao com item foge somando a distancia^2 a todos os inimigos vistos (jogador+aliados, visiveis por LoS Bresenham); encurralado, fica parado (AbortIfCornered)
- Lider com Intrinsic natural da especie (Data/Monster/<name>.json Intrinsic1): Bulbasaur=overgrow, Charmander=blaze, Squirtle=torrent, Cyndaquil=blaze, Pikachu=static
- Novo src/combat/abilities.js: hooks canonicos (Active/Intrinsic) implementados:
  * PinchEvent (Overgrow/Blaze/Torrent, HP <= MaxHP/4): x2 em golpes do tipo (integral no calcularDanoFinal)
  * Tinted Lens (MultiplyEffectiveEvent Reverse): se a efetividade seria < 1, x(3/2)
  * No Guard (SureShotEvent antes/depois do golpe): ambos acertem sempre (calcularPrecisaoEfetiva -> 101)
  * Sturdy (FullEndureEvent): o golpe nao derruba abaixo de 1 HP (confere antes da vida ser reduzida)
  * AFTERBEINGHIT de contato (o alvo e quem recebe): static (35% paralyze), poison_point (35% poison), tangling_hair (50% -1 Spe), effect_spore (sleep/paralyze/poison) - checado em receberDano; so dispara em golpe fisico de contato (category=1)
- Hook "opcoes.atacante + opcoes.contact" em Personagem.receberDano para AfterBeingHit contatos
- Validado no browser: Persian spawnado com held_toxic_orb larga no SQM ao morrer; ThiefPlan decide MOVE para longe do jogador; Overgrow com HP=1: pinchGolpe retorna 2 (e 1 com HP cheio); Sturdy segura em 1 HP com receberDano(15) ; Static infligiu paralyze em ~30% das 60 tentativas
- Nao implementados ainda (mantem-se no roadmap): cute_charm (sem status in_love), infiltrator, natural_cure, regenerator, dry_skin, fur_coat, slush_rush, galvanize, sand_veil (sem sandstorm), arena_trap, neutralizing_gas, soundproof, hustle, compound_eyes, skill_link, keen_eye, defiant, levitate, lightning_rod, flash_fire, unnerve, sturdy em outras vias (wilds etc.)
- Cache-bust: entidades.js, player.js, pokemonai.js, SkillLogic.js, combate.js, itensChao.js, respawn.js, dev.js, abilities.js (novo) em jogo.html

### Corrigido (2026-11-17) - SpriteCollab local sincronizado com o AnimData.xml (0 PNG faltante; 2604 arquivos restaurados do upstream)
- Os 404 do console (Charge/Rotate/Strike/Punch/Kick/Hover-Anim/Shadow/Offsets) ocorriam porque a copia local do SpriteCollab estava incompleta: declarava no credits.txt/AnimData.xml poses cujos PNGs nunca foram baixados para o projeto
- Sincronizacao a partir do upstream PMDCollab/SpriteCollab (raw), cobrindo as 151 pastas (gen 1): 2049 PNGs baixados a partir dos credits.txt locais + 555 declaracoes no AnimData.xml local que tambem faltavam (Special0, DeepBreath, Eat, Hover etc.)
- Poses com <CopyOf> no AnimData.xml (ex.: Strike = CopyOf Attack) nao geram arquivos proprios - nao foram tocadas
- AnimData.xml local NAO foi alterado (nenhuma pose local foi removida; apenas adicionamos arquivos)
- Resultado: toda pose declarada no AnimData.xml local sem CopyOf agora tem seus 3 PNGs (Anim/Shadow/Offsets) em disco

### Adicionado (2026-11-17) - SpecifiedSkills do spawn PMDO aplicadas (regra canonica de moveset por spawn)
- BUG: ao gerar o zone_spawns.json, o campo SpecifiedSkills (do dump tiny_tunnel etc.) foi descartado - o NPC nascia com o learnset de nivel (TODAS as moves de nivel X), ignorando o spawn especifico (Spearow nasce com Leer+Peck no tiny_tunnel, nao com Growl)
- data/zone_spawns.json regenerado: 829 entradas (todas as zonas) agora trazem specifiedSkills (ex.: Spearow tiny_tunnel = [43 Leer, 64 Peck]); cada monstro nasce SO com essas skills
- entidades.js: InimigoSelvagem aprendeu aprenderSkillsCustom(); _construirLearnsetInicial agora usa specifiedSkills quando estiverem presentes; DevSandbox.adicionar/executarCheatSpawnMob recebem specifiedSkills como novo parametro
- jogo.html (povoarAndar) e respawn.js passam escolha.specifiedSkills ao criar o inimigo
- Validado no browser: Caterpie nasce com [33, 81] apenas; Spearow com [43, 64] (Leer+Peck) apenas; IA decide MOVE para aproximacao no primeiro turno
- Cache-bust: entidades.js, dev.js, respawn.js em jogo.html.

### Corrigido (2026-11-17) - Spearow e inimigos sem dano a distancia nunca avancam
- BUG: Spearow (e similares) nao tem move ofensiva direta alcancavel a >1 SQM; WanderNormal RandomAttack escolhia so as duas moves de debuff (Growl/Leer), que nao matam, e o monstro nunca avancava em direcao ao lider - parado para sempre usando debuffs
- Solucao: o AttackFoesPlan agora checa, antes de atacar, se o ator tem alguma move de DANO DIRETO (Category != 3 e BP > 0) dentro do alcance do alvo - se nao tiver, retorna null (caindo para MOVE) e o ator caminha ate entrar no range
- Validado no browser: Spearow em dist 3 -> 2 -> 1 -> ataca com Peck (BICADA/id 64), lider perde HPate cair para 0
- Cache-bust: aiChoices.js, pokemonai.js em jogo.html.

### Adicionado (2026-11-17) - IA: FillRangeTargets (canonico, posicao de ataque por tile)
- AIRangeCalculator adicionado em aiChoices.js: FillRangeTargets calcula os tiles a partir dos quais o ator alcancaria o alvo (expande pelas 8 direcoes X _range da move; pondera peso pela distancia do tile); bestAttackTile devolve a melhor escolha de tile (de Approach, escolhe 1a ou 2a escolha para fechar a Linha/Atacar a seguir) - o Caterpie nao anda pra qualquer lado, agora escolhe posicoes com fallback approach corretamente.
- Integracao no AttackFoesPlan: Approach/Close usable antes de fallback chase; se o alvo nao esta em reta, o inimigo busca o tile de ataque com maior peso (ate posicionar para observar).
- Validado no browser: Caterpie diagonal dist=1 alinhada, continua atacando normalmente; HP do lider 18 apropriado.
- Item 3 (Status inflicted peso) verificado completo (CalculateStatusStackWorth): skip effect quando alvo ja tem status mesmo ou stage de stat no maximo.
- Item 2 (FOV canonico completo): fora do escopo nesta sessao (requer todas as bitmasks de visao Genius do PMDO).
- Cache-bust: aiChoices.js, pokemonai.js em jogo.html.

### Corrigido (2026-11-17) - Sem reta, inimigo nao atacava nem aproximava
- BUG: a fluxuacao UNICA do Wander Normal quando o alvo nao estava em uma das 8 retas faz o inimigo nao pegar mais nada a distancia; mas tambem nunca aproximava o Caterpie ate o lider (vagueava aleatoriamente)
- Solucao: o alinhamento (_estaAlinhado) so bloqueia o ATTACK (limita agora), mas MOVE de aproximacao (YCalcularProximoPasso para trazer o ator na coluna/linha/diagonal correta) continua funcionando sempre - o inimigo anda a cada turno ate conseguir atacar; caso fechado confirmado empiricamente: desde (16,7) -> (10,7) aproximando 1 SQM por turno
- Validado no browser: Caterpie dist 4 (dx=4, dy=1): turnos 0,1,2 caminhou ate dist 1, atacou (HP lider caiu pra 14); nada de moep fixo a distancia
- Cache-bust: pokemonai.js em jogo.html.

### Corrigido (2026-11-17) - NPC nao pode usar skill sem reta com o alvo
- BUGQUE: Caterpie/inimigo usava skill em qualquer distancia e sem estar em alinhamento com a reta do alvo -- o lider tomava ataque mesmo totalmente fora da linha de visao.
- Solucao: o AttackFoesPlan agora N so retorna ATTACK se o alvo estiver precisamente em uma das 8 retas puras ate o ator (horizontal, vertical ou diagonal de 45); fora delas, retorna null (caindo a MOVE/WAIT).
- Validado no browser: spawn Caterpie diagonal, lider sai da reta (dx=3, dy=1); IA decide MOVE (nao ataca); lider fica HP 18 por 12 turnos.
- Cache-bust: pokemonai.js em jogo.html.

### Corrigido (2026-11-17) - Fallback melee do NPC sempre acertado (reta ignorada)
- BUG: _performNpcMeleeAttack, quando a skill escolhida pela IA nao podia atingir o alvo (range/reta), caia num bloco fixo que interpola dano e dispara dispararAtaque sem checar alcance - o Caterpie acertava o lider mesmo fora da reta.
- Corrigido: se calcularEExecutarAtaque falha, desistir do ataque (nao cair no fallback). O fallback agora so age quando NAO ha window.skillLogicEngine carregada.
- Validado no browser: Caterpie diagonal (linha 7=linha incorreto para o que o lider sai) nao acerta mais o lider apos sair da reta; ataques reais so quando ha linha de visao reta.
- Cache-bust: turnos.js em jogo.html.

### Corrigido (2026-11-17) - Skills atiravam fora da reta (alinhamento)
- BUG: _linhaAteAlvo usava direction8(atacante -> alvo), o que faz skills de proj�til/rajada cruzarem para quem estiver na diagonal do alvo, mesmo fora da reta do ator (PMD: o ator vira de frente, depois a habilidade segue a sua linha de vista). Idem _linhaArremesso.
- Corrigido para vetorDoOlhar(atacante.linha) em ambos: so atinge quem estiver na trajetoria do olhar. Tambem removida a push manual de [alvo] no fim de _linhaAteAlvo (o can�nico nunca adiciona na mao  so quem estiver no caminho).
- Validado no browser: Caterpies a dist 2 HP do lider 18->12->6->0; so acertando na linha do olhar.
- Cache-bust: attackArea.js em jogo.html.

### Corrigido (2026-11-17) - NPC so atacava adjacente (dist<=1)
- BUG raiz de "inimigo a 2+ SQMs nao faz nada": em turnos.js, _performNpcMeleeAttack so era chamada quando dx<=1 e dy<=1; a IA decide ATTACK em qualquer alcance, mas ninguem disparava o ataque quando o inimigo nao estava adjacente - Caterpies a dist 2+ ficavam parados e sem log de combate.
- pokemonai.js: ultimaAcaoIA (ATTACK/MOVE/WAIT) + ultimaDirecaoIA setadas quando a IA decide ATTACK.
- turnos.js: se a IA decidiu ATTACK, executa o ataque independentemente da distancia (a skill interna resolve o range); antes, so adjacente.
- Validado no browser: lider 18 -> 12 HP apos ataque de Caterpie dist 2; console com ataques reais (Investida/Golpe/Estilingada); sem erros novos no console.
- Cache-bust: turnos.js, pokemonai.js em jogo.html.

### Adicionado (2026-11-17) - IA: targetLoc (memoria do ultimo local visto)
- src/entities/pokemonai.js: AttackFoesPlan guarda, por ator, a ultima posicao conhecida do alvo (ator._lastSeenTargetLoc) sempre que houver LoS; sem visao, o inimigo CAMINHA ate o ultimo local conhecido (em vez de vaguear) - alvo desaparece da vista e o inimigo segue; limpa a memoria ao chegar la ou se nao ha caminho.
- Validado no browser: a memoria e atualizada a cada turno com visao (2 Caterpies do andar registraram mem: {x,y} apos 1 turno).
- Cache-bust: pokemonai.js em jogo.html.

### Adicionado (2026-11-17) - IA: WatchOrStrike / cura / AoE / Retreat-Avoid
- src/entities/aiChoices.js:
  - B6/B7 (WatchOrStrikeEvent / StatusNeededEvent / DistanceOnlyEvent): Snore/Sleep Talk/Fake Out/First Impression/Sucker Punch so valem com o pre-requisito ativo (ator dormindo / turno 1 / ator ja foi alvejado); peso 0 caso contrario. IDs conferidos no dump.
  - B8 (CheckValue fallbacks): Super Fang/Explosion/Self-Destruct reembolsam 200*%HP do alvo pela fracao canonica; Dragon Rage/Final Gambit pelo %HP do usuario (reverse conforme reverse flag da effect).
  - B9 (IHealEvent): moves que curam o usuario/aliado valem proporcionais ao HP faltando no usuario (Rest, heal num/den); com HP cheio, valor 0.
  - B10 (AoE no peso): o golpe e recusado quando atinge o ator ou aliado na mesma faccao (usa attackArea.obterAlvosAfetados).
- src/entities/pokemonai.js: PositionPattern >= 2 (Avoid) agora RECUA um tile livre se o alvo estiver mais perto que o alcance maximo do moveset, mantendo-se ao alcance (canonico: move as far as possible dentro do range); senao, aproxima.
- Limites conhecidos: nenhuma destas skills esta no moveset de spawns Gen1 do dump (ids 152-520); nada muda no B1F hoje. Implementacao pronta como baseline para Chefes/estacoes Gen >= 2.
- Validado no browser: Oddish lv13 usando moveset completo; console sem erros novos.
- Cache-bust: aiChoices.js, pokemonai.js em jogo.html.

### Adicionado (2026-11-17) - Peso de status canonico (CalculateStatusStackWorth) + SpamAttackPlan + BossPlan
- src/entities/aiChoices.js: calcularStatusStackWorth(statusId, stack, existingStack) - transpiler exato de AIPlan.cs (limites mod_* -6..+6; mod_speed -3..+3), cai pela metade por cada estagio existente; calcularValorStatus() soma todos os efeitos de status do move (stage + status baseline, usando SKILLS_EFFECTS e statStageEngine.obterEstagio()); valorMove() para Status usa o peso real em vez do 100 fixo (Growl/Sweet Scent com 0 stages = 64; cai pela metade por stack; PO VENENOSO sem status = 100).
- src/entities/pokemonai.js: novos SpamAttackPlan (spam_attack/moon_dance: repete a primeira skill do moveset) e BossPlan (staged_boss: SmartAttack + Avoid; flag _bossUnlockAllMoves abaixo de 50% HP - comentado que o motor nao tem moves seladas). Registrados em AITactic e AITactic.POR_ID.
- Limites declarados: sem KnowsMatchups (resistencia de elemento de status); sem FOV real (LoS atual); StalkerPlan NAO transpilado (depende de BlockLight - sistema de luz de mapa inexistente); staged_boss/spam_attack nao usados por spawns Gen1 hoje.
- Validado no browser: valores verificados direto (PO_VENENOSO sem status = 100; SWEET SCENT com 0 stages = 64; stack worth com -2 = 16); Oddish lv13 continua usando o moveset completo; loop de turnos sem excecoes.
- Cache-bust: aiChoices.js, pokemonai.js em jogo.html.

### Adicionado (2026-11-17) - AIChoiceEngine: escolhas da IA canônicas (AIPlan.cs + AttackFoesPlan.cs)
- **NOVO `src/entities/aiChoices.js`**: transpiler do sistema de decisões do PMDO (`AIPlan.cs`/`AttackFoesPlan.cs` do PMDC, fonte disponível em `third_party/PMDC`). `AttackPattern` 0/1/2/3/4 (StandardAttack/DumbAttack pesos com Attack x2/RandomAttack/StatusAttack prioriza Status/SmartAttack); `AttackRange/StatusRange/SelfStatusRange` limitam o alcance MÁXIMO (relação com o foe mais próximo) respeitando `AbandonRangeOnHit` (se já foi alvo de um ataque — `foiAlvejado` — ignora os limites); peso de acerto por move com **efetividade de tipo real** (reutiliza `window.combate.TABELA_EFETIVIDADE`); **moves de Status do moveset agora são usadas** (antes ignoradas por completo — o Oddish finalmente solta Poison Powder).
- **`pokemonai.js`** (AttackFoesPlan): ranges `statusRange/selfStatusRange` no construtor; `CantWalk` (Charge/encarnação off) vira ataque com move produzido antes de andar; `ATTACK` carrega `skillId` (escolhida pela IA).
- **`turnos.js`**: o turno do NPC usa `inimigo.ultimaSkillIA` quando a IA escolheu a move (fallback no sorteio `_escolherSkillDeCombate`).
- **Validado no browser (Playwright, partida real)**: CATERPIE usou INVESTIDA; **ODDISH usou SWEET SCENT / ÁCIDO / ABSORÇÃO / GOLPE / PÓ VENENOSO** (o inimigo finalmente usa o moveset completo, status incluído); líder caiu para HP 2 sobreviver; renderização e turnos sem exceções.
- **Limites declarados (transpilação parcial honesta)**: peso de moves de status é aproximado (100 se alcança / alvo ao alcance; o PMDC calcula stack/heal worth via OnHitsBattleEvents completo, que não transpilei); sem FOV completo (LoS Bresenham atual); sem cobertura AoE no peso; sem `WatchOrStrikeEvent` (Special watch-and-attack).
- **Cache-bust**: `aiChoices.js` (novo), `pokemonai.js`, `turnos.js` em `jogo.html`.
- **Pendente**: validacao do jogador (Ctrl+F5).

### Adicionado (2026-11-17) - Nivel do spawn aplicado (inimigos nascem no nivel do andar)
- **BUG**: inimigos nasciam com `nivel = 1` fixo, ignorando o `Level Min/Max` do spawn no `data/zone_spawns.json` (B1F: Caterpie nivel 3). Sem aprender nada acima do nivel 1, inimigos nunca usam as moves de nivel 5+ (todas as moves de STATUS em Gen 1).
- **`src/entities/entidades.js`**: `InimigoSelvagem(x, y, nome, cfg, tatica, nivel)` - nivel aplicado antes de `_construirLearnsetInicial()`.
- **`src/debug/dev.js`**: `adicionar`/`executarCheatSpawnMob` aceitam `nivel` e repassam ao construtor.
- **`jogo.html`** (`povoarAndar`): sorteia nivel uniforme em `[nivelMin, nivelMax]` do spawn e passa ao criar o inimigo; **`src/world/respawn.js`**: repovoamento passa `nivelMin`.
- **Validado no browser (Playwright)**: B1F (secret_garden) - todos os Caterpies nascem nivel 3 (spawn pede nivel 3); moveset inalterado (Tackle/String Shot, ambos nivel 1).
- **Pendente**: validacao do jogador (Ctrl+F5).

### Corrigido (2026-11-17) - Inimigos NUNCA atacavam (visao por sala/restrita demais) + alcance de visao arbitrario
- **BUG (percepcao IA)**: apos a mudanca para visao por sala, os inimigos ficavam COMPLETAMENTE cegos fora da sala do lider - inclusive ADJACENTES no corredor; e o raio de visao de 7 SQMs (decisao arbitraria) deixava os inimigos do mapa inicial (10+ SQMs) vagando para sempre. Agora: LoS/Bresenham de mapa inteiro - parede/tile fora bloqueia, corredor aberto revela; removido o raio arbitrario (wander_normal: AttackRange=0 = mapa inteiro). `_mesmaSala` / `_temLinhaDeVisao` usados por todos os planos.
- **Validado no browser**: inimigo na mesma sala a 6 SQMs com corredor livre passa a ATACAR (antes MOVE); loop de turnos sem excecoes.
- **Pendente**: validacao do jogador (Ctrl+F5).

### Corrigido (2026-11-16) - Escada sem nenhum gatilho + Caterpie nunca atirava de longe
- **BUG (escada)**: nenhum codigo no projeto abria o prompt/menu da escada ao pisar nela (`promptEscadaAtivo = true` nao existia; `menuGround.abrir('escada')` nunca era chamado) - o lider pisava e nada acontecia. `src/entities/entidades.js` (aterrissagem do líder): ao aterrissar no SQM da escada (`dungeon.ehEscada`), abre o menu GROUND com PROCEDER / SAIR; se o menuGround nao existir (fallback), ativa o prompt legado F.
- **IA Ranged**: `AttackFoesPlan` (Approach/Close) avancava ate dist 1 antes de atacar - o Caterpie NUNCA atirava de longe. Agora ataca assim que o alvo entra no alcance do MOVESET (String Shot range 6), como pede o requisito de ataque a distancia do projeto e o moveset do B1F.
- **Validado no browser (Playwright)**: wander_normal com dist 5 e 6 -> ATTACK (antes MOVE); menuGround contexto 'escada' abre/fecha sem erro; ehEscada(base, base da escada) = true e falso fora.
- **Pendente**: validacao do jogador no navegador (pisar na escada e confirmar PROCEDER para descer ao B2F com wander_dumb); cache-bust aplicado a `entidades.js` e `pokemonai.js`.

### Adicionado (2026-11-16) - IA dos inimigos: taticas do spawn aplicadas + planos canonicos novos
- Diagnostico: `data/zone_spawns.json` ja trazia `tatica` por especie (secret_garden: 105 wander_normal / 8 turret / 2 item_finder / 1 thief / 2 weird_tree; bramble_woods: 13 wander_dumb / 4 wait_attack), mas `povoarAndar`/`respawn.js` descartavam o campo - TODO inimigo nasce como WANDER_NORMAL.
- `jogo.html` (`povoarAndar`): `sortearChave` -> `sortearEscolha` devolve `{ chave, tatica }`; o spawn inicial e a reposicao de andar (`src/world/respawn.js`) passam a tatica para `DevSandbox.adicionar(especie, x, y, tatica)`.
- `src/debug/dev.js`: `adicionar`/`executarCheatSpawnMob` aceitam `tatica`; criam `InimigoSelvagem(..., tatica)`; log mostra `[TATICA]` no spawn.
- `src/entities/entidades.js`: construtor de `InimigoSelvagem` resolve `taticaId` -> objeto do registro `AITactic.obter` (desconhecida/ausente -> fallback existente `WANDER_NORMAL`); `Personagem.receberDano` marca `foiAlvejado = true` (StatusIndex `last_targeted_by` do canonico); `_escolherSkillDeCombate` agora sorteia entre as skills que alcancam o alvo (AttackPattern 2 RandomAttack, como no wander_normal.json).
- `src/entities/pokemonai.js`: novos planos canonicos `PreparePlan` (parado, ataca quando o alvo entra no alcance - turret/wait_attack), `ExploreIfSeenPlan` (Negate true/false), `WaitUntilAttackedPlan` (so revida apos ser alvo de ataque - weird_tree), `RetreaterPlan` (recua quando o alvo chega a <= factor SQMs), `FindItemPlan` + `ThiefPlan` (vaga ate o item mais proximo do chao e o coleta). Novas taticas em `AITactic`: WAIT_AND_SEE, TURRET/WAIT_ATTACK, RETREATER/RETREATER_ITEMLESS, WEIRD_TREE, ITEM_FINDER, THIEF, WANDER_NORMAL_ITEMLESS, WANDER_DUMB_ITEMLESS (alias das bases) e registro `AITactic.POR_ID` + `AITactic.obter(id)` mapeando o id do PMDO. FollowLeaderPlan omitido dos multi-planos de inimigos (no canonico ele segue o lider do PROPRIO grupo; para monstros selvagens solo e no-op - faze-lo seguir o jogador seria errado).
- Validado no browser (Playwright): spawns nascem com `taticaId`/`tatica` resolvidos (wander_normal no B1F, coerente com o zone_spawns); planos testados deterministicamente: turret parado a 7 SQMs / ataca a 3, wait_and_see aproxima e ataca, retreater recua a 1 SQM e ataca a 5, weird_tree parado antes de ser alvo e ataca depois de alvejado, item_finder/thief caem no ATTACK quando nao ha item disponivel; loop de turnos sem excecoes (unica falha de console: 404s pre-existentes de sprites Rotate/Charge do Caterpie).
- Pendente: validar em sessao real no browser (Ctrl+F5), incl. descida ao B2F (wander_dumb no bramble_woods); ThiefPlan/FindItemPlans removem o item do chao como posse do inimigo (comportamento exato do PMDC nao esta disponivel no dump - implementacao atual coleta o item mais proximo e registra no log da depuracao).
- Cache-bust: `pokemonai.js`, `entidades.js`, `dev.js`, `respawn.js` em `jogo.html`.

### Corrigido (2026-11-16) - IA parava de atacar; inimigos ficavam parados
- **`src/entities/pokemonai.js`** (AttackFoesPlan): o PositionPattern era ignorado - o inimigo com moveset de alcance 6 (Caterpie - String Shot) ficava parado a distancia disparando para sempre, parecendo travado. Agora: PositionPattern 0 (Approach) / 1 (Close) -> o inimigo AVANCA em direcao ao alvo ate estar em dist 1 e so entao ataca (corpo a corpo); 2 (Avoid) -> ataca de longe quando pode. Se estiver bloqueado e o alvo for atacavel pela skill do moveset, ataca assim mesmo.
- **Validado no browser**: todas as decisoes iniciais dos Caterpies sao MOVE (aproximacao); ao chegar ao alcance, Tackle e usado contra o lider (HP 18 -> 13 na rodada 9); console mostra [IA] CATERPIE usou INVESTIDA (id 33).
- **Cache-bust**: `pokemonai.js` em `jogo.html`.


### Corrigido (2026-11-16) - EXP ao abater inimigo + IA usa skills de longe + restaurado log de ataque
- **`src/entities/entidades.js`** (morrer): quando um INIMIGO cai (e.hInimigo), o lider ganha a `expYield` do inimigo (Caterpie = 10) via `player.ganharExp`; Caterpie derrotado -> EXP do lider foi 0 -> 10.
- **`src/entities/pokemonai.js`** (AttackFoesPlan): o alcance maximo do ataque do inimigo agora respeita o moveset - se uma skill equipada tem range >= dist(ia, alvo) (ex.: String Shot range 6), o inimigo ATACA de longe em vez de andar. Filtro `bp <= 0 && cat !== 1` removido (o String Shot e BP 0 com category Status 3 - um ataque de status legitimo). O alcance BFS anterior (5) fica esticado ao max(attackRange, rangeMov).
- **`src/entities/entidades.js`** (_escolherSkillDeCombate): a IA prefere a skill que ALCANCA o alvo (range >= dist) - com o alvo longe, usa String Shot; adjacente, a de maior base power.
- **Log de ataque no HUD**: continua funcionando (verificar no browser direto no #log): "CATERPIE usou STRING SHOT!" aparece, junto com a queda de estagio "Bulbasaur: Velocidade caiu para -1". O log aparece, mas a lista rolada de "Bulbasaur passou o turno esperando..." (um por turno executado) polui a janela - a mensagem aparece no final do log (role ate o fim para ver).
- **Validado no browser**: lider com SPD -1 (String Shot de longe), EXP 0 -> 10 ao abater um Caterpie, "CATERPIE usou STRING SHOT!" visivel no #log do HUD.
- **Cache-bust**: `entidades.js` em `jogo.html`.


### Adicionado (2026-11-16) - Console.log da skill usada pelo inimigo
- **`src/turns/turnos.js`** (_performNpcMeleeAttack): antes de executar a skill escolhida pela IA, `console.log('[IA] CATERPIE usou INVESTIDA (id 33)')` imprime no console do browser a skill usada (nome PT quando disponivel, via skillDataBank).
- **Referencia canonica verificada** (RogueEssence DiagManager): o console canonico NAO imprime uma lista de acoes por turno/batalha - so erros (LogError) e LogInfo de boot/mods; o texto da batalha vai para a HUD via chaves de string (ex.: MSG_OUT_OF_CHARGES). O analogo a `lista de acoes` no PMDO e o GFXParams.xml (`<Action>`: Name/Dash/Fallback, 114 acoes), ja mapeado em `docs/MAPA-ACOES-GFXPARAMS.md`.
- **Validado no browser**: apos o NPC usar a skill, o console mostra `[IA] CATERPIE usou INVESTIDA (id 33)`; lider toma o dano do golpe real. Um TypeError historico de solicitarVirada visivel no console era de sessoes antigas desta aba do Playwright - em sessao limpa nao aparece mais (a classe Personagem/equipamento carregado hoje tem solicitarVirada funcionando).
- **Cache-bust**: `turnos.js` em `jogo.html`.


### Adicionado (2026-11-16) - Fase 7 (parcial): inimigos com moveset real + WideAngle completa e StopAtWall=false
- **WideAngle completa (ataqueArea.js)**: a atingir as diagonais laterais de cada SQM do caminho ficou ativa para os dois valores (`wideAngle >= 1`, antes so `=== 2`) - as 28 skills com WideAngle=1 (Wing Attack, Sacred Fire, Superpower, U-Turn...) passam a cobrir as diagonais laterais tambem (aproximacao consciente registrada).
- **StopAtWall=false (ataqueArea.js)**: o rush agora respeita o `StopAtWall=false` do dump (10 skills - Fly, Bounce, Drill Run, Shadow Sneak, Shadow Force, Rock Climb, Rototiller, Jet Punch, Hyper Drill) - o corpo/hitbox atravessa a parede e a rota continua (antes parava sempre).
- **Inimigos com moveset (Fase 7 do plano de parametros - minimo viavel)**:
  - **entidades.js** (InimigoSelvagem): o construtor popula `learnedSkillIds`/`equipadas`/`skillCharges` a partir do `SKILLS_LEARNSET` pelo nivel do inimigo (learnset ordenado); helpers `_chaveLearnset/_fichaSkill/_nomeSkill/_cargasMaxSkill/aprenderSkillsAteNivel` espelhando os do Player; `_escolherSkillDeCombate` escolhe a equipada de maior base power (Attack=0 como fallback).
  - **turnos.js** (_performNpcMeleeAttack): a IA do inimigo passa a executar a skill escolhida via `skillLogicEngine.calcularEExecutarAtaque` (com o dano real do golpe e os tipos do inimigo), em vez do melee fixo de 40 de poder com tipo NORMAL. Se a skill falhar/no PP, cai no melee antigo.
  - Inimigos nao consomem PP (regra ja existente do projeto: `_cobrarCargas` so contabiliza para `ehLider`).
- **Verificado no browser**: Caterpies ricos nascem com [INSETO], `learnset [33(Tackle), 81(String Shot)]`, `equipadas [33, 81, null, null]` e charges 22/15; `_escolherSkillDeCombate` devolve 33; o Caterpie adjacente atacou o lider via Tackle (dano real ~10, HP 18 -> 8).
- **Limitacoes conscientes**: a IA ainda nao pesa efetividade/status/alcance (proximo passo: pontuacao por contexto); nivel fixo 1; inimigos ainda tem HP/Atk fixos (nao usam statsElementais).
- **Cache-bust**: `attackArea.js`, `entidades.js`, `turnos.js` em `jogo.html`.


### Alterado (2026-11-16) - Dano flutuante em branco + auditoria final de fidelidade
- **`src/entities/entidades.js`** e **`src/entities/player.js`** (receberDano): o numero flutuante de dano causado passa de `#ff5252` (vermelho) para `#FFFFFF` (branco). O sufixo `!` em strikes criticos continua igual (restauracao anterior).
- **Auditoria final de fidelidade do entidades.js vs CHANGELOG** (verificacao exaustiva nesta sessao): 31/31 checks OK (HP canônico, morte CharAnimDefeated, fila de strikes, GFXParams, movimento/investida, elementEffects, CombatAction). Todos os registros do CHANGELOG sobre entidades.js foram restaurados ou confirmados presentes (3 perdas reais encontradas: registro de agressao + elementEffects + afterImage/vultos + 12px/frame + '!' em critico - todas restauradas).
- **Cache-bust**: `entidades.js` e `player.js` em `jogo.html`.


### Corrigido (2026-11-16) - AfterImage (vultos) do rush restaurado
- **`src/entities/entidades.js`** (_atualizarMovimento, branch da investida): o renderer (desenharAfterImages) lia `window.listaAfterImages`, mas ninguem emite os vultos - a funcao de emissao se perdeu na reconstrucao. Restaurada: durante a investida (this._investida.afterImage), a cada `burstTime` frames um vulto do sprite e empurrado com { img, fw, fh, coluna, linha, x, y, alpha (normalizado 0..1), ttl (animTime) }; o ttl expira no renderer (splice). `_afterImageTick` e resetado em `iniciarInvestida`.
- **8 skills com afterImage no dump**: Quick Attack 98, High Jump Kick 136, Mach Punch 183, Megahorn 224, Extreme Speed 245, Meteor Mash 309, Acrobatics 512, Pounce 884.
- **Validado no browser**: lider com Quick Attack vs Caterpie a 2 SQMs - 6 vultos emitidos durante o rush (medidos via instrumentacao do push de window.listaAfterImages); Caterpie perdeu HP (20 -> 17). Sem erros de JS.
- **Cache-bust**: `entidades.js` em `jogo.html`.


### Corrigido (2026-11-16) - Inimigos sem tipos elementais (eram todos NORMAL)
- **`src/entities/entidades.js`** (InimigoSelvagem, construtor): os inimigos selvagens SEMPRE nasciam com `tiposElementais = ['NORMAL']` - os nomes de especie (gyarados, venonat, caterpie...) existiam em `window.MONSTER_STATS` com `element1`/`element2`, mas nada os aplicava. Agora o constructor popula `tiposElementais` a partir da especie (normalizacao: minuscula + NFD sem acentos + apenas [a-z0-9]; conversao EN -> PT-BR via `elementoSkillParaPt`). Verificado no browser: Gyarados -> ["ÁGUA", "VOADOR"]; Venonat -> ["INSETO", "VENENOSO"]; Caterpie -> ["INSETO"].
- **Por que o Freeze-Dry dava o mesmo dano no Venonat e no Gyarados**: ambos eram ['NORMAL'] no motor - o elemento do alvo nunca chegava a efetividade (e o Freeze-Dry cai em qualquer alvo NORMAL como GELO -> ×1.0; com os tipos corretos, Gyarados ("ÁGUA", "VOADOR") toma GELO -> ×2/×2 = ×4).
- **Cache-bust**: `entidades.js` em `jogo.html`.


### Adicionado (2026-11-16) - elementEffects do dump restaurado (Flying Press / Freeze-Dry / Salt Cure)
- **`src/combat/SkillLogic.js`** (calcularDanoDeStrike): extrai os `elementEffects` do dump (via `ficha.battle.events.elementEffects`): `TypeAddEvent` -> `tipoExtraAtaque` (elementos adicionais EN -> PT-BR via elementoSkillParaPt), `TypeSuperEvent` -> `superEfetivoExtra`. Passa ambos no pack de dano.
- **`src/combat/combate.js`** (calcularDanoFinal): a efetividade composta aceita `tipoExtraAtaque` (a melhor efetividade entre os elementos prevalece - GetDualEffectiveness) e `superEfetivoExtra` (os slots do defensor listados no TypeSuperEvent contam como 2.0 na conta composta, dividindo/multiplicando como a efetividade normal).
- **`src/entities/entidades.js`** (_resolverDanoDoStrike): o despacho de `elementEffects` por strike/alvo (apos onHits) foi restaurado - o dispatcher passa o contexto completo do strike (ANTES de onHits o evento nunca tinha sido chamado no jogo desde a reconstrucao).
- **As 3 skills afetadas no dump (883)**: Flying Press (id 560 - TypeAddEvent flying; Fighting+Flying - o melhor entre FIGHTING/VOADOR para o tipo do defensor, ex.: vs INSETO o Fighting 0.5 virou 2.0), Freeze-Dry (id 573 - TypeSuperEvent water; GELO tratada como super-efetiva contra AGUA - mult 0.5 -> 2.0 = super-efetivo), Salt Cure (id 864 - TypeSuperEvent water+steel; METAL super-efetivo contra AGUA/METAL - 1.0 -> 2.0).
- **Validado no browser**: GELO vs AGUA sem super = 0.5 (dmg 8); com TypeSuperEvent water = 2.0 (dmg 22); FOGO vs AGUA com superExtra = 2.0; FIGHTING vs INSETO com tipoExtraAtaque VOADOR = 2.0 (dmg 46, sem o extra seria 0.5); METAL vs METAL com TypeSuperEvent steel = 2.0. Sem erros de JS no ataque real com o lider no mapa.
- **Cache-bust**: `combate.js`, `SkillLogic.js`, `entidades.js` em `jogo.html`.


### Corrigido (2026-11-16) - Auditoria: reauditados os registros do CHANGELOG vs codigo
- **`src/entities/entidades.js`** (_atualizarMovimento): a velocidade da investida (DashAction sem afterImage) voltou a ser **12 px/frame** como documentado em 2026-11-13 (hoje estava em 8). A investida com afterImage continua em 16 px/frame.
- **`src/entities/entidades.js`** e **`src/entities/player.js`** (receberDano): o numero flutuante de dano volta a mostrar `!` em strikes criticos (ex.: `27!`) - o `ultimoCriticoCombate` era calculado no combate.js mas nunca consumido na taxa do dano visual (perdido na reconstrucao).
- **Auditoria sistematica das menções ao entidades.js no CHANGELOG** (140 linhas): verificadas as implementacoes documentadas no arquivo atual - apenas 3 ausencias reais encontradas:
  1. Numero flutuante com `!` em critico (RESTAURADA nesta entrada).
  2. Velocidade da investida 12 px/frame (RESTAURADA nesta entrada).
  3. Despacho de `elementEffects` por strike/alvo apos onHits (NAO restaurado nesta sessao): as 3 skills afetadas no dump sao Flying Press (id 560 - TypeAddEvent flying), Freeze-Dry (id 573 - TypeSuperEvent water) e Salt Cure (id 864 - TypeSuperEvent water+steel); os handlers TypeAddEvent/TypeSuperEvent nao existem e o calculo de efetividade (combate.js) nao aceita tipos extras - depende de decisao de como modelar a efetividade extra do dump.
  4. Falsa copia: `emoticonBumpAlvos` nao existe no CHANGELOG (nada perdido); a taxa de XP/EXP yield e OK.
- **Verificado no browser**: lidera anda, ataca (Idle de volta), sem erros de JS (so os 404 preexistentes de sprites Rotate/Charge do Caterpie).
- **Cache-bust**: `entidades.js` e `player.js` em `jogo.html`.


### Adicionado (2026-11-16) - Menu GROUND (item no chao, bolsa cheia): Lançar, Substituir, Comer
- **Base canonica consultada** (Data do PMDOSetup): `stairs_go_down.json` (`LandedOnTiles -> AskLeaderEvent` - o padrao "perguntar ao lider ao pisar", ja usado no menu de escada) e `origin/menu/InventorySelectMenu.lua` (o PMDO abre uma lista de itens da bolsa quando o jogador precisa escolher um - usada por Substituir). Nao existe menu "Pick Up" dedicado nos dados; o PMDC (que gesta o evento compilado) nao esta acessivel nos dumps. Como AskLeaderEvent define as opcoes por quem abre o menu, os rotulos sao nossos e as acoes seguem o pedido do dono do jogo.
- **`src/ui/menuGround.js`** (contexto `item_cheio`): a opcao unica "Pick Up" foi substituida pelas 4 opcoes pedidas: `Lançar` (descarta o item do chao para sempre), `Substituir` (lista os itens da bolsa - igual ao InventorySelectMenu do PMDO; o item escolhido e descartado e o item do chao entra no inventario; janela visivel de 10 itens com offset do cursor), `Comer` (consome o item do chao na hora se for consumivel) e `Sair`. O desenho do submenu passa a ter altura dinamica (até 10 opcoes, com janela móvel).
- **`src/world/itensChao.js`**: mapa de efeitos de consumo virou `static EFEITOS_CONSUMIVEIS` (compartilhado com `usarItemDoInventario`); novos metodos `removerDoChao(item)` (Lançar) e `consumirItemDoChao(item)` (Comer - mesma logica do uso via bolsa: cura, PP, veneno, stat_all e full_heal; respeita PreventItemParalysisEvent e heroiHP<=0).
- **Validado no browser**: bolsa com 20 itens + item no chao ao lado do lider; menu abre com as 4 opcoes. Comer: HP 5 -> 18 (berry_sitrus), item do chao sumiu do chão. Lançar: item do chao removido sem entrar na bolsa. Substituir: bolsa cheia de Frutas Laran + Maçã, item no chão medicine_potion; o jogador abre Substituir, navega ate a Maçã (janela funcional com 20+ itens), confirma: Maçã descartada, medicine_potion entra na bolsa (20 itens), item some do chão, menu fecha.
- **Cache-bust**: `menuGround.js`, `itensChao.js`, `entidades.js` em `jogo.html`.


### Corrigido (2026-11-16) - Pick up ao pisar em cima do item agora funciona
- **`src/entities/entidades.js`** (_atualizarMovimento, branch de chegada do movimento normal): `window.itensChaoManager.tentarColetarNo(this.gridX, this.gridY)` e chamado automaticamente quando o ator termina de andar - restrito a `this === window.player` (so o lider) e apenas no movimento normal (nao na investida/DashAction - o HP/ataque nao coleta). Antes, `tentarColetarNo` existia e estava OK, mas NINGUEM a chamava: o lider pisava no item e nada acontecia.
- **Validado no browser**: spawnado item ao lado do lider (DevTool `xcl_family_yanma_03` em [9,14]); o lider pisou no tile e o item foi coletado automaticamente (inventario `xcl_family_yanma_03 x1`, item removido do chao).
- **Cache-bust**: `entidades.js` em `jogo.html`.


### Adicionado (2026-11-16) - Lacunas da paralisia: ParalysisEvent FX e PreventItemParalysisEvent
- **`src/combat/statusEngine.js`** (podeAgir, ramo paralyze bloqueando): quando o paralisado tenta agir, toca a `Spark` (StaticAnim Spark do dump - `assets/particle/Spark.png`) no alvo via `effectManager.playEffect('Spark')` e o SFX `DUN_Paralyzed` (`assets/sound/Battle/DUN_Paralyzed.ogg`) - canônico AfterActions `ParalysisEvent` do dump (`BeforeActions`, Anim StaticAnim "Spark" no alvo). Só dispara quando `!silencioso` (checagens internas com silencioso:true não disparam FX).
- **`src/world/itensChao.js`** (usarItemDoInventario): gate `PreventItemParalysisEvent` (BeforeTryActions, dump paralyze.json): paralisado não usa itens; exceto os que curam status maior (`CurerState`): `berry_pecha`, `berry_lum`, `medicine_full_heal`.
- **`src/world/itensChao.js`**: ramos `stat_all` (berry_lum - cura QUALQUER status principal; usa `statusEngine.removerStatus`) e `full_heal` (medicine_full_heal - HP total via `restaurarVidaCompleta()` + cura o status), que estavam ausentes (o berry_lum caia no fim com `ok:false`).
- **Validado no browser**: líder paralisado tenta agir -> F não age (block, log), `Spark` é disparado (confirmado via instrumentacao do playEffect); `berry_oran` paralisado -> bloqueado (item conservado); `berry_lum` paralisado -> permitido e cura o paralyze; `medicine_full_heal` paralisado -> permitido, HP 3 -> 18 e status limpo.
- **Lacuna NÃO implementada (sem fonte, não inventei)**: `ParaPauseEvent` (`OnRefresh`) - nao ha nenhuma menção a esse evento nos dumps locais nem no RogueEssence aberto; o PMDC não está nos dumps (submódulos vazios). Não há fonte para a implementação fiel.
- **Cache-bust**: `statusEngine.js`, `itensChao.js` em `jogo.html`.


### Corrigido (2026-11-16) - Auditoria pos-corrupcao: registrarAgressao restaurado
- **`src/entities/entidades.js`** (_finalizarAction): a chamada para `statusEngine.registrarAgressao(atacante)` havia se perdido na reconstrucao/corrupcao do entidades.js - o CHANGELOG de 2026-11-12 documentava que "o unico registrarAgressao que resta e o de _finalizarAtaquePendente, que ja roda depois da resolucao do strike". Sem ela, nenhum atacante marcava `statusAttackedThisTurn`: quem estava queimado nunca tomava o dano de queimadura (1/8 HP por rodada atacando - o dano so existia dentro de tickFimDaRodada condicionado a flag), e o veneno/toxico caia sempre no ramo "nao atacou" (dano reduzido). Restaurada a chamada no fim do ciclo de ataque (apos afterActions/executarEfeitosFinaisAtaque).
- **Validado no browser**: Bulbasaur com questao queimado atacando - perde 2 HP por rodada (floor(18/8)), statusAttackedThisTurn marcado e apagado por tickFimDaRodada normalmente.
- **Auditoria sistematica** (itens verificados nesta sessao):
  - Diff de metodos pre-perda (525 linhas, git show fa6b628~1:src/entities/entidades.js) vs atual: unico metodo da versao antiga sem equivalente direto: `_aplicarConfig`/`_carregarSheetsBasicos`/`_setHpAtual` -> todos reimplementados (config via `_normalizarNome`/`_nomeConfigurado`/`_resolverNomeArquivo`/`carregarFolhasTexturas`, HP via `_setHP`).
  - Diff vs dc48444 (marco da reconstrucao): apenas renomeacoes e adicionais (solicitarVirada, _processarViradaPendente, _atualizarMorte, _iniciarFilaAction).
  - O backup `src/entities/entidades_reconstruida_20261116.js` citado no CHANGELOG nao esta mais no disco nem no git (perdido junto com a sessao externa).
  - Nenhuma chamada a metodo inexistente detectada nos consumidores (SkillLogic/turnos/controles/player/pokemonai/renderer/statusEngine).
- **Lacunas remanescentes registradas** (fora de entidades.js; nao corrigidas nesta sessao):
  - `statusEngine.registrarMovimento(alvo)` - ninguem chama; andar com veneno nao aplica PoisonSingleEvent.
  - Handlers do dispatcher ainda sem implementacao: RemoveTerrainStateEvent, RemoveTrapEvent, GiveMapStatusEvent (no-ops com contador).
  - Snapshot antigo do entidades.js pre-corrupcao nunca esteve no git (a primeira versao commiteada ja era a reconstrucao "pos perda de arquivo").
- **Cache-bust**: `entidades.js` em `jogo.html`.


### Alterado (2026-11-16) - CombatAction canonico no lugar do ataquePendente ad-hoc
- **`src/combat/CombatAction.js` (novo)**: classe base `CombatAction` (canônico de `CharAction.cs`/`CharAnimation.cs` de RogueEssence) + subclasses `AttackAction`, `DashAction`, `ProjectileAction`, `ThrowAction`, `AreaAction`, `WaveMotionAction`, `OffsetAction`, `SelfAction` (8 tipos de hitbox das 643 skills). Carrega os dados canônicos do golpe (ficha + SKILLS_EMITTER_FX: `actionType`, `speed`, `lagBehind`, `preActions`, `actionFx`, `stream`, `tileFx`, `hitFx`, `explosion`, `charge`, `targetAlignments`, `hitTiles`, `coverage`, `animFrameType`, `actionProcess`), `hitOffset`/`lagBehindTicks`/`introTicks` (soma dos `preActions.delay`) e o ESTADO DE EXECUCAO (fila de strikes com atraso por alvo; antes distribuido entre `ataquePendente` de SkillLogic e `Personagem`). Metodos canonicos `ReleaseHitboxes`, `StrikesDone`, `StrikesLanded`, `introTicks`, `lagBehindTicks`. Factory `window.criarCombatAction(ficha, idSkill)` escolhe a subclasse pelo hitboxType; exposta tambem no Node (`module.exports`) para testes.
- **`src/combat/SkillLogic.js`**: os 3 pontos que criavam o `ataquePendente` literal (status/sem alvo, status com alvo, final de golpe) agora instanciam `CombatAction` via `this._criarActionDeGolpe()` (com fallback minimo se o CombatAction.js nao estiver carregado).
- **`src/entities/entidades.js`**: `ataquePendente` renomeado/migrado para `action` (16 ocorrencias); `dispararAtaque` (melee básico e ATB básico) agora cria uma `AttackAction` a partir da ficha do golpe (`skillDataBank.obterFichaTecnica`, com fallback sintetizado do Attack básico) na vez do objeto ad-hoc; metodos internos renomeados para o vocabulário canonico (`_iniciarFilaAction`, `_processarPassoAction`, `_resolverDanoDoStrike`, `_aplicarDanoAction`, `_finalizarAction`); campo legado `_filaIniciadaControle` removido (era sempre falsy).
- **`src/entities/player.js`**: sem mudancas neste commit.
- **Teste de regressão no browser** (Ctrl+F5): Quick Attack (id 98) - líder avança, acerta o dummy (-61 HP) e volta para Idle; Absorb (id 71) - drena e cura o líder de 3 -> 18 HP cheio; Earthquake (id 89) - `acionarShake(12, 30)` (intensidade/duração do dump); Dig (turno 1) - pose Hop (charge); morte de Caterpie - pose Hurt travada no frame 0, tremor, some do mapa. Sem erros de JS (so os 404 preexistentes de sprites Rotate/Charge do Caterpie).
- **Nota de teste**: o SUBSTITUTE do DevTool restaura HP a cada turno (Restore) - o dano aplicado nele e revertido no turno dele; validar dano num alvo comum (ex.: Caterpie) confirma.
- **Cache-bust**: `CombatAction.js` (novo), `SkillLogic.js`, `entidades.js` em `jogo.html`.


### Corrigido (2026-11-16) - Absorb nao causava dano nem curava
- **`src/combat/attackArea.js`** (case HITBOX_TYPES.AREA): `AreaAction` com `hitTiles=false` (Absorb, Mega Drain, Lovely Kiss - 141 skills no dump) era resolvido como `_areaAoRedor(atacante, null, candidatos, range=1)` -> area 1x1 *em volta do usuario*, ou seja, atingia apenas o proprio atacante e o golpe passava no ar sem dano nem cura. Agora `AreaAction` com `hitTiles=false` atinge so o alvo a frente (como ATTACK); com `hitTiles=true` e range>1 mantem a area ao redor (Earthquake/Swift); com `hitTiles=true` e range<=1 e golpe na frente (Gust).
- **`src/entities/entidades.js`** (_finalizarAtaquePendente): o contexto `afterActions` era criado com `dano: 0, danosPorAlvo: []` - o HPDrainEvent nunca tinha dano para drenar. Agora `pend._danosTotais` acumula o dano realmente aplicado por alvo em `_resolverDanoDoStrikePendente` (pos-endure, igual ao usado no onHits) e alimenta o contexto (`dano` e `danosPorAlvo`).
- **`src/combat/battleEventHandlers.js`** (HPDrainEvent): o handler ignorava `DrainFraction` (o unico campo presente no dump - Absorb/Giga Drain/Leech Life/Drain Punch/Horn Leech = 2, Leech Life/Draining Kiss = 1) e devolvia `ok:false`. Agora `cura = floor(dano / DrainFraction)` aplicada ao atacante (canonico: restaura 1/DrainFraction do dano causado), com fallback para campos explicitos se existirem.
- **`src/entities/player.js`** (curar): o Player nao sobrescrevia `curar(qtd)` do Personagem base - o HP do lider (`window.heroiHP`) era restaurado, mas o HUD nao era refrescado. Agora o metodo atualiza `window.hud.atualizarHPDisplay()` e devolve o tanto curado.
- **Validado no browser**: Bulbasaur com 2 HP + Absorb (id 71) contra Substitute do DevTool - dummy perdeu 44 HP, lider foi de 2 -> 18 HP (cheio), carga 15 -> 14; sem alvo o golpe dispara no ar normalmente (nao trava).
- **Cache-bust**: `entidades.js`, `battleEventHandlers.js`, `player.js`, `attackArea.js` em `jogo.html`.


### Corrigido (2026-11-16) - Morte no mapa replica CharAnimDefeated (PMDO/RogueEssence)
- **`src/entities/entidades.js`** (_atualizarMorte): substituido o fade linear de opacidade pela regressao fiel do `CharAnimDefeated` de `RogueEssence/Dungeon/Characters/CharAnimation.cs`: pose travada no frame 0 (o FrameMethod padrao da classe e `zeroFrame`), tremor de 1px na direcao oposta a cada 10 ticks (`DivOf(10) % 2 == 0`), opacidade 128 (metade) apos 1/4 do AnimTime proprio da acao e remocao do mundo no fim (ator sai de `listaInimigos`/`listaAliados`; o lider e preservado). `AnimTime = 40` ticks. Verificado no browser: ticks avancam, opacidade 1 -> 0.502 -> 0, ator some da lista ao fim.
- **`src/entities/entidades.js`** (morrer): cadeia de pose de morte agora prioriza `Hurt` (canonico: `CharAnimDefeated.AnimFrameType => HurtAction`), com fallback `Hurt -> Faint -> HitGround -> Idle` se a especie nao desenhar Hurt.
- **`src/world/renderer.js`** (_obterGeometria): deslocamento de `_deathShakeX/_deathShakeY` (1px) aplicado apenas ao sprite (destX/destY), nunca a sombra/Y-sort - o movimento canonico desloca so o corpo.
- **Referencia**: consulta ao codigo-fonte do RogueEssence (github.com/RogueCollab/RogueEssence, `master`, baixado e inspecionado); o PMDO original nao tem fonte aberta e o fade/piscar exato dele nao e documentado nos dumps locais. `CharAnimDefeated` e o comportamento canonico disponivel.
- **Cache-bust**: `entidades.js` e `renderer.js` em `jogo.html`.


### Corrigido (2026-11-16) - Inimigos abatidos somem do campo
- **`src/entities/entidades.js`** (_atualizarMorte, novo): `atualizarEAnimar` retornava cedo para atores mortos, entao os frames da pose de queda nunca avancavam - o cadaver ficava congelado em `Hurt` (ou na pose de fallback) para sempre, visivel no mapa. Agora a pose (Faint/HitGround/Hurt/Idle) toca ate o fim; depois o sprite esmaece gradualmente (~0.5s) e o ator e removido de `listaInimigos`/`listaAliados` (o lider `window.player` e preservado). Verificado no browser: Cadaver do Caterpie toca `Hurt`, esmaece e sai de `listaInimigos` (7 -> 6 mobs).
- **Cache-bust**: `entidades.js` em `jogo.html`.


### Corrigido (2026-11-16) - Pose de ataque inimigo, morte sem sprite quebrada e dummy com HP cheio
- **`src/turns/turnos.js`** (_performNpcMeleeAttack): o ataque inimigo passa `tipoAnimacao=5` (Attack, AttackAction do GFXParams) para `dispararAtaque(alvo, dano, 5, 0)` - antes o parametro chegava `undefined` e `_setCurrentAction` nunca disparava a pose; o inimigo batia no líder sem animacao de ataque.
- **`src/entities/entidades.js`** (_atualizarMovimento): o passo da investida e limitado pela distancia restante (Math.min(step, dist)). Antes, o líder passava direto do tile final do DashAction (passo fixo 8/16px), sobrevoava o destino e ficava oscilando pra sempre em `Walk` - o golpe nunca era aplicado e a tela parecia travada.
- **`src/entities/entidades.js`** (morrer): a pose de morte agora cai em cadeia Faint -> HitGround -> Hurt -> Idle quando a sprite nao desenha Faint (ex.: Caterpie 0010), evitando o placeholder amarelo do renderer (sheet invalida). Verificado no browser: o cadáver do Caterpie fica em `Hurt` com sheet válida.
- **`src/debug/dev.js`** (SPAWN DUMMY): o dummy define `hpAtual = obterVidaMaxima()` APOS marcar `vidaInfinita` - antes o constructor inicializava `hpAtual = 20` ignorando a flag (dummy do DevTool nascia com HP quase vazio). Verificado no browser: dummy nasce com 999999 HP.
- **Cache-bust**: `turnos.js`, `entidades.js` e `dev.js` em `jogo.html`.


### Adicionado (2026-11-16) - Earthquake treme a tela (ScreenMovement no ActionFX)
- **`tools/export_emitter_fx.js`**: o exportador passa a incluir `screenMovement` (MinShake/MaxShake/MaxShakeTime) dentro de `actionFx` do dump — antes o campo era ignorado (visto só no nível da explosão).
- **`data/skills_emitter_fx.json` / `_data.js`**: regenerados — `Earthquake (89)` e demais skills com `ScreenMovement` no ActionFX passam a expor `actionFx.screenMovement = { minShake, maxShake, maxShakeTime }` (Earthquake: maxShake 12, maxShakeTime 30 a 60fps).
- **`src/effects/effectManager.js`**: `playSkillVfx` aciona `acionarShake(maxShake, maxShakeTime)` quando `skill.actionFx.screenMovement` está presente (ex.: Earthquake treme a tela durante a ação, não só na explosão).
- **Validação no navegador**: Earthquake (`id 89`) contra dummy — X vermelho de dano aparece, a SFX toca, `_shake` é acionado pelo motor com intensidade 12 pelos ticks informados pelo dump; screenshots sequentiais mostram o deslocamento da câmera.
- **Cache-bust**: `effectManager.js` e `skills_emitter_fx_data.js` em `jogo.html`.

### Corrigido (2026-11-16) - Skills DashAction (Megahorn/Quick Attack) e mod_* do Acid
- **`src/entities/entidades.js`** (`_atualizarMovimento`): ao terminar a investida do DashAction, o golpe agora é disparado — a `rushPendente` (idSkill/alvo/alvos) era registrada mas JAMAIS consumida: o líder se movia visualmente, mas o dano nunca era aplicado e a pose ficava parada. `_finalizarInvestida` (SkillLogic) é chamada no fim do movimento; o líder entra na pose do golpe (Walk→Attack→Idle), aplica dano e segue o turno.
- **`src/entities/entidades.js`** (`definirAnimacaoParaGolpe`): cadeia de fallbacks estendida para todos os tipos de ataque atómicos do GFXParams (Jab/Kick/Lick/Slam/Stomp/MultiScratch/Uppercut etc.) e fallback completo do Strike→Attack / Jab→Attack; antes, poses inexistentes como `Jab` (Megahorn) caíam em Idle sem aplicar o golpe.
- **`src/combat/battleEventHandlers.js`**: handler `StatusStackBattleEvent`/`GiveStatusBattleEvent` agora aplica `mod_*` via `statStageEngine` (MOD_PARA_STAT → spDef/atk/...). Antes, `mod_special_defense` era roteado para o `statusEngine` (que não reconhece status `mod_*`), deixando o estágio em 0; agora Acid reduz a Special Defense do alvo corretamente.
- **Validação no navegador**: Megahorn (224) — pose Attack toca do início ao fim; Quick Attack (98) — aplica dano ao alvo; Tackle OK; Acid reduce spDef para −1; Growl OK; Dig 2-turn OK; turno intacto; sem erros de JS.
- **Cache-bust**: `entidades.js` e `battleEventHandlers.js` em `jogo.html`.

### Corrigido (2026-11-16) - Dummy inimigo morria e ficava parado em Hurt
- **`src/entities/entidades.js`** (`obterVidaMaxima`): respeita `vidaInfinita` (Substitute do DevTool) — retorna 999999. O DevTool definia `dummy.hp`/`hpMaximo` (campos legados não usados pelo motor) e o dummy inimigo morria após alguns golpes, permanecendo como cadáver em pose `Hurt` com `estaMorrendo=true` (ficava parado eternamente sem voltar para Idle).
- **`src/entities/entidades.js`** (`receberDano`): com `vidaInfinita`, o dano clampa no último HP (como pedia o comentário do DevTool: "HP astronômico + clamp de 1 HP em Personagem.receberDano").
- **`src/entities/entidades.js`** (`morrer()`): a pose agora troca para `Faint` (67) no lugar de ficar preso no Hurt — a sprite do cadáver cai como no PMDO (canônico).
- **Cache-bust**: `entidades.js` em `jogo.html` (`v=20261116_vidasub`).

### Corrigido (2026-11-16) - Animacao Idle congelando (frame sempre 2)
- **src/entities/entidades.js** (_determinarFrame): o parametro de loop era passado como clamp (one-shot), fazendo a pose Idle/Walk/Sleep segurar eternamente o ultimo frame (coluna travada em 2). Agora o metodo aceita loop como segundo parametro e quando 	rue faz 	 % total (modula corretamente entre os frames); quando alse, cresce o tempo ate o ultimo frame (one-shot).
- **src/entities/entidades.js** (tualizarEAnimar): removida a chamada duplicada de _avancarAnimacao (passo 3 repetindo o passo 2; a pose andava 2 frames por render).
- **Cache-bust**: entidades.js em jogo.html (=20261116_framefix).

### Adicionado (2026-11-16) - Fase 5 (onda 10) foco de combate: hit pose, poses canônicas e Dig
- **`src/entities/entidades.js`** (`Personagem.receberDano`): o alvo agora troca para a pose Hurt (`CharAnimHurt`) ao receber dano (HitCharAction canônico) e volta para Idle sozinho — inimigos mostram Hurt→Idle ao serem atingidos (antes calado, só o líder tinha essa pose via player.js).
- **`src/entities/entidades.js`** (`definirAnimacaoParaGolpe`): mapa canônico completo GFXParams (114 ações: Attack/Strike/Shoot/Hop/DigIn/DigOut/Faint...) com cadeia de fallback (`Strike→Attack`, `Chop→Strike`, `Dance→Shake`...) respeitando os Fallbacks do GFXParams; pose de carga do Dig (43 = Hop) agora é exibida.
- **Cache-bust**: `entidades.js` em `jogo.html` (`v=20261116_hitpose`/`v=20261116_posecanon`).
- **Validação no navegador**: Dig (91) turno 1 → pose Hop (carga, status `digging`), turno 2 → release (Leader Idle, dummy -5 HP); Growl mantém -1 Atk no alvo; F (ataque básico) acerta; regressões do Acid/Tackle/confirmadas; sem erros de JS.

### Adicionado (2026-11-16) - Fase 5 (onda 8) dados de batalha canônicos runtime + correção AffectTarget
- **`tools/export_battle_data.js`** (NOVO): exporta o `BattleData` canônico do dump (883 skills em `Data/Skill/*.json`) para o runtime — `data/skills_battle_data.json` (auditável) e `data/skills_battle_data_data.js` (`window.SKILLS_BATTLE_DATA`), com eventos normalizados por fase (`beforeTryActions`/`beforeActions`/`onActions`/`beforeExplosions`/`beforeHits`/`onHits`/`onHitTiles`/`afterActions`/`elementEffects`), prioridade canônica (`Key.str`, comparação hierárquica do `RogueElements.Priority`) já ordenada, `$type` normalizado (sem sufixo de assembly), `SkillStates` (incl. `BasePowerState`) e metadados (`Released`, `BaseCharges`, `Strikes`, `Element`, `Category`, `HitRate`). 840 skills possuem eventos.
- **`src/combat/skillSchema.js`**: `battle.events` agora provêm de `SKILLS_BATTLE_DATA` quando disponível (fallback no `base.events`).
- **`src/combat/battleEventDispatcher.js`**: `despacharFase` ordena os eventos por prioridade crescente do canônico (menor primeiro), respeitando o `Priority` do RogueElements ([-1] antes de [0]; cascata por índice).
- **`src/combat/battleEventHandlers.js`**: corrigido o significado canônico de `AffectTarget` — `true` = contexto.Target (o ALVO), `false` = contexto.User (o atacante). Antes o JS tratava o contrário: skills de flail/baforada/conditional aplicavam status/estágio no usuário em vez do alvo. (Acid: alvo perde 1 de Special Defense — validado no navegador.)
- **`src/entities/entidades.js`**: reintegração dos hooks `beforeHits`/`onHits` (por strike/alvo, com `cancelado` do `BeforeHits` impeditivo de acerto) e `afterActions` (no fim da ação inteira) — perdidos durante um `git reset --hard` da sessão de 2026-11-16; chamados em `_resolverDanoDoStrikePendente` e `_finalizarAtaquePendente`.
- **Cache-bust**: `battle_data_data.js`, `skillSchema.js`, `battleEventDispatcher.js`, `battleEventHandlers.js`, `entidades.js` em `jogo.html`.
- **Validação no navegador**: Acid (51) contra dummy — o alvo perdeu 1 estágio de Special Defense e 5 HP (efeitos do `DamageFormulaEvent` + `AdditionalEvent > StatusStackBattleEvent (mod_special_defense, -1)` aplicados pelo dispatcher); Tackle (33) e turno intactos; 4 erros de console (todos 404 normais de sprites inexistentes).

### Alterado (2026-11-16) - Reconstrução canônica do entidades.js (RogueEssence/PMDC)
- **`src/entities/entidades.js`** reescrito do zero na branch `feat/entidades-canonico` (base no commit c7bc9e8 do main), alinhando a arquitetura de personagem ao PMDO canônico:
  - **CharAnimation canônica**: `currentAction` (EmptyCharAction por padrão) substitui o estado solto `coluna/contadorDuracaoFrame`; `actionTimeTicks` anda em ticks reais (1 dur = 1 frame de render, 60fps), `Coluna` derivada por `determineFrame` com base no endTime cumulativo do AnimData (`Durations`); `ActionPassed`/`ActionDone` via `hitTimeTicks`(=`HitFrame`) e `totalTimeTicks`(=`HitFrame`→fim ou loop); Idle/Walk/Sleep loopam; ao fim de ação não-loop volta para CharAnimIdle exatamente como o PMDO.
  - **Tempos reais**: `durations` do AnimData.xml respeitados (Walk 24 ticks por ciclo, Attack 28, Idle 52, Hurt 10, Sleep 65) em vez do 8 ticks fixos da reconstrução anterior; Rush/Hit/Return lidos do XML por ação (Attack: Rush=2, Hit=5, Ret=7).
  - **4 fases de execução** análogas a `PerformBattleAction`: intro (preActions, `OnIntro`) → `BeginAction` (pose) → `WaitUntil(ActionPassed || Dead)` → strikes/explosões por alvo (`atrasoPorAlvo`/fillTime do motor de fila já existente, preservado para compatibilidade).
  - **OccupiedwithAction()**: `(major && !ActionDone && !dead)` bloqueia/seguira interrupções durante ação de ataque (análogo canônico).
  - **HP canônico**: clamp [0, MaxHP] em `_setHP`, `receberDano(qtd, {endure})` suporta dano infinito (hp<0) e endure (min 1 HP); morte em HP==0 chama `morrer()` (Dead).
  - **Compatibilidade total**: API pública mantida (`window.Personagem`/`InimigoSelvagem`, `obterVidaMaxima`, `receberDano`, `curar`, `definirAnimacao`, `definirAnimacaoParaGolpe`, `vetorDoOlhar`, `dispararAtaque`, `estaMorrendo`, `travadoNoAtaque`, `sheetAtual`, `shadowSheets`, `tiposElementais`); `player.js`/`pokemonai.js`/`turnos.js`/`SkillLogic.js`/`statusEngine.js`/`renderer.js` não precisam mudar.
- **`AnimDataLoader.obterCaminho`** restaurado (mapeia nome → pasta canônica de sprite) — necessário para qualquer reestruturação de sprites.
- **Testes no navegador (16/11)**: sprites carregam, walk/Idle tocam, pose Attack visível no golpe (col ao longo dos frames), número flutuante de dano vermelho, Hurt→Idle automático, Sleep/Charge tocam e voltam ao Idle, ataque vs. dummy com número de dano, turno do jogador intacto.
- **Branch**: `feat/entidades-canonico` (não mesclado ainda; aguarda validação completa do dono e a Fase 2 de CombatAction substitui o `ataquePendente` por uma `CombatAction` real com hitboxes liberadas no `ActionPassed`).

### Adicionado (2026-11-16) - Fase 0 do plano de parâmetros de skills (normalização e modelo interno)
- **`src/combat/skillSchema.js`** (`window.skillSchema`): camada de normalização/leitura unificada de skills (base no plano canônico de parâmetros) consumindo `SkillData` hardcoded, `SKILLS_AUTO`, `SKILLS_EFFECTS`, `SKILLS_STATUSES`, `SKILLS_DASH` e `SKILLS_EMITTER_FX`. Expõe modelo interno compatível com o motor e visão canônica: metadados (`id/indexNum`, nomes/descrições, `internalName`, `isReleased`), combate base (`element`, `category/categoryName`, `hitRate`, `basePower`, `charges`, `strikes`, `range`), execução/hitbox (`hitboxType`, `hitTiles`, `targetAlignments`, `coverage`, `animFrameType`, `actionProcess`, `hitbox{...}`), vínculos (`efeitos`, `statusAplicado`, `dash`, `fxEmitter`), `skillStates` (incl. `BasePowerState` inferido), estrutura preparada `battle` (eventos por fase/FX) e `explosion` com fallback, além de `canon`.
- **`src/combat/SkillData.js`**: `obterFichaTecnica(id)` passa a delegar ao `skillSchema.obter(id)` quando disponível (com fallback ao merge anterior), tornando a ficha normalizada transparente para consumidores existentes.
- **`jogo.html`**: inclusão de `src/combat/skillSchema.js` na ordem correta (após fontes de dados de skills/efeitos) com cache-bust.

### Alterado (2026-11-16) - Fase 1 disponibilidade, PP e checagem unificada de uso de skill
- **`src/combat/skillSchema.js`**: evoluído para checagem unificada de usabilidade (`skillUsavelPorFicha`, `skillUsavelPorAtacante`) considerando `isReleased/enabled/sealed` (ficha/instância), PP (`skillCharges`, assumindo cheio quando não inicializado), `ignoraPP` (ex.: `pularCustoPP`/metronome/`ppInfinito`) e preparo para `skillInstances`; normalização robusta de categoria por nome/código e fallbacks de campos.
- **`src/combat/SkillLogic.js`**: `_cobrarCargas` resolve ficha/PP máximo de forma consistente (`charges/baseCharges`); `calcularEExecutarAtaque` aplica guarda de disponibilidade unificada (bloqueio por ficha/instância indisponível/desabilitada/selada com feedback ao líder) preservando o tratamento canônico de "sem PP" e mensagens existentes. `strikes` e `basePower` seguem consumidos a partir da ficha normalizada.
- **Cache-bust**: `SkillLogic.js` e `skillSchema.js` atualizados em `jogo.html`.

### Alterado (2026-11-16) - Fase 2 TargetAlignments e resolução de alvo por facção
- **`src/combat/skillSchema.js`**: helpers de alinhamento (`obterTargetAlignments`, `alinhamentoPermite`) e preparo de `explosion.targetAlignments` (herança/fallback a partir da ação quando ausente, base para Fase 4).
- **`src/combat/SkillLogic.js`**: resolução do alvo primário por `TargetAlignments` (bitmask 1=self, 2=aliado mesma facção, 4=oponente) e facção do atacante antes da execução — retarget consistente para self/aliado conforme permitido, preservando ataque "no ar"/AoE quando não há alvo direto válido; mantém compatibilidade com a coleta de alvos por área/hitbox que já filtra por alinhamento (`attackArea/hitboxEngine`).
- **Cache-bust**: `SkillLogic.js` e `skillSchema.js` atualizados em `jogo.html`.

### Alterado (2026-11-16) - Fase 3 (inicial) hitbox/ação: forma, alcance e trajetória
- **`src/combat/attackArea.js`**: refinamento incremental da resolução de alvos/hitbox por `hitboxType` com alinhamento via `skillSchema`:
  - decisão de trajetória/área mais consistente por tipo e `hitTiles/range` (incl. `AttackAction` com alcance frontal expandido quando aplicável, e resolução para `Projectile/Wave/Offset/Dash` conforme parâmetros disponíveis);
  - `PROJECTILE/WAVE` passam a seguir direção por alvo/olhar com parada em terreno não caminhável (`dungeon.isChao`) quando disponível;
  - `OFFSET` com área deslocada (centro no alvo ou 1 tile à frente quando sem alvo) e área Chebishev parametrizada;
  - `SELF` respeita elegibilidade por alinhamento/candidatos; manutenção da compatibilidade com `DASH` (rota canônica existente), `THROW` e `AREA`.
- **Cache-bust**: `attackArea.js` atualizado em `jogo.html`.
- **Nota**: avanço incremental da Fase 3 (ainda pendente cobertura completa de parâmetros/casos como `rays/boomerang/wide/linger/coverage/HitArea` específicos por subtipo, emitters/timing fino e sincronização total conforme dump canônico).

### Alterado (2026-11-16) - Fase 4 (preparatória) explosão: metadados, alinhamento e FX
- **`src/combat/skillSchema.js`**: normalização/preparo de `explosion` com estrutura canônica mínima (`targetAlignments`, `hitTiles`, `range`, `speed`, `tileEmitter`, `emitter`, `introFX`, `explodeFX`), herdando alinhamento da ação quando ausente e, na ausência de `ExplosionData` de gameplay nos dados atuais, derivando metadados mínimos a partir de `fxEmitter.explosion` (FX/som/emitters/tile emitters/área/intro) para consumo futuro.
- **Helpers**: `obterAlinhamentoExplosao(ficha)` e `normalizarExplosao(ficha)` para resolução de alinhamento/campos de explosão (base para splash/tiles/eventos em fases seguintes).
- **Cache-bust**: `skillSchema.js` atualizado em `jogo.html`.
- **Nota**: implementação preparatória/incremental — o motor atual aplica explosões principalmente como VFX por alvo/tile de impacto (`effectManager`/fluxos existentes); resolução de dano em área por `ExplosionData.Range/HitTiles` e integração de eventos `BeforeExplosions/OnHitTiles`/interações com tiles ficam para evolução das Fases 4–5 conforme dados canônicos e dispatcher.

### Adicionado (2026-11-16) - Fase 5 (onda 1) pipeline de BattleData: dispatcher e hooks iniciais
- **`src/combat/battleEventDispatcher.js`** (`window.battleEventDispatcher`): infraestrutura inicial do pipeline por fase/prioridade para eventos `$type` (RogueEssence/PMDC), com fases canônicas (`beforeTryActions`, `beforeActions`, `onActions`, `beforeExplosions`, `beforeHits`, `onHits`, `onHitTiles`, `afterActions`, `elementEffects`), contexto de batalha, registro/lookup de handlers, despacho por evento/fase com **fallback seguro** (no-op quando sem evento/handler) e rastreamento básico.
- **`src/combat/SkillLogic.js`**: integração de hooks iniciais do pipeline (despacho de `beforeTryActions`/`beforeActions` após validação/disponibilidade da ficha, respeitando cancelamento do contexto).
- **`src/combat/skillSchema.js`** e **`jogo.html`**: versão do schema atualizada e inclusão/cache-bust do dispatcher (`battleEventDispatcher.js`) na ordem de carregamento.
- **Nota**: onda 1 focada em infraestrutura e pontos de extensão; os dados atuais expõem `battle.events` majoritariamente vazios e os handlers específicos por `$type`/eventos canônicos (incl. `BeforeExplosions/OnHitTiles`, `OnHits/BeforeHits/AfterActions` completos e eventos ausentes/parciais do Termos) serão adicionados em ondas seguintes com integração progressiva a `skillEffects/statusEngine/statStages` e ao fluxo de dano/acerto.

### Alterado (2026-11-16) - Fase 5 (onda 2) hooks de fases no fluxo de hits/explosão/finalização
- **`src/entities/entidades.js`**: integração incremental do dispatcher no ciclo de resolução do ataque pendente/strikes — despacho de `beforeHits` e `onHits` por strike/alvo, `beforeExplosions`/`onHitTiles` no ponto de explosão por tile de impacto do alvo, e `afterActions` ao finalizar a sequência de ação/ataque (antes dos efeitos finais de usuário). Mantido comportamento existente com fallback seguro (sem eventos/handlers).
- **Cache-bust**: `entidades.js` atualizado em `jogo.html`.

### Alterado (2026-11-16) - Fase 5 (onda 3) hooks `onActions` no fluxo de execução de skills
- **`src/combat/SkillLogic.js`**: despacho de `onActions` no início da execução efetiva do golpe (`_executarFinalDeGolpe`) e no ramo de status/área sem alvo direto, ampliando a cobertura de fases do pipeline com fallback seguro (sem alteração de comportamento quando não há eventos/handlers).
- **Cache-bust**: `SkillLogic.js` atualizado em `jogo.html`.

### Alterado (2026-11-16) - Fase 5 (onda 4) ampliação de hooks `onActions` (dash/charge)
- **`src/combat/SkillLogic.js`**: despacho adicional de `onActions` ao confirmar investida (`DashAction`, com `flags.dash`) e no início do turno de carga de skills de dois turnos (`ChargeOrReleaseEvent`, com `flags.chargeStart`), mantendo fallback seguro e sem alteração de comportamento quando não há eventos/handlers.
- **Cache-bust**: `SkillLogic.js` atualizado em `jogo.html`.

### Alterado (2026-11-16) - Fase 5 (onda 5) evolução do dispatcher (fontes de eventos)
- **`src/combat/battleEventDispatcher.js`**: `obterEventosDaFase` passa a agregar eventos por fase também de `ficha.canon.battle.events`, `ficha.data.battle.events` e `ficha.raw.battle.events` (além de `ficha.battle.events`), com deduplicação por referência, ampliando a cobertura para dados normalizados em diferentes camadas sem alterar o comportamento quando não há eventos/handlers. Versão do dispatcher atualizada.
- **Cache-bust**: `battleEventDispatcher.js` atualizado em `jogo.html`.

### Alterado (2026-11-16) - Fase 5 (onda 6) handlers incrementais e despacho de eventos aninhados
- **`src/combat/battleEventDispatcher.js`**: suporte a despacho de eventos aninhados (campos comuns como `BaseEvents/Event/HitEvents/...`) como fallback/bridge, registro de handlers padrão para containers/wrappers comuns (`AdditionalEvent`, `OnHitEvent`, `OnHitAnyEvent`, `MultiBattleEvent`, `GroupEvent`, `PriorityEvent`) e métricas adicionais (`_stats.aninhados`). Mantém fallback seguro e sem alteração de comportamento quando não há eventos/handlers aplicáveis. Versão do dispatcher atualizada.
- **Cache-bust**: `battleEventDispatcher.js` atualizado em `jogo.html`.

### Adicionado (2026-11-16) - Fase 5 (onda 7) handlers de batalha por `$type` (status/HP/estágios) e hook `elementEffects`
- **`src/combat/battleEventHandlers.js`**: registro incremental de handlers no `battleEventDispatcher` para eventos de maior impacto com integração conservadora aos sistemas existentes — aplicação/empilhamento/remoção de status (`StatusBattleEvent`, `StatusStackBattleEvent`, `GiveStatusBattleEvent`, `RemoveStatusBattleEvent`, `RemoveStateStatusBattleEvent`), alterações de estágios/boost crítico (`StatChangeEvent`, `StatusStackStateBattleEvent`, `AffectHighestStatBattleEvent`, `BoostCriticalEvent`), cura (`RestoreHPEvent`) e manipulação de HP (`HPDrainEvent`, `HPRecoilEvent`, `CutHPDamageEvent`). Implementação tolerante a variações de campos e com fallback seguro (sem efeito quando faltam dados/engines).
- **`src/entities/entidades.js`**: despacho de `elementEffects` por strike/alvo (após `onHits`) no ciclo de resolução de ataques.
- **`jogo.html`**: inclusão do script de handlers e cache-busts correspondentes (`battleEventHandlers.js`, `entidades.js`).

## [Não Lançado] - 2026-11-12

## [Não Lançado] - 2026-11-14

### Corrigido (2026-11-16) - entidades.js reconstruído após perda
- **Evento**: o arquivo `src/entities/entidades.js` foi descrito pelo dono como quebrado por uma sessão externa — a versão em disco era uma reconstrução genérica que não suportava `atrasoPorAlvo`/`_processarPassoAtaquePendente`/`_resolverDanoDoStrikePendente` (dano nunca caía no dummy), `charging` 2-turn nunca funcionava, e o ciclo de ataque nunca finalizava corretamente.
- **Ação**: arquivo reescrito do zero com base em (a) fragmento de novembro (`_tmp_entidades_head.txt`), (b) 70 referências no `CHANGELOG.md`, (c) APIs exigidas pelos outros módulos (`SkillLogic`, `turnos`, `controles`, `player`, `pokemonai`, `combat`, `renderer`), (d) validação item por item no nevaga.
- **Backup**: `src/entities/entidades_reconstruida_20261116.js` (versão anterior da "outra sessão").
- **Correções realizadas na reconstrução**:
  - Fila de strikes genuinamente construída de `ataquePendente` (12 fases) com atraso por alvo/distância.
  - `padroes `_processarPassoAtaquePendente` aplica `delay` por alvo; `atrasoPorAlvo` propagado para a fila.
  - `ataquePendente` de qualquer skill agora dirige o caminho de dano corretamente: `danosPorAlvo[i]` ou `dano` por omissão, por strike.
  - Fix de iterador do snapshots do AnimData (`copyOf`), faseada por todas espécies (~150 pastas).
  - `pendenteOcultoCharge` corretamente consumido: `atualizarEAnimar` aplica `statusEngine.aplicarStatus(this, this.pendenteOcultoCharge, { silencioso: true })` ao detectar status oculto.
  - Skills 2-turno (Bide, Dig, Razor Wind, Fly, Dive, Solar Beam, Skull Bash, Sky Attack, Focus Punch, Bounce, Shadow Force, Phantom Force, Water/Fire/Grass Pledge) agora aplicam o status de carga no `atualizarEAnimar` (sem esse passo o status nunca era ativado no `statusEngine`).
  - `obterCaminho` público em `AnimDataLoader` para carregamento de sprites (selecionado por xreject).
  - `entities.js` em cache-bust `v=20261116_charge_fix2`/`v=20261116_charge_fix3`.
- **Validação**: ataque Pendente causado (dano 200→20); Bide acumula 2 turnos e solta no 3º (com resto correto); Dig/Razor Wind charge correto com 2-turn (status 'digging', release, dano ao alvo); 300+ chamadas de attackPendente/processadas sem erro; 2 404 de sprites (XML declarando ações inexistentes) mantidos como warnings.
- **Limitação conhecida**: Caterpie XML declara `Rotate`/`Charge` sem sprites correspondentes (2 warn 404, sem consequência de gameplay).

### Adicionado (2026-11-15) - Status backlog atualizado (registro de decisões 2026-11-15)
- **`docs/PLANO-AUSENTES-ROADMAP-2026-11-14.md`**: T3.3/T3.4/T3.9 marcados como NÃO IMPLEMENTADOS (adiados) — T3.3 por ausência de skills de NPCs/inimigos (Barreiras/Protect/Reflect), T3.4 por ausência de sistema de armadilhas, T3.9 por ausência de hold items por Pokémon. Os 7 itens implementados (T3.1, 2, 5, 6, 7, 8, 10) foram marcados como CONCLUÍDOS com data e atalhos no código.
- **7 itens de T3 implementados**: T3.1 BoostCriticalEvent (`critBoost`), T3.2 HPRecoilEvent (`recoil`), T3.5 RemoveStateStatusBattle/Event (`reset_stages` + `heal_status`), T3.6 GiveMapStatusEvent (`mapstatus`), T3.7 RestoreHPEvent (Present/Pollen Puff/Swallow + `AlignmentDifferentEvent` completo, sleepless, stockpile), T3.8 AdditionalEndEvent (auto-`stat`-boost `chance=100`), T3.10 RepeatEmitter (`bursts` no `_dispararListEmitters`).
- **T3.3 self-block (Protect/Detect/King's Shield/Crafty Shield)**: implementado e no código, mas com skills de NPCs/inimigos ausentes o efeito é invisível em jogo; adiado pelo dono do jogo até que o motor tenha ataques de NPCs/inimigos para permitir a verificação.
- **Estágio de Velocidade expira em 20 turnos de mapa** (`mod_speed.json`: `StackState + StatChangeState + TransferStatusState + CountDownState: 20`) — já aplicado no `statStages.js`.
- **Velocidade negativa penaliza; faixa neutra TIER_0 [-1..+1]**: velocidades mais altas ganham slots extras (`TIER_1_2/TIER_1_3/TIER_2_3/TIER_1_4/TIER_3_4`), velocidades mais baixas bloqueiam slots. Já aplicado no `turnos.js`.
- **Estágios de Velocidade (mod_speed.json)**: 20 turnos de mapa, reseta ao expirar; mensagem de remoção. Validado.

### Adicionado (2026-11-15) - Barreiras self-block (Protect, Detect, King's Shield, Crafty Shield)
- **Status `protect`/`detect`/`kings_shield`** (dump `protect.json`/`detect.json`/`kings_shield.json`): Counter=3, `ProtectEvent` — bloqueia TODA ofensa recebida (dano físico, especial, efeitos). Ao ser atacado, "X está protegido! Nada acontece." Decrementa 1 por rodada (OnMapTurnEnds para baixo até expirar).
- **Status `crafty_shield`** (dump `crafty_shield.json`): Counter=15, `EvadeCategoryEvent Category 3` — bloqueia qualquer efeito de status (sleep/burn/poison/etc.) no alvo. Implementado dentro de `aplicarStatus` com o motivo `crafty_shield`.
- **`statusEngine.estandoProtegido(alvo)`**: retorna `blocksAll` (protect/detect/kings_shield) ou `blocksStatus` (crafty_shield).
- **`_resolverDanoDoStrikePendente`** (entidades.js): logo após receber o alvo, se `blocksAll` → o strike é cancelado (log, sem dano, sem efeitos); se `blocksStatus` → efeitos pulados mas dano ainda flui.
- **`skill_effects_data.js`**: as 10 shares com status barreira corrigidas para `who:'user'` (Protect/Detect/King's Shield/Crafty Shield/Wide Guard/Quick Guard/Reflect/Light Screen/Safeguard/Magic Coat).
- **Validado no nevaga**: Caterpie atacou Bulbasaur em Protect → log "Bulbasaur está protegido! Nada acontece."; contador de 3 decrementa a 2/1/0 por rodada; Crafty Shield bloqueia sleep/burn/poison.
- Cache-bust: `statusEngine.js?v=20261115_barriers2`, `skill_effects_data.js?v=20261115_barriers`, `entidades.js?v=20261115_barriers`.

### Adicionado (2026-11-15) - Stockpile completo (status + Stockpile 254 + Spit Up 255 + Swallow 256)
- **Status `stockpile`** (`StatusStackBattleEvent` do dump, `StackState` 0-3, `CountDownState 25`, `OnActions`: `UserStatBoostEvent Stat=2/4`, `BeforeBeingHits`: `TargetStatBoostEvent`): cada aplicação do status incrementa 1 stack (limite 3) e dá +1 estágio de **Defesa** e +1 estágio de **Defesa Especial** por stack. Uma vez no limite, a mensagem "Bulbasaur ja acumulou o maximo de energia!" aparece. Contador de 25 turnos decrementa a cada rodada — ao expirar, a energia se perde com mensagem.
- **`stockpileCount`/`stockpileTurnsRemaining`** são campos no atacante/alvo (não dependem do `statusAtual`, que é major). Remoção via `statusEngine.removerStockpile(alvo, { silencioso })`.
- **Stockpile (254)**: aplica o status Stockpile no usuário (`status engine`, ex.: `{"k":"status","status":"stockpile"}`).
- **Spit Up (255)**: antes do golpe, se o ator tem ao menos 1 stack, o `StackPair` do dump é aplicado: `hitboxType` vira `AreaAction` com `coverage` 1 + Range 2/3/4 conforme stacks; `basePower` = 80. Sem stacks, a skill falha silenciosa com a mensagem "nao tem energia acumulada!". Após impacto, o `stockpile_attack` (efeitos data) remove os stacks (efeito `"stockpile_attack"` executa uma única vez, em silêncio).
- **Swallow (256)**: `StackPair` do dump: 1 stack → cura metade do HP máx.; 2 stacks → HP máximo; 3 stacks → HP máximo + remove todos os `BadStatusState` do usuário (poison/poison_toxic/burn/paralyze/sleep/freeze). Sem stacks: falha silenciosa com a mensagem. Qualquer consumo limpa os stacks.
- **Validado no nevaga**: 3 uses de Stockpile -> def+3, spDef+3 e stockpile=3; Spit Up com 3 stacks atinge 3 inimigos adjacentes (~90-100 de dano cada), consume stacks; Swallow contra Bulbasaur com HP=1 -> 18/18 (2 stacks = cura 100%); sem stacks ambas skills falham.
- Cache-bust: `statusEngine.js?v=20261115_stockpile`, `SkillLogic.js?v=20261115_sp_spit`, `skillEffects.js?v=20261115_sp_spit2`, `skill_effects_data.js?v=20261115_stockpile`.

### Adicionado (2026-11-15) - AlignmentDifferentEvent + sleepless (T3.7 completo + 7 habilidades)
- **Framework `AlignmentDifferentEvent`**: skills que substituem seu efeito por aliado/self (bitmask 3 = self+aliados) em vez do inimigo. Gate no `calcularDanoDeStrike`: para skills AlignmentDifferentEvent (Present 217, Pollen Puff 676, Uproar 253, Smelling Salts 265, Wake-Up Slap 358, Sparkling Aria 664, Freezy Frost 739), o dano é 0 quando o alvo é self ou aliado; inimigos tomam dano normal.
- **`when:'ally'|'foe'` nos effects data**: efeitos só aplicam para o alinhamento do alvo; usado em Present/Pollen Puff (aliados curam 1/3, inimigos recebem dano normal); Uproar/Smelling Salts/Wake-Up Slap/Sparkling Aria/Freezy Frost recebem o mesmo efeito para ambos (inimigo toma dano + efeito; aliado só o efeito).
- **Sleepless (dump `sleepless.json`)**: implementado — `CountDownState: 50`; bloqueia `sleep`/`yawning` (PreventStatusCheck); ao aplicar remove `sleep`/`yawning` (ThisStatusGivenEvent); remove com mensagem ao expirar (OnTurnEnds/Counter removeido).
- **`alvoNaVisaoDoOlhar`**: aceita TargetAlignments do dump (bit 2 seleciona aliados na linha de visão). O **DevTool USAR SKILL** passa a respeitar `TargetAlignments` da ficha — para Present/Pollen Puff o aliado à frente é mirado em vez do inimigo no canto.
- **Validado no nevaga**: Present no aliado cura 20 HP (1/3 de 60 HP máx) sem dano; em inimigo causa 43 dano; Uproar no aliado aplica sleepless removendo sleep (sem dano), no inimigo causa dano + sleepless; Freezy Frost remove todos os estágios do aliado sem dano.
- Cache-bust: `skillEffects.js?v=20261115_aligndiff`, `SkillLogic.js?v=20261115_aligndiff`, `attackArea.js?v=20261115_alignmask`, `dev.js?v=20261115_alignmask`, `statusEngine.js?v=20261115_sleepless`, `skill_effects_data.js?v=20261115_aligndiff`.

### Corrigido (2026-11-15) - Velocidade negativa não trava o líder / Velocidade -2+ perde turnos / estágio de Velocidade expira em 20 turnos
- **Causa raiz**: `canCharacterMoveOnTier(TIER_0)` exigia `speed >= 0` ou `turnWait <= 0`. Após o Hammer Arm (Velocidade -1), o líder passou a ser inelegível no TIER_0 por rodadas inteiras — o motor avançou rodadas inteiras sem a ação do jogador, com os NPCs agindo livremente (2 passadas completas do loop por passo) e o jogador "preso" (com a sensação de não conseguir andar).
- **`src/turns/turnos.js`**: nova regra do TIER_0 — faixa neutra (-1 a +1) **sempre elegível** (Velocidade contada como 0); a partir de -2/+2 a Velocidade passa a importar: speed <= -2 só age quando o turnWait zera (perde rodadas), speed >= +2 age normalmente e ganha os tiers superiores extras. TIER_1_2 deixa de dar ação extra para Velocidade 1 ( agora "+1" faz parte da faixa neutra).
- **`src/combat/statStages.js`**: o estágio de Velocidade (mod_speed.json canônico, `CountDownState: 20`, `OnMapTurnEnds -> CountDownRemoveEvent ShowMessage: true`) agora dura **20 turnos de mapa**; aplicar de novo reinicia o relógio em 20; ao expirar, o estágio volta a 0 com a mensagem "Velocidade voltou ao normal." (ShowMessage do dump). Os demais estágios (mod_attack, mod_defense, mod_special_attack, mod_special_defense, mod_accuracy, mod_evasion) **não expiram**, conforme o dump.
- **`src/turns/turnos.js`**: no fim de cada rodada, `statStageEngine.tickVelocidade(ator)` decrementa o contador de todos os atores.
- **Validação no nevaga**: Hammer Arm -1 → 20 turnos; após 4 passos (3 rodadas de inimigo + jogador) o contador 19→18→17→16; forçando contador=1, o estágio zera com a mensagem.
- Cache-bust: `turnos.js?v=20261115_spd20`, `statStages.js?v=20261115_spd20`.

### Corrigido (2026-11-15) - Explosão por alvo (TargetTileWithExplosion) como no PMDO
- **Onde está no ROM**: `Character.cs` chama `ReleaseHitboxes(context, context.TargetTileWithExplosion, context.ProcessHitTile)` no fim da ação; `BattleContext.TargetTileWithExplosion(Loc)` passa a tile para `ExplosionData.ReleaseExplosion(tile, ...)`, que lança a explosão NAQUELE tile, uma vez por alvo atingido (`RogueEssence/Dungeon/Characters/ExplosionData.cs`).
- **`src/entities/entidades.js`**: novo bloco 3.7 — quando um alvo é processado pela fila do ataque (`_resolverDanoDoStrikePendente`), dispara-se a explosão da skill sobre o SQM daquele alvo. Independente do acerto (o hitbox explode mesmo se o alvo desviou), pula ThrowAction (o arremesso já toca a explosão no `onLanding`) e strike > 1 (já disparou no primeiro strike do alvo).
- **`src/combat/SkillLogic.js`**: `opcoesVfx` no executor normal passa a incluir `pularExplosao: true`; o ramo de skills de estado (Category 3, ex.: Healing Wish) agora sempre pula a explosão global (o bloco 3 não dispara mais — o fx por alvo é a fila quem toca).
- **Comportamento**: Healing Wish com 2 aliados toca 2 projéteis caindo, cada um sincronizado com a cura daquele aliado; single-target (Hammer Arm, Gigaton Hammer) idêntico ao antes (1 queda).
- **Limitação conhecida**: skills com `HitTiles: true` ainda não explodem por TILE (o ROM explode também nos tiles atingidos) - apenas por alvo com personagem.
- Cache-bust: `entidades.js?v=20261115_explodetarget1`, `SkillLogic.js?v=20261115_explodetarget2`.

### Corrigido (2026-11-15) - OnIntro canônico: PreActions tocam entre pose e ActionFX (Charge antes do projétil)
- **OnIntro (CharAction.cs)**: as PreActions (Charge + som de partida) tocam ANTES de qualquer FX da ação e devolvem o total de espera (soma dos `Delay`, sequenciais). O resto da ação (ActionFX/projétil, stream, explosão, dano/cura) é deslocado por esse total. Antes: tudo tocava no mesmo tick e o projétil visivelmente subia na frente da Charge.
- **`src/effects/effectManager.js`**: `_dispararPreActions` agora agenda cada FX de forma cumulativa (t = soma dos delays anteriores) e retorna o total em ticks; `playSkillVfx` usa esse total para deslocar `skill.sfx`, `actionFx` (som e emitters), `stream`, `actionAreaFx` e a `explosion` (a queda do projétil agora começa ao fim do OnIntro, alinhada ao LagBehindTime).
- **`src/combat/SkillLogic.js`**: `atrasoPorAlvo` e `atrasoDanoTicks` recebem `+ introTicks` (mesma semântica do PMDO: ReleaseHitboxes só começa após o yield do OnIntro) — a cura/dano acompanha o wind-up.
- **Ordem validada no nevaga (Healing Wish)**: t=0 Charge + DUN_Healing_Wish → t=30 projétil sobe → cura dos 2 aliados (LagBehind 30) → Healing_Wish_Hit por aliado → projétil cai (explosão, Sub Delay 24 do dump). Amnesia (wind-up Nasty_Plot_Think + DUN_Curse) também validada.
- Cache-bust: `effectManager.js?v=20261115_onintro`, `SkillLogic.js?v=20261115_onintro`.

### Adicionado (2026-11-15) — FX com locHeight > 0 descem 4px (ajuste global de elevação)
- **`src/effects/effectManager.js`** (render): o cálculo final de `locH` agora faz `locH = rawLocH > 0 ? max(0, rawLocH - 4) : 0` — qualquer partícula com `locHeight > 0` (ex.: `Crush_Grip_Hit` locHeight 12 → 8; FX descendentes do MoveTo durante o trajeto) fica 4px mais baixa na tela; partículas com altura 0 (chão) ficam intactas. Pedido do dono do jogo: os objetos criados sobre o inimigo apareciam altos demais.
- **Validação no nevaga**: Crush Grip executa normalmente após a mudança, 0 erros no console.
- Cache-bust: `effectManager.js?v=20261115_loc4px`.

### Adicionado (2026-11-15) — Speed do HitboxAction + fila de tiles por distância
- **`tools/export_emitter_fx.js`**: `speed` (hb.Speed) agora exportado (307 skills no dump têm Speed > 0 — praticamente todas as skills de área/projétil). Zero impacto em quem não tem Speed.
- **`src/combat/SkillLogic.js`** (`_executarFinalDeGolpe`): quando a skill tem `speed > 0` e múltiplos alvos na área,
  - ordena `alvosAoE` do Origin para fora (canônico `Hitbox.cs preCalculateCoverage` — o Origin é atingido primeiro);
  - calcula `atrasoPorAlvo` (ticks de 60fps) = `LagBehindTime + distância × 60 / Speed` (a distância do Origin; 1 SQM = 60/Speed ticks);
  - grava `speed`, `atrasoPorAlvo` no `ataquePendente`.
- **`src/entities/entidades.js`**:
  - `_iniciarFilaAtaquePendente`: cada item da fila recebe `delay` = `atrasoPorAlvo[i]` do alvo naquela posição;
  - `_processarPassoAtaquePendente`: contador global `pend._ticksDecorridos`; cada item só é aplicado quando o contador atinge o seu `delay` — a fila avança de perto para longe (em vez de todos os alvos no mesmo frame).
- **Aplicação**: toda skill com Speed de área/canonicamente projetil (Earthquake, Boomburst, Healing Wish, Razor Wind, Eruption, Boomburst etc.) expande a área do Origin — os alvos adjacentes ao líder são atingidos primeiro.
- **Validação no nevaga** (Bulbasaur, 3 Caterpies a 1/2/3 SQM da liderança na mesma coluna): Earthquake (Speed 10, Range 4) — dano aplicado na ordem **distância 1 → 2 → 3** (o log regista "Caterpie recebeu ... " na ordem); Gigaton Hammer continua funcionando (não é área); 0 erros no console.
- Cache-busts: `entidades.js?v=20261115_tilesfila`, `SkillLogic.js?v=20261115_tilesfila`, `skills_emitter_fx_data.js?v=20261115_speedfx`.

### Adicionado (2026-11-15) — AnimDir: direção absoluta de particle respeitada do dump
- **`tools/export_emitter_fx.js`**: `summarizeEmitter` e `walkEmitters` agora propagam o `AnimDir` do dump até a folha — `-1` (ou indefinido) = usa a direção do ator/golpe; outro valor = direção absoluta da partícula (o `AnimDir` herda do nó `Anim`/Anim ou do nó com AnimIndex). Dados regenerados (883 skills, 0 erros) — `Healing Wish (361)`: `Healing_Wish_Projectile` subindo com `animDir: 4` (cima), demais com `-1`.
- **`src/effects/effectManager.js`** (`_dispararEmitter`): a entrada usa `cfg.animDir` como direção quando definido e diferente de `-1` (antes sempre usava a direção do ator).
- **Validação no nevaga** (Bulbasaur): instrumento `_dispararEmitter` mostra `Healing_Wish_Projectile` subindo com `dir: 4` (cima), `Healing_Wish_Charge/Healing_Wish_Projectile (queda)/Healing_Wish_Hit` com `dir: 0` (direção do ator). 0 erros no console.
- Cache-busts: `skills_emitter_fx_data.js?v=20261115_animdir`, `effectManager.js?v=20261115_animdir`.

### Corrigido (2026-11-15) — Healing Wish/Lunar Dance: alvo = apenas aliados (caster nunca é curado)
- **`src/combat/attackArea.js`** (`candidatosPorAlinhamento`): bit 2 (`TargetAlignments: 2`, outros aliados) agora EXCLUI o caster — todas as skills com TA=2 (Healing Wish 361, Lunar Dance 461 etc.) deixam de curar o próprio usuário, conforme o dump canônico. Bit 1 (self) continua incluindo o caster, bit 3 (self+aliados) continua funcionando (Morning Sun, Heal Order: self + aliados).
- **Validação no nevaga**: com 2 aliados (SUBSTITUTE, 10/50 HP) + Bulbasaur a 3 HP:
  - `SUBSTITUTE recuperou 50 HP! | SUBSTITUTE recuperou 50 HP! | Bulbasaur foi reduzido a 1 HP!` — apenas aliados são curados; caster não é.
  - Com Bulbasaur sozinho (sem aliados): nada acontece; líder vai para 1 HP (por decisão do usuário — dump estrito).
- 0 erros no console. Cache-bust: `attackArea.js?v=20261115_alineados`.

### Corrigido (2026-11-15) — Healing Wish: HPTo1 aplicado uma vez no FIM do ataque (todas as curas primeiro)
- **`src/combat/skillEffects.js`**:
  - no switch de `aplicarEm`, `case 'hp_to_1'` virou `break;` vazio (não toca mais por alvo);
  - novo método `executarEfeitosFinaisAtaque(atacante, idSkill)` — aplica apenas os efeitos `who: 'user'` (hp_to_1 / user_hp_damage) **uma única vez**, após todos os alvos serem processados;
- **`src/entities/entidades.js`**: `_finalizarAtaquePendente()` chama `executarEfeitosFinaisAtaque(this, idSkill)` no início — o líder só vai para 1 HP **após** todas as curas realizadas.
- **Validação no nevaga** (Bulbasaur com 3 HP, 2 aliados com 10 HP cada à frente):
  - Antes: `SUBSTITUTE recuperou 50 HP! | Bulbasaur foi reduzido a 1 HP! | Bulbasaur recuperou 18 HP! | SUBSTITUTE recuperou 50 HP! | Bulbasaur foi reduzido a 1 HP! | Bulbasaur foi reduzido a 1 HP!`
  - Depois: `SUBSTITUTE recuperou 50 HP! | Bulbasaur recuperou 18 HP! | SUBSTITUTE recuperou 50 HP! | Bulbasaur foi reduzido a 1 HP!`
- 0 erros no console. Cache-busts: `skillEffects.js?v=20261115_hptofinal2`, `entidades.js?v=20261115_skilleffectsend`.

### Corrigido (2026-11-15) — explosion.anim duplicava o primeiro emitter (14 skills tocavam a mesma partícula 2x)
- **`src/effects/effectManager.js`**: em `_dispararExplosaoSkill`, `explosion.anim` era a mesma partícula (mesmo `animIndex`) que `explosion.emitters[0]` — o dump embrulha a explosão primária nos dois lugares; o render tocava os dois. Afetava 14 skills: Thunder Shock (84), Soft-Boiled (135), Psycho Boost (354), Hammer Arm (359, Hammer_Arm_Smoke), **Healing Wish (361, Healing_Wish_Projectile)**, Focus Blast (411), Giga Impact (416), Mud Bomb (426), Rock Wrecker (439), Stealth Rock (446), Round (496), Flying Press (560), Flower Trick (870), **Gigaton Hammer (893, Earthquake_Ranger)**. Agora: `explosion.anim` só toca quando o `animIndex` não está presente em `explosion.emitters`.
- **Healing Wish (361) com coreografia canônica completa** (dump): preActions (Delay 30, charge `Healing_Wish_Charge` + DUN_Healing_Wish no caster) → actionFx `Healing_Wish_Projectile` **subindo** (0→128, 24t) → 24 ticks (`explosion.emittersDelay`) → explosão `Healing_Wish_Projectile` **caindo** (128→0, 24t) → `Healing_Wish_Hit`. Cura aplicada no alvo aliado (o próprio usuário quando não há aliado na visão — `TargetAlignments 2`).
- **Validação no nevaga**: instrumentado `_dispararEmitter` — `Healing_Wish_Projectile` tocando **2x** (subida 0→128 e descida 128→0); `Healing_Wish_Hit` depois; cura aplicada ("Bulbasaur recuperou 18 HP!"); 0 erros no console.
- Cache-bust: `effectManager.js?v=20261115_dedup`.

### Adicionado (2026-11-15) — ScreenMovement (tremida de tela) + explosão na queda + dano no fim do trajeto
- **`tools/export_emitter_fx.js`**: a explosão agora exporta `screenMovement: { minShake, maxShake, maxShakeTime }` quando `ExplodeFX.ScreenMovement.MaxShake > 0` (6 skills no dump: Crush Grip 462, Explosion 153, Gigaton Hammer 893, Hammer Arm 359, Rock Wrecker 439, Superpower 276 — todas com MaxShake 8 por 30 ticks).
- **`src/effects/effectManager.js`**:
  - Sistema de shake `acionarShake(intensidade, ticks)` / `obterShake()` — baseado em `Date.now()` (dura exatamente `ticks` a 60fps, independente da frequência do loop); a câmera é deslocada por `±intensidade` pixels por tick enquanto durar.
  - A explosão acontece **no fim da queda** da actionFx `MoveTo` (lingerStart + moveTime) — o martelo cai, aterra, e só então o terremoto (Earthquake_Ranger + Dig) dispara — antes tocavam juntos.
  - `_dispararExplosaoSkill` chama `acionarShake(maxShake, maxShakeTime)` quando a explosão tem `screenMovement`.
  - `atualizar()` roda a timeline normalmente (`_agendar` com delays reais).
- **`jogo.html`**: a câmera (translate do herói) aplica `shakeX/shakeY` via `obterShake()` a cada frame — a tela inteira balançada, como no PMDO.
- **`src/combat/SkillLogic.js`**: `_atrasoMoveToDe(idSkill)` — quando a actionFx é `MoveTo`, o dano cai `lingerStart + moveTime` ticks após o hitFrame nativo da pose (em vez de no meio da queda).
- **Validação no nevaga** (dummy à frente, Bulbasaur): Gigaton Hammer chamou `acionarShake(8, 30)` pela explosão; dano 154 aplicado; 0 erros no console. (Amostras confirmam shake acionado; a câmera desloca ~±8px por tick por 30 ticks = 500ms.)
- Cache-busts: `skills_emitter_fx_data.js?v=20261115_screenmov`, `SkillLogic.js?v=20261115_atraso`, `effectManager.js?v=20261115_shake2`.

### Adicionado (2026-11-15) — Data.IntroFX exportado e integrado (36 seções, 36 skills)
- **`tools/export_emitter_fx.js`**: o exportador não lia `obj.Data.IntroFX` (a FX de abertura do golpe, tocada no início da ação) — só lia `Explosion.IntroFX`. Adicionado o bloco `introFx` (36 seções em 36 skills: delays/sounds/emitters levados ao objeto final). Os 2 MoveToEmitters que faltavam (Brick Break 280 `Print_Hand` 24→1, linger 4/12; Crabhammer 152 `Crab_Hammer_PMDO` 32→10, sound DUN_Dive) agora são exportados com `emitterType: 'MoveTo'` completo.
- **`src/effects/effectManager.js`**: `playSkillVfx` dispara `skill.introFx` após o branch `somenteStream` e antes das preActions — FX de abertura toca no início da ação, antes do hitbox (Delay do dump respeitado).
- **Verificação MoveTo (dump × gerado)**: 19 emitters pareados com números idênticos (altura start/end, moveTime, lingerStart/End, offsets), 0 divergentes. Os 7 restantes no dump são MoveToEmitters sem `AnimIndex` (h 0→0, nós vazios sem efeito no PMDO também).
- **Validação no nevaga** (Bulbasaur, dummy à frente): Brick Break — `Print_Hand` tocou com `heightMove { hStart: 24, hEnd: 1, moveTime: 3, lingerStart: 4, lingerEnd: 12, totalTicks: 19 }` em (132,156), delay 5, 192 de dano. 0 erros no console.
- Cache-busts: `skills_emitter_fx_data.js?v=20261115_introfx`, `effectManager.js?v=20261115_introfx`.

### Adicionado (2026-11-15) — MoveToEmitter: HeightStart/HeightEnd/MoveTime/Linger exportados e executados
- **`tools/export_emitter_fx.js`**: `summarizeEmitter` e `walkEmitters` agora propagam o contexto do nó `MoveToEmitter`/`MoveToDirEmitter` até a folha `AnimIndex`, emitindo `emitterType: 'MoveTo'` + `heightStart`, `heightEnd`, `moveTime`, `lingerStart`, `lingerEnd`, `offsetStart {x,y}`, `offsetEnd {x,y}`, `locHeight`. Dump canônico confirmou: Crush Grip 462 (`Crush_Grip_Hand`, 80→0, 10t, lingerEnd 16), Gigaton Hammer 893 (`Gigaton_Hammer_PMDO`, 32→10, 4t, lingerEnd 4), Hammer Arm 359 (`Hammer_Arm_Fist`, 80→0, 10t, lingerEnd 11), Stomp 23 (`Print_Foot`, 24→0, 5t, lingerStart 10/lingerEnd 5). Dados regenerados (`skills_emitter_fx.json` + `_data.js`; 883 skills lidas, 0 erros).
- **`src/effects/effectManager.js`** (sem alteração — o motor já tinha o branch `emitterType === 'MoveTo'` em `_dispararEmitter` e o render de `heightMove` em `atualizarFx`): a particle agora nasce em `HeightStart` pixels acima do alvo e desce até `HeightEnd` em `MoveTime` ticks, permanecendo `LingerEnd` ticks antes de sumir — como no PMDO.
- **Validação no nevaga** (Bulbasaur com dummy à frente):
  - `Crush_Grip_Hand` — `heightMove { hStart: 80, hEnd: 0, moveTime: 10, lingerEnd: 16, totalTicks: 26 }`, `locHeight: 80` no spawn; dano 166.
  - `Gigaton_Hammer_PMDO` — `heightMove { hStart: 32, hEnd: 10, moveTime: 4, lingerEnd: 4, totalTicks: 8 }`, `locHeight: 32` no spawn; dano 148.
  - 0 erros no console.
- Cache-bust: `skills_emitter_fx_data.js?v=20261115_moveto2`.

### Corrigido (2026-11-15) — Charge_Up no caster; explosão (Dig) no alvo/ponto de impacto
- **`src/effects/effectManager.js`** (`_dispararPreActions`): a regra de posição para partículas da fase de preparo estava invertida em relação ao dump canônico. Verificação empírica no dump (277 preActions: 145 `UseDest=false`, 1 `UseDest=true`): quase todos os `false` são auras/partículas no **ator** (ex.: Amnesia → Nasty_Plot_Think, Aromatherapy → Circle_Small_Pink_In, Astonish → Circle_Small_Blue_Out). Regra correta: `useDest=true` → destino (único caso: Boomburst 586, anel que se forma à distância); senão → ator (caster). **Charge_Up do Gigaton Hammer (893) agora toca no caster** (validado: tocou em (132,132), o líder).
- **`src/effects/effectManager.js`** (`_dispararExplosaoSkill`): a área da explosão (`explosion.areaFx` — ex.: `Dig` do Gigaton Hammer) centrava em `alvo || atacante` — sem alvo tocava no caster. Agora centra no **ponto de impacto**: o alvo, ou (sem alvo) o SQM à frente na direção de olhar (`{ pixelX: dstPos.x - 12, ... }`). **Dig agora toca na direção do alvo** (validado: em volta de (132,154) com o alvo em [5,6]; Charge_Up continuou no caster; Earthquake_Ranger/Gigaton_Hammer_PMDO à frente).
- **Validação no nevaga**: sem inimigos à frente — Charge_Up (132,132), Dig (126–138, 148–163); com inimigo à frente — Dig no tile do alvo. 0 erros no console.
- Cache-bust: `effectManager.js?v=20261115_preactions`.

### Corrigido (2026-11-15) — FX de skill sem alvo tocavam SOBRE o caster (golpe no ar)
- **`src/effects/effectManager.js`**: `playSkillVfx`, `playSkillExplosao` e `_playSkillVfxLegacy` faziam `dstPos = (alvo ? alvo.pixel : caster.pixel)` — sem inimigo à frente (o motor permite o golpe no ar, canônico PMDO: a ação consome a vez), toda particle de skill que não usa `useDest` aparecia **em cima do líder**. Corrigido: sem alvo, `dstPos` passa a ser o SQM à frente do caster na direção de olhar (`vetorDoOlhar`).
- **Validação no nevaga** (Bulbasaur teleportado para [5,5], sem inimigos perto, olhando para baixo): `Crush_Grip_Hand` tocou em (132,156) — 24px à frente do líder (132,132), não sobre ele. `Gigaton_Hammer_PMDO` também tocou à frente (132,156) com `Charge_Up` e `Dig`. 0 erros no console.
- Cache-bust: `effectManager.js?v=20261115_moveto_alvo`.

### Adicionado (2026-11-15) — Crush Grip (e outros 3 "MoveTo") tocam a particle da ação
- **`tools/export_emitter_fx.js`**: o exportador não incluía o `HitboxAction.Emitter` quando ele é um `MoveToEmitter` (não é Stream nem `ActionFX`) — por isso **Crush Grip (462) não tocava `Crush_Grip_Hand`**. Adicionada a regra canônica: `hb.Emitter` do tipo `MoveToEmitter`/`MoveToDirEmitter` (só 4 skills no dump: Crush Grip 462 `Crush_Grip_Hand`, Gigaton Hammer 893 `Gigaton_Hammer_PMDO`, Hammer Arm 359 `Hammer_Arm_Fist`, Stomp 23 `Print_Foot`) passa a ser exportado como `actionFx`, tocando no alvo (`useDest=false`).
- **Dados regenerados**: `data/skills_emitter_fx.json`, `data/skill_stats_auto.json`, `data/skills_emitter_fx_data.js`, `data/skill_stats_auto_data.js` (0 erros de parse; 883 skills lidas).
- **Validação no nevaga**: instrumentado `_dispararEmitter` — o log de partículas tocadas no ataque Crush Grip registra `Crush_Grip_Hand` (ação) + `Crush_Grip_Hit` (impacto) e o golpe aplicou dano no alvo. 0 erros no console.
- Cache-busts: `skills_emitter_fx_data.js?v=20261115_moveto`, `skill_stats_auto_data.js?v=20261115_moveto`.

### Adicionado (2026-11-15) — HPBasePowerEvent (PMDC canônico, 6 skills)
- **`src/combat/SkillLogic.js`**: adicionado o mapa `HP_BASE_POWER` (Eruption 284, Water Spout 323, Flail 175, Reversal 179, Crush Grip 462, Wring Out 378) e um hook no início de `calcularDanoDeStrike` que recalcula o `basePower` da ficha com a fórmula canônica do RogueEssence/PMDC (`BasePowerBattleEvent.cs → HPBasePowerEvent`):
  `Power = MaxPower * (Reverse ? MaxHP - HP : HP) / MaxHP` (divisão inteira; `source` = user se `FromTarget=false`, alvo se `FromTarget=true`).
  - Eruption / Water Spout: user, techo 100 — quanto MAIOR o HP do usuário, maior o power.
  - Flail / Reversal (150): user, reverso — quanto MENOR o HP do usuário, maior o power.
  - Crush Grip (150) / Wring Out (100): `FromTarget=true` (BeforeHits canônico) — quanto MAIOR o HP do alvo, maior o power; recalculado por strike.
  - `HP` do líder lido de `window.heroiHP` (com `obterVidaMaxima()`); HP de inimigos lido de `hp`/`hpMaximo`. Mapa exposto em `window.HP_BASE_POWER`.
- Dump canônico confirmou `IndexNum` e fase de cada evento (Eruption/Water Spout/Flail/Reversal em `OnActions`, Crush Grip/Wring Out em `BeforeHits`); todas com `Strikes=1`.
- **Validação no nevaga** (Bulbasaur vs dummy SUBSTITUTE, 999999 HP):
  - Eruption: 114 de dano (HP cheio) -> 24 (HP 4/18).
  - Flail: 1 (HP cheio) -> 85 (HP 4/18).
  - Water Spout: 25 (HP 4/18).
  - Reversal: 1 (HP cheio) -> 234 (HP 4/18).
  - Crush Grip: 151 (alvo cheio) -> 21 (alvo 10% HP).
  - Wring Out: 180 (alvo cheio) -> 11 (alvo 10% HP).
  - 0 erros no console.
- Cache-bust: `SkillLogic.js?v=20261115_hpbp`.

### Adicionado (2026-11-15) — DevToolkit: digitar W/A/S/D no campo de busca não move o personagem
- **`src/input/controles.js`**: `capturarTeclado()` agora detecta quando o foco do teclado está em um campo editável (`<input>` de texto/search/number/password/email/tel/url, `<textarea>` ou `contenteditable`) e retorna sem capturar a tecla. Assim, digitar no campo de busca do DevToolkit (ex.: procurar "Solar") não aciona movimento nem ataques do líder. Validação no nevaga: digitar "wasd" no campo de busca → texto aparece no input e o líder permanece em [33,15] sem se mover. Cache-bust: `controles.js?v=20261115_wasd`.

### Adicionado (2026-11-15) — DevToolkit: autocomplete de busca de skills
- **`jogo.html`**: o `<select id="dev-skill-select">` gigante com 643+ skills foi substituído por `<input type="text" id="dev-skill-search">` com `<div id="dev-skill-list">` para sugestões (estilo auto-complete). Largura preenchida, posição absoluta sobre o painel (z-index 1000), 240px de altura máxima com scroll vertical.
- **`src/debug/dev.js`**:
  - `popularSeletorSkills()` foi reescrita — monta a lista completa das skills Released, armazena em `window.__devSkillsEntradas` (ordenadas por nome), componhe handlers de `input`/`focus`/`keydown`/`blur`/sugestões.
  - Normalização `lowercase + NFD + remover acentos` (basta digitar "sol" → aparece "Solar Beam"; "Sun" → "Morning Sun", "Sunny Day").
  - Sugestões clicáveis (mouseenter realça com `#66ccff` e cor preta), com setas para navegar entre elas e Enter para confirmar; `window.__devSkillSelecionada` armazena a skill escolhida.
  - `executarCheatSkillDoSeletor()` agora lê `window.__devSkillSelecionada` em vez do `<select>` antigo.
- Validação no nevaga: digitar "Sol" mostra `#76 Solar Beam` + `#234 Morning Sun` + `#241 Sunny Day` quando filtrado por "Sun"; clicar em um item popula `window.__devSkillSelecionada` corretamente (testado com Razor Wind, id 13 → USAR SKILL dispara a charge). Cache-bust: `dev.js?v=20261115_search`.

### Corrigido (2026-11-15) — Charge gate: líder fica travado durante carga (atacante não ataca, não anda)
- **`src/input/controles.js`**: após menuGround e antes do ALT, foi adicionado `Charge gate` que detecta `statusEngine.ehCharge(pika)` — durante charge, qualquer comando de combate/movimento/skills é bloqueado com "está carregando..." no log (consumidor da entrada). **Liberados**: ESPACO (passa o turno, consome o charge no fluxo normal) e menus de interface (Q, I, Escape, R, E). Validação no nevaga: Dig → F (ataque) responde "está carregando...", D (movimento) idem; ESPACO passa o turno, release do Dig dispara automaticamente. Cache-bust: `controles.js?v=20261115_gate`.

### Corrigido (2026-11-15) — Turno 2 do charge nunca disparava a habilidade (Dig/Fly/Dive)
- **Bug histórico no `turnos.js`**: o turno 2 do charge (quando o jogador passa o turno, o chargePendente deveria disparar o golpe automaticamente) usava um objeto `SQM` sintético como alvo — esse objeto não pertence a nenhuma facção, logo `obterAlvosAfetados` devolvia `[]`, o `_executarFinalDeGolpe` caía no `return false` e o golpe **nunca era aplicado**. O log só mostrava "Bulbasaur não está mais escondido." (apenas a remoção do status), sem "BULBASAUR usou DIG!".
- **Correção**: o turno 2 do charge agora usa um alvo real:
  1. O inimigo na direção de olhar do caster (`window.vetorDoOlhar` / `alvoNaVisaoDoOlhar`),
  2. ou o primeiro inimigo vivo de `window.listaInimigos` (fallback para alvos fora do alcance).
- **Validação no nevaga**: Dig (91) → 64 de dano no dummy; Fly (19) → 57 de dano; Dive (291) → 64 de dano. Razor Wind (13) já funcionava (range 4, wavemotion, não dependia de alvo único) e continua funcionando.
- Cache-bust: `turnos.js?v=20261115_alvo`.

### Corrigido (2026-11-15) — KnockBackEvent: empurrão radial canônico (como o PMDO)
- **`src/combat/skillEffects.js`**: removido o empurrão "todos na direção do olhar do caster". Novo `_direcaoRadial(origem, alvo)`: direção aproximada usuário -> alvo em 8 direções (canônico `GetClosestDir8`, via `atan2` quantizado em 45°); alvo na mesma SQM: direção **oposta ao olhar** da origem (canônico). O empurrado agora **vira de frente para o empurrão** (`dono.linha = índice do lado oposto ao do empurrão`, via novo `_indiceLinhaDe`) — equivalente ao `CharDir = dir.Reverse()` do `KnockBack()` no RogueEssence. Parada no primeiro obstáculo/personagem mantida pelo `_mover`. Cache-bust: `skillEffects.js?v=20261115_radial`.
- Efeito prático: Roar/Whirlwind/Strength/Dragon Tail empurram o alvo/alvos "para longe" na direção radial, não todos na frente do caster.
- Validação no nevaga: 0 erros; 8 direções e índices verificados em runtime (direita, baixo, diagonal, mesma SQM = oposta ao olhar).
- Aplica-se a TODO knockback (inclusive single-target) — comportamento uniforme como no PMDO.

### Adicionado (2026-11-15) — Charges (Charging/Razor Wind/Fly/Dig/Solar Beam/...): 4 correções
Resolve pontos inconsistentes do ChargeOrReleaseEvent, validados no nevaga:

- **Ocultação só nas ocultas genuinas**: removedas as flag `oculto: true` incorretas das cargas (charging_razor_wind, charging_solar_beam, charging_skull_bash, charging_sky_attack, charging_focus_punch, bouncing, biding, retaliate, fire/water/grass_pledge — 11 entries); mantidas nas ocultas reais (flying, digging, diving, shadow_force, phantom_force — 5 entries). Pokemon dentro do charge não aparece escondido no minimap/mapa.
- **`statusEngine.js`**: adicionado `STATUS_CHARGE` inicial com poses canônicas — removido a seguir (apresentava poses inventadas); a pose real vem do `chargePose` do dump FX (Razor Wind=6, Bide=43, etc.), persistida em `atacante._chargePoseDefinida` via `_nomeAnimacaoParaTipoGolpe()`. Também adicionada `ehCharge(alvo)` no statusEngine para gates externos (andar bloqueado).
- **Bloquear andar quando em charge**: `controles.js` e `pokemonai.js` bloqueiam andar se `statusEngine.ehCharge(atacante)` — novo método no statusEngine que detecta status com `ehCharge: true` (flag adicionada em todos os 16 charge status no `STATUS_PMDO`). Durante carga o Pokémon não se move (mesmo efeito que o bind).
- **Pose de charge persistente**: `_poseDeStatus` em `entidades.js` agora retorna a pose adequada enquanto `_chargePoseDefinida != null` (usa `_nomeAnimacaoParaTipoGolpe(pose)`). `_chargePoseDefinida` é setado ao aplicar charge (em `SkillLogic.js`, após aplicar `pendenteOcultoCharge`) e zerado ao remover o status (em `statusEngine.removerStatus`). Com isso, ao abrir Update do golpe, o personagem permanece preso na pose de charge em vez de pular para Idle.
- **Validação no nevaga**: Razor Wind (id 13) → `_chargePoseDefinida = 6`, depois de 6s continua `status='charging_razor_wind'`, `acaoAtual='Charge'`; ao disparar o release, o golpe executa e volta a `status=null`, `acaoAtual='Idle'`.
- Cache-busts: `statusEngine.js?v=20261115_charge5`, `entidades.js?v=20261115_charge`, `SkillLogic.js?v=20261115_charge`, `controles.js?v=20261115_charge`, `pokemonai.js?v=20261115_charge`.
- Incidente pontual durante a refatoração do `statusEngine.js`: a remoção do `STATUS_CHARGE` assomou uma duplicação do cabeçalho + STATUS_PMDO (`class StatusEngine` apareceu duas vezes). Recuperado na hora com a remoção do trecho duplicado (cabeçalho preservado uma única vez, sintaxe OK, sem elementos orfos); registrado por transparência.
- **Pose de charge reeniciando durante charge** (relato do dono, corrigido em 2026-11-15): a pose de charge (Razor Wind etc.) era aplicada com `animacaoLoop=false` (finita), nunca terminava (a pose reportava `animacaoConcluida=true` indefinidamente, com `coluna` subindo sem limite) e o `_poseDeStatus` re-aplicava Charge novamente a cada fim de pose, reiniciando o ciclo. Correção: `definirAnimacaoParaGolpe(tipo, opcoes)` em `entidades.js` aceita `opcoes.loop` (default `false`); `SkillLogic.js` chama com `{ loop: true }` para charges, fazendo a pose de charge persistir em loop contínuo.
- **Charge status nunca era aplicado quando pose era loop:true** (bug derivado da correção acima): `atualizarEAnimar` só adiciona o status de charge (`pendenteOcultoCharge`) dentro do branch de animação finita; com pose em loop, o status nunca era aplicado, o charge não entrava no turno 2 (turnos.js não disparava porque `acaoChargePendente` não era confiável). Correção: `atualizarEAnimar` agora aplica o pendenteOcultoCharge **no topo** do Update (antes de qualquer branch); o bloco no branch não-loop foi removido. Validado ciclo completo:
  ```
  Bulbasaur foi RECARREGANDO!
  Bulbasaur passou o turno esperando...
  SUBSTITUTE usou RECOVER!
  Bulbasaur não está mais recarregando.
  BULBASAUR usou RAZOR WIND!
  SUBSTITUTE recebeu 81 de dano.
  ```
- **Mensagem "(N alvos!)" removida** (a pedido do dono): a tag textual de "N alvos!" sobre habilidades AoE foi removida do log; a mensagem passa a ser apenas "usou SKILL_NAME!".
- Cache-busts (novo): `entidades.js?v=20261115_chargeloop2`, `SkillLogic.js?v=20261115_chargeloop`.

### Adicionado (2026-11-15) — Bide completa (BasePowerDamageEvent via acumulador canônico)
Implementação completa do Bide (id 117) em duas fases (biding → release), canônica do PMDO:

- **`src/combat/SkillLogic.js`**: no topo de `calcularEExecutarAtaque`, caso especial para id 117: se o usuário **não está em biding**, aplica `atacante.acumulaBiding = {hp: 0, restante: 2}` e a mensagem "está se preparando!" (não ataca). Se já está, solta: cria ficha dinâmica (`basePower = acumulado × 2` + `ehBideDinamico: acumulado`) e guarda `atacante._bideDinamico = acumulado` para marcar que este strike é Bide (o modo "release manual" cai no fluxo normal depois de preparar o acumulador). `calcularDanoDeStrike` injeta `basePower = _bideDinamico × 2` na ficha quando `internalName === 'bide'` e `atacante._bideDinamico > 0` (o caminho manual pega a ficha do dump — BP=0 — portanto precisa desta injeção). `_finalizarAtaquePendente` zera `_bideDinamico` no fim do golpe.
- **`src/combat/combate.js`**: `calcularDanoFinal` ganhou o ramo `ehBideDinamico` — coerente com o PMDO, **não usa o divisor /50 da fórmula padrão**: dano = `max(1, floor(acumulado × 2 × STAB × efetividade × rand(90..100)/100))`. Imunidade → 0; mantém o multiplicador do externo (`window.ultimoMultiplicadorCombate`).
- Cache-busts: `SkillLogic.js?v=20261115_bide4`, `combate.js?v=20261115_bide`, `entidades.js?v=20261115_bide4`, `statusEngine.js?v=20261115_bide3`.
- **`src/entities/entidades.js`**: `receberDano` acumula o dano recebido em `this.acumulaBiding.hp` (AfterBeingHits → BideEvent). Cobertura: dano de ataque, status, habilidades multi-hit.
- **`src/entities/player.js`**: Classe Player (o líder) herda SEM o hook de entidades.js — ela sobrescreve `receberDano` (usa `window.heroiHP`, não `this.hp`). Adicionado o mesmo acúmulo do biding em `player.js` (`window.player.receberDano`): cada dano recebido acumula no `this.acumulaBiding.hp`. Cache-bust: `player.js?v=20261115_bide`.
- **`src/combat/statusEngine.js`**: `_bidingTick` aprimora `tickFimDaRodada` para decrementar `acumulaBiding.restante` a cada fim de rodada; ao zerar, automaticamente solta o Bide (UnleashEvent): aplica dano = acumulado × 2 no inimigo na direção do olhar (`alvoNaVisaoDoOlhar`), ou no primeiro inimigo vivo (fallback novo). `_soltarBiding` encapsula a liberação (подбор alvo/álgegra). `tickFimDaRodada` agora também decrementa o biding quando o alvo não tem major status (ramo `!def` — bug original não chegava no `_bidingTick`).
- **`src/input/controles.js`** e **`src/entities/pokemonai.js`**: imobilização durante biding (Setas não movem/IA no-MOVE).
- **Validação no nevaga**: (1) Bulbasaur entra em biding (acumulador `{hp:0, restante:2}`); (2) líder não anda (`D` não move); (3) `tickFimDaRodada` decrementa o contador — ao zerar, solta o Bide com 60 HP armazenado → Caterpie levou 30 de dano (log: "Bulbasaur liberou BIDE! Caterpie sofreu 30!"); (4) via DevTool, Bide manual com 40 acumulado solta o golpe → log mostra "BULBASAUR usou BIDE!".
- Cache-busts: `entidades.js?v=20261115_bide`, `SkillLogic.js?v=20261115_bide2`, `statusEngine.js?v=20261115_bide2`, `controles.js?v=20261115_bide`, `pokemonai.js?v=20261115_bide`.
- **Incidente pontual de corrupção** no `statusEngine.js` durante o processo de edição — recuperado na hora (blocos reposicionados, `node --check` OK, sem duplicata); registrado aqui para transparência.
- **Observação**: a frase que aparece sempre na tela ao acertar o Bide manualmente via DevTool quando o alvo não está à frente agora usa fallback "primeiro inimigo vivo" (fix 2026-11-15).

### Adicionado (2026-11-15) — Bind/Wrap/Clamp/Salt Cure: imobilização física
- **`src/input/controles.js`**: caminhar com WASD fica bloqueado enquanto `window.pika.contaVinculo` existir (Bind/Wrap/Clamp/Salt Cure); o líder só não anda. Atacar com inimigo à frente (tecla F / ALT+WASD) continua possível — mesma ordem de prioridade do movimento (primeiro inimigo, depois terra). Também mostra "está preso!" no log (com throttle de 1.5s para não spammar).
- **`src/entities/pokemonai.js`**: inimigo vinculado não executa seu MOVE (permanece no SQM, aguarda seu turno). Ataques livres (podem attackar normalmente se tiver alvo).
- **`data/skill_effects_data.js`** não foi tocado (as 4 skills já tinham `k:'bind'`). O `statusEngine.js` já tinha `contaVinculo` (4 rodadas) + tick de 1/8 maxHP por rodada no fim do turno. Cache-busts: `controles.js?v=20261115_imob`, `pokemonai.js?v=20261115_imob`.
- Validação no nevaga: 0 erros. Solicita teste do dono no jogo real.

### Corrigido (2026-11-15) — Leader travado até TODOS os deslizamentos do golpe terminarem (rushEmCurso)
- Antes, a trava do líder era solta assim que não havia inimigo com `estaAndando` **naquele instante**; como os deslizamentos do golpe acontecem com diferença de frames, entre o fim da animação do líder e o início do deslizamento do primeiro alvo havia um frame destravado — o líder conseguia andar e logo travava de novo.
- **`src/combat/skillEffects.js`**: `_mover` registra cada ator que iniciou deslizamento causado por skill em `window.rushEmCurso[]` (só o que veio de efeito, nunca movimento normal de IA).
- **`src/entities/entidades.js`**: `_finalizarAtaquePendente` e a branch de loop do `atualizarEAnimar` agora checam `rushEmCurso` (e filtram os já concluídos) em vez de `listaInimigos` ad hoc. Cache-busts: `entidades.js?v=20261115_rushcurso`, `skillEffects.js?v=20261115_rushcurso`.
- Validação no nevaga: 0 erros.

### Corrigido (2026-11-15) — Leader travado até os inimigos empurrados terminarem de deslizar
- **`src/entities/entidades.js`**: ao soltar o `travadoNoAtaque`, o jogo só o faz quando a animação do líder concluiu E nenhum inimigo em `window.listaInimigos` está com `estaAndando` (deslocamento de knockback via `iniciarInvestida`). Aplica-se tanto ao `_finalizarAtaquePendente` quanto à branch de loop do `atualizarEAnimar` (antes: o líder podia andar enquanto os alvos ainda deslizavam). Cache-bust: `entidades.js?v=20261115_travar`.
- Incidente pontual (2026-11-15): uma edição automática no `entidades.js` corrompeu o arquivo (cabeçalho duplicado, `node --check` quebrado). Recuperado na sequência via remoção da duplicata; verificado com `node --check` (OK) e ausência de classes duplicadas; nenhum dado de jogo perdido.

### Corrigido (2026-11-15) — Growl.png: spritesheet do Roar horizontalmente espelhado (Dir8)
- Medido com pareamento pixel-a-pixel (invertido por linha): a folha tem Direita<->Esquerda, SE<->SO, NE<->NO trocados em relação ao mapeamento Dir8 do motor (r0/r4 — Baixo/Cima — são simétricas). Diferença média de par espelhado ~0-4 vs 5-9 para linhas não-relacionadas.
- **`assets/particle/particles-manifest.js`**: entry `Growl` ganhou `"mirrorDirH": true` (novo campo — indica que a folha está horizontalmente espelhada diante de Dir8).
- **`src/effects/effectManager.js`**: `_recorteDir` com `dirs === 4` (Dir8): se `g.mirrorDirH`, usa `row = floor(frame/cols)*8 + (8 - dir) % 8` — escolhe a linha equivalente do par espelhado, sem espelhar pixels. Cache-bust: `effectManager.js?v=20261115_mirrorgrowl`, `particles-manifest.js?v=20261115_mirrorgrowl`.
- Validação no nevaga: 0 erros; manifest carrega `mirrorDirH: true`; usuário confirmou em jogo (2026-11-15) que o Roar/Whirlwind saem na direção correta em horizontal e diagonais.
- Os arquivos de diagnóstico (`teste-growl*.html`, `roar-*.png`, `growl-*.png`) foram removidos em 2026-11-15 mediante autorização do dono do jogo.

### Corrigido (2026-11-15) — ActionFX de AreaAction apontava para um único alvo; agora sai na frente do caster
... [truncated for diff preview]