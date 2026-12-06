// =========================================================================
// MOTOR DE STATUS CAN�NICO DO PMDO (fatia 1: os 6 b�sicos do item 6)
// Equivalente em JS aos events do PMDC/RogueEssence:
// StatusBattleEvent (aplica��o), CountDownRemoveEvent (expira��o),
// PoisonEvent/PoisonSingleEvent/PoisonEndEvent (DoT de veneno),
// BurnEvent (queimadura por ataque), AlternateParalysisEvent (paralisia alternada),
// SleepEvent/FreezeEvent (impedir a��o), ThawEvent (degela ao fogo),
// OKStatusCheck/SameStatusCheck/TypeCheck/PreventStatusCheck (checagens de imunidade),
// RestoreHPMultEvent/HealMultEvent (cura reduzida por veneno).
// =========================================================================
// Simplifica��es assumidas (vs. PMDO):
// - Apenas ONE MajorStatus por vez (novas substituem as antigas, igual ao
// `ReplaceMajorStatusEvent` prioridade -5 do PMDO).
// - Contadores decrescem no fim da rodada (o PMDO usa OnTurnStarts para alguns
// e OnTurnEnds para outros; aqui a rodada inteira serve de barreira, mais simples e consistente).
// - N�o implementado ainda: flinch/immobilized etc. (item 13 do ROADMAP),
// imunidade por habilidade Corrosion/PoisonHeal/MagicGuard (item de Intrinsics).
// =========================================================================

var STATUS_PMDO = {
 poison: {
 id: "poison", nomePt: "Envenenado", nomeEn: "Poisoned",
 icone: "", cor: "#a080ff",
 major: true, counter: 6, tipoImune: ["poison", "steel"],
 // dano por a��o = MaxHP * 2 / 16 (CountState inicial = 2 no PMDO)
 intensidade: 2, escalaToxica: false,
 descPt: "Sofre dano a cada a��o; recupera��o de HP pela METADE."
 },
 poison_toxic: {
 id: "poison_toxic", nomePt: "Gravemente Envenenado", nomeEn: "Badly Poisoned",
 icone: "", cor: "#c060ff",
 major: true, counter: 6, tipoImune: ["poison", "steel"],
 intensidade: 2, escalaToxica: true,
 descPt: "Sofre dano a cada a��o � o estrago PIORA a cada golpe! (Bruxarias dobra o DoT adiante)"
 },
 sleepless: {
 id: "sleepless", nomePt: "Insone", nomeEn: "Sleepless",
 icone: "", cor: "#80bfff",
 major: false, counter: 50, tipoImune: [],
 descPt: "Nao pode adormecer nem somnolentar; expira apos 50 turnos de mapa. Ao aplicar, remove sleep e yawning."
 },
 stockpile: {
 id: "stockpile", nomePt: "Stockpile", nomeEn: "Stockpile",
 icone: "", cor: "#a0e0a0",
 major: false, counter: 25, tipoImune: [],
 ehStockpile: true, stack: true,
 descPt: "Acumula energia (1-3 stacks); cada pilha aumenta a Defesa e a Defesa Especial. Expira apos 25 turnos de mapa."
 },
 protect: {
 id: "protect", nomePt: "Protegido", nomeEn: "Protect",
 icone: "", cor: "#80c010",
 major: false, counter: 3, tipoImune: [],
 ehBarrier: true, blocksAll: true,
 descPt: "Evita qualquer dano ou status; expira em 3 turnos de mapa."
 },
 detect: {
 id: "detect", nomePt: "Alerta", nomeEn: "Detect",
 icone: "", cor: "#80c010",
 major: false, counter: 3, tipoImune: [],
 ehBarrier: true, blocksAll: true,
 descPt: "Evita qualquer dano ou status; expira em 3 turnos de mapa."
 },
 kings_shield: {
 id: "kings_shield", nomePt: "Rei Guerreiro", nomeEn: "King's Shield",
 icone: "", cor: "#80c010",
 major: false, counter: 3, tipoImune: [],
 ehBarrier: true, blocksAll: true,
 descPt: "Evita qualquer dano ou status; expira em 3 turnos de mapa."
 },
  // T3.3: barreiras canonicas (PMDO Data/Status/*.json). Counters lidos dos JSONs.
  reflect: {
  id: "reflect", nomePt: "Reflexo", nomeEn: "Reflect",
  icone: "", cor: "#70a0ff",
  major: false, counter: 10, tipoImune: [],
  ehBarrier: true, blocksPhysical: true,
  descPt: "Reduz pela metade o dano de ataques fisicos; expira em 10 turnos de mapa."
  },
  light_screen: {
  id: "light_screen", nomePt: "Tela de Luz", nomeEn: "Light Screen",
  icone: "", cor: "#ffe070",
  major: false, counter: 10, tipoImune: [],
  ehBarrier: true, blocksSpecial: true,
  descPt: "Reduz pela metade o dano de ataques especiais; expira em 10 turnos de mapa."
  },
  mist: {
  id: "mist", nomePt: "Neblina", nomeEn: "Mist",
  icone: "", cor: "#e0e0f0",
  major: false, counter: 15, tipoImune: [],
  ehBarrier: true, blocksStatDown: true,
  descPt: "Impede a reducao de atributos; expira em 15 turnos de mapa."
  },
  wide_guard: {
  id: "wide_guard", nomePt: "Guarda Ampla", nomeEn: "Wide Guard",
  icone: "", cor: "#c0c0c0",
  major: false, counter: 5, tipoImune: [],
  ehBarrier: true, blocksWide: true,
  descPt: "Protege contra golpes de area ampla; expira em 5 turnos de mapa."
  },
  quick_guard: {
  id: "quick_guard", nomePt: "Guarda Rapida", nomeEn: "Quick Guard",
  icone: "", cor: "#c0c0c0",
  major: false, counter: 5, tipoImune: [],
  ehBarrier: true, blocksPriority: true,
  descPt: "Protege contra golpes de prioridade; expira em 5 turnos de mapa."
  },
  all_protect: {
  id: "all_protect", nomePt: "Protecao Total", nomeEn: "All Protect",
  icone: "", cor: "#80c010",
  major: false, counter: 3, tipoImune: [],
  ehBarrier: true, blocksAll: true,
  descPt: "Evita qualquer dano ou status para toda a equipe; expira em 3 turnos de mapa."
  },
 roosting: {
 id: "roosting", nomePt: "Empoleirado", nomeEn: "Roosting",
 icone: "", cor: "#80b0d0",
 major: false, counter: 50, tipoImune: [],
 descPt: "Status de Roost (PMDO Data/Status/roosting.json): remove vulnerabilidades do tipo Voador; termina ao se mover."
 },
 crafty_shield: {
 id: "crafty_shield", nomePt: "Protegido de Status", nomeEn: "Crafty Shield",
 icone: "", cor: "#c0a0ff",
 major: false, counter: 15, tipoImune: [],
 ehBarrier: true, blocksStatus: true,
 descPt: "Evita qualquer efeito de status/umiejtno[ci de categoria 3; expira em 15 turnos de mapa."
 },
 focus_energy: {
 id: "focus_energy", nomePt: "Focus Energy", nomeEn: "Focus Energy",
 icone: "", cor: "#ff80a0", major: false, counter: 30, oculto: false,
 descPt: "Concentracao maxima - a chance critica e duas vezes mais alta."
 },
 burn: {
 id: "burn", nomePt: "Queimado", nomeEn: "Burned",
 icone: "", cor: "#ff8040",
 major: true, counter: 0, /* n�o expira sozinho */ tipoImune: ["fire"],
 physMult: 2 / 3,
 descPt: "1/8 do HP a cada rodada a que atacar; Ataque f�sico cai para 2/3."
 },
 paralyze: {
 id: "paralyze", nomePt: "Paralisado", nomeEn: "Paralyzed",
 icone: "", cor: "#ffe040",
 major: true, counter: 7, tipoImune: ["electric"],
 alternate: true,
 descPt: "N�o age a cada rodada alternada; contador diminui a cada rodada."
 },
 // confuse.json canonico: BadStatusState + TransferStatusState + CountDownState Counter 10;
 // Emoticon "Confuse" (assets/statusico/Confuse.png, 4 frames de 32x32);
 // OnRefresh -> MovementScrambleEvent (passo erratico) e OnActions -> TraitorEvent
 // (golpes que miram inimigos tambem miram aliados e vice-versa).
 confuse: {
 id: "confuse", nomePt: "Confuso", nomeEn: "Confused",
 icone: "", cor: "#ffd24a",
 major: false, counter: 10, tipoImune: [],
 ehConfuse: true,
 descPt: "Movimentos e ataques variam descontroladamente; golpes que miram inimigos tambem podem acertar aliados."
 },
 sleep: {
 id: "sleep", nomePt: "Adormecido", nomeEn: "Asleep",
 icone: "", cor: "#9090cc",
 major: true, counter: 5, tipoImune: [],
 descPt: "N�o pode agir; acorda sozinho ap�s algumas rodadas."
 },
 freeze: {
 id: "freeze", nomePt: "Congelado", nomeEn: "Frozen",
 icone: "", cor: "#a0e0ff",
 major: true, counter: 5, tipoImune: ["ice"], descongelaCom: "fire",
 descPt: "N�o pode agir; um golpe de FOGO o descongela."
 },
 // paused.json canonico (PMDO 0.8.12): BadStatusState + TransferStatusState +
 // CountDownState Counter 2; BeforeActions -> PreventActionEvent [2, 0] bloqueia
 // qualquer acao. Hyper Beam/Giga Impact/Roar of Time injetam Counter 4 via
 // StatusStateBattleEvent (afterActions).
 paused: {
 id: "paused", nomePt: "Pausado", nomeEn: "Paused",
 icone: "", cor: "#c0c0c0",
 major: false, counter: 2, tipoImune: [],
 descPt: "Nao pode agir; o cansaco passa apos alguns turnos."
 },
 thrash: {
  id: "thrash", nomePt: "Furia", nomeEn: "Thrash",
  icone: "", cor: "#e08050", major: false, counter: 3, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", forcaGolpe: 37,
  viraAoFim: "confuse", imobiliza: true, soAtaque: true,
  descPt: "O ator repete Thrash por tres turnos e termina confuso de cansaco."
 },
 outrage: {
  id: "outrage", nomePt: "Furia Draconica", nomeEn: "Outrage",
  icone: "", cor: "#c060a0", major: false, counter: 3, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", forcaGolpe: 200,
  viraAoFim: "confuse", imobiliza: true, soAtaque: true,
  descPt: "O ator repete Outrage por tres turnos e termina confuso de cansaco."
 },
 petal_dance: {
  id: "petal_dance", nomePt: "Danca das Petalas", nomeEn: "Petal Dance",
  icone: "", cor: "#f090b0", major: false, counter: 3, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", forcaGolpe: 80,
  viraAoFim: "confuse", imobiliza: true, soAtaque: true,
  descPt: "O ator repete Petal Dance por tres turnos e termina confuso de cansaco."
 },
  // === Volateis da Fase 3 (ver _aplicarVolatil/_tickVolateis abaixo) ===
  flinch: {
  id: "flinch", nomePt: "Encolhido", nomeEn: "Cringing",
  icone: "", cor: "#c8a0ff",
  major: false, counter: 2, tipoImune: [],
  volatil: true, quandoConta: "inicioTurno", impedeAcao: true,
  descPt: "Recuou: nao consegue agir neste turno (BeforeActions PreventActionEvent 2,0)."
  },
  taunted: {
  id: "taunted", nomePt: "Provocado", nomeEn: "Taunted",
  icone: "", cor: "#d07070",
  major: false, counter: 15, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", selaStatus: true,
  descPt: "Provocado: so pode usar golpes de ataque (categoria 1/2); expira em 15 turnos."
  },
  encore: {
  id: "encore", nomePt: "Encore", nomeEn: "Encore",
  icone: "", cor: "#ffa0d0",
  major: false, counter: 5, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", travaOutrosSlots: true,
  descPt: "Encore: obrigado a repetir o ultimo golpe usado; expira em 5 turnos."
  },
  disable: {
  id: "disable", nomePt: "Desabilitado", nomeEn: "Disabled",
  icone: "", cor: "#b0b0b0",
  major: false, counter: 0, tipoImune: [],
  volatil: true, quandoConta: "nenhum", selaSlot: true,
  descPt: "Um golpe foi desabilitado (DisableEvent sela o SlotState); dura ate ser removido."
  },
  yawning: {
  id: "yawning", nomePt: "Soneca", nomeEn: "Yawning",
  icone: "", cor: "#c0b0e0",
  major: false, counter: 3, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", viraSleep: 10,
  descPt: "Sono iminente: ao zerar o contador, adormece por 10 turnos."
  },
  nightmare: {
  id: "nightmare", nomePt: "Pesadelo", nomeEn: "Nightmare",
  icone: "", cor: "#8060c0",
  major: false, counter: 25, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", drenaDormindo: 8,
  descPt: "Pesadelo: sofre 1/8 do HP maximo por turno enquanto estiver dormindo."
  },
  // === 2a leva da Fase 3 (Data/Status/*.json do PMDO 0.8.12) ===
  // immobilized: BadStatusState + CountDownState 5; BeforeStatusAdds TypeCheck ghost
  // (imune), OnRefresh ImmobilizationEvent (CantWalk), OnActions SnapDashBackEvent.
  immobilized: {
  id: "immobilized", nomePt: "Imobilizado", nomeEn: "Immobilized",
  icone: "", cor: "#b08050",
  major: false, counter: 5, tipoImune: ["ghost"],
  volatil: true, quandoConta: "fimRodada", imobiliza: true, snapDashBack: true,
  descPt: "Nao consegue andar; golpes de investida voltam ao lugar de origem. Expira em 5 turnos."
  },
  // ingrain: TransferStatusState + CountDownState 10; OnRefresh ImmobilizationEvent +
  // AnchorState, OnTurnEnds FractionHealEvent HPFraction 6, TypeVulnerableEvent ground.
  ingrain: {
  id: "ingrain", nomePt: "Enraizado", nomeEn: "Ingrain",
  icone: "", cor: "#70a050",
  major: false, counter: 10, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", imobiliza: true, snapDashBack: true,
  curaDenominador: 6, vulneravelGround: true,
  descPt: "Enraizado: nao anda, cura 1/6 do HP maximo por turno e fica vulneravel a golpes de Terra."
  },
  // chasing: TransferStatusState + CountDownState 5 + Targeted (TargetChar = alvo do golpe);
  // PursuitEvent (PMDC SingleCharEvent) teleporta o portador para 1 tile do alvo.
  chasing: {
  id: "chasing", nomePt: "Perseguindo", nomeEn: "Chasing",
  icone: "", cor: "#7060c0",
  major: false, counter: 5, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", persegue: true,
  descPt: "Persegue o alvo: sempre que ele se move, warpa para um tile ao lado. Expira em 5 turnos."
  },
  // enraged: TransferStatusState + CountDownState 10; AfterBeingHits OnHitEvent
  // (RequireDamage) -> StatusStackBattleEvent mod_attack +1.
  enraged: {
  id: "enraged", nomePt: "Enfurecido", nomeEn: "Enraged",
  icone: "", cor: "#e07030",
  major: false, counter: 10, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", furaCadaDano: true,
  descPt: "Enfurecido: ganha +1 de Ataque cada vez que sofre dano de um golpe. Expira em 10 turnos."
  },
  // grudge.json: TransferStatusState + CountDownState 25; AfterBeingHits
  // GrudgeEvent (PPModBattleEvent.cs:31-38) deduz 3 PP de todos os slots do
  // atacante inimigo. O status nao e consumido no disparo, expira no contador.
  grudge: {
  id: "grudge", nomePt: "Rancor", nomeEn: "Grudge",
  icone: "Shield_Purple", cor: "#a060c0",
  major: false, counter: 25, tipoImune: [],
  volatil: true, quandoConta: "fimRodada",
  descPt: "Rancor: golpes inimigos com dano e slot valido fazem todos os golpes do atacante perderem 3 PP. Expira em 25 turnos."
  },
  // exposed: BadStatusState + CountDownState 30; TargetElementEffects NoImmunity +
  // NoResistance; BeforeBeingHits IgnoreHaxEvent.
  exposed: {
  id: "exposed", nomePt: "Exposto", nomeEn: "Exposed",
  icone: "", cor: "#e0c040",
  major: false, counter: 30, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", ignoraImunidade: true, ignoraResistencia: true,
  descPt: "Exposto: golpes ignoram imunidades, resistencias e esquiva. Expira em 30 turnos."
  },
  // minimized/defense_curl: apenas TransferStatusState (marcadores de combo); os
  // efeitos reais vem dos StatusStackBattleEvent mod_evasion/mod_defense da skill.
  minimized: {
  id: "minimized", nomePt: "Minimizado", nomeEn: "Minimized",
  icone: "", cor: "#a0c0e0",
  major: false, counter: 0, tipoImune: [],
  volatil: true, quandoConta: "nenhum", marcador: true,
  descPt: "Marcador de Minimize (o efeito real e o estagio de Esquiva); sem efeito proprio."
  },
  defense_curl: {
  id: "defense_curl", nomePt: "Encolhido", nomeEn: "Defense Curl",
  icone: "", cor: "#80b0c0",
  major: false, counter: 0, tipoImune: [],
  volatil: true, quandoConta: "nenhum", marcador: true,
  descPt: "Marcador de Defense Curl (o efeito real e o estagio de Defesa); sem efeito proprio."
  },
  // follow_me: TransferStatusState + CountDownState 3; ProximityEvent Radius 3,
  // TargetAlignments Foe, BeforeExplosions DrawAttackEvent DrawFrom Friend.
  follow_me: {
  id: "follow_me", nomePt: "Chamar Atencao", nomeEn: "Follow Me",
  icone: "", cor: "#ff90b0",
  major: false, counter: 3, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", redireciona: 3,
  descPt: "Chama a atencao: ataques inimigos contra aliados no raio 3 sao redirecionados para o portador."
  },
  // safeguard: TransferStatusState + CountDownState 15; BeforeStatusAdds
  // ExceptInfiltratorStatusEvent -> StateStatusCheck BadStatusState.
  safeguard: {
  id: "safeguard", nomePt: "Salvaguarda", nomeEn: "Safeguard",
  icone: "", cor: "#90d090",
  major: false, counter: 15, tipoImune: [],
  volatil: true, quandoConta: "inicioTurno", bloqueiaStatusRuim: true,
  descPt: "Salvaguarda: bloqueia status negativos (exceto com Infiltrator). Expira em 15 turnos."
  },
  // destiny_bond: TransferStatusState + CountDownState 4 + Targeted; OnWalks
  // RemoveEvent; AfterBeingHits DestinyBondEvent replica o dano no alvo do vinculo.
  destiny_bond: {
  id: "destiny_bond", nomePt: "Vinculo do Destino", nomeEn: "Destiny Bond",
  icone: "", cor: "#8060a0",
  major: false, counter: 4, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", vinculoDestino: true, removeAoAndar: true,
  descPt: "Vinculo do Destino: o dano de golpes recebido pelo portador tambem atinge o alvo. Termina ao andar."
  },
  // mini_counter (Rebound Orb): AfterBeingHits CounterCategoryEvent -> reflete o dano no atacante.
  // Canonico PMDO 0.8.12 (Data/Status/mini_counter.json, Data/Item/orb_rebound.json): Counter 50.
  mini_counter: {
  id: "mini_counter", nomePt: "Mini-Contra-Ataque", nomeEn: "Mini-Counter",
  icone: "Sword_Shield_Blue", cor: "#7fc0ff",
  major: false, counter: 50, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", refleteTudo: 1,
  descPt: "Reflete o dano dos ataques recebidos de volta ao atacante. Expira apos 50 turnos."
  },
  decoy: {
  id: "decoy", nomePt: "Isca", nomeEn: "Decoy",
  icone: "", cor: "#d0a0d0",
  major: false, counter: 15, tipoImune: [],
  volatil: true, quandoConta: "fimRodada", redireciona: 1,
  descPt: "Isca: qualquer ataque contra quem estiver no tile ao lado e redirecionado para o portador."
  },
 leech_seed: {
 id: "leech_seed", nomePt: "Leech Seed", nomeEn: "Leech Seed",
 icone: "", cor: "#5fbf5f",
 major: false, counter: 0, /* n�o expira por contagem (can�nico: s� murcha sem oponente) */ tipoImune: ["grass"],
 // Can�nico: BadStatusState + TransferStatusState � N�O � major, coexiste com queimadura/veneno;
 // OnTurnEnds ? LeechSeedEvent (Range=4, HPFraction=12).
 descPt: "Drena 1/12 do HP m�ximo a cada turno para o plantador; murcha se n�o houver oponente por perto."
 },
  // === ChargeOrReleaseEvent: skills de dois turnos (charge -> ataca no turno seguinte) ===
  charging_razor_wind: { id: "charging_razor_wind", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Est� carregando energia; ataca no pr�ximo turno." },
  flying: { id: "flying", nomePt: "Voando", nomeEn: "Flying", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Sobrevando o campo; reaparece para atacar no pr�ximo turno." },
  charging_solar_beam: { id: "charging_solar_beam", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Est� concentrando energia; ataca no pr�ximo turno." },
  digging: { id: "digging", nomePt: "Escondido", nomeEn: "Digging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido sob a terra; reaparece para atacar no pr�ximo turno." },
  charging_skull_bash: { id: "charging_skull_bash", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Est� agachando; ataca no pr�ximo turno." },
  charging_sky_attack: { id: "charging_sky_attack", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Est� concentrando energia; ataca no pr�ximo turno." },
  charging_focus_punch: { id: "charging_focus_punch", nomePt: "Recarregando", nomeEn: "Charging", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Est� concentrando for�a; ataca no pr�ximo turno." },
  diving: { id: "diving", nomePt: "Escondido", nomeEn: "Diving", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido sob a �gua; ataca no pr�ximo turno." },
  bouncing: { id: "bouncing", nomePt: "Pulando", nomeEn: "Bouncing", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Esta esperando na posicao; ataca no proximo turno." },
  shadow_force: { id: "shadow_force", nomePt: "Escondido", nomeEn: "Shadow Force", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido nas sombras; ataca no pr�ximo turno." },
  phantom_force: { id: "phantom_force", nomePt: "Escondido", nomeEn: "Phantom Force", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: true, descPt: "Escondido nas sombras; ataca no pr�ximo turno." },
  biding: { id: "biding", nomePt: "Absorvendo", nomeEn: "Biding", icone: "", cor: "#a0c0ff",
  major: false, counter: 0, ehCharge: true, oculto: false, descPt: "Est� guardando energia; libera tudo de uma vez no pr�ximo turno." },
  retaliate: { id: "retaliate", nomePt: "Prontid�o", nomeEn: "Retaliate", icone: "", cor: "#a0c0ff",
  major: false, counter: 6, ehCharge: true, oculto: false, descPt: "Espera o inimigo atacar; reage por ate 6 turnos." },
  water_pledge: { id: "water_pledge", nomePt: "Prontid�o", nomeEn: "Pledge", icone: "", cor: "#a0c0ff",
  major: false, counter: 6, ehCharge: true, oculto: false, descPt: "Aguarda um inimigo atacar para revidar por ate 6 turnos." },
  fire_pledge: { id: "fire_pledge", nomePt: "Prontid�o", nomeEn: "Pledge", icone: "", cor: "#a0c0ff",
  major: false, counter: 6, ehCharge: true, oculto: false, descPt: "Aguarda um inimigo atacar para revidar por ate 6 turnos." },
  grass_pledge: { id: "grass_pledge", nomePt: "Prontid�o", nomeEn: "Pledge", icone: "", cor: "#a0c0ff",
  major: false, counter: 6, ehCharge: true, oculto: false, descPt: "Aguarda um inimigo atacar para revidar por ate 6 turnos." },
  // === Statuses canonicos de seeds/wands/orbs (Data/Status/*.json do PMDO 0.8.12) ===
  // TransferStatusState sem CountDownState nao expira por contagem (counter 0).
  // Emoticons Sword_* registrados em statusIcons.js.
  pierce: {
   id: "pierce", nomePt: "Perfurante", nomeEn: "Pierce",
   icone: "Sword_LightBlue", cor: "#b0e0ff", major: false, counter: 0, tipoImune: [],
   volatil: true, quandoConta: "nenhum", perfura: true,
   descPt: "Golpes e itens perfuram varios alvos e paredes. Nao expira por contagem."
  },
  sure_shot: {
   id: "sure_shot", nomePt: "Cerfuração", nomeEn: "Sure Shot",
   icone: "Sword_LightBlue", cor: "#b0e0ff", major: false, counter: 25, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", acertoCerto: true,
   descPt: "Os golpes do portador nao erram (SureShotEvent). Expira em 25 turnos."
  },
  counter: {
   id: "counter", nomePt: "Contra-Ataque", nomeEn: "Counter",
   icone: "Sword_Shield_Brown", cor: "#d0a070", major: false, counter: 4, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", refleteFisico: 2,
   descPt: "Devolve o dobro do dano fisico ao atacante (CounterCategoryEvent 2/1, Category 1)."
  },
  mirror_coat: {
   id: "mirror_coat", nomePt: "Espelho Magico", nomeEn: "Mirror Coat",
   icone: "Sword_Shield_Pink", cor: "#ffb0d0", major: false, counter: 4, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", refleteEspecial: 2,
   descPt: "Devolve o dobro do dano especial ao atacante (CounterCategoryEvent 2/1, Category 2)."
  },
  metal_burst: {
   id: "metal_burst", nomePt: "Explosao Metalica", nomeEn: "Metal Burst",
   icone: "Sword_Shield_White", cor: "#e0e0e0", major: false, counter: 4, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", refleteTudo: 1,
   descPt: "Reflete todo o dano recebido ao atacante (ReflectAllEvent 1/1)."
  },
  area_counter: {
   id: "area_counter", nomePt: "Contra-Ataque Area", nomeEn: "Area Counter",
   icone: "Sword_Shield_Green", cor: "#90d090", major: false, counter: 15, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", refleteTudo: 1,
   descPt: "Reflete o dano de golpes de area ao atacante (ReflectAllEvent 1/1)."
  },
  magic_coat: {
   id: "magic_coat", nomePt: "Manto Magico", nomeEn: "Magic Coat",
   icone: "Shield_Green", cor: "#90d090", major: false, counter: 15, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", devolveStatus: true,
   descPt: "Devolve golpes de status ao usuario (BounceStatusEvent); Infiltrator atravessa."
  },
  type_converted: {
   id: "type_converted", nomePt: "Tipo Convertido", nomeEn: "Type Converted",
   icone: "Sword_Yellow", cor: "#ffe070", major: false, counter: 0, tipoImune: [],
   volatil: true, quandoConta: "nenhum", marcador: true,
   descPt: "Marcador canonico de Conversion/Conversion2 (TransferStatusState); sem efeito proprio."
  },
  invisible: {
   id: "invisible", nomePt: "Invisivel", nomeEn: "Invisible",
   icone: "", cor: "#b0a0d0", major: false, counter: 30, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", invisivel: true,
   descPt: "Invisivel por 30 turnos: nao pode ser escolhido como alvo pela IA."
  },
  endure: {
   id: "endure", nomePt: "Resistencia", nomeEn: "Endure",
   icone: "Exclaim_Red", cor: "#e0a0a0", major: false, counter: 11, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", endurece: true,
   descPt: "Sobrevive a qualquer golpe com pelo menos 1 PS por 11 turnos."
  },
  super_mobile: {
   id: "super_mobile", nomePt: "Mobilidade Total", nomeEn: "Super Mobile",
   icone: "", cor: "#a0e0b0", major: false, counter: 0, tipoImune: [],
   volatil: true, quandoConta: "nenhum", superMovel: true,
   descPt: "Atravessa paredes, armadilhas e terrenos. Nao expira por contagem."
  },
  blinker: {
   id: "blinker", nomePt: "Cegueira", nomeEn: "Blinker",
   icone: "Blind_Blue", cor: "#9090b0", major: false, counter: 50, tipoImune: [],
   volatil: true, quandoConta: "fimRodada", reduceAlcance: 3,
   descPt: "Reduz o alcance de visao e de golpes em 3. Expira em 50 turnos."
  }
};
window.STATUS_PMDO = STATUS_PMDO;

// thrash.json/outrage.json/petal_dance.json (PMDO 0.8.12): CountDownState 3,
// OnRefresh ImmobilizationEvent + AttackOnlyEvent, BeforeTryActions
// ForceMoveEvent do golpe, OnTurnEnds CountDownEvent -> RemoveEvent +
// GiveStatusEvent confuse com CountDownState 10.
var STATUS_FURIA_IDS = Object.freeze(['thrash', 'outrage', 'petal_dance']);

// StatusStates canonicos (extraidos de third_party/PMDOSetup/PMDO/Data/Status/*.json).
// O motor nao modela as classes de StatusState do RogueEssence: cada combatente tem
// um unico statusAtual, entao RemoveStateStatusBattleEvent (Haze, Heal Bell, Refresh,
// Aromatherapy, Clear Smog, Healing Wish, Lunar Dance, Freezy Frost, Sparkly Swirl)
// precisa saber a que categoria o status atual pertence.
//  - MajorStatusState: burn, freeze, paralyze, poison, poison_toxic, sleep
//  - BadStatusState: os 6 major acima + os statuses negativos nao-major abaixo
//  - StatChangeState: estagios mod_* (tratados por window.statStageEngine)
var STATUS_STATE_TIPOS = Object.freeze({
 major: Object.freeze(['burn', 'freeze', 'paralyze', 'poison', 'poison_toxic', 'sleep']),
 bad: Object.freeze([
  'burn', 'freeze', 'paralyze', 'poison', 'poison_toxic', 'sleep',
  'blinker', 'confuse', 'cursed', 'disable', 'embargo', 'encore', 'exposed',
  'fire_spin', 'flinch', 'heal_block', 'immobilized', 'infestation', 'in_love',
  'leech_seed', 'magma_storm', 'nightmare', 'paused', 'perish_song', 'rage_powder',
  'salt_cure', 'sand_tomb', 'taunted', 'telekinesis', 'torment', 'whirlpool', 'yawning'
 ])
});
window.STATUS_STATE_TIPOS = STATUS_STATE_TIPOS;

function statusTemEstado(id, tipo) {
 const lista = STATUS_STATE_TIPOS[tipo];
 if (!id || !Array.isArray(lista)) return false;
 return lista.indexOf(String(id)) >= 0;
}



// Mapa PT (UI do jogo) -> EN (dump do PMDO), para checagens de imunidade
const ELEMENTO_PT_PARA_EN = {
 "NORMAL": "normal", "LUTADOR": "fighting", "FOGO": "fire", "GELO": "ice",
 "ELÉTRICO": "electric", "ELETRICO": "electric", "VOADOR": "flying", "PLANTA": "grass", "TERRA": "ground",
 "VENENOSO": "poison", "INSETO": "bug", "SOMBRIO": "dark", "FADA": "fairy",
 "ÁGUA": "water", "AGUA": "water", "PSIQUICO": "psychic", "PSÍQUICO": "psychic", "DRAGAO": "dragon", "DRAGÃO": "dragon", "PEDRA": "rock",
 "FANTASMA": "ghost", "METAL": "steel"
};

function statusMeses() { return ["poison", "poison_toxic", "burn", "paralyze", "sleep", "freeze"]; }

// FollowUpEvent (canonico PMDC BystanderBattleEvent): status que ficam em guarda e
// revidam com a versao ofensiva do proprio golpe quando um inimigo no raio acerta.
// Raio e SkillID vem do dump (retaliate.json / *_pledge.json).
const FOLLOW_UP_STATUS = Object.freeze({
 retaliate: { skillId: 514, raio: 1 },
 water_pledge: { skillId: 518, raio: 4 },
 fire_pledge: { skillId: 519, raio: 4 },
 grass_pledge: { skillId: 520, raio: 4 }
});

class StatusEngine {
 constructor() {
 console.log(" [STATUS] Motor de status can�nico PMDO inicializado (6 b�sicos).");
 }

 // Helper interno: mantem alvo.statusAtual retrocompativel (major tem prioridade; senao ultimo secundario).
 _syncStatusAtual(alvo) {
  if (!alvo) return;
  if (alvo.statusMajor && STATUS_PMDO[alvo.statusMajor]) {
   alvo.statusAtual = alvo.statusMajor;
   return;
  }
  if (alvo.statusSecundarios && typeof alvo.statusSecundarios === 'object') {
   const chaves = Object.keys(alvo.statusSecundarios);
   if (chaves.length > 0) {
    const ultimo = chaves[chaves.length - 1];
    alvo.statusAtual = ultimo;
    alvo.statusCount = Number(alvo.statusSecundarios[ultimo]?.counter) || 0;
    return;
   }
  }
  alvo.statusAtual = null;
  alvo.statusCount = 0;
 }

 // Retorna todos os IDs de status ativos (major + secundarios + volateis).
 listarStatusAtivos(alvo) {
  if (!alvo) return [];
  const set = new Set();
  if (alvo.statusMajor) set.add(alvo.statusMajor);
  if (alvo.statusAtual) set.add(alvo.statusAtual);
  if (alvo.statusSecundarios && typeof alvo.statusSecundarios === 'object') {
   for (const k of Object.keys(alvo.statusSecundarios)) set.add(k);
  }
  if (alvo.volateis && typeof alvo.volateis === 'object') {
   for (const k of Object.keys(alvo.volateis)) set.add(k);
  }
  return Array.from(set);
 }

 // temStatus: indica se a entidade tem o status indicado (major, secundario ou volatil).
 temStatus(alvo, id) {
  if (!alvo || !id) return false;
  if (alvo.statusAtual === id || alvo.statusMajor === id) return true;
  if (alvo.statusSecundarios && alvo.statusSecundarios[id]) return true;
  if (alvo.volateis && alvo.volateis[id]) return true;
  return false;
 }

 // Confusao (confuse.json): usada pelo MovementScrambleEvent e pelo TraitorEvent.
 temConfuse(alvo) { return this.temStatus(alvo, 'confuse'); }

 // MovementScrambleEvent (Character.MovesScrambled): o personagem anda erraticamente.
 // Canonico em DSceneMap.TryWalk: trialDirs = [direcao atual, +45, -45] e sorteia
 // uma entre as que nao estao bloqueadas.
 embaralharPasso(ator, dx, dy) {
  const DIRECOES = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
  if (!this.temConfuse(ator) || (dx === 0 && dy === 0)) return { dx, dy };
  let base = -1;
  for (let i = 0; i < DIRECOES.length; i++) {
   if (DIRECOES[i][0] === Math.sign(dx) && DIRECOES[i][1] === Math.sign(dy)) { base = i; break; }
  }
  if (base < 0) return { dx, dy };
  const opcoes = [base, (base + 1) % 8, (base + 7) % 8];
  const caminhaveis = opcoes.filter((i) => {
   if (!window.dungeon || typeof window.dungeon.verificarChaoCaminhavel !== 'function') return true;
   return window.dungeon.verificarChaoCaminhavel(ator.gridX + DIRECOES[i][0], ator.gridY + DIRECOES[i][1]);
  });
  const lista = caminhaveis.length ? caminhaveis : opcoes;
  const escolhida = lista[Math.floor(Math.random() * lista.length)];
  return { dx: DIRECOES[escolhida][0], dy: DIRECOES[escolhida][1] };
 }

 // TraitorEvent: golpes que miram inimigos tambem miram aliados (e vice-versa).
 // No PMDO o evento soma Alignment.Friend/Foe ao HitboxAction.TargetAlignments.
 aplicarTraicao(ator, alinhamentos) {
  let fa = Number(alinhamentos) || 0;
  const ctxIq = { alinhamentos: fa, bloquearAliados: false };
  if (typeof window !== 'undefined' && window.iqSkillsHooks
   && typeof window.iqSkillsHooks.aplicar === 'function') {
   window.iqSkillsHooks.aplicar('alvoTraicao', ator, ctxIq);
  }
  if (ctxIq.bloquearAliados) fa &= ~2;
  if (!this.temConfuse(ator) || ctxIq.bloquearAliados) return fa;
  if (fa & 4) fa |= 2;
  if (fa & 2) fa |= 4;
  return fa;
 }

 // True se o alvo tem um status de carga (ChargeOrReleaseEvent) ativo
 ehCharge(alvo) {
  if (!alvo) return false;
  for (const id of this.listarStatusAtivos(alvo)) {
   const def = STATUS_PMDO[id];
   if (def && def.ehCharge) return true;
  }
  return false;
 }

 // ---------- helpers de tipo por alvo ----------
 _tiposDe(alvo) {
 // Player: this.tiposElementais (PT) | Inimigo selvagem: tipoElemental/tipoElemental2 (PT ou EN, mas mapeamos)
 const out = [];
 const candidatos = [];
 if (Array.isArray(alvo.tiposElementais)) candidatos.push(...alvo.tiposElementais);
 if (alvo.tipoElemental) candidatos.push(alvo.tipoElemental);
 if (alvo.tipoElemental2 && alvo.tipoElemental2 !== "NENHUM") candidatos.push(alvo.tipoElemental2);
 for (const raw of candidatos) {
 if (!raw) continue;
 const t = String(raw).trim();
 const en = ELEMENTO_PT_PARA_EN[t.toUpperCase()] || t.toLowerCase();
 out.push(en);
 }
 if (out.length === 0) out.push("normal");
 return out;
 }

 _ehImune(alvo, id) {
 const def = STATUS_PMDO[id];
 if (!def || !def.tipoImune) return false;
 if (!def.tipoImune.length) return false;
 const tipos = this._tiposDe(alvo);
 return def.tipoImune.some(t => tipos.includes(t));
 }

 _maxHPDe(alvo) {
 if (typeof alvo.obterVidaMaxima === "function") return alvo.obterVidaMaxima();
 return alvo.vidaMaximaBase || alvo.hpMaximo || 45;
 }

 _nome(id) {
 const def = STATUS_PMDO[id];
 return def ? def.nomePt : id;
 }

 // ---------- aplica��o / remo��o ----------
 aplicarStatus(alvo, id, opcoes = {}) {
 const def = STATUS_PMDO[id];
 if (!alvo || !def) return { ok: false, motivo: "invalido" };
 if (alvo.estaMorrendo) return { ok: false, motivo: "morto" };

 // 0. Proteção dos terrains de mapa (Misty / Electric / Psychic)
 if (window.mapStatus && typeof window.mapStatus.terrainBlocksStatusApply === 'function' && window.mapStatus.terrainBlocksStatusApply(id, alvo)) {
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>${alvo.nome}</b> está protegido pelo terreno!');
 return { ok: false, motivo: "terreno_protegeu" };
 }

 // Stockpile (StatusStackBattleEvent do dump): aplica +1 stack, +1 est�gio de defesa e +1 de defesa especial
 if (id === "stockpile") {
  if (!Number.isFinite(alvo.stockpileCount)) alvo.stockpileCount = 0;
  if (alvo.stockpileCount >= 3) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> ja acumulou o maximo de energia!');
   return { ok: false, motivo: "stockpile_full" };
  }
  alvo.stockpileCount = alvo.stockpileCount + 1;
  if (!Number.isFinite(alvo.stockpileTurnsRemaining)) alvo.stockpileTurnsRemaining = 0;
  alvo.stockpileTurnsRemaining = 25; // CountDownState 25 do dump
  if (window.statStageEngine) {
   window.statStageEngine.aplicarEstagio(alvo, 'def', 1, { silencioso: true });
   window.statStageEngine.aplicarEstagio(alvo, 'spDef', 1, { silencioso: true });
  }
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> acumulou energia! (' + alvo.stockpileCount + '/3)');
  return { ok: true };
 }
 // Leech Seed � BadStatusState (N�O major): coexiste com burn/poison/sleep � major substitui n�o se aplica
 if (id === "leech_seed") return this._aplicarLeechSeed(alvo, opcoes);
 // Volateis (flinch/taunted/encore/disable/yawning/nightmare): vivem em alvo.volateis
 if (def.volatil) return this._aplicarVolatil(alvo, id, opcoes);

 // 0.6 Crafty Shield (EvadeCategoryEvent Category 3 do dump): bloqueia qualquer efeito de status no alvo
 if (this.temStatus(alvo, 'crafty_shield')) {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> est� protegido da magia de status!');
  return { ok: false, motivo: 'crafty_shield' };
 }
 // 0.7 Safeguard (StateStatusCheck BadStatusState): bloqueia status negativos
 if (this._bloqueadoPorSafeguard(alvo, id, opcoes)) {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta protegido pela Salvaguarda!`);
  return { ok: false, motivo: 'safeguard' };
 }
 // 0.45 Hook de intrinsics (Immunity, Limber, Insomnia, Water Veil, Own Tempo etc.)
 if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.onBeforeStatusAdd === 'function') {
  try {
   const r = window.abilities.onBeforeStatusAdd(alvo, id, opcoes);
   if (r && r.block) {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b>: ${window.abilities.label ? window.abilities.label(r.reason) : r.reason} impediu o status!`);
    return { ok: false, motivo: r.reason || 'ability' };
   }
  } catch (_) {}
 }
 // 0.55 IQ Skills: reaproveita os bloqueios de status ja existentes no motor.
 const contextoIq = { id, opcoes };
 if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
  window.iqSkillsHooks.aplicar('antesStatus', alvo, contextoIq);
 }
 if (contextoIq.bloquear) {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> resistiu a ${def.nomePt.toLowerCase()} (${contextoIq.bloquear}).`);
  return { ok: false, motivo: contextoIq.bloquear };
 }
 // 0.5 Sleepless bloqueia a aplicacao de sleep e yawning (PreventStatusCheck do dump)
 if ((id === "sleep" || id === "yawning") && this.temStatus(alvo, "sleepless")) {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(' <b>' + alvo.nome + '</b> esta insone - nao consegue adormecer!');
  return { ok: false, motivo: "sleepless" };
 }
 // 1. Imunidade de tipo (TypeCheck + PreventStatusCheck; Corrosion ignora Steel/Poison)
 const ignoraTipoCorrosion = (id === "poison" || id === "poison_toxic")
  && opcoes && opcoes.atacante && typeof window !== 'undefined' && window.abilities
  && typeof window.abilities.hasCorrosion === 'function' && window.abilities.hasCorrosion(opcoes.atacante);
 if (!ignoraTipoCorrosion && this._ehImune(alvo, id)) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> � imune a <b>${def.nomePt}</b>!`);
 }
 return { ok: false, motivo: "tipo" };
 }
 // 2. SameStatusCheck � j� tem o mesmo
 if (this.temStatus(alvo, id)) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> j� est� ${def.nomePt.toLowerCase()}.`);
 }
 return { ok: false, motivo: "mesmo" };
 }
 // 3. Exclus�o rec�proca poison ? poison_toxic (PMDO PreventStatusCheck)
 if ((id === "poison" || id === "poison_toxic") && (this.temStatus(alvo, "poison") || this.temStatus(alvo, "poison_toxic"))) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> j� est� envenenado.`);
 }
 return { ok: false, motivo: "mesmo" };
 }
 // Normaliza statusMajor se statusAtual foi preenchido externamente com um major
 if (!alvo.statusMajor && alvo.statusAtual && STATUS_PMDO[alvo.statusAtual] && STATUS_PMDO[alvo.statusAtual].major) {
  alvo.statusMajor = alvo.statusAtual;
 }
 // 4. MajorStatus replace (ReplaceMajorStatusEvent): apenas um major substitui outro major.
 if (def.major && alvo.statusMajor) {
 const antigo = alvo.statusMajor;
 if (STATUS_PMDO[antigo]) {
 this.removerStatus(alvo, antigo, { silencioso: true });
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b>: <b>${this._nome(antigo).toUpperCase()}</b> foi substitu�do por <b>${def.nomePt.toUpperCase()}</b>!`);
 }
 }
 }
 // 5. Aplica
 // Sleepless (dump: ThisStatusGivenEvent): ao ser dado, remove sleep e yawning
 if (id === "sleepless") {
  if (this.temStatus(alvo, "sleep")) this.removerStatus(alvo, "sleep", { silencioso: true });
  if (alvo.volateis && alvo.volateis.yawning) this.removerStatus(alvo, "yawning", { silencioso: true });
 }
 const duracao = (Number.isFinite(Number(opcoes.counter)) && Number(opcoes.counter) > 0)
  ? Number(opcoes.counter)
  : def.counter;
 if (def.major) {
  alvo.statusMajor = id;
  alvo.statusAtual = id;
  alvo.statusCount = duracao;
 } else {
  if (!alvo.statusSecundarios || typeof alvo.statusSecundarios !== 'object') alvo.statusSecundarios = {};
  alvo.statusSecundarios[id] = { id, counter: duracao };
  this._syncStatusAtual(alvo);
 }
 alvo.statusTickCount = def.intensidade; // usado s� por poison/toxic (escala)
 // OnTurnStarts: sleep recem-aplicado nao perde contador no proprio turno.
 if (id === "sleep") alvo.statusRecemAplicado = true;
 alvo.statusAttackedThisTurn = false;
 alvo.paralyzeRecent = false; // PMDO: come�a "false", alterna por rodada
 // Registra o emoticon rec�m-aplicado � "pop" vence a rodada de �cones (como o currentEmote do PMDO)
 if (!Array.isArray(alvo.bumpEfeitos)) alvo.bumpEfeitos = [];
 alvo.bumpEfeitos = alvo.bumpEfeitos.filter(e => !(e.tipo === 'status' && e.id === id));
 alvo.bumpEfeitos.push({ tipo: 'status', id });
 alvo.emoticonBumpUntil = Date.now() + 1600;
 // Posicionamento can�nico: sleep troca a sprite para deitada; acordar volta para Idle
 if (id === "sleep" && typeof alvo.definirAnimacao === "function") {
 alvo.definirAnimacao("Sleep", { loop: true });
 }
 alvo._atualizarBadgeStatus?.();
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi <span style="color:${def.cor}"><b>${def.nomePt.toUpperCase()}</b></span>!`);
 }
 if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.onStatusAdded === 'function') {
  try { window.abilities.onStatusAdded(alvo, id, opcoes); } catch (_) {}
 }
 return { ok: true };
 }

 removerStatus(alvo, id, opcoes = {}) {
 if (!alvo) return false;
 // Somente remo��o expl�cita da semente (n�o major) � wake/thaw de majors n�o mexe na semente
 if (id === "leech_seed") return this._removerLeechSeed(alvo, opcoes);
 // Volateis vivem em alvo.volateis (nao no slot unico statusAtual)
 if (id && STATUS_PMDO[id] && STATUS_PMDO[id].volatil) return this.removerVolatil(alvo, id, opcoes);
 if (!alvo.statusMajor && alvo.statusAtual && STATUS_PMDO[alvo.statusAtual] && STATUS_PMDO[alvo.statusAtual].major) {
  alvo.statusMajor = alvo.statusAtual;
 }
 if (id && alvo.statusSecundarios && alvo.statusSecundarios[id]) {
  delete alvo.statusSecundarios[id];
  if (STATUS_PMDO[id] && STATUS_PMDO[id].ehCharge) alvo._chargePoseDefinida = null;
  this._syncStatusAtual(alvo);
  alvo._atualizarBadgeStatus?.();
  if (!opcoes.silencioso) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> nao esta mais ${this._nome(id).toLowerCase()}.`);
  }
  return true;
 }
 const alvoPrincipal = alvo.statusMajor || alvo.statusAtual;
 if (id && alvoPrincipal !== id) return false;
 const antigo = alvoPrincipal;
 if (!antigo) return false;
 if (alvo.statusMajor === antigo) {
  alvo.statusMajor = null;
  alvo.statusCount = 0;
  alvo.statusTickCount = 0;
  alvo.statusAttackedThisTurn = false;
  alvo.statusWalkedThisTurn = false;
  alvo.paralyzeRecent = false;
 } else if (alvo.statusSecundarios && alvo.statusSecundarios[antigo]) {
  delete alvo.statusSecundarios[antigo];
 } else {
  alvo.statusAtual = null;
  alvo.statusCount = 0;
 }
 // Charge: libera a pose de charge persistente
 if (STATUS_PMDO[antigo] && STATUS_PMDO[antigo].ehCharge) alvo._chargePoseDefinida = null;
 this._syncStatusAtual(alvo);
 // Acordar/degelar: volta para a Idle (PMDO Behavior: o Pok�mon volta ao comportamento normal)
 if ((antigo === "sleep" || antigo === "freeze") && typeof alvo.definirAnimacao === "function") {
 try { alvo.definirAnimacao(alvo.idleAnimName || "Idle", { loop: true, forcar: true }); alvo.animacaoAtual = alvo.idleAnimName || "Idle"; alvo.animacaoConcluida = false; alvo.travadoNoAtaque = false; } catch (e) { /* tolerate missing sprite */ }
 }
 alvo._atualizarBadgeStatus?.();
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> n�o est� mais ${this._nome(antigo).toLowerCase()}.`);
 }
 return true;
 }

 // =========================================================================
 // BIND / CLAMP / WRAP / SALT CURE (can�nico PMDO: CountDownState de 4 turnos + HPState 1/8 m�xHP/turno).
 // N�o � major status � coexiste com burn/poison; sem emoticon no dump (s� Salt Cure usa Skull_Tan).
 // =========================================================================
 aplicarVinculo(alvo, statusId, opcoes = {}) {
 if (!alvo || alvo.estaMorrendo) return { ok: false, motivo: "morto" };
 if (alvo.contaVinculo) {
 window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> j� est� preso!`);
 return { ok: false, motivo: "mesmo" };
 }
 alvo.contaVinculo = { statusId: String(statusId || 'bind'), restante: 4, hpState: Math.max(0, Number(opcoes && opcoes.hpState) || 0) };
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi preso por um v�nculo!`);
 return { ok: true };
 }

 removerVinculo(alvo, opcoes = {}) {
 if (!alvo || !alvo.contaVinculo) return false;
 alvo.contaVinculo = null;
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se libertou do v�nculo.`);
 return true;
 }

 _vinculoTick(alvo) {
 if (!alvo || alvo.estaMorrendo || !alvo.contaVinculo) return;
 const maxHP = this._maxHPDe(alvo);
 const dano = alvo.contaVinculo.hpState > 0 ? alvo.contaVinculo.hpState : Math.max(1, Math.floor(maxHP / 8));
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> do v�nculo.`);
 if (typeof alvo.receberDano === "function") alvo.receberDano(dano);
 alvo.contaVinculo.restante--;
 if (alvo.contaVinculo.restante <= 0) { this.removerVinculo(alvo, { silencioso: true }); window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se libertou do v�nculo.`); }
 }

 _aplicarLeechSeed(alvo, opcoes = {}) {
 const def = STATUS_PMDO.leech_seed;
 // TypeCheck (Grass � imune) � SameStatusCheck (semente j� plantada)
 if (this._ehImune(alvo, "leech_seed")) {
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> � imune a <b>Leech Seed</b>!`);
 return { ok: false, motivo: "tipo" };
 }
 if (alvo.leechSeedDe) {
 if (!opcoes.silencioso) window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> j� carrega uma semente parasita.`);
 return { ok: false, motivo: "mesmo" };
 }
 // Planta a semente (transfere via RemoteTransferStatus � confere ao hospedeiro a refer�ncia do plantador)
 alvo.leechSeedDe = opcoes.plantaSementeDe || null;
 alvo._atualizarBadgeStatus?.();
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi enraizado por uma semente parasita!`);
 }
 return { ok: true };
 }

 _removerLeechSeed(alvo, opcoes = {}) {
 if (!alvo || !alvo.leechSeedDe) return false;
 alvo.leechSeedDe = null;
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` A semente parasita de <b>${alvo.nome}</b> murchou.`);
 }
 return true;
 }

 // =========================================================================
 // VOLATEIS (Data/Status/<id>.json do PMDO 0.8.12)
 // Vivem em alvo.volateis para coexistir com o slot unico alvo.statusAtual.
 //   flinch    -> Counter 2, OnTurnStarts CountDownRemove, BeforeActions bloqueia
 //   taunted   -> Counter 15, OnTurnEnds CountDownRemove, TauntEvent sela categoria 3
 //   encore    -> Counter 5, OnTurnEnds CountDownRemove, MoveLockEvent LockOthers
 //   disable   -> sem contador, OnRefresh DisableEvent sela o SlotState escolhido
 //   yawning   -> Counter 3, OnTurnEnds CountDownEvent -> Remove + sleep Counter 10
 //   nightmare -> Counter 25, OnTurnEnds NightmareEvent 1/8 MaxHP enquanto dorme
 // =========================================================================
 _slotDeSkill(alvo, idSkill) {
  if (!alvo || !Array.isArray(alvo.equipadas)) return -1;
  const alvoNum = Number(idSkill);
  for (let i = 0; i < alvo.equipadas.length; i++) {
   const eq = alvo.equipadas[i];
   if (eq !== null && eq !== undefined && Number(eq) === alvoNum) return i;
  }
  return -1;
 }

 temVolatil(alvo, id) {
  return !!(alvo && alvo.volateis && alvo.volateis[id]);
 }

 // ForceMoveEvent (thrash/outrage/petal_dance): o golpe e forçado enquanto o
 // volatil estiver ativo. Sem o golpe no moveset o ator nao fica travado.
 acaoForcada(alvo) {
  const vol = alvo && alvo.volateis;
  if (!vol) return null;
  for (const id of STATUS_FURIA_IDS) {
   const def = STATUS_PMDO[id];
   if (!vol[id] || !def) continue;
   const skillId = def.forcaGolpe;
   return this._slotDeSkill(alvo, skillId) >= 0 ? skillId : null;
  }
  return null;
 }

 // Safeguard: BeforeStatusAdds ExceptInfiltratorStatusEvent -> StateStatusCheck
 // BadStatusState. Bloqueia status negativos; Infiltrator (ContextState das skills
 // 498/533) atravessa a protecao.
 _bloqueadoPorSafeguard(alvo, id, opcoes = {}) {
  if (!alvo || !alvo.volateis || !alvo.volateis.safeguard) return false;
  if (opcoes && opcoes.infiltrator) return false;
  if (opcoes && opcoes.atacante && typeof window !== 'undefined' && window.abilities
   && typeof window.abilities.hasInfiltrator === 'function' && window.abilities.hasInfiltrator(opcoes.atacante)) return false;
  return statusTemEstado(id, "bad");
 }

 // CantWalk do PMDO: vinculos (bind/wrap/clamp/salt_cure), bide, charge e os
 // volateis da 2a leva (immobilized/ingrain). Usado por IA, jogador e swap.
 naoPodeAndar(ator) {
  if (!ator) return false;
  if (ator.contaVinculo || ator.acumulaBiding) return true;
  if (typeof this.ehCharge === 'function' && this.ehCharge(ator)) return true;
  const vol = ator.volateis;
  if (vol) {
   for (const id of STATUS_FURIA_IDS) {
    const def = STATUS_PMDO[id];
    if (vol[id] && def && def.imobiliza) return true;
   }
  }
  return !!(vol && (vol.immobilized || vol.ingrain));
 }

 // SnapDashBackEvent (immobilized/ingrain OnActions): o DashAction.snapBack = true
 // faz a investida voltar ao tile de origem.
 snapDashBack(ator) {
  const vol = ator && ator.volateis;
  return !!(vol && (vol.immobilized || vol.ingrain));
 }

 _aplicarVolatil(alvo, id, opcoes = {}) {
  const def = STATUS_PMDO[id];
  if (!alvo || !def) return { ok: false, motivo: "invalido" };
  if (alvo.estaMorrendo) return { ok: false, motivo: "morto" };
  // Crafty Shield (EvadeCategoryEvent Category 3): bloqueia qualquer efeito de status.
  if (this.temStatus(alvo, 'crafty_shield')) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta protegido da magia de status!`);
   return { ok: false, motivo: 'crafty_shield' };
  }
  // Sleepless (PreventStatusCheck): bloqueia sleep e yawning.
  if (id === "yawning" && this.temStatus(alvo, "sleepless")) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta insone - nao consegue adormecer!`);
   return { ok: false, motivo: "sleepless" };
  }
  if (!alvo.volateis) alvo.volateis = {};
  // SameStatusCheck (BeforeStatusAdds de todos os volateis)
  if (alvo.volateis[id]) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> ja esta ${def.nomePt.toLowerCase()}.`);
   return { ok: false, motivo: "mesmo" };
  }
  // TypeCheck (immobilized.json): imune por tipo (Ghost).
  if (def.tipoImune && def.tipoImune.length && this._ehImune(alvo, id)) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> e imune a <b>${def.nomePt}</b>!`);
   return { ok: false, motivo: "tipo" };
  }
  // Safeguard (StateStatusCheck BadStatusState + ExceptInfiltratorStatusEvent):
  // bloqueia status negativos, a menos que o aplicador tenha Infiltrator.
  if (this._bloqueadoPorSafeguard(alvo, id, opcoes)) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta protegido pela Salvaguarda!`);
   return { ok: false, motivo: "safeguard" };
  }
  // yawning.json BeforeStatusAdds OKStatusCheck: falha se o alvo ja tem um MajorStatusState.
  if (id === "yawning" && statusTemEstado(alvo.statusAtual, "major")) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> nao pode ser sonolento agora.`);
   return { ok: false, motivo: "major" };
  }
  // Targeted (chasing/destiny_bond): o status guarda o outro lado do golpe
  // (StatusBattleEvent: origin = AffectTarget ? User : Target). Sem alvo vivo o
  // PMDO cancela a aplicacao (origin.Dead).
  const ehTargeted = !!(def.persegue || def.vinculoDestino);
  const alvoVinculo = opcoes.targeted || null;
  if (ehTargeted && (!alvoVinculo || alvoVinculo.estaMorrendo || alvoVinculo === alvo)) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(`<b>${alvo.nome}</b> nao encontrou um alvo para o vinculo.`);
   return { ok: false, motivo: "sem_alvo" };
  }

  const reg = {
   counter: (Number.isFinite(Number(opcoes.counter)) && Number(opcoes.counter) > 0) ? Number(opcoes.counter) : def.counter,
   _contadoNesteTurno: false
  };
  if (ehTargeted) reg.alvo = alvoVinculo;
  if (id === "encore" || id === "disable") {
   let slot = Number.isFinite(Number(opcoes.slot)) ? Number(opcoes.slot) : Number(alvo._ultimoSlotUsado);
   if (id === "disable" && !Number.isFinite(slot)) {
    // DisableBattleEvent: sem last_used_move_slot, sorteia um slot habilitado
    const possiveis = [];
    for (let i = 0; i < (alvo.equipadas || []).length; i++) {
     const eq = alvo.equipadas[i];
     if (eq !== null && eq !== undefined) possiveis.push(i);
    }
    slot = possiveis.length ? possiveis[Math.floor(Math.random() * possiveis.length)] : 0;
   }
   reg.slot = Number.isFinite(slot) ? slot : null;
  }
  alvo.volateis[id] = reg;

  // flinch.json OnStatusAdds: StatusEmoteEvent com Anim "Emote_Exclaim" (NeedSelf)
  if (id === "flinch" && window.effectManager && typeof window.effectManager.playEffect === "function") {
   try {
    let ancora = null;
    if (window.render && typeof window.render.getHeadAnchor === "function") ancora = window.render.getHeadAnchor(alvo);
    const cx = ancora ? Math.round(ancora.x) : Math.round((Number(alvo.pixelX) || 0) + 12);
    const cy = ancora ? Math.round(ancora.y - 12) : Math.round((Number(alvo.pixelY) || 0) - 4);
    window.effectManager.playEffect("Emote_Exclaim", { x: cx, y: cy, dir: alvo.linha || 2, delay: 0 });
   } catch (_) { }
  }

  // Emoticon pop (mesmo pipeline do currentEmote do PMDO)
  if (!Array.isArray(alvo.bumpEfeitos)) alvo.bumpEfeitos = [];
  alvo.bumpEfeitos = alvo.bumpEfeitos.filter(e => !(e.tipo === 'status' && e.id === id));
  alvo.bumpEfeitos.push({ tipo: 'status', id });
  alvo.emoticonBumpUntil = Date.now() + 1600;
  alvo._atualizarBadgeStatus?.();
  if (!opcoes.silencioso) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> ficou <span style="color:${def.cor}"><b>${def.nomePt.toUpperCase()}</b></span>!`);
  }
  return { ok: true };
 }

 removerVolatil(alvo, id, opcoes = {}) {
  if (!alvo || !alvo.volateis || !alvo.volateis[id]) return false;
  delete alvo.volateis[id];
  alvo._atualizarBadgeStatus?.();
  if (!opcoes.silencioso) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> nao esta mais ${this._nome(id).toLowerCase()}.`);
  }
  return true;
 }

 // Consulta usada pela IA e pelo jogador antes de escolher/executar um golpe.
 // TauntEvent (categoria 3) / MoveLockEvent (LockOthers) / DisableEvent (slot).
 podeUsarSkill(alvo, idSkill) {
  const vol = alvo && alvo.volateis;
  if (!vol) return { pode: true };
  const idNum = Number(idSkill);
  const slot = this._slotDeSkill(alvo, idNum);
  // AttackOnlyEvent (thrash/outrage/petal_dance): so golpes de ataque.
  for (const id of STATUS_FURIA_IDS) {
   const def = STATUS_PMDO[id];
   if (!vol[id] || !def || !def.soAtaque || idNum === 0) continue;
   const fichaFuria = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
    ? window.skillDataBank.obterFichaTecnica(idNum) : null;
   if (fichaFuria && Number(fichaFuria.category) === 3) return { pode: false, motivo: id };
  }
  if (vol.taunted && idNum !== 0) {
   const ficha = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function')
    ? window.skillDataBank.obterFichaTecnica(idNum) : null;
   if (ficha && Number(ficha.category) === 3) return { pode: false, motivo: "taunted" };
  }
  if (vol.encore && vol.encore.slot !== null && slot >= 0 && slot !== vol.encore.slot) {
   return { pode: false, motivo: "encore" };
  }
  if (vol.disable && vol.disable.slot !== null && slot >= 0 && slot === vol.disable.slot) {
   return { pode: false, motivo: "disable" };
  }
  return { pode: true };
 }

 // OnTurnEnds dos volateis + reset da contagem de turno do flinch (OnTurnStarts).
 // Devolve true quando aplicou um status major NOVO neste tick (sleep do yawning):
 // esse status nao pode perder um turno no mesmo OnTurnEnds em que nasceu.
 _tickVolateis(alvo) {
  const vol = alvo && alvo.volateis;
  if (!vol) return false;
  let recemAplicado = false;
  // OnTurnStarts so conta uma vez por turno do ator; o reset vale para o proximo turno.
  if (vol.flinch) vol.flinch._contadoNesteTurno = false;

  // CountDownEvent dos golpes de furia: 3 -> 2 -> 1 -> 0, depois RemoveEvent
  // e GiveStatusEvent confuse (CountDownState 10). O sinal de "recem aplicado"
  // evita que o confuse perca um turno no proprio tick em que nasceu.
  for (const id of STATUS_FURIA_IDS) {
   const reg = vol[id];
   if (!reg) continue;
   reg.counter = (Number(reg.counter) || 0) - 1;
   if (reg.counter > 0) continue;
   const def = STATUS_PMDO[id];
   delete vol[id];
   const vira = def && def.viraAoFim;
   if (vira && STATUS_PMDO[vira]) {
    const r = this.aplicarStatus(alvo, vira, { counter: STATUS_PMDO[vira].counter });
    if (r && r.ok) recemAplicado = true;
   }
  }

  // NightmareEvent: dano 1/Denominator do MaxHP apenas enquanto o alvo dorme;
  // depois o CountDownRemoveEvent decrementa o contador.
  if (vol.nightmare) {
   if (alvo.statusAtual === "sleep" && !alvo.estaMorrendo) {
    const maxHP = this._maxHPDe(alvo);
    const den = Math.max(1, Number(STATUS_PMDO.nightmare.drenaDormindo) || 8);
    const dano = Math.max(1, Math.floor(maxHP / den));
    this._aplicarDanoStatus(alvo, dano, "pesadelo");
   }
   vol.nightmare.counter--;
   if (vol.nightmare.counter <= 0) this.removerVolatil(alvo, "nightmare", { silencioso: false });
  }

  // CountDownEvent do yawning: ao zerar, RemoveEvent + GiveStatusEvent sleep Counter 10.
  if (vol.yawning) {
   vol.yawning.counter--;
   if (vol.yawning.counter <= 0) {
    const sleepCount = Math.max(1, Number(STATUS_PMDO.yawning.viraSleep) || 10);
    delete vol.yawning;
    const r = this.aplicarStatus(alvo, "sleep", { counter: sleepCount });
    recemAplicado = !!(r && r.ok);
   }
  }

  for (const id of ["taunted", "encore"]) {
   const reg = vol[id];
   if (!reg) continue;
   reg.counter--;
   if (reg.counter <= 0) this.removerVolatil(alvo, id, { silencioso: false });
  }
  // ingrain OnTurnEnds FractionHealEvent (HPFraction 6) antes do CountDown.
  if (vol.ingrain && !alvo.estaMorrendo) {
   const maxHP = this._maxHPDe(alvo);
   const den = Math.max(1, Number(STATUS_PMDO.ingrain.curaDenominador) || 6);
   this.curarAlvo(alvo, Math.max(1, Math.floor(maxHP / den)));
  }
  // 2a leva: CountDownRemoveEvent de fim de rodada. safeguard.json usa
  // OnTurnStarts; neste motor a rodada inteira serve de barreira (ver cabecalho).
  for (const id of ["immobilized", "ingrain", "chasing", "enraged", "exposed", "follow_me", "destiny_bond", "decoy", "safeguard",
                    "sure_shot", "counter", "mirror_coat", "metal_burst", "area_counter", "magic_coat", "invisible", "endure", "blinker"]) {
   const reg = vol[id];
   if (!reg) continue;
   reg.counter--;
   if (reg.counter <= 0) this.removerVolatil(alvo, id, { silencioso: false });
  }
  // disable.json nao tem CountDownState: dura ate ser removido por evento.
  return recemAplicado;
 }

 // AfterBeingHits (canonico PMDC): enraged (OnHitEvent RequireDamage ->
 // StatusStackBattleEvent mod_attack +1), destiny_bond (DestinyBondEvent ->
 // replica o dano no TargetChar) e mini_counter (CounterCategoryEvent ->
 // reflete o dano no atacante). Apenas dano de golpe (opcoes.atacante);
 // DoT de status/terreno nao dispara AfterBeingHits.
 aoReceberDano(entidade, qtd, opcoes = {}) {
  const dano = Math.max(0, Number(qtd) || 0);
  if (!entidade || entidade.estaMorrendo || dano <= 0) return;
  const vol = entidade.volateis;
  const atacante = opcoes && opcoes.atacante ? opcoes.atacante : null;

  // AfterBeingHits -> CounterCategoryEvent / ReflectAllEvent (canonico PMDO 0.8.12):
  // counter (fisico 2/1), mirror_coat (especial 2/1), metal_burst (tudo 1/1),
  // area_counter (tudo 1/1) e mini_counter (tudo 1/1). Todos consomem o status
  // via CountDownRemoveEvent. Guarda de reentrancia evita reflexo em cadeia.
  if (atacante && atacante !== entidade && !atacante.estaMorrendo && !window.__reflectEmAndamento) {
   const categoria = Number(opcoes.categoria ?? opcoes.category ??
    (opcoes.dadosGolpe && opcoes.dadosGolpe.category) ??
    (opcoes.ficha && opcoes.ficha.category) ?? window.ultimaCategoriaGolpe ?? 1);
   let escolhido = null;
   for (const id of ['metal_burst', 'counter', 'mirror_coat', 'area_counter', 'mini_counter']) {
    const def = STATUS_PMDO[id];
    if (!def || !(vol && vol[id])) continue;
    if (def.refleteFisico && categoria !== 1) continue;
    if (def.refleteEspecial && categoria !== 2) continue;
    escolhido = id;
    break;
   }
   if (escolhido) {
    const fator = Number(STATUS_PMDO[escolhido].refleteFisico || STATUS_PMDO[escolhido].refleteEspecial ||
     STATUS_PMDO[escolhido].refleteTudo || 1);
    const reflexo = Math.max(1, Math.floor(dano * fator));
    window.__reflectEmAndamento = true;
    try {
     window.hud?.enviarMensagemLog(`<b>${atacante.nome || 'Alvo'}</b> recebeu <b>${STATUS_PMDO[escolhido].nomePt}</b> (${reflexo})!`);
     try {
      if (window.effectManager && typeof window.effectManager.playEffect === 'function') {
       const cx = Math.round((Number(atacante.pixelX) || 0) + 12);
       const cy = Math.round((Number(atacante.pixelY) || 0) + 12);
       window.effectManager.playEffect('Hit_Neutral', { x: cx, y: cy, dir: atacante.linha || 2, delay: 0 });
      }
     } catch (_) { }
     if (typeof atacante.receberDano === 'function') {
      atacante.receberDano(reflexo, {});
     } else if (typeof atacante._setHP === 'function') {
      atacante._setHP(atacante, Math.max(0, (atacante.hpAtual || 0) - reflexo));
     }
     this.removerVolatil(entidade, escolhido, { silencioso: true });
    } catch (_) { } finally { window.__reflectEmAndamento = false; }
   }
  }

  if (!vol) return;
  if (!atacante) return;
  // enraged.json AfterBeingHits OnHitEvent (RequireDamage true, Chance 100)
  if (vol.enraged && window.statStageEngine && typeof window.statStageEngine.aplicarEstagio === 'function') {
   try { window.statStageEngine.aplicarEstagio(entidade, 'atk', 1, {}); } catch (_) {}
  }
  // destiny_bond.json AfterBeingHits DestinyBondEvent: o dano tambem atinge o
  // alvo do status (TargetChar). Guarda de reentrancia: o dano replicado nao
  // dispara outro bond da mesma cadeia.
  if (vol.destiny_bond && vol.destiny_bond.alvo && !window.__destinyBondEmAndamento) {
   window.__destinyBondEmAndamento = true;
   const alvoBond = vol.destiny_bond.alvo;
   try {
    window.hud?.enviarMensagemLog(`<b>${alvoBond.nome}</b> sofreu o dano do Vinculo do Destino!`);
    // VFX do reflexo: a particula Destiny_Bond estoura sobre o alvo do vinculo
    // no instante em que o dano replicado e aplicado. O C# canonico so chama
    // InflictDamage (log + Hurt), mas a leitura visual do vinculo usa a mesma
    // particula da skill para o jogador enxergar de onde veio o dano.
    try {
     if (window.effectManager && typeof window.effectManager.playEffect === 'function') {
      const cx = Math.round((Number(alvoBond.pixelX) || 0) + 12);
      const cy = Math.round((Number(alvoBond.pixelY) || 0) + 12);
      window.effectManager.playEffect('Destiny_Bond', { x: cx, y: cy, dir: alvoBond.linha || 2, delay: 0 });
     }
    } catch (_) { }
    alvoBond.receberDano(dano, {});
   } catch (_) { } finally { window.__destinyBondEmAndamento = false; }
  }
  // grudge.json AfterBeingHits GrudgeEvent: atacante inimigo, dano > 0 e
  // UsageSlot de golpe valido (> DEFAULT_ATTACK_SLOT e < MAX_SKILL_SLOTS).
  // opcoes.slot prevalece; na ausencia, _ultimoSlotUsado aproxima o slot.
  if (vol.grudge && this._ehInimigoDe(atacante, entidade)) {
   const bruto = (opcoes && opcoes.slot !== undefined && opcoes.slot !== null)
    ? Number(opcoes.slot) : Number(atacante._ultimoSlotUsado);
   const slot = Number.isFinite(bruto) ? bruto : -1;
   if (slot > 0 && slot < 4) this._drenarPPGrudge(atacante);
  }
 }

 // DeductCharges(-1, 3) do GrudgeEvent: todos os slots do atacante perdem 3 PP.
 _drenarPPGrudge(atacante) {
  if (!atacante || !Array.isArray(atacante.equipadas)) return;
  const ss = window.skillSchema;
  for (const idSkill of atacante.equipadas) {
   if (idSkill == null) continue;
   const atual = (ss && typeof ss.obterSlotSkill === 'function')
    ? Number(ss.obterSlotSkill(atacante, Number(idSkill)).charges)
    : Number(atacante.skillCharges && atacante.skillCharges[idSkill]);
   if (!Number.isFinite(atual)) continue;
   const novo = Math.max(0, atual - 3);
   if (ss && typeof ss.definirSlotSkill === 'function') {
    ss.definirSlotSkill(atacante, Number(idSkill), { charges: novo });
   } else {
    if (!atacante.skillCharges) atacante.skillCharges = {};
    atacante.skillCharges[idSkill] = novo;
   }
  }
 }

 // OnWalks (canonico StatusEffect.TargetPassive):
 //  - destiny_bond: RemoveEvent (o vinculo termina quando o portador anda);
 //  - chasing: PursuitEvent no perseguido -> chaser warpa para 1 tile dele.
 aoMover(ator) {
  if (!ator || ator.estaMorrendo) return;
  const vol = ator.volateis;
  if (vol && vol.destiny_bond) this.removerVolatil(ator, 'destiny_bond', { silencioso: false });
  if (window.__perseguicaoEmAndamento) return;
  const perseguidores = this._entidadesCombate().filter((e) =>
   e && e !== ator && e.volateis && e.volateis.chasing && e.volateis.chasing.alvo === ator);
  if (!perseguidores.length) return;
  window.__perseguicaoEmAndamento = true;
  try {
   for (const chaser of perseguidores) {
    const dist = Math.max(Math.abs((chaser.gridX || 0) - (ator.gridX || 0)), Math.abs((chaser.gridY || 0) - (ator.gridY || 0)));
    if (dist <= 1) continue;
    // AnchorState (ingrain) impede o warp (PursuitEvent: MSG_CHASE_ANCHOR).
    if (chaser.volateis && chaser.volateis.ingrain) continue;
    const DIRECOES = [[0, 1], [1, 1], [1, 0], [1, -1], [0, -1], [-1, -1], [-1, 0], [-1, 1]];
    let destino = null;
    for (const d of DIRECOES) {
     const x = (ator.gridX || 0) + d[0];
     const y = (ator.gridY || 0) + d[1];
     const chaoOk = !window.dungeon || typeof window.dungeon.verificarChaoCaminhavel !== 'function'
      || window.dungeon.verificarChaoCaminhavel(x, y, chaser);
     if (!chaoOk) continue;
     if (typeof chaser.podeMoverPara === 'function' && !chaser.podeMoverPara(x, y)) continue;
     destino = { x, y };
     break;
    }
    if (!destino) continue;
    const ok = (typeof chaser.moverPara === 'function') ? chaser.moverPara(destino.x, destino.y, { forcar: true, semOnWalk: true }) : false;
    if (ok) window.hud?.enviarMensagemLog(`<b>${chaser.nome}</b> perseguiu <b>${ator.nome}</b>!`);
   }
  } catch (_) { } finally { window.__persegicaoEmAndamento = false; }
 }

 // BeforeExplosions DrawAttackEvent (follow_me/decoy): redireciona o alvo do
 // golpe para o portador do status. follow_me exige atacante inimigo do portador
 // e alvo original amigo (DrawFrom Friend, TargetAlignments Foe); decoy pega
 // qualquer ataque contra quem esta no raio 1 (DrawFrom Foe|Friend).
 redirecionarAlvo(atacante, alvo, ficha) {
  if (!atacante || !alvo || alvo === atacante) return alvo;
  const alin = (window.skillSchema && typeof window.skillSchema.obterTargetAlignments === 'function')
   ? Number(window.skillSchema.obterTargetAlignments(ficha))
   : Number((ficha && ficha.targetAlignments != null) ? ficha.targetAlignments : 4);
  if (!(alin & 4)) return alvo; // precisa poder atingir Foe
  let melhor = null, melhorD = Infinity;
  for (const dono of this._entidadesCombate()) {
   if (!dono || dono === atacante || dono === alvo || dono.estaMorrendo) continue;
   const vol = dono.volateis;
   if (!vol || (!vol.follow_me && !vol.decoy)) continue;
   const raio = vol.follow_me ? Math.max(1, Number(STATUS_PMDO.follow_me.redireciona) || 3)
    : Math.max(1, Number(STATUS_PMDO.decoy.redireciona) || 1);
   // follow_me: so ataques de inimigos do portador.
   if (vol.follow_me && !this._ehInimigoDe(atacante, dono)) continue;
   const alvoAmigo = (dono !== alvo) && !this._ehInimigoDe(dono, alvo);
   const alvoInimigo = this._ehInimigoDe(dono, alvo);
   const aceita = vol.follow_me ? alvoAmigo : (alvoAmigo || alvoInimigo);
   if (!aceita) continue;
   const d = Math.max(Math.abs((dono.gridX || 0) - (alvo.gridX || 0)), Math.abs((dono.gridY || 0) - (alvo.gridY || 0)));
   if (d <= raio && d < melhorD) { melhor = dono; melhorD = d; }
  }
  if (melhor) {
   window.hud?.enviarMensagemLog(`<b>${melhor.nome}</b> chamou a atencao e recebeu o ataque!`);
   return melhor;
  }
  return alvo;
 }

 _inimigoMaisProximo(foco, alcance) {
 // Fontes de dreno: quem � "inimigo" de `foco` (o l�der sempre conta; inimigos contam para o l�der)
 const candidatos = [];
 const lider = (typeof window !== "undefined") && (window.player || window.player);
 const souInimigo = !!(typeof window !== "undefined" && window.listaInimigos && window.listaInimigos.includes(foco));
 if (souInimigo && lider && !lider.estaMorrendo) candidatos.push(lider);
 if (!souInimigo && Array.isArray(window.listaInimigos)) {
 for (const e of window.listaInimigos) if (e && !e.estaMorrendo) candidatos.push(e);
 }
 let melhor = null, melhorD = Infinity;
 for (const e of candidatos) {
 const d = Math.max(Math.abs((foco.gridX || 0) - (e.gridX || 0)), Math.abs((foco.gridY || 0) - (e.gridY || 0)));
 if (d <= alcance && d < melhorD) { melhor = e; melhorD = d; }
 }
 return melhor;
 }

 _leechSeedTick(alvo) {
 if (!alvo || alvo.estaMorrendo || !alvo.leechSeedDe) return;
 const maxHP = this._maxHPDe(alvo);
 const dreno = Math.max(1, Math.floor(maxHP / 12)); // LeechSeedEvent HPFraction=12

 // Sem oponente a at� 4 tiles ? a semente murcha (remove o status, can�nico)
 const foe = this._inimigoMaisProximo(alvo, 4);
 if (!foe) { this._removerLeechSeed(alvo); return; }

 // Drena HP do hospedeiro e entrega ao plantador (planter/drains via LeechSeedEvent)
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> foi drenado por uma semente parasita!`);
 if (typeof alvo.receberDano === "function") alvo.receberDano(dreno);
 const plantador = alvo.leechSeedDe;
 if (plantador && !plantador.estaMorrendo) {
 this.curarAlvo(plantador, dreno);
 }
 }

 // A cura por qualquer meio (itens e afins) � o veneno corta a recupera��o pela metade (PMDO RestoreHPMultEvent)
 ajustarCura(alvo, quantidade, origem) {
 const contextoIq = { quantidade: Math.floor(Number(quantidade) || 0), origem: origem || '' };
 if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
  window.iqSkillsHooks.aplicar('ajustarCura', alvo, contextoIq);
 }
 const q = Math.max(0, Math.trunc(Number(contextoIq.quantidade) || 0));
 if (alvo && alvo.statusAtual && (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic")) {
 return Math.max(1, Math.floor(q / 2));
 }
 return q;
 }

 // canonico PMDO (Data/SystemFX/Heal.json -> HealFX): toca em TODA cura aplicada
 // (RestoreHP do RogueEssence -> ProcessBattleFX(HealFX))
 _tocarHealFx(alvo) {
 if (window.effectManager && typeof window.effectManager.playHealFx === "function") {
 try { window.effectManager.playHealFx(alvo); } catch (e) { /* nunca quebra a cura */ }
 }
 }

 // Decrementa o contador de biding; ao zerar, libera o Bide automaticamente
 _bidingTick(alvo) {
  if (!alvo || alvo.estaMorrendo || !alvo.acumulaBiding) return;
  alvo.acumulaBiding.restante--;
  if (alvo.acumulaBiding.restante <= 0) this._soltarBiding(alvo);
 }

 // Libera o Bide armazenado automaticamente (UnleashEvent canônico)
 _soltarBiding(alvo) {
  const acumulo = Math.max(0, Number(alvo.acumulaBiding && alvo.acumulaBiding.hp) || 0);
  alvo.acumulaBiding = null;
  if (alvo.estaMorrendo) return;
  if (acumulo <= 0) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> abriu o Bide, mas nao havia energia!`);
   return;
  }
  const alvoBide = (typeof window !== 'undefined' && typeof window.alvoNaVisaoDoOlhar === 'function') ? window.alvoNaVisaoDoOlhar(alvo) : null;
  const inimigoAlvo = alvoBide || (Array.isArray(window.listaInimigos) ? window.listaInimigos.find(e => e && !e.estaMorrendo) : null);
  if (!inimigoAlvo) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> liberou BIDE, mas nao ha alvo!`);
   return;
  }
  const ficha = (window.skillDataBank && typeof window.skillDataBank.obterFichaTecnica === 'function') ? window.skillDataBank.obterFichaTecnica(117) : null;
  const dadosDin = { ...(ficha || { nome: 'Bide', internalName: 'bide', element: 'normal', category: 1, basePower: 0, strikes: 1 }), basePower: Math.max(1, acumulo * 2), ehBideDinamico: acumulo };
  if (window.skillLogicEngine && typeof window.skillLogicEngine.calcularDanoDeStrike === 'function') {
   const dano = window.skillLogicEngine.calcularDanoDeStrike(alvo, dadosDin, inimigoAlvo);
   if (typeof inimigoAlvo.receberDano === 'function') {
    inimigoAlvo.receberDano(dano);
    window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> liberou BIDE! <b>${inimigoAlvo.nome}</b> sofreu ${dano}!`);
   }
  }
 }
  // Cura universal por entidade (l�der usa window.heroiHP; inimigo usa alvo.hp) � can�nico RestoreHPMultEvent
 curarAlvo(alvo, quantidade) {
  if (!alvo || alvo.estaMorrendo) return 0;
  const efetivo = this.ajustarCura(alvo, quantidade);
  if (efetivo <= 0) return 0;
  // Fonte de verdade do HP: hpAtual (Personagem). heroiHP/hp ficam de espelho
  // para o HUD e para o codigo legado, sempre sincronizados.
  const maxHP = (typeof alvo.obterVidaMaxima === "function") ? alvo.obterVidaMaxima() : (alvo.hpMaximo || 45);
  let atual = (typeof alvo._hpAtualDe === "function")
    ? Math.max(0, Number(alvo._hpAtualDe(alvo)) || 0)
    : Math.max(0, Number(alvo.hpAtual) || Number(alvo.hp) || 0);
  // Defesa contra dessincronia do líder (ex.: revive/restauração parcial):
  // evita curar "a partir de 0" quando o HUD/global ainda tem HP válido.
  if (typeof window !== "undefined" && alvo === window.player && typeof window.heroiHP === "number" && !alvo.estaMorrendo) {
    const g = Math.max(0, Number(window.heroiHP) || 0);
    if (g > atual) atual = g;
  }
  if (atual >= maxHP) return 0;
  const novo = Math.min(maxHP, atual + efetivo);
  const aplicado = novo - atual;
  if (aplicado <= 0) return 0;
  if (typeof alvo._setHP === "function") {
    try { alvo._setHP(alvo, novo); } catch (_) { alvo.hpAtual = novo; alvo.hp = novo; if (typeof window !== "undefined" && alvo === window.player) window.heroiHP = novo; }
  } else {
    alvo.hpAtual = novo;
    alvo.hp = novo;
    if (typeof window !== "undefined" && alvo === window.player) window.heroiHP = novo;
  }
  if (typeof window !== "undefined") {
    let ancora = null;
    try {
      if (window.render && typeof window.render.getHeadAnchor === 'function') ancora = window.render.getHeadAnchor(alvo);
    } catch (_) { }
    if (!Array.isArray(window.danosFlutuantes)) window.danosFlutuantes = [];
    window.danosFlutuantes.push({
      x: ancora ? ancora.x : (alvo.pixelX || 0) + 12,
      y: ancora ? ancora.y - 2 : (alvo.pixelY || 0) - 4,
      texto: '+' + aplicado,
      cor: '#8affa0',
      opacidade: 1,
      vidaMaximaTicks: 60
    });
  }
  this._tocarHealFx(alvo);
  return aplicado;
}

  // Pode agir? (SleepEvent / FreezeEvent / ParalysisEvent do BeforeActions)
 podeAgir(alvo, opcoes = {}) {
 if (!alvo) return { pode: true };
 // flinch.json: BeforeActions PreventActionEvent [2, 0] bloqueia Skill/Throw.
 // O Counter 2 e decrementado no OnTurnStarts (uma vez por turno do ator):
 // 2 -> 1 bloqueia esta acao; no proximo turno 1 -> 0 remove e age.
 const vol = alvo.volateis;
 if (vol && vol.flinch) {
  if (!vol.flinch._contadoNesteTurno) {
   vol.flinch._contadoNesteTurno = true;
   vol.flinch.counter = (Number(vol.flinch.counter) || 0) - 1;
  }
  if ((Number(vol.flinch.counter) || 0) > 0) {
   if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> recuou e nao conseguiu agir!`);
   return { pode: false, motivo: "flinch" };
  }
  delete vol.flinch;
 }
  if (this.temStatus(alvo, "sleep") && !opcoes.ignoraSleep) {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta adormecido...`);
    return { pode: false, motivo: "sleep" };
  }
  if (this.temStatus(alvo, "freeze") && !opcoes.ignoraFreeze) {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta congelado!`);
    return { pode: false, motivo: "freeze" };
  }
  if (this.temStatus(alvo, "paused")) {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta pausado e nao consegue agir!`);
    return { pode: false, motivo: "paused" };
  }
  if (this.temStatus(alvo, "paralyze")) {
    if (alvo.paralyzeRecent) {
      if (!opcoes.silencioso) {
        window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta paralisado e nao consegue agir!`);
        if (typeof window !== 'undefined') {
          const cx = Math.round((Number(alvo.pixelX) || 0) + 12);
          const cy = Math.round((Number(alvo.pixelY) || 0) + 12);
          try { if (window.effectManager && typeof window.effectManager.playEffect === 'function') window.effectManager.playEffect('Spark', { x: cx, y: cy, dir: alvo.linha || 2, delay: 0 }); } catch (_) {}
          try { if (window.audio && typeof window.audio.tocarSFX === 'function') window.audio.tocarSFX('DUN_Paralyzed'); } catch (_) {}
        }
      }
      return { pode: false, motivo: "paralyze" };
    }
  }
  return { pode: true };
 }
 _podeAgirLegadoInativo() {
 const id = alvo.statusAtual;
  if (id === "sleep" && opcoes.ignoraSleep) return { pode: true };
  if (id === "sleep") {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> est� adormecido...`);
 return { pode: false, motivo: "sleep" };
 }
  if (id === "freeze" && opcoes.ignoraFreeze) return { pode: true };
  if (id === "freeze") {
    if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> est� congelado!`);
 return { pode: false, motivo: "freeze" };
 }
 // paused.json: BeforeActions -> PreventActionEvent (Actions [2, 0]) bloqueia qualquer acao
 if (id === "paused") {
  if (!opcoes.silencioso) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta pausado e nao consegue agir!`);
 return { pode: false, motivo: "paused" };
 }
 if (id === "paralyze") {
 // PMDO AlternateParalysisEvent: alterna Recencia a cada rodada - quando Recent=true, nao age
 if (alvo.paralyzeRecent) {
 if (!opcoes.silencioso) {
 window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> esta paralisado e nao consegue agir!`);
 // PMDO BeforeActions -> ParalysisEvent: StaticAnim "Spark" no alvo + SFX DUN_Paralyzed
 if (typeof window !== 'undefined') {
 const cx = Math.round((Number(alvo.pixelX) || 0) + 12);
 const cy = Math.round((Number(alvo.pixelY) || 0) + 12);
 try { if (window.effectManager && typeof window.effectManager.playEffect === 'function') window.effectManager.playEffect('Spark', { x: cx, y: cy, dir: alvo.linha || 2, delay: 0 }); } catch (_) {}
 try { if (window.audio && typeof window.audio.tocarSFX === 'function') window.audio.tocarSFX('DUN_Paralyzed'); } catch (_) {}
 }
 }
 return { pode: false, motivo: "paralyze" };
 }
 }
 return { pode: true };
 }

 // DoT de queimadura e veneno pelo ataque conclu�do � equivalente ao
 // AfterActions -> PoisonEvent/PoisonSingleEvent do PMDO.
 // Devolve a quantidade de dano infligido ao pr�prio atacante.
 // PoisonHealState (canonico do intrinsic poison_heal): enquanto envenenado,
 // cura 1/8 do HP maximo por tick e o veneno nao causa dano.
 _temPoisonHeal(alvo) {
 return !!(alvo && typeof window !== 'undefined' && window.abilities
   && typeof window.abilities.intrinsicOf === 'function'
   && window.abilities.intrinsicOf(alvo) === 'poison_heal');
 }
 _curarPoisonHeal(alvo) {
 // Cura direta: PoisonHealState ignora a reducao de cura do veneno (ajustarCura).
 const maxHP = this._maxHPDe(alvo);
 const atual = (typeof alvo._hpAtualDe === 'function')
   ? Math.max(0, Number(alvo._hpAtualDe(alvo)) || 0)
   : Math.max(0, Number(alvo.hpAtual) || 0);
 if (atual >= maxHP) return 0;
 const novo = Math.min(maxHP, atual + Math.max(1, Math.floor(maxHP / 8)));
 const aplicado = novo - atual;
 if (typeof alvo._setHP === 'function') alvo._setHP(alvo, novo);
 else {
 alvo.hpAtual = novo; alvo.hp = novo;
 if (typeof window !== 'undefined' && alvo === window.player) window.heroiHP = novo;
 }
 return aplicado;
 }

 registrarAgressao(alvo) {
 if (!alvo || !alvo.statusAtual) return 0;
 const maxHP = this._maxHPDe(alvo);

 if (alvo.statusAtual === "burn") {
 // PMDO can�nico: BurnEvent s� fere no fim de turnos com ataque (AttackedThisTurnState).
 // Aqui apenas registramos que o atacante agiu � o dano real vem no tickFimDaRodada.
 alvo.statusAttackedThisTurn = true;
 return 0;
 }
 if (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") {
 if (this._temPoisonHeal(alvo)) { this._curarPoisonHeal(alvo); alvo.statusAttackedThisTurn = true; return 0; }
 const count = Math.max(2, alvo.statusTickCount | 0);
 const dano = Math.max(1, Math.floor((maxHP * count) / 16));
 this._aplicarDanoStatus(alvo, dano, alvo.statusAtual === "poison_toxic" ? "gravemente envenenado" : "envenenado");
 alvo.statusAttackedThisTurn = true;
 // Escalonamento do Toxic: dobra a intensidade (at� 1 de HP perdido por a��o)
 if (alvo.statusAtual === "poison_toxic" && alvo.statusTickCount < 16) {
 alvo.statusTickCount = Math.min(16, (alvo.statusTickCount | 0) * 2);
 }
 return dano;
 }
 return 0;
 }

 // Marca passos para fins de tick de veneno (o PMDO usa WalkedThisTurnState)
 // PMDO OnWalks ? PoisonSingleEvent: andar com veneno TAMB�M d� dano
 registrarMovimento(alvo) {
 if (!alvo || !alvo.statusAtual) return;
 alvo.statusWalkedThisTurn = true;
 if (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") {
 if (this._temPoisonHeal(alvo)) { this._curarPoisonHeal(alvo); return; }
 const maxHP = this._maxHPDe(alvo);
 const count = Math.max(2, alvo.statusTickCount | 0);
 const dano = Math.max(1, Math.floor((maxHP * count) / 16));
 this._aplicarDanoStatus(alvo, dano, alvo.statusAtual === "poison_toxic" ? "gravemente envenenado" : "envenenado");
 if (alvo.statusAtual === "poison_toxic" && alvo.statusTickCount < 16) {
 alvo.statusTickCount = Math.min(16, (alvo.statusTickCount | 0) * 2);
 }
 }
 }

 // FollowUpEvent (canonico PMDC): lista unica de entidades vivas do combate.
 _entidadesCombate() {
  const vistos = new Set();
  const saida = [];
  const adicionar = (e) => {
   if (e && !vistos.has(e) && !e.estaMorrendo) { vistos.add(e); saida.push(e); }
  };
  adicionar(window.player);
  adicionar(window.pika);
  adicionar(window.parceiro);
  for (const e of (window.listaAliados || [])) adicionar(e);
  for (const e of (window.listaInimigos || [])) adicionar(e);
  return saida;
 }

 // Matchup Foe do PMDO (Alignment): lados opostos do combate.
 _ehInimigoDe(a, b) {
  if (!a || !b || a === b) return false;
  return Boolean(a.ehInimigo) !== Boolean(b.ehInimigo);
 }

 // Retaliate/Pledges: quando um inimigo dentro do raio acerta um golpe com dano > 0,
 // o portador do status revida. Um follow-up nunca dispara outro (tag FollowUp do PMDO).
 dispararFollowUps(atacante, alvos, dano) {
  const dmg = Number(dano) || 0;
  if (!atacante || atacante.estaMorrendo || dmg <= 0) return 0;
  if (typeof window === 'undefined' || window.__followUpEmAndamento) return 0;
  if (!window.skillLogicEngine || typeof window.skillLogicEngine.calcularEExecutarAtaque !== 'function') return 0;
  if (!window.skillDataBank || typeof window.skillDataBank.obterFichaTecnica !== 'function') return 0;
  let disparos = 0;
  for (const portador of this._entidadesCombate()) {
   if (portador === atacante || portador.estaMorrendo) continue;
   if (portador.action && !portador.action.aplicado) continue;
   const info = this.listarStatusAtivos(portador).map(st => FOLLOW_UP_STATUS[st]).find(Boolean);
   if (!info) continue;
   if (!this._ehInimigoDe(portador, atacante)) continue;
   const dist = Math.max(
    Math.abs((Number(portador.gridX) || 0) - (Number(atacante.gridX) || 0)),
    Math.abs((Number(portador.gridY) || 0) - (Number(atacante.gridY) || 0))
   );
   if (dist > info.raio) continue;
   const ficha = window.skillDataBank.obterFichaTecnica(info.skillId);
   if (!ficha) continue;
   const alcance = Math.max(1, Number(ficha.range) || 1);
   window.__followUpEmAndamento = true;
   try {
    window.hud?.enviarMensagemLog(` <b>${portador.nome}</b> revidou o ataque de <b>${atacante.nome}</b>!`);
    if (dist <= alcance) {
     portador._proximaAcaoEhFollowUp = true;
     const ok = window.skillLogicEngine.calcularEExecutarAtaque(info.skillId, portador, atacante, { pularCustoPP: true, followUp: true });
     if (!ok) portador._proximaAcaoEhFollowUp = false;
     if (ok) disparos++;
    } else {
     // Canonico: o FollowUp reancora a hitbox no alvo (HitOffset), mesmo fora do
     // alcance normal. O motor nao possui HitOffset; o golpe e resolvido direto.
     const danoStrike = Number(window.skillLogicEngine.calcularDanoDeStrike(portador, ficha, atacante)) || 0;
     if (danoStrike > 0) {
      try {
       if (window.effectManager && typeof window.effectManager.playSkillVfx === 'function') {
        window.effectManager.playSkillVfx(info.skillId, portador, atacante, {});
       }
      } catch (_) {}
      if (typeof atacante.receberDano === 'function') atacante.receberDano(danoStrike, { atacante: portador, contact: false });
      if (window.skillEffects && typeof window.skillEffects.aplicarEm === 'function') {
       window.skillEffects.aplicarEm(portador, atacante, info.skillId, danoStrike);
      }
      window.hud?.enviarMensagemLog(` <b>${atacante.nome}</b> sofreu <span style="color:#ff8888">${danoStrike} de dano</span>!`);
      disparos++;
     }
    }
   } catch (_) {
   } finally {
    window.__followUpEmAndamento = false;
   }
  }
  return disparos;
 }

 // OnTurnStarts: contadores que o canonico decreta no inicio do turno do ator.
 // Sleep sai do tick de fim de rodada para nao perder contador ao ser aplicado
 // durante o proprio OnTurnEnds (yawning).
 tickInicioDeTurno(alvo) {
  if (!alvo || alvo.estaMorrendo || alvo.dead) return;
  // IQ Skills de contra-ataque aplicam status que o motor ja possui.
  if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
   window.iqSkillsHooks.aplicar('inicioTurno', alvo, {
    aplicarStatus: id => this.aplicarStatus(alvo, id, { silencioso: true })
   });
  }
  const recem = !!alvo.statusRecemAplicado;
  alvo.statusRecemAplicado = false;
  if (recem || alvo.statusAtual !== "sleep") return;
  const def = STATUS_PMDO.sleep;
  if (!def || !(Number(def.counter) > 0) || typeof alvo.statusCount !== "number") return;
  alvo.statusCount--;
  if (alvo.statusCount <= 0) {
   window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> acordou!`);
   this.removerStatus(alvo, undefined, { silencioso: true });
  }
 }

 // Tick de fim de rodada (equivalente ao OnTurnEnds dos statuses)
 tickFimDaRodada(alvo) {
 if (!alvo || alvo.estaMorrendo) {
 if (alvo) this._removerLeechSeed(alvo, { silencioso: true }); // hospedeiro caiu ? semente murcha
 return;
 }
 // IQ Skills de curacao delegam ao removerStatus existente.
 if (window.iqSkillsHooks && typeof window.iqSkillsHooks.aplicar === 'function') {
  window.iqSkillsHooks.aplicar('tickStatus', alvo, {
   removerStatus: id => this.removerStatus(alvo, id, { silencioso: true })
  });
 }
 // Secundarios (multi-status coexistentes): rodam antes de _tickVolateis para que
 // status recem-nascidos da expiracao de volateis (ex.: thrash -> confuse) mantenham o contador cheio.
 if (alvo.statusSecundarios && typeof alvo.statusSecundarios === 'object') {
  for (const secId of Object.keys(alvo.statusSecundarios)) {
   const entrada = alvo.statusSecundarios[secId];
   const defSec = STATUS_PMDO[secId];
   if (!entrada || !defSec) { delete alvo.statusSecundarios[secId]; continue; }
   if (defSec.counter > 0 && typeof entrada.counter === 'number') {
    entrada.counter--;
    if (entrada.counter <= 0) {
     if (secId === 'sleepless') window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou da insonia.`);
     else if (secId === 'confuse') window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou da confusao.`);
     else if (defSec.ehBarrier) window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> perdeu o efeito de ${defSec.nomePt}.`);
     this.removerStatus(alvo, secId, { silencioso: true });
    }
   }
  }
  this._syncStatusAtual(alvo);
 }
 // Volateis (OnTurnEnds dos CountDownRemove/Nightmare/CountDown do yawning)
 const recemAplicado = this._tickVolateis(alvo);
 if (!alvo.statusMajor && alvo.statusAtual && STATUS_PMDO[alvo.statusAtual] && STATUS_PMDO[alvo.statusAtual].major) {
  alvo.statusMajor = alvo.statusAtual;
 }
 const maxHP = this._maxHPDe(alvo);
 const def = alvo.statusMajor ? STATUS_PMDO[alvo.statusMajor] : null;
 if (!def) {
 // Sem major status, mas a semente drena mesmo assim (OnTurnEnds do BadStatusState)
 this._leechSeedTick(alvo);
 this._vinculoTick(alvo);
 this._bidingTick(alvo);   // biding e sem status maior: ainda decrementa/conta o Bide
 alvo.statusAttackedThisTurn = false;
 alvo.statusWalkedThisTurn = false;
 return;
 }

 const atacou = !!alvo.statusAttackedThisTurn;
 const andou = !!alvo.statusWalkedThisTurn;

 // Queimadura: 1/8 HP no fim da rodada SE atacou nesta rodada � fiel ao PMDO
 // (BurnEvent s� dispara com AttackedThisTurnState marcado em AfterActions)
 if (alvo.statusAtual === "burn" && atacou) {
 const dano = Math.max(1, Math.floor(maxHP / 8));
 this._aplicarDanoStatus(alvo, dano, "queimado");
 }
 // Veneno: tick reduzido no fim da rodada SE n�o atacou e n�o andou
 // (PoisonEndEvent com ReducedDamage � em vez de tick completo)
 if ((alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") && !atacou && !andou) {
 if (this._temPoisonHeal(alvo)) this._curarPoisonHeal(alvo);
 else {
 const ticks = Math.max(1, (alvo.statusTickCount | 0) - 1); // ReducedDamage
 const dano = Math.max(1, Math.floor((maxHP * ticks) / 16));
 this._aplicarDanoStatus(alvo, dano, alvo.statusAtual === "poison_toxic" ? "gravemente envenenado" : "envenenado");
 }
 }

 // Contadores: congelam/paralisam decrescem no fim da rodada; sleep migrou
 // para OnTurnStarts (tickInicioDeTurno) e nao deve ser decrementado aqui.
 if (alvo.statusAtual !== "sleep" && !recemAplicado && def.counter > 0 && typeof alvo.statusCount === "number") {
 alvo.statusCount--;
 if (alvo.statusCount <= 0) {
 const nome = def.nomePt;
 if (alvo.statusAtual === "sleep") window.hud?.enviarMensagemLog(`? <b>${alvo.nome}</b> acordou!`);
 else if (alvo.statusAtual === "freeze") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> descongelou!`);
 else if (alvo.statusAtual === "paralyze") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> n�o est� mais paralisado.`);
 else if (alvo.statusAtual === "sleepless") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou da insonia.`);
 else if (alvo.statusAtual === "confuse") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou da confusao.`);
 else if (alvo.statusAtual === "poison" || alvo.statusAtual === "poison_toxic") window.hud?.enviarMensagemLog(` <b>${alvo.nome}</b> se recuperou do veneno.`);
 this.removerStatus(alvo, undefined, { silencioso: true });
 }
 }

 // AlternateParalysisEvent: alterna Recent a cada rodada
 if (alvo.statusAtual === "paralyze") {
 alvo.paralyzeRecent = !alvo.paralyzeRecent;
 }

 // Leech Seed: drena no fim do turno (OnTurnEnds ? LeechSeedEvent HPFraction=12)
 this._leechSeedTick(alvo);
 // Bind/Wrap: dano cont�nuo no fim do turno (CountDownState 4; 1/8 m�x HP)
 this._vinculoTick(alvo);

 // Biding (Bide): conta os turnos no fim de cada rodada; ao zerar, libera o golpe
 this._bidingTick(alvo);

 // Stockpile (OnMapTurnEnds: CountDownRemoveEvent): contador de 25 turnos expira
 if ((alvo.stockpileTurnsRemaining || 0) > 0) {
  alvo.stockpileTurnsRemaining = (alvo.stockpileTurnsRemaining | 0) - 1;
  if (alvo.stockpileTurnsRemaining <= 0) {
   alvo.stockpileCount = 0;
   if (window.hud) window.hud.enviarMensagemLog(' <b>' + alvo.nome + '</b> perdeu a energia acumulada.');
  }
 }
 // Protegido pelo Protect/Detect/Kings Shield/Crafty Shield ja expira em statusSecundarios (sem decremento duplo).
 if (false && (alvo.statusAtual === "protect" || alvo.statusAtual === "detect" || alvo.statusAtual === "kings_shield" || alvo.statusAtual === "crafty_shield")) {
  if (typeof alvo.statusCount === "number") {
   alvo.statusCount--;
   if (alvo.statusCount <= 0) {
    if (window.hud) window.hud.enviarMensagemLog(` <b>${alvo.nome}</b> saiu do estado de Prote��o.`);
    this.removerStatus(alvo, alvo.statusAtual, { silencioso: true });
   }
  }
 }
 // Reset das flags de "agiu/andou" nesta rodada
 alvo.statusAttackedThisTurn = false;
 alvo.statusWalkedThisTurn = false;
 }

 // Fogo derrete gelo (ThawEvent) � devolve true se descongelou
 verificarDescongelamento(alvo, elementoDaSkill) {
 if (!alvo || alvo.statusAtual !== "freeze") return false;
 const el = String(elementoDaSkill || "").toLowerCase();
 if (el === "fire") {
 this.removerStatus(alvo, "freeze");
 return true;
 }
 return false;
 }

 // Multiplicador de ataque f�sico por queimadura (MultiplyCategoryEvent Category=Physical � 2/3)
 multiplicadorFisico(alvo) {
 if (alvo && alvo.statusAtual === "burn") return 2 / 3;
 return 1;
 }

 // Efeito Howe: envenena o alvo � usado pelo rodada de SkillLogic (em hits com status ligado)
 rolarStatusEmHit(atacante, alvo, spec, dadosGolpe) {
 if (!spec || !spec.status) return;
 let chance = Number(spec.chance) || 0;
 if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.modifySecondaryChance === 'function') {
  try { chance = window.abilities.modifySecondaryChance(atacante, alvo, dadosGolpe || spec.dadosGolpe || {}, chance); } catch (_) {}
 }
 if (Math.random() * 100 < chance) {
 this.aplicarStatus(alvo, spec.status, { atacante });
 }
 }

 // =========================================================================
 // Internos
 // =========================================================================
 _aplicarDanoStatus(alvo, dano, rotulo) {
 if (typeof window !== 'undefined' && window.abilities && typeof window.abilities.hasCharState === 'function') {
  if (window.abilities.hasCharState(alvo, 'MagicGuardState')) return;
  if (String(rotulo || '').toLowerCase().includes('queim') && window.abilities.hasCharState(alvo, 'HeatproofState')) {
   dano = Math.max(1, Math.floor(Number(dano) / 2));
  }
 }
 const nomeAlvo = alvo.nome || "Alvo";
 window.hud?.enviarMensagemLog(`<b>${nomeAlvo}</b> sofreu <span style="color:#ff8888">${dano} de dano</span> (${rotulo}).`);
 // Reaproveita o fluxo de dano da entidade (inclui SFX/anima��o Hurt)
 if (typeof alvo.receberDano === "function") alvo.receberDano(dano);
 }
}

 // Remove todos os stacks de stockpile (usado por Spit Up / Swallow ao disparar)
 StatusEngine.prototype.removerStockpile = function(alvo, opcoes = {}) {
  if (!alvo) return;
  alvo.stockpileCount = 0;
  alvo.stockpileTurnsRemaining = 0;
  if (!opcoes.silencioso && window.hud) window.hud.enviarMensagemLog(' <b>' + alvo.nome + '</b> perdeu a energia acumulada.');
 };
 // Retorna true se o alvo est� protegido (e qual tipo); usado pelo Strike pendente antes de aplicar dano/status
  StatusEngine.prototype.temBarreira = function(alvo, flag) {
   if (!alvo || alvo.estaMorrendo) return false;
   for (const id of this.listarStatusAtivos(alvo)) {
    const def = STATUS_PMDO[id];
    if (def && def.ehBarrier && def[flag]) return true;
   }
   return false;
  };
  StatusEngine.prototype.estandoProtegido = function(alvo, categoria) {
   if (!alvo || alvo.estaMorrendo) return null;
   const ativos = this.listarStatusAtivos(alvo);
   const ordem = ["blocksAll", "blocksStatus", "blocksPhysical", "blocksSpecial", "blocksWide", "blocksPriority", "blocksStatDown"];
   if (categoria === 1 && this.temBarreira(alvo, "blocksPhysical")) return "blocksPhysical";
   if (categoria === 2 && this.temBarreira(alvo, "blocksSpecial")) return "blocksSpecial";
   if (categoria === 3 && this.temBarreira(alvo, "blocksStatus")) return "blocksStatus";
   for (const flag of ordem) {
    for (const id of ativos) {
     const def = STATUS_PMDO[id];
     if (def && def.ehBarrier && def[flag]) return flag;
    }
   }
   return null;
  };
  // Espelho de Character.OnRemove -> clearStatus(false) (DSceneZone.ExitFloor).
  // Nenhum status de PMDO 0.8.12 tem CarryOver=true: todos os status (major,
  // volatil, charge, stockpile, vinculo e semente) sao removidos em silencio
  // ao trocar de andar. Sem isso, disable mantinha o slot selado para sempre.
  StatusEngine.prototype.limparStatusesAoSairDoAndar = function(alvo) {
   if (!alvo) return false;
   if (alvo.volateis) {
    for (const id of Object.keys(alvo.volateis)) {
     this.removerVolatil(alvo, id, { silencioso: true });
     delete alvo.volateis[id];
    }
   }
   alvo.statusMajor = null;
   alvo.statusSecundarios = {};
   alvo.statusAtual = null;
   alvo.statusCount = 0;
   alvo.statusTickCount = 0;
   alvo.statusAttackedThisTurn = false;
   alvo.statusWalkedThisTurn = false;
   alvo.paralyzeRecent = false;
   alvo._chargePoseDefinida = null;
   alvo.contaVinculo = null;
   alvo.leechSeedDe = null;
   alvo.acumulaBiding = null;
   alvo.stockpileCount = 0;
   alvo.stockpileTurnsRemaining = 0;
   alvo._atualizarBadgeStatus?.();
   return true;
  };
window.statusEngine = new StatusEngine();
