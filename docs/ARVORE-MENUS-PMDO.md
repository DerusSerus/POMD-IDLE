# Árvore Completa de Menus do PMDO (RogueEssence / PMDC)

Este documento mapeia a hierarquia completa dos menus canônicos do **Pokémon Mystery Dungeon: Origins (PMDO)**, extraída diretamente do código-fonte de referência em `third_party/PMDC/RogueEssence/RogueEssence/Menu/` e das tabelas de localização `third_party/PMDOSetup/PMDO/Strings/strings.resx` e `strings.pt.resx`.

Observação sobre terminologia: no PMDO (motor RogueEssence), não existe o sistema clássico de "IQ Skills / QI Effect" de *Explorers of Sky*. No lugar dele, o **Sumário** de cada Pokémon apresenta 4 seções navegáveis lateralmente (Esquerda/Direita): **Características** (com Golpes e Habilidade/Intrínseca), **Estatísticas**, **Informação** (espécie, origem e evoluções) e **Golpes por Nível**.

---

## 1. Visão Geral da Árvore (In-Game — Tecla `Esc` / Menu Principal)

Ao pressionar `Esc` (ou o botão de Menu) durante a exploração em **Dungeon** ou na **Vila (Ground)**, abre-se o `MainMenu` acompanhado de dois painéis de resumo:
- **Título do Local** (`TitleMenu`): nome do mapa/andar atual.
- **Resumo da Equipe** (`SummaryMenu`): Dinheiro, Clima do mapa (em Dungeon), Timer da dungeon, e lista de membros com Nome, Nível, PV e Barriga.

```text
MainMenu (Esc / Menu)
├── Golpes / Moves (SkillMenu) [paginado por membro da equipe + SkillSummary]
│   └── [Selecionar Golpe] -> SkillChosenMenu
│       ├── Usar (Use) [apenas em Dungeon, no turno do personagem]
│       ├── Alterar (Switch) [ativa/desativa golpe para a IA]
│       ├── Mover para cima (Shift Up)
│       ├── Mover para baixo (Shift Down)
│       └── Sair (Exit)
│
├── Itens / Items (ItemMenu) [itens equipados + Treasure Bag + ItemSummary]
│   └── [Selecionar Item] -> ItemChosenMenu
│       ├── Usar / Comer / Ingerir / Ensinar / Aprender [varia por tipo do item e cena]
│       │   ├── [Alvo único/aliado] -> ItemTargetMenu (For? / Quem?)
│       │   └── [TM / Ensino] -> TeachWhomMenu -> TeachMenu
│       ├── Dar (Give) [líder] -> ItemTargetMenu | Segurar (Hold) [não-líder]
│       ├── Retirar (Take) [líder] | Guardar (Put Back) [não-líder] [se equipado]
│       ├── Trocar (Swap) [se equipado] -> ItemMenu (modo Swap With?)
│       ├── Colocar / Substituir no chão (Place / Replace) [apenas Dungeon]
│       ├── Lançar (Throw) [apenas Dungeon]
│       ├── Detalhes (Info) -> TeachInfoMenu [se item de ensino]
│       ├── Lixo (Trash) [apenas Vila/Ground]
│       └── Sair (Exit)
│
├── Táticas / Tactics (TacticsMenu) [habilitado se equipe > 1 e fora de Replay]
│   ├── Todos (Everyone) [altera a tática de toda a equipe]
│   └── [Membro 1..N] [tática individual de IA por Pokémon]
│
├── Equipe / Team (TeamMenu) [+ TeamMiniSummary inferior]
│   └── [Selecionar Pokémon] -> TeamChosenMenu
│       ├── Sumário (Summary) [Esquerda/Direita muda aba; Cima/Baixo muda Pokémon]
│       │   ├── Página 1: Características (Features - MemberFeaturesMenu)
│       │   │   └── Retrato, Nome/Forma, Tipo(s), Nível, PV, Barriga, Golpes (PP), Habilidade (Intrinsic)
│       │   ├── Página 2: Estatísticas (Stats - MemberStatsMenu)
│       │   │   └── Nível, Exp, Barras e valores (PV, Velocidade, Ataque, Defesa, Atq. Esp., Def. Esp. + Bônus), Item
│       │   ├── Página 3: Informação (Info - MemberInfoMenu)
│       │   │   └── Espécie, Cor/Skin, Gênero, Categoria, Encontrado em / Trocado de, Evoluções/Promoções
│       │   └── Página 4+: Golpes por Nível (Level-Up Moves - MemberLearnsetMenu) [+ SkillSummary]
│       │       └── Lista paginada de golpes aprendidos por Nível ou Evolução
│       ├── Estado (Statuses - StatusMenu) [habilitado em Dungeon se houver status/clima]
│       │   └── Condições do Mapa/Clima + Status ativos no Pokémon e descrições
│       ├── Mover para cima (Shift Up)
│       ├── Mover para baixo (Shift Down)
│       ├── Modo de Equipe (Team Mode) [se líder, apenas Dungeon]
│       ├── Tornar Líder (Make Leader) [se não-líder e troca permitida]
│       ├── Enviar para Casa (Send Home) [se não-líder, apenas Dungeon]
│       └── Sair (Exit)
│
├── Chão / Ground [apenas Dungeon, quando há item ou tile interativo sob os pés]
│   ├── [Se houver Item/Dinheiro] -> ItemUnderfootMenu [+ ItemSummary]
│   │   ├── Coletar (Pick Up)
│   │   ├── Substituir (Replace) -> ItemMenu (modo troca)
│   │   ├── Comer / Ingerir / Usar / Aprender
│   │   ├── Segurar (Hold)
│   │   ├── Lançar (Throw)
│   │   └── Detalhes (Info) -> TeachInfoMenu [se item de ensino]
│   └── [Se houver Escada/Armadilha/Portal/Interruptor] -> TileUnderfootMenu [+ TileSummary]
│       ├── Inspecionar (Check) / Proceder (Proceed) / Ativar (Trigger)
│       └── Sair (Exit)
│
├── Outros / Others (OthersMenu)
│   ├── Histórico de Mensagens (Message Log - MsgLogMenu)
│   ├── Configurações (Settings - SettingsTitleMenu -> SettingsPageMenu)
│   │   ├── Música (Music: 0..10)
│   │   ├── Sons (Sounds: 0..10)
│   │   ├── Velocidade de Batalha (Battle Speed)
│   │   ├── Velocidade de Texto (Text Speed: 0.5..3.0)
│   │   ├── Golpes Padrão (Switch New Moves)
│   │   ├── Minimapa (Minimap: 10%..100%)
│   │   ├── Cor do Minimapa (Minimap Color)
│   │   ├── Bordas (Borders: 0..4)
│   │   ├── Tamanho da Janela (Window Size: Tela Cheia / 1x..8x)
│   │   └── [Abas extras de Mods, se houver]
│   ├── Teclado (Keyboard - KeyControlsMenu -> GetKeyMenu)
│   │   └── Mapeamento de teclas, Entrada em Segundo Plano, Restaurar Padrões, Confirmar
│   └── Gamepad (GamePad - GamepadControlsMenu -> GetButtonMenu)
│       └── Mapeamento de botões, Restaurar Padrões, Confirmar
│
├── Salvar / Descansar / Replay / Editor [varia conforme o modo e cena]
│   ├── [Vila/Ground, modo normal] Salvar (Save)
│   │   ├── Salvar e Continuar
│   │   ├── Salvar e Sair para o Título
│   │   └── Cancelar
│   ├── [Dungeon ou Roguelocke] Descansar (Rest - RestMenu)
│   │   ├── Suspender / Quicksave (Suspend)
│   │   └── Desistir (Give Up)
│   ├── [Em Replay] Replay (ReplayMenu)
│   │   ├── Informações do Replay (ReplayInfoMenu)
│   │   ├── Criar Quicksave (apenas DevMode)
│   │   └── Encerrar Replay
│   └── [Em DevZone] Retornar ao Editor (Back to Editor)
│
└── Sair (Exit) [fecha o menu principal]
```

---

## 2. Árvore do Menu Inicial (Tela de Título — `TopMenu`)

Exibido ao iniciar o jogo (`TopMenu`):

```text
TopMenu (Tela de Título)
├── Continuar (Continue) [se houver save]
│   └── [Se aguardando resgate sem equipe de resgate] Aguardando Resgate (RescueMenu)
├── Novo Jogo (New Game) [se não houver save]
│
├── Roguelocke (RogueMenu) [se DevMode ou já houver save]
│   ├── Novo Jogo (RogueDestMenu) -> CharaChoiceMenu -> CharaDetailMenu / SeedInputMenu
│   ├── Carregar Jogo (QuicksaveMenu) -> QuicksaveChosenMenu
│   └── Detalhes (RogueInfoMenu)
│
├── Recordes (Records - RecordsMenu)
│   ├── Replays (ReplaysMenu) -> ReplayChosenMenu
│   ├── Pontuações (ScoreMenu) -> FinalResultsMenu / TeamResultsMenu / InvResultsMenu / TrailResultsMenu / VersionResultsMenu
│   ├── Pokédex (DexMenu)
│   ├── Deletar Dados Salvos (Delete Save Data)
│   └── Apagar Dados de Replay (Delete Replay Data)
│
├── Opções (Options - OptionsMenu)
│   ├── Configurações (SettingsTitleMenu -> SettingsPageMenu) [inclui Idioma (Language) fora do jogo]
│   ├── Teclado (KeyControlsMenu -> GetKeyMenu)
│   └── Gamepad (GamepadControlsMenu -> GetButtonMenu)
│
├── Quests (QuestsMenu) / Sair da Quest [se houver mods do tipo Quest]
├── Mods (ModsMenu -> ModLogMenu) [se houver mods instalados]
└── Sair do Jogo (Quit Game)
```

---

## 3. Menus de Serviços e Instalações da Vila / Base

Além do menu de `Esc`, NPCs e pontos interativos na Vila/Base (Ground) abrem menus dedicados:

```text
Serviços da Base / Vila
├── Formação / Caixa de Pokémon (AssemblyMenu)
│   └── [Selecionar Pokémon] -> AssemblyChosenMenu
│       ├── Juntar-se à equipe (Join Team) [se na reserva]
│       ├── Tornar Líder (Make Leader) [se na equipe ativa]
│       ├── Pôr em espera (Standby) [se na equipe ativa]
│       ├── Sumário (Summary) -> MemberFeaturesMenu / Stats / Info / Learnset
│       ├── Renomear (Rename) -> NicknameMenu
│       ├── Favoritar / Desfavoritar (Favorite / Unfavorite)
│       ├── Liberar (Release) [se na reserva, não fundador e não favorito]
│       └── Sair (Exit)
│
├── Armazém e Banco
│   ├── Guardar Itens (DepositMenu -> DepositChosenMenu)
│   ├── Retirar Itens (WithdrawMenu -> WithdrawChosenMenu)
│   ├── Dinheiro / Banco (BankMenu)
│   └── Avaliar Caixas (AppraiseMenu)
│
├── Lojas e Trocas
│   ├── Comprar (ShopMenu -> BuyChosenMenu)
│   ├── Vender (SellMenu -> SellChosenMenu)
│   └── Loja de Trocas (SwapShopMenu -> SwapGiveMenu)
│
├── Golpes, Habilidades e Evolução
│   ├── Tutor / Equipe (TutorTeamMenu / FacilityTeamChosenMenu)
│   ├── Relembrar Golpes (SkillRecallMenu) / Esquecer Golpes (SkillForgetMenu) / Substituir (SkillReplaceMenu)
│   ├── Habilidades / Intrínsecas (IntrinsicRecallMenu / IntrinsicForgetMenu)
│   └── Evolução / Promoção (PromoteMenu)
│
├── Exploração de Dungeons
│   └── Locais (DungeonsMenu + DungeonSummary -> DungeonEnterDialog)
│
└── Rede e Resgate
    ├── Rede (ServersMenu -> ServerChosenMenu, ContactsMenu -> ContactChosenMenu, PeersMenu, HostInputMenu, ContactInputMenu)
    └── Resgate (GetHelpMenu, SendHelpMenu, MailMenu -> MailChosenMenu, RescueCardMenu)
```

---

## 4. Menus Automáticos / Contextuais

Menus abertos automaticamente por eventos do jogo (sem passar pelo `Esc`):

- **Subida de Nível**: `LevelUpMenu` (exibe ganho de atributos ao passar de nível).
- **Fim de Dungeon (Resultados)**: `FinalResultsMenu`, `TeamResultsMenu`, `InvResultsMenu`, `TrailResultsMenu`, `VersionResultsMenu`.
- **Diálogos e Avisos**: `DialogueBox`, `QuestionDialog`, `InfoMenu`, `HotkeyMenu`, `TeamModeNotice`, `ChooseAmountMenu`, `ItemAmountMenu`, `TeamNameMenu`, `NicknameMenu`.
