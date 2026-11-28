# Spec: Fase 1 de canonicidade de dano

> Status: aprovada pelo dono do jogo em 27/11/2026 e implementada no branch `held-card-visual`.

## 1. Intenção e motivo

A auditoria canônica de 27/11/2026 mostrou que o núcleo da fórmula de dano do projeto já é equivalente ao PMDO, mas os multiplicadores ao redor divergem. O objetivo desta fase é corrigir as constantes, as tabelas e a precisão para que o dano calculado corresponda ao canônico nos casos comuns, sem reescrever o pipeline de eventos de dano.

O trabalho é uma fase de duas. A fase 2, fora desta spec, transporá o pipeline `DmgMult`/`Multiplier` e a ordem de arredondamento.

## 2. Meta

Aproximar o dano do PMDO nos pontos em que a divergência é mensurável por teste headless: STAB, escala de eficácia de tipo, chance de crítico, estágios de Atk/Def/SpAtk/SpDef, precisão/esquiva, e bônus de habilidade aplicados duas vezes.

## 3. Goals

G1. STAB passa a ser `4/3`. Fonte: `F:\POMD IDLE\third_party\PMDC\PMDC\Dungeon\GameEffects\BattleEvent\DirectDamageBattleEvent.cs:216-218`. Local: `src/combat/combate.js:167-172`.

G2. A escala de eficácia passa a ser a canônica. A matriz de relações continua a mesma, mas os valores saem da escala genérica para a escala PMDO: neutro `1,0`, pouco efetivo `0,5`, super efetivo `1,5`, duplamente super efetivo `2,25`, imune `0`. Fonte: `F:\POMD IDLE\third_party\PMDODump\DataGenerator\Data\DataInfo.cs:103` e `DirectDamageBattleEvent.cs:220-233`. Local: `src/combat/combate.js:7-26` e `:131-144`. A conversão é feita por uma função única aplicada em `slotMult`, mantendo a tabela mestre intacta. `TypeSuperEvent` passa a valer `1,5`. O modo `inverse` usa `1,5` e `0,5` na mesma escala.

G3. A chance de crítico passa a usar a tabela `CritLevels = { 0, 3, 4, 6, 12 }` com rolagem em 12 valores. `critBoost` passa a ir de 0 a 4. Fonte: `DataInfo.cs:75-77` e `DirectDamageBattleEvent.cs:195-210`. Local: `src/combat/combate.js:229-234`. O atalho `dadosCombate.critico === true` continua significando crítico garantido.

G4. O multiplicador de estágio passa a ser `(4 + estágio) / 4` para positivo e `4 / (4 - estágio)` para negativo, com limite de -6 a +6. Fonte: `DataInfo.cs:78` e `F:\POMD IDLE\third_party\PMDC\PMDC\Dungeon\GameEffects\UniversalState.cs:85-104`. Local: `src/combat/statStages.js:112-121`. Verificado nesta spec: `src/turns/turnos.js:198-206` não chama `multiplicador()`; ele usa tabela própria para `movementSpeed`. Logo a mudança não altera a ordem de turnos.

G5. A precisão passa a consultar estágios de `acc` e `eva` e velocidade. Fonte: `F:\POMD IDLE\third_party\PMDC\PMDC\Dungeon\GameEffects\BattleEvent\SystemBattleEvent.cs:199-229`, `UniversalState.cs:161-171` e `DataInfo.cs:71-73`. Tabelas exatas: `AccuracyLevels = [105, 120, 140, 168, 210, 280, 420, 630, 840, 1050, 1260, 1470, 1680]`, `EvasionLevels` na ordem inversa. Índice: estágio + 6, limitado a 0..12. Fórmula: `acc = hitRate * AccuracyLevels[acc + 6] / 420 * EvasionLevels[eva + 6] / 420 * velocidadeUsuario / velocidadeAlvo * AccMult`. `AccMult` é o retorno de `window.abilities.modifyAccuracy`, aplicado como multiplicador; o limite de 100 em `src/combat/abilities.js:282` é removido, porque a tabela canônica produz valores acima de 100 e a rolagem `Math.random() * 100 < acc` já trata isso como acerto garantido. Locais: `src/combat/SkillLogic.js:506-533` e `src/combat/abilities.js:273-283`. Velocidade vem de `window.turnos.getMovementSpeed(atacante)` e `window.turnos.getMovementSpeed(alvo)`, com piso 1 para evitar divisão por zero; esta é uma aproximação documentada, porque o projeto não expõe a velocidade base da espécie nesse ponto. Os atalhos existentes (`hitRate === -1`, NoGuard, SureShot, Skill Link, clima, voláteis) permanecem e continuam tendo precedência. O atalho `id === 0 -> 101` em `SkillLogic.js:508` é removido, por decisão do dono do jogo: o ataque básico passa a usar o `hitRate` canônico e pode errar.

G6. Pinch e Tinted Lens passam a ser aplicados uma única vez. Local: remover a chamada de `pinchGolpe` em `src/combat/combate.js:236-239` e o `M *= 3/2` de `:177-180`; ajustar `src/combat/abilities.js:150-155`, `:250-255` para Pinch `2,0` e Tinted Lens `1,5`, uma vez cada. `pinchGolpe` continua exportado em `abilities.js:445` por compatibilidade, mas deixa de ser chamado pelo cálculo de dano. Fonte: `DamageModBattleEvent.cs:396-416` e `:1224-1237`.

G7. Adaptabilidade passa a `5/4`. Fonte: `DamageModBattleEvent.cs:409-416`. Local: `src/combat/abilities.js:258`.

G8. Hustle perde a penalidade de precisão e mantém apenas o multiplicador físico `4/3`. Fonte: `F:\POMD IDLE\third_party\PMDODump\DataGenerator\Data\IntrinsicInfo.cs:491-497`. Local: `src/combat/abilities.js:278`.

G9. O piso de 1 ponto de dano deixa de valer para o ataque básico (`id === 0`), que pode causar 0 contra alvo muito resistente. Fonte: `DirectDamageBattleEvent.cs:244-245`. Locais: `src/combat/combate.js:251`, `src/combat/abilities.js:237` e `:268`. O ramo Bide em `combate.js:212` fica intocável, conforme os Non-goals; a remoção do piso vale apenas para o caminho normal de dano e para os hooks de habilidade que o modificam.

## 4. Non-goals

- Não transpor `DmgMult.Multiply` nem `Multiplier.cs`. A ordem de arredondamento continua divergente e fica para a fase 2.
- Não mudar as relações da matriz de tipos, apenas a escala dos valores.
- Não mudar turnos, status, itens, IA, clima, terreno, itens segurados, golpes especiais (Bide, dano fixo) ou save.
- Não implementar `MustHitNext`. Fica registrado para a fase 2.
- Não resolver Snipe nem Flash Fire: não há contraparte localizada nos dois lados.
- Não alterar assinaturas públicas de `calcularDanoFinal` nem de `calcularPrecisaoEfetiva`.

## 5. Anti-goals

- Quebrar os testes existentes de itens, fase de jogador ou coleta pelo ator controlado.
- Introduzir um segundo caminho de cálculo que conviva com o atual sem testes.
- Aumentar o escopo com a correção de outros grupos da auditoria.

## 6. Constraints

- Toda regra implementada em JavaScript deve ser conferida antes no C# ou JSON canônico, conforme as regras do projeto.
- O worktree não contém `third_party/`; a fonte canônica está em `F:\POMD IDLE\third_party\`.
- Testes headless novos devem carregar os módulos reais e imprimir apenas asserções.
- Cache-busting em `jogo.html` apenas nas tags dos scripts alterados.
- Textos, comentários e documentação em PT-BR, sem emojis ou símbolos decorativos.

## 7. Abordagens consideradas

1. **Ajuste cirúrgico de constantes e tabelas.** Corrige G1 a G9 mantendo a estrutura atual de `combate.js`. Rápido e de baixo risco; deixa a ordem de arredondamento para depois.
2. **Transposição do pipeline completo.** Substitui o bloco final por multiplicadores racionais aplicados antes das divisões, como no canônico. Mais fiel, mas reescreve o coração do combate e pode afetar clima, itens, status e golpes especiais.
3. **Duas fases.** Fazer a opção 1 agora e a opção 2 em spec separada. Entrega o efeito perceptível antes e mantém o risco contido; o custo é conviver mais um pouco com a diferença de arredondamento.

Escolha do dono do jogo: **opção 3**. Esta spec cobre apenas a fase 1.

## 8. Partes do como já decididas

- Arquivos de runtime: `src/combat/combate.js`, `src/combat/statStages.js`, `src/combat/SkillLogic.js`, `src/combat/abilities.js` e `src/input/controles.js`. O quinto arquivo entra porque `calcularDanoFinal` não recebe hoje o identificador do golpe: `SkillLogic.js` e `controles.js` passam a enviar o campo opcional `idGolpe`, lido como `-1` quando ausente. A assinatura pública continua a mesma; chamadas legadas (por exemplo `turnos.js:823`) permanecem com comportamento de golpe comum.
- Teste novo: `tools/test_dano_fase1_headless.cjs`.
- Documentação e cache: `CHANGELOG.md` e `jogo.html`.
- A verificação usa teste headless novo, testes de itens existentes e a suíte completa `tools/test_*`. A linha de base é 18 verdes e `tools/test_temas.js` vermelho por falha pré-existente.
- Integração em `main` apenas por decisão do dono do jogo, sem push automático.

## 9. O que fica para o builder

- Escrever o plano com tarefas pequenas, cada uma com comando de verificação.
- Definir a ordem das asserções do teste headless, garantindo que a primeira falhe antes da correção.
- Confirmar, no momento da implementação, que nenhum outro módulo chama `multiplicador()` esperando a base antiga.
- Decidir, dentro das constraints acima, como expor as tabelas de precisão sem duplicar constantes.
- Decisão do dono do jogo: remover o atalho `id === 0 -> 101` em `src/combat/SkillLogic.js:508`. O ataque básico passa a usar o `hitRate` canônico e pode errar; as asserções da G5 e da G9 cobrem esse caso.
- Validar no navegador se o dono do jogo puder; caso não possa, executar a validação headless e informar o resultado.
