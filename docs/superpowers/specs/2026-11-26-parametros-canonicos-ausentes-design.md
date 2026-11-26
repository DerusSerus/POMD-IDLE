# Desenho - Parametros canonicos ausentes no motor (2026-11-26)

## Intencao

Fechar os tres campos canonicos apontados pela auditoria dos relatorios de parametros de skills que existem em `data/skills_battle_data.json` mas nao sao lidos pelo motor: `AppearanceMod`, `AnimOverride` e `SwingSwitchEmitter`. O objetivo e fidelidade de leitura/efeito visual usando o que o motor ja possui, sem alterar regras de combate.

## Por que

A auditoria de 2026-11-26 mostrou 138/138 handlers de evento cobertos e zero falhas na validacao estatica, mas tres parametros presentes nos dados brutos tinham zero ocorrencias em `src/`. Eles afetam a pose da investida, a animacao de processo no alvo e o trajeto de um emitter de particle.

## Metas

- `AppearanceMod`: ler o campo de `DashAction` no normalizador e em `CombatAction`; mapear os valores 0..4 (`Normal`, `DropDown`, `Invisible`, `Kidnap`, `Leap`) para a animacao de investida correspondente, com fallback para a animacao atual quando nao houver sprite disponivel.
- `AnimOverride`: ler `hitCharAction.Process` (0=None, 1=Spin, 2=Drop, 3=Fly, 4=Kidnap) e `AnimOverride` no momento de aplicar dano, priorizando o override sobre `ActionType`/`anim` e preservando `Hurt` como fallback.
- `SwingSwitchEmitter`: tratar o `$type` no `effectManager` e gerar exatamente dois arcos parabolicos canonicos (origem para destino e destino para origem), respeitando `RotationTime`, `AxisRatio`, `Offset` (deslocamento espacial `Dir.GetLoc() * Offset`) e `Layer`. `Amount`/`StreamTime` nao sao usados no `Update` canonico e nao duplicam os arcos.

## Nao metas

- Mudar dano, hitbox, PP, status, precisao ou qualquer regra de combate.
- Criar sprites ou animacoes novas; alters apenas animacoes ja existentes no motor.
- Alterar `docs/prototipo-gerenciar-aliados-3-variantes.html`, dados canonicos ou `data/`.
- Buscar paridade frame-a-frame com PMDO ou implementar todos os parametros internos de emitters.

## Anti-metas (falha mesmo que funcione)

- Quebrar o fluxo de turno, multi-hit ou charge.
- Gerar requisicao 404 para sprite inexistente.
- Regredir as suites existentes de smoke ou os testes do gerenciador de aliados.

## Restricoes

- Fonte canonica consultada antes do codigo: `third_party/PMDC/RogueEssence/RogueEssence/Dungeon/Characters/CharAction.cs` (`DashAppearance`, `CharAnimProcess`) e `third_party/PMDC/RogueEssence/RogueEssence/Content/Animation/Emitters/SwingSwitchEmitter.cs` / `SwingAnim.cs`.
- Todo parametro nao suportado deve cair em fallback seguro e ser documentado.
- Idioma PT-BR, sem emoticons/emojis, sem caracteres fora de Latin-1 em codigo e documentacao nova.
- Scripts de teste temporarios nao permanecem no projeto salvo pedido explicito.
- Sem commits: ha alteracoes alheias no repositorio e o usuario nao pediu commit.

## Abordagens consideradas

| Abordagem | Trade-off | Resultado |
|---|---|---|
| A. Ler e mapear para primitivas existentes | Variantes sem sprite ficam com fallback documentado | Escolhida |
| B. Apenas normalizacao/telemetria | Barata e segura, mas nao corrige a lacuna visual | Descartada |
| C. Paridade visual completa | Mais fiel, porem exige sprites/timelines novos e maior risco de regressao | Descartada |

A abordagem A foi escolhida pelo usuario porque resolve os tres campos da auditoria sem inventar animacoes e sem mexer em regras de dano/hitbox.

## Partes decididas

- Leitura centralizada no normalizador de skill e propagacao para `CombatAction`/`entidades`/`effectManager`.
- Fallback para o comportamento atual em vez de valor ficticio ou requisicao de asset inexistente.
- Os dois arcos do `SwingSwitchEmitter` sero gerados pela primitiva de arco ja usada pelo motor.
- Validacao com testes write-fail-first e execucao no navegador via Playwright.

## Deixado para o planejamento

- Dividir o trabalho em etapas pequenas e independentes, com criterio de aceite observavel por etapa.
- Definir os testes de falha primeiro e a ordem de implementacao.
- Atualizar `CHANGELOG.md` e o ledger da sessao ao final, e perguntar ao usuario se consegue testar no navegador.
