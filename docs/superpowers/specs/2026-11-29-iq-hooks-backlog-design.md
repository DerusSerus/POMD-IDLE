# Design: Fechar o backlog dos hooks de IQ pendentes

Data: 2026-11-29. Tamanho: pequeno, uma fatia documental. Nenhuma regra de gameplay muda.

## 1. Intencao e motivo

A R2 IQ F3 entregou 53 hooks ativos e deixou 8 habilidades marcadas com `hookPendente: true`. Hoje o dado so diz "pendente", sem explicar o motivo, e o `ROADMAP.md` ainda classifica IQ como "Pendente" na linha 88, embora F1, F2 e F3 estejam publicados. O dono pediu para fechar esse backlog: transformar a pendencia em informacao rastreavel, sem inventar comportamento.

## 2. Abordagens consideradas

1. **Fechar o backlog formalmente (escolhida).** Manter as 8 sem comportamento, acrescentar o pre-requisito de cada uma, corrigir o roadmap e os testes. Custo baixo, risco zero de regra inventada, e deixa claro qual sistema destravar primeiro.
2. **Implementar as 8 de verdade.** Exige criar resgate, item segurado, contra-ataque do inimigo, baú de tesouro, evento pos-ataque, status Cringe e Monster House, além de extrair probabilidades das ROMs. As descricoes da Bulbapedia dizem apenas "may", "slightly better" e "under certain conditions". Fora desta fatia.
3. **Hibrido parcial.** Ligar apenas `item_catcher` e as de ataque extra a eventos novos. Ainda exigiria definir chances por aproximacao, o que quebra a regra de nao inventar numero canonico.

## 3. Objetivos

- Cada uma das 8 skills pendentes passa a declarar qual sistema do motor falta.
- O registrador de hooks expoe essa informacao sem alterar `pendentes()` nem `aplicar()`.
- O `ROADMAP.md` passa a refletir o entregue (F1-F3) e o que depende de sistema futuro.
- Os testes headless fixam o novo contrato e toda a suite continua verde.

## 4. Nao objetivos e anti-objetivos

- Nao criar evento novo no motor, nem chance, duracao ou condicao inventada.
- Nao alterar as 54 skills com hook ativo, nem o comportamento das 53 registradas.
- Nao mexer na wiki: `src/wiki/wiki.js` mostra a tabela classica de Explorers via `IQ_EOS_DATA`, nao o estado de implementacao do motor. Misturar os dois exigiria um campo novo na tabela externa, fora do escopo.
- Nao tocar nos 30 arquivos em edicao do dono.

## 5. Restricoes

- Fonte das descricoes: referencia externa classica (Bulbapedia/Serebii), nao dado nativo do PMDO. No `third_party/` so aparecem `MonsterHouse` no C# de geracao e `Intimidator` em `leer.json`; as demais nao tem dado canonico local.
- TDD RED/GREEN por fatia, com cache-busting em todo JS tocado.
- Servidor HTTP exclusivo do dono em `http://127.0.0.1:8001/jogo.html`; nao abrir nem fechar outro servidor.
- Rodar todos os `node tools/test_*_headless.cjs` e `node tools/test_traps.js` antes de publicar.

## 6. Decisoes tomadas aqui

- Manter `hookPendente: true` por compatibilidade com leitores atuais e acrescentar `preRequisito` em `data/iqExplorers.js`, com estes valores:
  - `escapist`: "missao de resgate e fuga do alvo"
  - `item_catcher`: "slot de item segurado"
  - `hit_and_runner`: "contra-ataque do inimigo"
  - `collector`: "baú de tesouro ao abater"
  - `extra_striker`: "evento pos-ataque"
  - `quick_striker`: "evento pos-ataque"
  - `intimidator`: "status Cringe"
  - `house_avoider`: "Monster House na geracao de andares"
- `src/core/iqSkillsHooks.js` ganha `pendencias()`, com `{ id, nome, preRequisito }` das oito. `pendentes()` continua devolvendo so os IDs e o filtro em `registrar()` continua bloqueando hook para essas skills.
- `ROADMAP.md`: item 8 passa de "Pendente" para "Parcial", com nota de que F1-F3 estao publicados e 8 skills aguardam pre-requisito; o paragrafo da linha 215 troca a lista simples por uma lista com o pre-requisito de cada skill.
- Cache-busting `?v=20261129_iq_f3_backlog` em `data/iqExplorers.js` e `src/core/iqSkillsHooks.js`, com os contratos dos testes ajustados.
- `CHANGELOG.md` recebe entrada "Documentado" descrevendo o fechamento do backlog.

## 7. Validacao

- RED: teste headless falha ao exigir `preRequisito` nas oito skills e `pendencias()` no registrador.
- GREEN: teste passa; suite completa sem falhas.
- Navegador na porta 8001 com recarga forçada: sem erro de console e as versoes novas dos dois scripts carregadas.
- Conferir `git diff --cached --name-only` antes do commit, commitar e publicar.

## 8. Deixado para o builder

Escolher, em conversa futura, qual sistema destravar primeiro (resgate, item segurado, contra-ataque, baú, pos-ataque, Cringe ou Monster House). A implementacao real de cada skill volta ao brainstorming para extrair a regra canonica antes de escrever codigo.

Aprova este design para seguir para o plano?
