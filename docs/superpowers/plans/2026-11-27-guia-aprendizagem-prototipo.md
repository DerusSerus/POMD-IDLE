# Guia de aprendizagem de prototipo Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recomendado) ou superpowers:executing-plans para implementar este plano tarefa a tarefa. Passos usam checkbox (`- [ ]`).

**Goal:** Criar um guia geral de como recriar uma simulacao do jogo em prototipo e registrar a regra de sempre conferir esse caminho antes de prototipos novos, perguntando ao dono do jogo quando houver duvida.

**Architecture:** Documento markdown na raiz de `docs/`, seguindo o padrao dos guias existentes. A regra persistente vai em `AGENTS.md`, que ja e carregado como contexto do projeto, e a mudanca e registrada no `CHANGELOG.md`. Nenhum codigo de jogo e alterado.

**Tech Stack:** Markdown, git; validacao por leitura de arquivo e `git diff --check`.

**Spec:** `docs/superpowers/specs/2026-11-27-guia-aprendizagem-prototipo-design.md`

## Global Constraints

- Texto em pt-BR, sem emojis ou simbolos decorativos Unicode.
- Convencao do projeto: sem acentos em nomes de arquivos e em texto tecnico gerado.
- Nao alterar motor, prototipo ou codigo existente; apenas documentos.
- Validar com `git diff --check` e commitar em `feat/held-backend-mvp`.

## Review Focus

- Ordem obrigatoria: guia nao pode comecar pelo visual ou pelo codigo; tem de comecar em "onde a implementacao vai se postar". Teste: conferir a ordem dos titulos das secoes do caminho.
- Generalidade: guia nao pode ficar preso a held/equipes. Teste: conferir a presenca do mapa de destino com pelo menos quatro subsistemas diferentes.
- Duplica: guia e `AGENTS.md` precisam dizer explicitamente para perguntar ao dono do jogo quando algo nao for sabido ou gerar duvida. Teste: `Select-String` pelas duas frases nos dois arquivos.
- Visual minimo: precisa dizer para reproduzir disposicao e fluxo, nao sprites. Teste: conferir a frase exata na secao 2.
- Caminho interno: precisa estar na ordem entrada -> acao -> regra -> estado -> tela -> registro. Teste: conferir a sequencia no documento.

---

### Task 1: Escrever o guia de aprendizagem

**Files:**
- Create: `docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md`

**Interfaces:**
- Consumes: spec `docs/superpowers/specs/2026-11-27-guia-aprendizagem-prototipo-design.md`, exemplos reais de `docs/superpowers/specs/` e `docs/superpowers/plans/`.
- Produces: arquivo unico com sete secoes e o checklist final.

- [ ] **Step 1: Escrever o teste de failing (RED)**

Rodar, no worktree:

```powershell
$alvo = 'docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md'
$achou = Test-Path $alvo
if ($achou) { $conteudo = Get-Content $alvo -Raw; $achou = $conteudo.Contains('GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO') }
Write-Output "GUIA_PRESENTE=$achou"
```

Esperado: `GUIA_PRESENTE=False`.

- [ ] **Step 2: Implementar o guia**

Criar o arquivo com, exatamente, estas secoes nesta ordem:

1. `# Guia de aprendizagem - recriar uma simulacao do jogo em prototipo` e um paragrafo de principio: prototipo e descartavel, simula situacao real, nunca substitui o motor, HTML unico em `F:\POMD IDLE\`.
2. `## Caminho obrigatorio` com seis passos numerados, cada um com `O que fazer` e `Como provar`: 1 Destino (onde a implementacao vai se postar, `src/` e `third_party/`); 2 Funcionamento (como a parte funciona no jogo, ler codigo e dados antes de propor); 3 Visual minimo (disposicao e fluxo, nao sprites); 4 Simulacao (entrada -> acao -> regra canonica -> estado -> tela -> registro); 5 Validacao (spec, plano, RED, GREEN, revisao); 6 Entrega (copia em `F:\POMD IDLE\`, CHANGELOG, commit, pedido de teste). Regra explicita: se algo nao for sabido ou gerar duvida, perguntar ao dono do jogo antes de prosseguir.
3. `## Mapa de destino` com tabela de pelo menos quatro linhas: equipes/held (`src/items/heldSystem.js`, `src/ui/menuBolsa.js`, `src/ui/organizacaoEquipe.js` / 4 retratos a esquerda, dungeon ao centro, janela da bolsa); golpes/combate (`src/combat/SkillLogic.js`, `src/combat/battleEventHandlers.js`, `src/ui/skillWheel.js` / roda de golpes, alvo, log); dungeon/mapa (`src/world/dungeon.js`, `src/world/mapGenerator.js`, `src/ui/hud.js`, `src/ui/minimap.js` / grade de tiles e minimapa); itens no chao e loja (`src/world/itensChao.js`, `src/world/shopSystem.js`, `src/world/kecleonCidade.js`, `src/ui/menuGround.js` / itens no chao, baloes, lista); status/turnos (`src/combat/statusEngine.js`, `src/turns/turnos.js`, `src/ui/statusIcons.js` / icones no HUD e ordem de turno).
4. `## Caminho interno simplificado` com o diagrama em texto e o mapeamento concreto do prototipo de held: `btnBolsa.onclick`/`document.onkeydown` entram; `alternarBolsa()`/`equipar()` decidem; `TIME[]` guarda; `render()` desenha; `log()` explica; instrucao de adaptar as cinco pecas a qualquer subsistema.
5. `## Armadilhas aprendidas` com seis itens: vitrine trocada por cena, bolsa no canto trocada por janela central sob o I, item com quantidade zero duplicando portador, teste com sequencia errada parecendo defeito de codigo, ESC com dois niveis, repeticao de tecla ao segurar I.
6. `## Checklist final` com um item por passo do caminho, na mesma ordem.
7. `## Exemplo concreto desta sessao` com links para `docs/superpowers/specs/2026-11-27-prototipo-cena-dungeon-design.md`, `docs/superpowers/plans/2026-11-27-prototipo-cena-dungeon.md`, `docs/superpowers/specs/2026-11-27-botao-i-bolsa-design.md`, `docs/superpowers/plans/2026-11-27-botao-i-bolsa.md`, `prototipo-held-equipar.html` e `CHANGELOG.md`.

- [ ] **Step 3: Verificar GREEN**

Repetir o comando do Step 1 e exigir `GUIA_PRESENTE=True`. Conferir com `Select-String` que os sete titulos aparecem, que a sequencia `entrada -> acao -> regra canonica -> estado -> tela -> registro` aparece e que ha pelo menos quatro linhas na tabela do mapa de destino.

- [ ] **Step 4: Commit**

```bash
git add docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md
git commit -m "docs: guiar prototipos pelo destino, funcionamento e visual do jogo"
```

### Task 2: Regra persistente no AGENTS.md e CHANGELOG

**Files:**
- Modify: `AGENTS.md:23` (inserir secao antes de `## Controle de Versao`)
- Modify: `CHANGELOG.md:1`

**Interfaces:**
- Consumes: guia criado na Task 1; secao `## Regras Estritas do Projeto` de `AGENTS.md`.
- Produces: regra carregada automaticamente em toda sessao do projeto.

- [ ] **Step 1: Escrever o teste de failing (RED)**

```powershell
$regra = Select-String -Path 'AGENTS.md' -Pattern 'GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO' -Quiet
Write-Output "REGRA_PRESENTE=$regra"
```

Esperado: `REGRA_PRESENTE=False`.

- [ ] **Step 2: Implementar a regra**

Inserir em `AGENTS.md`, antes de `## Controle de Versao (Git/GitHub) e Backup`, a secao `## Prototipos de simulacao - caminho obrigatorio` com quatro bullets:

- Antes de qualquer prototipo novo, ler `docs/GUIA-APRENDIZAGEM-PROTOTIPO-SIMULACAO.md` e seguir os seis passos na ordem: destino, funcionamento, visual minimo, simulacao, validacao, entrega.
- Nunca comecar pelo visual ou pelo codigo: primeiro identificar em qual subsistema do jogo (`src/`) a implementacao vai se postar e como essa parte funciona, consultando `third_party/` quando preciso da regra canonica.
- Se algo nao for sabido ou gerar duvida sobre o destino, a regra ou o visual minimo, perguntar ao dono do jogo antes de prosseguir; nunca inventar regra canonica.
- Prototipo e sempre descartavel, em HTML unico, sem alterar o motor; a copia executavel fica em `F:\POMD IDLE\` e o CHANGELOG e atualizado.

- [ ] **Step 3: Atualizar o CHANGELOG**

Inserir no topo de `## [Nao Lancado] - 2026-11-27` uma secao `### Adicionado (2026-11-27) -- Guia de aprendizagem de prototipos` com tres bullets: o guia novo e seu caminho de seis passos, o mapa de destino com exemplos reais, e a regra nova no `AGENTS.md` de sempre checar o caminho e perguntar em duvida.

- [ ] **Step 4: Verificar GREEN e commitar**

Repetir o teste do Step 1 e exigir `REGRA_PRESENTE=True`. Rodar `git diff --check`. Commitar:

```bash
git add AGENTS.md CHANGELOG.md
git commit -m "docs: exigir caminho de simulacao e duvidas perguntadas em prototipos"
```
