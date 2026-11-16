# Guia simples de Git e backup (POMD IDLE)

Este projeto já está configurado com Git e GitHub para ajudar a evitar perda de arquivos.

## O que já está configurado
- Repositório Git local com remoto `origin` no GitHub.
- `.gitignore`: evita versionar arquivos temporários, logs de teste e lixo gerado.
- `.gitattributes`: normalização de arquivos de texto e uso de Git LFS para arquivos grandes específicos.
- `.githooks/pre-commit`: verificações básicas antes de cada commit (bloqueia temporários/artifacts e arquivos muito grandes; checa sintaxe de JS quando possível).
- Regras do projeto em `.gemini/rules/pmd-rules.md` e `AGENTS.md`: o assistente pode/deve fazer commit e push quando apropriado.

## Como funciona o backup (em termos simples)
- **Commit**: salva um “ponto de restauração” no seu computador (histórico local).
- **Push**: envia esses commits para o GitHub (cópia remota/backup online).
- Se algo quebrar ou for apagado depois de commitado/enviado, é possível recuperar versões anteriores.

Importante: mudanças que **não** foram commitadas (e enviadas) podem não estar no backup.

## Rotina recomendada
1. Após uma alteração/etapa funcionando, pedir para o assistente revisar e fazer commit.
2. Enviar para o GitHub (push) para manter o backup remoto atualizado.
3. Evitar manter trabalho importante só local por muito tempo sem commit/push.

## Arquivos grandes
- O GitHub limita o tamanho de arquivos no push. Arquivos muito grandes devem usar **Git LFS**.
- Este projeto já usa LFS para alguns arquivos grandes de referência. Se você adicionar novos arquivos grandes (banco de dados, dumps, etc.), avise o assistente para configurar o LFS antes do commit/push.

## Se algo der errado
- O assistente deve informar erros (ex.: falha de autenticação, conflito, arquivo grande, problema de histórico) e tentar resolver com segurança.
- Em caso de perda/corrupção de arquivo, o histórico de commits pode permitir recuperar versões anteriores (desde que tenham sido salvas no Git).