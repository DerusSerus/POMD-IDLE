# SDD ledger — plan: docs/superpowers/plans/2026-11-27-held-backend-mvp.md

Pre-flight: no shared interfaces (Tasks 1-6 consomem apenas HeldSystem e catalogo gerados no plano).
Ruling: execucao em worktree derivado de origin/main — a main local tem working tree sujo do usuario e esta ahead 2/behind 18; custo: branch HELD nao inclui os 2 commits locais de SFX/disable (ja publicados em outras branches).
Task 1: complete (commits origin/main..42892776, tests: node tools/test_held_headless.cjs → 12/12)
Task 2: complete (commits 42892776..5f7126b2, tests: node tools/test_held_headless.cjs → 20/20)
Task 3: complete (commits 5f7126b2..728a03c6, tests: node tools/test_held_headless.cjs → 33/33)
Task 4: complete (commits 728a03c6..544ff037, tests: node tools/test_held_headless.cjs → 42/42)
Task 5: complete (commits 544ff037..f448a199, tests: node tools/test_held_headless.cjs → held: 70/70 asserções OK)
Task 6: complete (commits f448a199..d58ec238, tests: node tools/test_held_headless.cjs → held: 86/86 asserções OK; node --check 9 arquivos OK; itens/skills/save/traps OK; git diff --check limpo)
Task 6: Ruling: equipHeld passou a exigir id do catalogo (item_desconhecido), enquanto setHeld/applySaveDTO continuam aceitando ids legados — o review focus pede falha clara sem corromper save antigo; custo: um id customizado nao pode ser equipado ate entrar no catalogo.
Task 6: Ruling: assault vest fica mvpImpl parcial (flag tauntAtivo, sem restricao de status moves) — o seletor de moves atual nao tem categoria-3 lock; custo: o item reduz dano especial mas nao bloqueia moves de status ate o motor suportar.
Task 6: Ruling: onTurnEnd nao tem integracao de turno — nenhum held_*.json local usa OnTurnEnds; custo: futuros helds com esse hook exigirao ligacao em statusEngine.tickFimDaRodada.
Review final: complete (commit pendente). Correcoes com RED/GREEN: applySaveDTO sem AutoCurse, removeHeld/swapHeld limpam e reaplicam efeitos, ELEMENTOS com nomes do motor, 35 boosters de elemento marcados mvpSupport, BegItemEvent sticky, fase dos aninhados, refs no preview, tipo simples em aplicados, fallback de save sem HeldSystem, integracao de MoveLock/AddSpeed no motor, cache-busting unificado e documentacao atualizada.
Review final: 106/106 asserções em test_held_headless.cjs; itens/skills/save/traps verdes; node --check em 12 arquivos OK; git diff --check limpo.
Pushback registrado: player.js nao precisava de fallback extra — Personagem.aplicarSaveDTO em entidades.js ja normalizava; mesmo assim o fallback foi endurecido para normalizar string legada quando HeldSystem nao esta carregado.
