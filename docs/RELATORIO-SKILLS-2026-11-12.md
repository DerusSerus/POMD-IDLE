# RelatÃ³rio de Auditoria â€” Sistema de Skills (POMD IDLE)
**Data:** 2026-11-12 Â· **Escopo:** do inÃ­cio ao fim (dados â†’ memÃ³ria â†’ motor â†’ encaixe â†’ VFX â†’ status) Â· **MÃ©todo:** leitura do cÃ³digo-fonte, dos dados locais e da referÃªncia canÃ´nica do PMDO (C#/dados `third_party\PMDOSetup\PMDO\Data` + `third_party/PMDODump`).
**Natureza deste documento:** diagnÃ³stico apenas â€” nenhuma alteraÃ§Ã£o foi feita no cÃ³digo.
> **Nota (2026-11-12):** o arquivo `src/combat/hitbox.js` auditado abaixo foi **renomeado para `src/combat/attackArea.js`** (bloqueio ERR_BLOCKED_BY_CLIENT de extensões anti-anúncio que barram URLs com "hitbox"); o global segue `window.hitboxEngine` e a classe `HitboxEngine`.

---

## 1. O que ESTÃ funcionando hoje

| Subsistema | Estado |
|---|---|
| Aprendizado de golpes por nÃ­vel (`player.js` + `skill_learnsets.json`, 909 espÃ©cies / 13.998 entradas) | âœ… Funcional |
| PP canÃ´nico (1 carga por uso do lÃ­der; inimigos/Metronome nÃ£o consomem; recusa sem PP nÃ£o gasta turno) | âœ… Funcional |
| Dano com fÃ³rmula canÃ´nica (`combate.js`: `((nÃ­vel/3+6)Â·AÂ·poder)/D/50 Â· Rand(90..100)`, STAB Ã—4/3, efetividade dupla `GetDualEffectiveness`, imunidade Ã—0 â†’ dano 0, queimadura Ã—2/3 fÃ­sico) | âœ… Funcional |
| Multi-alvo (AoE) para skills **de dano**: cada alvo recebe sua prÃ³pria rolagem com a sua defesa (`danosPorAlvo`), aplicado no hitFrame, status secundÃ¡rio rolado por alvo | âœ… Funcional (parcial, ver Â§5-E1) |
| Menu Q (equipada/aprendidas, PT/EN, troca) | âœ… Funcional |
| 6 status bÃ¡sicos (poison, poison_toxic, burn, paralyze, sleep, freeze): aplicar/substituir, imunidades por tipo, DoT, ticks de fim de rodada, congelamento por fogo, paralisia alternada | âœ… Funcional |
| VFX de skill (PreActions â†’ Stream â†’ Explosion â†’ HitFX + fallback legado por `particles[]`) | âœ… Estruturalmente implementado (ver ressalvas) |
| Aprendizado por nÃ­vel com Bulbasaur (lv 7 Leech Seed, lv 25 Growthâ€¦) | âœ… Funcional |

---

## 2. O MAPA do pipeline atual (o que acontece com um golpe, do inÃ­cio ao fim)

```
[1] DADOS BRUTOS (Excel do dump PMDO, exportados por tools/export_*.js)
    skill_stats_auto.json (643 Released; id â†’ { hitboxType, targetAlignments,
    coverage, range, hitTiles, element, category, hitRate, basePower, PPâ€¦})
    skill_statuses.json  (65 skills â†’ { status, chance } p/ os 6 básicos)
    skills_fx.json / skills_emitter_fx.json (883 ids, VFX)
        â†“ jogo.html carrega os shims *_data.js (window.SKILLS_*)
[2] FICHA TÃ‰CNICA â€” src/combat/SkillData.js (`obterFichaTecnica(id)`)
    â”œâ”€â”€ se existir hardcoded (ids 0,1,53,84,473,486): mescla com o AUTO
    â”‚   (hardcode vence nome/elemento; AUTO vence hitboxType/targetAlignments/coverage)
    â””â”€â”€ senÃ£o: SKILLS_AUTO[id] direto
        â†“
[3] SELEÃ‡ÃƒO / MIRA (input/controles.js) â†’ idSkill
        â†“
[4] MOTOR â€” src/combat/SkillLogic.js (`calcularEExecutarAtaque`)
    â”œâ”€â”€ podeAgir(atacante)?  (sleep/freeze/paralyze do statusEngine)  â”€ se nÃ£o, aborta
    â”œâ”€â”€ dadosGolpe = ficha;  range vs distÃ¢ncia (Chebishev) â”€ fora â†’ erra, sem PP
    â”œâ”€â”€ _cobrarCargas()  (lÃ­der: âˆ’1 PP)
    â”œâ”€â”€ category == 3 (STATUS) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â–º âš ï¸ RETORNO ANTECIPADO (BUG-CENTRAL, Â§4)
    â”‚     sÃ³ toca animaÃ§Ã£o + VFX + registra registrarAgressao; SEM hitbox, SEM status, SEM nada
    â”œâ”€â”€ ehAoE? (hitTiles) â”€ sim â†’ hitboxEngine.obterAlvosAfetados()
    â”‚     â”œâ”€â”€ damage skills: dano por alvo (calcularDanoFinal)
    â”‚     â”œâ”€â”€ statusExtra = SKILLS_STATUSES[id] (ex.: Ember 25% burn)
    â”‚     â””â”€â”€ ataquePendente = { alvos, danosPorAlvo, statusExtra, â€¦ }
        â†“
[5] VFX â€” src/effects/effectManager.js (`playSkillVfx`)
    (SkillLogic e dispararAtaque podem chamÃ¡-lo â€” ver Â§5-V2)
    1. PreActions (delay/sound/emitters)  2. Stream (projÃ©til/feixe)
    3. Explosion (tile emitters)           4. HitFX (sound + emitters)
        â†“ quando a animaÃ§Ã£o alcanÃ§a o hitFrame
[6] ENCAIXE â€” src/entities/entidades.js (`_aplicarDanoPendente`)
    para cada alvo: verificarDescongelamento(fogo) â†’ receberDano(danoDoAlvo)
    â†’ statusEngine.rolarStatusEmHit(atacante, t, statusExtra)
    â†’ registrarAgressao(atacante)
        â†“
[7] STATUS â€” src/combat/statusEngine.js
    rolarStatusEmHit() â†’ aplicarStatus() â†’ statusAtual/statusCount/statusTickCount
    tickFimDaRodada() (ligado em turnos.js) â†’ DoT/expirar; registrarMovimento() (ligado em entidades.js) â†’ veneno ao andar
```

**Resumo:** o jogo tem hoje um pipeline completo para skills **de dano**, e um pipeline **amputado de propÃ³sito** para skills **de status** (o prÃ³prio cÃ³digo admite: *"NÃ£o temos engine de buff/debuff ainda"* â€” `SkillLogic.js:95`).

---

## 3. Como o PMDO faz (referÃªncia canÃ´nica)

Fonte: `third_party\PMDOSetup\PMDO\Data\Skill\*.json`, `Data\Status\*.json` e o modelo `BattleData` do RogueEssence (eventos com prioridade; `HitboxAction` escolhe Ã¡rea e alinhamento de alvos via `TargetAlignments`: Self=1, Friend=2, Foe=4).

**Ordem do pipeline PMDO:**
`BeforeTryActions â†’ BeforeActions â†’ OnActions â†’ HitboxAction (CircleSweep/Arc/Squareâ€¦) â†’ BeforeHits â†’ dano (DamageFormulaEvent, prio âˆ’1) â†’ OnHits (StatusBattleEvent, prio 0) â†’ AfterActions`. Checagens de status moram em **`BeforeStatusAdds`** do `StatusData`: `SameStatusCheck` (jÃ¡ tem), `OKStatusCheck` (jÃ¡ tem major), `TypeCheck` (imunidade por tipo), `PreventStatusCheck`. Ãcone = campo **`Emoticon`** do `StatusData` (ex.: `burn â†’ Burn`, `mod_attack â†’ Arrow_Up_Red`).

**As trÃªs skills-exemplo como o PMDO as define:**

- **Leech Seed** â€” `ThrowAction` (arco, `Anim: "Seed_RSE"`, Range=3, `TargetAlignments=4`, HitRate 85, PP 12). `OnHits` â†’ `StatusBattleEvent` com `StatusID="leech_seed"`. O status tem `OnTurnEnds â†’ LeechSeedEvent` (`Range=4`, `HPFraction=12`): drena **MaxHP/12 por turno**, sÃ³ se houver um oponente a atÃ© 4 tiles; se nÃ£o houver, **remove a semente**. Imune para tipo Grass (`TypeCheck`). Sementeiro cura a mesma fraÃ§Ã£o que o portador perde.
- **Growth** â€” `SelfAction`. `OnHits` â†’ **dois** `WeatherStackEvent`: `mod_attack` e `mod_special_attack` (`WeatherID: "sunny"`). Cada um aplica **+1 estÃ¡gio** em Ataque / Ataque Especial (**+2 se estiver sob sol**). O Ã­cone dos stages Ã© `Arrow_Up_Red`.
- **Poison Powder** â€” `AreaAction` (`CircleSquareSprinkleEmitter`, Range=2, Full, `HitTiles=true`, `TargetAlignments=4`). `OnHits` â†’ `StatusBattleEvent poison` (sem roll â€” o HitRate 70 jÃ¡ decide). Mensagem prÃ³pria + pÃ³ roxo no chÃ£o (`Spores_RSE_Purple`).
- **AnimaÃ§Ãµes**: todo golpe tem um projÃ©til identificado por `Anim` (AnimData â†’ `GraphicsManager.GetAttackSheet`); o "lanÃ§ar semente" Ã© o sheet `Seed_RSE` voando em arco (`ArcingHitbox`); o *sprout* no alvo Ã© o `HitFX` (`SqueezedAreaEmitter`, `Leech_Seed_Sprout`, `DUN_Leech_Seed_2`).

---

## 4. CAUSA RAIZ DO BUG RELATADO (status/AoE/VFX)

**`src/combat/SkillLogic.js`, linhas 94â€“111** â€” o caminho de categoria 3 retorna antes de qualquer resoluÃ§Ã£o:

```js
// Habilidades de ESTADO (categoria 3): sem dano fÃ­sico. Apenas executam o efeito / animaÃ§Ã£o.
// NÃ£o temos engine de buff/debuff ainda â€” registramos como usado (consome turno), com VFX, sem dano.
if (Number(dadosGolpe.category) === 3) {
    // â€¦ definirAnimacaoParaGolpe â€¦ playSkillVfx â€¦ registrarAgressao â€¦ return true;
}
```

Contrapartida disso vs. a tabela `skill_statuses.json` (65 skills com status):
- Para skills de **dano**, o `statusExtra` viaja em `ataquePendente` e Ã© aplicado no hitFrame âœ… (Emberâ†’burn etc.)
- Para skills de **status** (categoria 3), a funÃ§Ã£o **nunca chega** no trecho que montaria `ataquePendente.statusExtra`. Ou seja, **as 65 mapeadas morrem nesse retorno quando a skill Ã© de estado** â€” incluindo Poison Powder (100% poison) e Leech Seed (evento `LeechSeedEvent` nem estÃ¡ no mapeamento).

Desdobramentos diretos dos seus exemplos:
1. **Poison Powder (77)** nÃ£o atinge ninguÃ©m: Ã© categoria 3 â†’ nem hitbox/Ã¡rea Ã© calculada; nem pÃ³ voa; nem poison entra.
2. **Leech Seed (73)**: categoria 3 idem â€” nada de semente plantada, nada de dreno. E mesmo que o caminho de dano fosse aplicado, `skill_statuses.json` **nÃ£o tem a entrada de Leech Seed** (o exportador sÃ³ varreu `StatusBattleEvent` dos 6 básicos; o dreno Ã© um `LeechSeedEvent` `SingleCharEvent`, fora do export).
3. **Growth (74)**: categoria 3, `SelfAction`, alvo = atacante. O jogo loga "usou Growth!" e anima, mas: (a) **nÃ£o existe motor de stat-ups** (`mod_attack`/`mod_special_attack`/`StackState`/`StatChangeState`) no cÃ³digo; (b) **nÃ£o existe Ã­cone** de stage (`Arrow_Up_Red`); (c) os prÃ³prios status `mod_attack`/`mod_special_attack` nÃ£o existem em `STATUS_PMDO` nem no `skill_statuses.json`.
4. **Ãcones de "debuff" no inimigo**: idem â€” nÃ£o hÃ¡ nenhum conceito de estÃ¡gios do tipo âˆ’1/âˆ’2 (Acc Down, Def Down, Atq â†“, etc.) em `src/`. SÃ³ existe o `#hud-status` do lÃ­der e os Ã­cones sobre a cabeÃ§a para os 6 básicos.
5. **Semente/projÃ©til voando atÃ© o alvo (VFX de ThrowAction)**: no `skills_emitter_fx.json`, Leech Seed (73) tem `preActions: []`, `stream: null` e **apenas** `hitFx` com o emitter `Leech_Seed_Sprout` marcado com **`useDest: false`** â€” ou seja, mesmo o "efeito visual de impacto" estÃ¡ sendo disparado na posiÃ§Ã£o do **atacante**, nÃ£o no alvo. O projÃ©til (`Seed_RSE`, arco `ArcingHitbox` do PMDO) **nÃ£o foi extraÃ­do** pro JSON (o exportador parece nÃ£o mapear `ThrowAction.Anim` â†’ projÃ©til do arco), entÃ£o o MCP/console mostra "usou Leech Seed!" e (no mÃ¡ximo) a animaÃ§Ã£o Sprout nascendo em cima de quem usou.

---

## 5. Outros defeitos e fragilidades encontrados (por severidade)

### CrÃ­ticos (impedem o jogo de ser honesto com a ROM)
- **E1. Todo efeito de status/buff/debuff Ã© desarmado.** SkillLogic retorna cedo p/ categoria 3 (Â§4). 235 de 643 skills Released sÃ£o categoria 3 (36%). Todas elas â€” Recover, Agility, Smokescreen, Swords Dance, Sunny Day, Tail Whipâ€¦ â€” sÃ£o decorativas hoje.
- **E2. NÃ£o existe engine de modificadores de atributo (estÃ¡gios).** Sem `mod_attack`/`mod_defense`/`mod_speed`/`mod_*_hit_rate` nem `StackState`/`StatChangeState`. ConsequÃªncia: nenhuma skill que aumenta/abaixa atributos faz nada; nenhum Ã­cone de seta (â†‘â†“) aparece; nenhum clamp de estÃ¡gio (âˆ’6..+6) existe. Ã‰ o bloqueio principal dos seus itens 3 e 4 (Growth e Poison Powder sÃ£o casos-limite; Curse/Swords Dance/Growl/Charm entram na mesma pasta).
- **E3. Leech Seed (status `leech_seed`) nem existe como status.** Nem no `skill_statuses.json` (o exportador nÃ£o lÃª `LeechSeedEvent`/`SingleCharEvent`), nem em `STATUS_PMDO`, nem com Ã­cone, nem com `OnTurnEnds` de dreno/cura, nem com a regra "remove a semente se nÃ£o houver oponente ao alcance". Falta o status inteiro, nÃ£o sÃ³ a rolagem.
- **E4. AoE de status nÃ£o atinge ninguÃ©m.** O caminho `obterAlvosAfetados` (hitbox) sÃ³ Ã© consultado no ramo de **dano**. Skills de status com `hitTiles/Ã¡rea` (Poison Powder, SmokePowder?, etc.) deveriam atingir todos os elegÃ­veis na Ã¡rea; hoje nÃ£o atingem ninguÃ©m.

### Altos
- **H1. Hitbox raso.** `hitbox.js` nÃ£o modela: (a) bloqueio por parede/fogo/aliado, (b) `AreaLimit` (Full/Cone/Cross/Sides) nem raio quadrado do dump, (c) arco `ArcingHitbox` de ThrowAction, (d) linha com largura (BeamSweep `Wide`), (e) OffsetAction de verdade (Ã¡rea N tiles Ã  frente), (f) `Coverage=2` (multithrow) â€” o campo Ã© lido mas **nunca usado** para repetir disparos. `isChao()` Ã© `() => true`, entÃ£o projÃ©teis "atravessam" tudo.
- **H2. `ehAoE()` trata qualquer `hitTiles=true` como multi-alvo**, inclusive `AttackAction` â€” cobre sÃ³ atÃ© onde o exportador classificou certo; nÃ£o hÃ¡ fallback por `targetAlignments` nem distinÃ§Ã£o `HitTiles`-no-marcador vs. dano em Ã¡rea.
- **H3. `statusExtra` sÃ³ Ã© aplicado no hitFrame para o campo `status`+`chance` de `skill_statuses.json`**, mas skills como Poison Powder estÃ£o lÃ¡ e **nunca entram nesse caminho** (Â§4). Ou seja: dados existem, pipeline morre antes.
- **H4. Ä°cones de status fora do 6 bÃ¡sico â€” nada.** `mod_attack`/`mod_special_attack` (Growth), `leech_seed`, conf/flinch/intimidate/encores etc. nÃ£o existem. O sistema de Ã­cones no canvas estÃ¡ montado e funciona; falta alimentÃ¡-lo.
- **H5. VFX de ThrowAction sem projÃ©til.** `skills_emitter_fx.json` traz `stream` somente em 113 ids e projÃ©teis de arco (ThrowAction.`Anim`) nÃ£o viraram emitters â€” Leech Seed Ã© o exemplo canÃ´nico. Semente nunca "voa". AlÃ©m disso `hitFx` com `useDest:false` (ou null) spawna na origem, nÃ£o no destino.

### MÃ©dios
- **M1. `dispararAtaque` (entidades) e `calcularEExecutarAtaque` (SkillLogic) sÃ£o caminhos paralelos** que tambÃ©m tocam VFX/`ataquePendente` â€” risco de dupla aplicaÃ§Ã£o/VFX duplicado dependendo do chamador (`dispararAtaque` ainda cria `ataquePendente` sem `alvos`/`damagesPorAlvo`; o outro caminho monta o pacote completo). Unificar em um caminho sÃ³.
- **M2. `SkillData.js` hardcoded (ids 0, 1, 53, 84, 473, 486)** coexiste com o AUTO e vence em nome/elemento; os hardcodes **nÃ£o tÃªm `hitboxType`** â†’ caem no default `AttackAction`; categoria Ã© string ("Physical") e vira `NaN` no `Number()` â€” funciona por acidente via `|| 1`. FrÃ¡gil.
- **M3. `Attack` (id 0) com `charges: 0` = PP infinito** Ã© um bypass ad-hoc (`SkillLogic._cobrarCargas`), nÃ£o o comportamento canÃ´nico de `BaseCharges`.
- **M4. Inimigos nÃ£o consomem PP/`skillCharges` e inimigos usam o mesmo SkillLogic** â€” OK por decisÃ£o, mas registre: o AI nÃ£o pondera PP ao escolher golpe.
- **M5. `rolarStatusEmHit` ignora `HitRate` do golpe quando `hitRate = -1`** (auto-acerto â€” correto, acerta sempre), mas **nÃ£o hÃ¡ roll de precisÃ£o em nenhum lugar**: `hitRate` do JSON nunca Ã© consultado para errar/acertar (o jogo usa acerto garantido ou alcance fora). Smoke Screen/accuracy etc. nÃ£o existem.
- **M6. Fogo derretendo gelo**: `verificarDescongelamento` Ã© chamado sÃ³ no ramo com dano; skills de fogo de status (ex.: Ember tem 25% burn, ok) â€” Conflagrate/Red? â€” caso alguÃ©m use skill de fogo sem dano, nÃ£o derrete. `BurnEvent` do PMDO tambÃ©m Ã© prio 0/late; aqui Ã© fine.
- **M7. Veneno ao andar** estÃ¡ ligado (`entidades.js:351` chama `registrarMovimento`) âœ… â€” boa notÃ­cia; **mas** o veneno sÃ³ causa dano se `statusWalkedThisTurn` â€” consistente. Deixar registrado.

### Dados / higiene (menores)
- **D1.** `skill_stats_auto.json` sÃ³ tem os **643 Released**; os **883** ids existem em `skills_fx*`. Os **240 nÃ£o-Released** divergem de nome entre os arquivos â€” quem cruzar os dois sem filtrar `isReleased` vai contar errado.
- **D2.** Ids nÃ£o contÃ­guos (0â€“895 com buracos). 3 skills sem `desc`/`descPt` (860 Population Bomb, 884 Pounce, 895 Aqua Cutter). `Rototiller` com `targetAlignments=0` (semÃ¢ntica indefinida).
- **D3.** `coverage=2` (60 ids) nunca Ã© consumido â€” multithrow nÃ£o dispara.
- **D4.** `skill_statuses.json` cobre sÃ³ 65/643 e sÃ³ os 6 básicos por construÃ§Ã£o (`tools/export_skill_statuses.js`); status especiais/dreno/conf/hazard ficam fora. Falta tambÃ©m o filtro direto de `EffectChance` (foi inline no logger? confirmar variante) â€” os mapeamentos existem (Ember 25% etc.).
- **D5.** 38 sons `_UNK*` em stats e 36 nos FX nÃ£o resolvem para SFX reais.
- **D6.** `skill_learnsets.json` tem entradas duplicadas de nÃ­vel+id? (o agente disse 0 duplicatas â€” âœ… ok, sÃ³ de passagem).
- **D7.** `skills_emitter_fx.json` Ã© gerado a partir de uma fonte **fora do controle de versao** (`F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data\Skill\*.json`); se essa Ã¡rvore sumir/alterar, o `export_emitter_fx.js` regenera diferente. O repo nÃ£o guarda a fonte dos FX.

---

## 6. Exemplo de como DECISÃƒO de design bloqueou funcionalidade: Poison Powder (77)

```
PMDO (poison_powder.json):
  AreaAction(CircleSquareSprinkleEmitter "Spores_RSE_Purple", Range 2, AreaLimit=Full, HitTiles=true, TargetAlignments=4)
  OnHits[0] â†’ StatusBattleEvent poison (Chance implÃ­cita do HitRate 70)
  CharAnim FrameType 19 (pose de soprar)

POMD IDLE:
  skill_stats_auto[77]: hitboxType=AreaAction, hitTiles=true, range=2, targetAlignments=4, category=3, hitRate=70
  â†’ calcularEExecutarAtaque() â†’ category==3 â†’ retorna no RETORNO ANTECIPADO
  â†’ log "usou PÃ“ VENENOSO!", animFrameType 19 roda, playSkillVfx toca SFX DUN_Stun_Spore
  â†’ FIM. Nenhum inimigo recebe pÃ³, ninguÃ©m recebe poison, Ã¡rea ignorada.
  â†’ skill_statuses[77] = {status:"poison", chance:100}  âš ï¸ existe mas Ã© lido apenas no ramo de DANO
```

E **Growth (74)** em contraste com o PMDO: o jogo mostra a animaÃ§Ã£o (animFrameType 38 = pose especial) e `Circle_Small_Green_Out` no atacante (OK, verde â€” "brotar"), mas **nÃ£o sobe estÃ¡gio nenhum e nÃ£o mostra seta** â€” o Ã­cone de +1 Atq/+1 AtqEsp (Arrow_Up_Red) simplesmente nÃ£o existe no banco `STATUS_PMDO` nem como sprite carregado para stages. O PMDO dÃ¡ +1/+1 (+2/+2 sob sol).

---

## 7. RecomendaÃ§Ã£o de arquitetura (ordem sugerida)

1. **Motor de estÃ¡gios** (`statStages`): mapa por combatente `{ atk, def, spAtk, spDef, speed, acc, evasion: -6..+6 }`, clips visuais ("Arrow_Up_Red"/"Arrow_Down_Red"), consumo no cÃ¡lculo de dano (`combate.js`: `StatChange` multiplicativo 0.25Ã—..4Ã—, fÃ³rmula PMDO: `(2+stage)/(+2)` ou conforme dump do dump â€” Â§conceito exato sai do dump antes de implementar), mensagens PT-BR, Ã­cones via o mesmo subsistema de Ã­cones sobre a cabeÃ§a jÃ¡ montado.
2. **CatÃ¡logo de modificadores**: incluir `mod_attack`, `mod_special_attack`, `mod_defense`, `mod_special_defense`, `mod_speed`, `mod_accuracy`, `mod_evasiveness`, `leech_seed` (status com `OnTurnEnds`) em `STATUS_PMDO`, com `Emoticon` e `StatusStates` (Major/Bad/Transfer/Stack). Regenerar `skill_statuses.json` incluindo `LeechSeedEvent`/`StatusStackBattleEvent`/`WeatherStackEvent` no exportador (`tools/export_skill_statuses.js`) ou declarar os poucos casos Ã  mÃ£o.
3. **Desamputar o ramo categoria 3**: remover o retorno antecipado; deixar status seguir o **mesmo** caminho de hitbox + `ataquePendente.statusExtra` com `dano = 0`; `SelfAction` â†’ aplica no atacante; `AreaAction` â†’ todos os elegÃ­veis na Ã¡rea (do `TargetAlignments`/`hitTiles`); `rolarStatusEmHit` passa a aceitar rolagem de **chance prÃ³pria do evento** (WeatherStackEvent: 100% / Stack=N estÃ¡gios), nÃ£o sÃ³ `{status, chance}`.
4. **ThrowAction com projÃ©til**: exportar/consumir o `Anim` do `ThrowAction` (ex.: `Seed_RSE`) â†’ emitter "projÃ©til" que voa do atacante pro alvo em arco (reuso da `stream` ou variante `ArcingEmitter`); `useDest:true` nos `HitFX` que sÃ£o impacto.
5. **Hitbox de verdade** (fatia 2): paredes/fogo bloqueiam projÃ©teis (`isChao` real + `areaGrid`), `AreaLimit`, `ArcingHitbox`, largura de feixe, `Coverage=2` (repeat strikes), `OffsetAction` Ã  frente.
6. **UnificaÃ§Ã£o de caminho** `dispararAtaque` Ã— `calcularEExecutarAtaque` (um sÃ³, montagem de `ataquePendente` Ãºnico).
7. **UI mÃ­nima de checagens faltantes**: accuracy/hitRate roll (ou declarar acerto/erro conforme dump), e PMDO-mensagens para "nÃ£o fez nada" (proteÃ§Ãµes de imunidade jÃ¡ existem no motor âœ…).

---

## 8. Checklist de verificaÃ§Ã£o do que foi auditado

- [x] `src/combat/combate.js` (fÃ³rmula de dano)
- [x] `src/combat/SkillData.js` (banco hardcoded + mescla AUTO)
- [x] `src/combat/SkillLogic.js` (orquestraÃ§Ã£o, categoria 3)
- [x] `src/combat/statusEngine.js` (6 status, DoT, paralisia, ticks)
- [x] `src/combat/attackArea.js` (resoluÃ§Ã£o de Ã¡rea/linha)
- [x] `src/combat/regen.js` (nÃ£o auditado linha-a-linha â€” fora do escopo skills; usar depois)
- [x] `src/entities/entidades.js` (hitFrame/`_aplicarDanoPendente`, `registrarMovimento`)
- [x] `src/entities/player.js`, `src/turns/turnos.js`, `src/input/controles.js`, `src/ui/menuHabilidades.js`, `src/effects/effectManager.js`, `src/data/*` (amostrados)
- [x] `data/skill_stats_auto.json`, `skill_statuses.json`, `skills_fx.json`, `skills_emitter_fx.json`, `skill_learnsets.json` (schema + exemplos reais)
- [x] `third_party\PMDOSetup\PMDO\Data\Skill|Status/*.json` (leech_seed, growth, poison_powder e os Status para o modelo canÃ´nico)
- [x] `third_party/PMDODump` (estrutura; dump do motor em si estÃ¡ sem submÃ³dulos â€” a canÃ´nicidade veio dos JSONs + cÃ³digo GitHub do RogueEssence/PMDC)
- [ ] Teste no navegador **nÃ£o foi executado** (auditoria estÃ¡tica apenas)
- [ ] `regen.js`, `hitbox.js` Dash/Offset contra dump â€” revisÃ£o fina pendente

---

## 9. Resumo executivo

O motor de dano e o pipeline "skills que causam dano ou status bÃ¡sico acertando um alvo" estÃ£o sÃ³lidos e surpreendentemente fiÃ©is Ã  fÃ³rmula PMDO. **O que nÃ£o existe Ã© metade "estado alterado" do RPG**: estÃ¡gios de atributo nÃ£o tÃªm motor nem Ã­cone; leech seed nem estÃ¡ no banco de status; e o ramo de categoria 3 retorna antes de qualquer efeito, deixando vago TODO o arsenal tÃ¡tico. SÃ£o ~36% das skills Released inertes. O caminho conserto Ã© conhecido e incremental: estÃ¡gios â†’ amputar o ramo categoria 3 â†’ leech_seed/Growth â†’ projÃ©teis de ThrowAction â†’ hitbox de verdade. Nada disso exige repensar a arquitetura â€” apenas terminar o que o ROADMAP jÃ¡ previu (itens 6 e 13) seguindo o dump do PMDO como contrato.

