# Extensao F3: practice_swinger

## Intencao

Fechar o unico ponto aberto da F3: a skill `practice_swinger` (grupos C, D, G, I e J, IQ 195) ainda nao tem comportamento. A descricao classica diz que, quando o ator erra um golpe, Ataque e Ataque Especial ficam elevados somente no proximo turno.

## O que o motor ja faz (recon)

- `src/entities/entidades.js:1430-1441`: o erro dispara `iqSkillsHooks.aplicar('erroAtaque', this, { ator: this, alvo: t })`; hoje so `wary_fighter` consome esse evento.
- `src/combat/statusEngine.js:1636-1643`: `tickInicioDeTurno` dispara `iqSkillsHooks.aplicar('inicioTurno', alvo, ...)`, uma vez por turno do ator (`src/turns/turnos.js:513-515`).
- `src/combat/statStages.js:62-73`: `obterEstagio` consulta `iqSkillsHooks.aplicar('estagio', alvo, ctx)` e soma `ctx.deltas` ao valor efetivo sem alterar a base gravada. E o caminho ja usado por `time_tripper`, `aggressor` e `defender`.
- `src/core/iqSkillsHooks.js:15-21`: `registrar` guarda um unico evento por skill em `registradas[id]` e `aplicar` compara `registro.evento !== alvo`.

## Abordagem escolhida

Buff passivo com contador, sem alterar estagios gravados e sem criar evento novo no motor. Como `practice_swinger` precisa de tres eventos, o registrador passa a aceitar um array de eventos por skill; registros de evento unico continuam com o formato atual e nao mudam os testes existentes.

## Design

- `registrar(idSkill, evento, fn)`: `evento` pode ser string ou array. `aplicar` aceita qualquer evento da lista e passa o nome do evento como terceiro argumento da funcao (`fn(ator, contexto, evento)`). Funcoes atuais ignoram o argumento extra.
- Novo hook `practice_swinger` com os eventos `erroAtaque`, `inicioTurno` e `estagio`:
  - `erroAtaque`: grava `ator._iqPracticeSwingerTurnos = 2` (o turno em que o erro acontece mais o proximo).
  - `inicioTurno`: se o contador for maior que zero, decrementa em 1.
  - `estagio`: se o contador for maior que zero, acrescenta `+1` em `atk` e/ou `spAtk` aos `ctx.deltas`, conforme o `ctx.stat` consultado.
- Cadeia de tempo: erro no turno N deixa o contador em 2; o inicio do turno N+1 o reduz para 1 e o buff vale durante todo o turno N+1; o inicio do turno N+2 zera e o buff some. Um novo erro reinicia a cadeia.
- O incremento e `+1` em cada stat, o menor delta ja existente no motor (`cheerleader`, `aggressor`). Nenhum numero canonico novo e inventado.
- O limite de estagio (`-6..+6`) continua sendo aplicado por `obterEstagio`; a base gravada em `alvo.statStages` nao e tocada.

## Validacao

- TDD: teste headless novo `tools/test_iq_hooks_practice_swinger_headless.cjs`, RED antes do codigo e GREEN depois.
- Casos do teste: registro dos tres eventos; sem skill nao ha contador nem delta; erro ativa; o delta so aparece em `atk`/`spAtk`; o contador decrementa no inicio de turno; o buff desaparece no segundo inicio de turno; um novo erro reativa; erro com `wary_fighter` continua recuando (sem regressao).
- Suite headless completa `node tools/test_*_headless.cjs` e `node tools/test_traps.js` apos a mudanca.
- Cache-busting: atualizar a versao de `iqSkillsHooks.js` em `jogo.html` e nos testes headless que a carregam.
- Validacao no navegador em `http://127.0.0.1:8001/jogo.html`, sem abrir servidor em outra porta.

## Nao objetivos

- Nao alterar `statStages.js`, `statusEngine.js`, `entidades.js` nem `turnos.js`: todos os eventos necessarios ja existem.
- Nao alterar numeros canonicos, descricoes ou grupos de IQ.
- Nao tocar nos arquivos que o dono mantem em edicao.

## Restricoes

- Texto em pt-BR, sem emojis nem simbolos decorativos Unicode.
- Um commit com mensagem clara, CHANGELOG atualizado e push para `origin/main`.
- Perguntar ao dono ao final se ele consegue testar no navegador.

## Pendente para o implementador

- Nenhuma decisao de produto em aberto. Ajustes locais de nome de variavel nao exigem nova aprovacao.
