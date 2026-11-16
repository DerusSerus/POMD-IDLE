# Relatório — Stealth Rock (2026-11-14)

Fonte: JSON canônico do PMDO (`Data/Skill/stealth_rock.json`, skill Stealth Rock, IndexNum 328? — confirmar ID antes de implementar).

## Mecânica canônica confirmada

- A habilidade Stealth Rock tem **categoria 3 (Status)** e dano base zero.
- Ela usa o evento **`SetTrapEvent`** com parâmetro **`TrapID: "trap_stealth_rock"`**.
- O comportamento é de **arremesso**: o Pokémon arremessa pedras pontiagudas (tipo pedra, associadas a *Stone Edge*) em até **3 SQMs** de distância.
- Quando a rocha aterrissa no chão, ela **finca uma armadilha invisível** no tile atingido.
- Quem pisar nessa armadilha posteriormente sofre **dano do tipo Pedra** ao entrar no SQM.

## Estado no projeto PMD IDLE

- **Não implementado ainda** — capturado para implementação futura.
- Necessita: resolução do ID canônico exato da skill, definição de comportamento de arremesso (reta) e instalação da armadilha na tile de pouso, com dano tipo Pedra ao pisá-la.

## Notas

- A decisão de implementar ou não ficar por aqui deve ser alinhada com o dono antes de qualquer código novo.
- Se for implementar, seguir o mesmo padrão dos DashActions (dados canônicos via `tools/export_skills_dash.cjs`, hitbox via `src/combat/attackArea.js`, VFX/SFX via `src/effects/effectManager.js`).
