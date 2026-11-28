# Tutor com cards por aliado e opcoes por especie

## Intencao

Mudar a janela do Blaziken no prototipo descartavel `prototipo-cidade.html` para que o jogador escolha o aliado antes de ver os golpes. O dono do jogo pediu cards na esquerda, com o lider ja selecionado por ser o primeiro, e as opcoes na direita. A motivacao e uma divergencia canonica encontrada na revisao anterior: a janela atual oferece `bite`, `metal_claw` e `swift` para todos os aliados, mas no PMDO a lista de golpes tutoraveis depende da learnset da especie (`COMMON.GetTutorableMoves`, `common.lua:488-528`).

## Goals

- Abrir a janela com o primeiro aliado do time (Charmander, o lider) ja selecionado.
- Mostrar um card por aliado na coluna esquerda; clicar em um card troca a selecao e atualiza a coluna direita sem fechar a janela.
- Mostrar na coluna direita somente golpes que a especie selecionada pode aprender, com o custo em escalas de coracao.
- Manter o custo em escalas, a recusa por golpe ja conhecido, sem espaco ou sem escalas, e o limite de quatro golpes.
- Fazer `regraEnsinar` recusar golpes fora da amostra da especie selecionada, para que a regra e a tela usem o mesmo contrato.

## Nao goals

- Nao carregar as 364 entradas de `COMMON.TUTOR` nem as learnsets completas em runtime.
- Nao implementar paginacao: a amostra cabe na janela.
- Nao alterar `src/`, Kecleon, Sableye, Voltorb, Area Luminosa ou evolucao.
- Nao reintroduzir relembrar, esquecer ou `esquecidos`.
- Nao mexer no saldo inicial de 10 escalas de coracao definido na correcao anterior.

## Constraints

- Prototipo em HTML unico e descartavel, sem dependencias externas e sem alteracoes no motor.
- Validacao headless com stub de canvas, porque o dono nao pode testar no navegador nesta rodada.
- TDD com RED observado antes de cada GREEN e asserções nomeadas.
- Commits nominais, sem push, preservando os arquivos sujos pre-existentes do checkout.
- Nenhum emoji ou simbolo decorativo.

## Fontes canonicas

- `third_party/PMDOSetup/PMDO/Data/Script/origin/common.lua:488-528`: `GetTutorableMoves` percorre `SharedSkills` e `SecretSkills` da especie e das pre-evolucoes e exclui golpes ja conhecidos.
- `third_party/PMDOSetup/PMDO/Data/Script/origin/ground/base_camp_2/base_camp_2_tutor.lua:203-214`: o balcao unico `Tutor_Owner` = Blaziken monta `tutor_moves` a partir de `SV.base_town.TutorMoves`; em `:154` e `:165-166` filtra por aliado antes de abrir o menu.
- `third_party/PMDOSetup/PMDO/Data/Script/origin/common_tutor.lua`: custos e especie tutora de cada golpe. Os golpes da amostra estao nas linhas 10 (`charm` 3), 19 (`bite` 3), 25 (`metal_claw` 2), 26 (`crunch` 4), 29 (`counter` 4), 51 (`fury_swipes` 2), 54 (`me_first` 2), 132 (`covet` 2), 215 (`detect` 5) e 235 (`wish` 4).
- `third_party/PMDOSetup/PMDO/Data/Monster/{charmander,eevee,rattata}.json`: `Forms[0].SharedSkills` e `SecretSkills`. Todos os golpes da amostra abaixo foram conferidos cruzando essas listas com `COMMON.TUTOR`.
- `ScriptGameCharacters.cs:92-100`: limite de quatro slots.

## Abordagens consideradas

1. Lista canonica completa por especie, com paginacao na janela. Mais fiel, porem exige navegacao extra e mais estado de tela.
2. Amostra canonica por especie, com quatro golpes retirados da learnset real de cada aliado. Fiel na origem dos dados, cabe na janela e mantem o prototipo legivel. Escolhida pelo dono.
3. Manter apenas `bite`, `metal_claw` e `swift` e filtrar. Mudanca minima, mas Eevee nao pode aprender nenhum dos tres e ficaria sem opcoes. Descartada.

## Decisoes de layout e dados

Janela com moldura atual em `(112,72,416,336)` e interior em `(120,80,400,320)`. Titulo `TUTOR DO BLAZIKEN` em `(136,104)` e subtitulo `Escolha o aliado; ensinar custa escalas de coracao` em `(136,126)`.

- Cards na esquerda: `x = 136`, largura 168, altura 44, `y = 144 + i * 52` para os tres aliados. Nome do aliado em `(144, y + 10)` e golpes atuais em `(144, y + 28)`. O card selecionado usa cor de destaque diferente e o nome e prefixado com `>`.
- Opcoes na direita: `x = 330`, largura 176, altura 30, `y = 144 + i * 40`, uma linha por golpe da amostra do aliado selecionado, com rotulo `NOME CUSTO`. Clique chama `regraEnsinar(estado, indiceSelecionado, golpe)`.
- Botao `SAIR` permanece em `(280,348,80,30)` via `botaoSairJanela()`.
- Variavel local `indiceSelecionado` começa em `0` ao abrir a janela, garantindo que o lider ja vem selecionado. Clicar em um card so muda essa variavel e redesenha a janela.

Amostra por especie, ordenada por custo e depois por nome, retirada das learnsets canonicas:

| Aliado | Golpes (custo) |
| --- | --- |
| Charmander | `metal_claw` (2), `bite` (3), `counter` (4), `crunch` (4) |
| Eevee | `covet` (2), `charm` (3), `wish` (4), `detect` (5) |
| Rattata | `fury_swipes` (2), `me_first` (2), `bite` (3), `counter` (4) |

A API `window.__cidade` passa a expor `TUTOR` com o custo desses dez golpes unicos e `TUTOR_POR_ALIADO` com as tres listas acima. `regraEnsinar` verifica primeiro se o golpe pertence a lista do aliado e registra `Golpe indisponivel para esta especie: <golpe>` quando nao pertence; as demais recusas e a cobrica permanecem como hoje.

## Criterios de aceite

1. Ao abrir a janela, `Charmander` aparece como selecionado e a coluna direita mostra `METAL CLAW 2`, `BITE 3`, `COUNTER 4` e `CRUNCH 4`.
2. Clicar no card de Eevee troca a selecao e mostra `COVET 2`, `CHARM 3`, `WISH 4` e `DETECT 5`; clicar no card de Rattata mostra `FURY SWIPES 2`, `ME FIRST 2`, `BITE 3` e `COUNTER 4`.
3. Clicar num golpe da coluna direita ensina ao aliado selecionado, cobra o custo em escalas e registra a acao; a janela permanece aberta com a lista atualizada.
4. `regraEnsinar` recusa golpes fora da amostra da especie, sem alterar ouro, bolsa, time ou caixas.
5. Nenhuma janela mostra `RELEMBRAR` ou `ESQUECER`; cliques na moldura nao atravessam para a cena.
6. Teste nomeado com RED antes do GREEN, suíte completa verde, `node --check`, `git diff --check`, SHA-256 identico entre HTML e copia de conferencia, `src/` intacto.
