# Regras Estritas do Projeto PMD Idle
# Idioma do Sistema

## 0. REQUISITO OBRIGATÓRIO DE IDIOMA
 - Você DEVE processar todas as suas cadeias de pensamento internas (thought processes / pensamentos), rascunhos e planejamentos estritamente em Português (Brasil).
 - Todas as respostas finais, explicações, blocos de código comentados e logs exibidos no terminal para o usuário DEVEM ser escritos estritamente em Português (Brasil).
 - **Nunca** utilize inglês ou qualquer outro idioma nas seções de raciocínio oculto, independentemente do modelo de IA subjacente configurado.

## 1. Diretórios de Trabalho e Referência
- **Projeto Ativo (Código executável)**: `F:\POMD IDLE\`
  - Qualquer edição, teste, script HTML ou JS do jogo deve ser feito exclusivamente nesta pasta.
- **Referência Local do PMDO**: `F:\POMD IDLE\third_party\PMDOSetup\PMDO\`
  - `Data/AI/`: Contém os JSONs de táticas e planos (`wander_dumb.json`, `wander_normal.json`, `wait_only.json`, etc.).
  - `Data/Monster/`: Estatísticas e dados de Pokémon.
  - `Data/Skill/`: Movimentos e golpes.
- **Referência de Código C# / Dump**: `F:\POMD IDLE\third_party\PMDODump\`
  - `DataGenerator/Data/AIInfo.cs`: Lógica dos planos de IA.
- **Referência GitHub do Projeto**: `https://github.com/audinowho/PMDO` e `https://github.com/Audino/RogueEssence`
- **Contexto do Repositório PMDODump (índice rápido)**: `docs/PMDODump-context.md` (na raiz do projeto). Gerado automaticamente pelo git-context a partir do repositório `audinowho/PMDODump`. Serve como índice rápido de assinaturas e estrutura: DataGenerator em C# (`SkillsGen5Plus.cs`, `SkillInfo.cs`, `AIInfo.cs`, `ItemInfo.cs`, `ZoneInfo*.cs`), Scripts em Python, DataAsset, File Tree e camadas. **Não substitui o código bruto**: para fórmulas, fórmulas exatas e tratamento de estados, consulte o third_party/PMDODump. Se o repositório for atualizado, o arquivo pode ficar desatualizado e deve ser regenerado.
- **Mapa Completo dos Dados PMDO**: `C:\Users\Derus\Documents\Codex\2026-10-09\vam\outputs\pmdo-data-mapping\mapa-completo-dos-dados-pmdo.md` (perdido no incidente de 2026-11-17; pendente de recuperacao ou recriacao). Inventário estrutural de TODO o `Data` canônico (v0.8.12): 6024 arquivos / 102.7 MiB, função de cada subsistema (AI, AutoTile, Element, Intrinsic, Item, MapStatus, Monster, Rank, Script, Skill, Status, Terrain, Tile, Zone), anatomia de uma zona (`GenSteps` por andar, tema via `MapTextureStep` com par chão+parede, times inline via `SpecificTeamSpawner` e pool em `TeamSpawnZoneStep`, tabelas de itens em `ItemSpawnZoneStep`), formatos de arquivo e limitações declaradas. Use-o como guia antes de navegar nos JSONs/dumps brutos; os campos e valores exatos devem ser confirmados nos arquivos reais em `F:\POMD IDLE\third_party\PMDOSetup\PMDO\Data`.
- **Mapeamento de Ações de Animação (GFXParams.xml)**: `docs/MAPA-ACOES-GFXPARAMS.md`. Índice completo (114 ações) do `Base/GFXParams.xml` do PMDO: a lista `<Action>` define o índice serializado como `ActionType` nos JSONs de skill (pose Attack=5, Strike=8 etc.), com flag Dash e cadeia de Fallbacks. Use-o ao interpretar a coluna "Pose" de relatórios de auditoria de VFX e ao mapear poses do sprite no motor.
- **Relatório de Arquétipos de Animação (skills)**: `docs/RELATORIO-ARQUETIPOS-ANIMACAO-2026-11-13.md`. Explica cada arquétipo (MELEE=AttackAction, DASH=DashAction, PROJETIL=ProjectileAction, AREA=AreaAction, CEU_OU_ARREMESSO=ThrowAction, ONDA=WaveMotionAction, OFFSET=OffsetAction, SELF=SelfAction) — mecânica canônica, hitbox e campos — e lista as 643 skills classificadas com ID | Nome | Range | Pose | Features | Veredito, para revisão do dono do jogo. Use junto com `RELATORIO-SKILL-VFX-2026-11-13.md`.

## 2. Política de Testes e Validações
- **Sempre perguntar antes de encerrar uma alteração**: pergunte ao usuário se ele consegue executar o teste no navegador.
- **Se o usuário puder testar**: aplicar o cache-busting necessário e notificar imediatamente para que ele faça o teste direto no navegador.
- **Se o usuário não puder testar** (ou pedir para que eu teste): eu mesmo executo o teste, a simulação ou a validação necessária e informo o resultado.
- Scripts de teste, benchmarks ou simulações sintéticas usados na validação são temporários e não devem permanecer no projeto, salvo pedido explícito do usuário.

## 3. Fluxo Obrigatório de Implementação com Código Canônico (C# / Lua)

**Sempre que uma nova funcionalidade, mecânica, cálculo ou inteligência for implementada:**

- **Consulta Prévia Canônica** (Passo Obrigatório):
  - É **obrigatório** localizar e ler o script original correspondente em C# (`third_party/PMDODump/` ou RogueEssence) ou Lua antes de propor qualquer código em JavaScript.
  - Proibido inventar lógicas ou fórmulas do zero sem antes conferir como o RogueEssence / PMDO original implementou.

- **Transpilação para JavaScript**:
  - Escrever o código diretamente em JavaScript ES6 modular do projeto.
  - Manter os nomes das propriedades, fórmulas matemáticas e tratamento de estados idênticos à ROM/PMDO.
  - Retornar código limpo pronto para encaixar em `F:\POMD IDLE\src\`.

## 4. PROIBIÇÃO DE EMOTICONS E EMOJIS EM TODO O PROJETO

- **ZERO emoticons / emojis / símbolos decorativos** em qualquer parte do projeto:
  - Mensagens de log, HUD, dicas, textos de UI (HTML, JS, canvas), mensagens do console DevTool.
  - Código-fonte: strings, comentários, variáveis, logs de debug, mensagens de erro.
  - Dados: data/*.js, data/*.json usados em tempo de execução.
  - Documentação gerada (CHANGELOG, relatórios, roadmap) — preferir texto simples.
- **Não utilizar** caracteres Unicode de emoticon/emoji nem pictogramas como 💤 🩸 🩺 🔊 ⚡ 🔥 💡 🎒 🗺️ 🍂 ⭐ 💢 ✨ 💥 ◎ ▸ ² etc. como decoração visual de texto.
- Se for necessária uma representaçção gráfica, usar os **sprites do projeto** ou elementos de desenho (HUD canvas, imagens em estágio, ícones do PMDO como ícone de status de batalha), não caracteres Unicode.
- Mensagens devem ser **texto puro** — compactas, objetivas e em PT-BR; o clima visual é dado pelo HUD (fundo, moldura, cores), não por símbolos.
- Qualquer arquivo do projeto que contenha emoticons em strings de runtime deve ser limpo para o padrão — removendo o pictograma e mantendo a mensagem.

## 5. Controle de Versão (Git/GitHub) e Backup

- **Commits e push pelo assistente**: o assistente pode (e deve, quando apropriado) realizar `git add`, `git commit` e `git push` para registrar e preservar o trabalho no repositório, desde que o ambiente e a autenticação permitam.
- **Boas práticas antes de commitar/push**:
  - Revisar `git status`/diff para incluir apenas alterações intencionais; respeitar `.gitignore` e evitar versionar artefatos temporários, logs de teste, capturas de depuração ou lixo gerado.
  - Usar mensagens de commit claras e objetivas (de preferência em pt-BR), descrevendo a mudança/etapa.
  - Manter `CHANGELOG.md` atualizado conforme a política do projeto (após implementações relevantes).
  - Sempre que viável, validar alterações (sintaxe/testes/smoke test) antes de commitar e informar o resultado.
- **Cuidados**: não sobrescrever/remover trabalho do usuário sem necessidade; tratar erros de push (autenticação, conflitos, arquivos grandes/limites do GitHub, necessidade de LFS ou ajuste de histórico) com transparência e propor/realizar a correção adequada quando possível.
- **Objetivo**: manter histórico e backup remoto (GitHub) atualizados para reduzir risco de perda de código/arquivos.

## 6. Apagamento Seguro (3 verificacoes + releitura 3x)

- Regras globais (todas as sessoes e projetos) em `C:\Users\Derus\.config\opencode\regras-apagamento-seguro.md`, carregadas via `~/.config/opencode/opencode.json`.
- **Verificacao 1 - Releitura do codigo, 3 vezes**: reler o comando/script final 3 vezes antes de executar; releitura 1 identifica variavel por variavel, escapes e `\`; releitura 2 confere inventario (contagem/bytes) contra a lista aprovada na ultima mensagem; releitura 3 confirma que o texto executado e exatamente o aprovado. Qualquer diferenca: parar e pedir nova aprovacao.
- **Verificacao 2 - Alvo proibido**: nunca raiz de unidade, diretorio do projeto, `.git/`/`third_party/` inteiros, `Documents`/`Downloads`/`Users`/`Desktop` inteiros, ou qualquer ancestral do CWD. Script obrigatorio: `scripts/verificar-apagar.ps1 -Alvo <caminho>` (aborta para proibidos e mostra inventario).
- **Verificacao 3 - SEMPRE lixeira; confirmacao nominal**: MOVER por padrao para `C:\Users\Derus\.local\share\opencode\trash-pomd-<AAAAMMDD-HHMMSS>\` (nunca excluir definitivamente; quem esvazia a lixeira e o usuario); exclusao definitiva nao existe por turno de assistente — so o usuario esvazia a Lixeira do Windows. Listas genericas ("apaga o resto", "limpa a pasta") nunca bastam; mudanca na lista reinicia a aprovacao.
- Contexto deste quadro: incidente de 2026-11-17, em que um comando com escapes errados apagou o repositorio inteiro junto com a raiz de `F:\`. Este conjunto existe para que nunca aconteca de novo.