# verificar-apagar.ps1 - 3 verificacoes obrigatorias; NUNCA apaga definitivamente
# Uso pelo assistente (agente):
#   .\scripts\verificar-apagar.ps1 -Alvo "C:\caminho"            # so mostra inventario (nao faz nada)
#   .\scripts\verificar-apagar.ps1 -Alvo "C:\caminho" -Mover     # MOVE para a lixeira (backup datado); nunca exclui
# Regras globais: ~/.config/opencode/regras-apagamento-seguro.md (Verificacao 1 a 3)
# IMPORTANTE: este script nao contem nenhuma chamada de exclusao definitiva (Remove-Item) para
# que a perda de dados por erro seja impossivel por este caminho. Exclusao definitiva so pelo usuario,
# via Lixeira do Windows, ou com autorizacao expressa e separada em mensagem propria.
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string[]]$Alvo,
  [switch]$Mover
)
$ErrorActionPreference = 'Stop'

$LIXEIRA = "C:\Users\Derus\.local\share\opencode\trash-pomd-$(Get-Date -Format yyyyMMdd-HHmmss)"

# ---------------- Verificacao 2 - raiz/ancestral proibido ----------------
foreach ($a in $Alvo) {
  if ([string]::IsNullOrWhiteSpace($a)) { throw "ABORTAR: alvo vazio/nulo." }
  if (-not (Test-Path $a)) { throw "ABORTAR: alvo nao existe: $a" }
  $resolved = (Resolve-Path $a -ErrorAction Stop).ProviderPath
  $root = [System.IO.Path]::GetPathRoot($resolved)
  $limpo = $resolved.TrimEnd('\', '/')
  $proibOriginais = @(
    "${env:USERPROFILE}",
    "C:\Users",
    "C:\Users\Derus",
    "C:\Users\Derus\Documents",
    "C:\Users\Derus\Downloads",
    "C:\Users\Derus\Documents\Codex",
    "F:\POMD IDLE",
    "$root"
  )
  foreach ($p in $proibOriginais) {
    if ($limpo -eq $p.TrimEnd('\', '/')) { throw "ABORTAR: alvo proibido ($p): $resolved" }
  }
  $subUso = $limpo -match '^(F:\\POMD IDLE)(\\)?(\.git$|third_party\\?$)'
  if ($subUso) { throw "ABORTAR: pastas sensiveis (git/third_party): $resolved" }
  if ($root.Length -le 3 -and $resolved.TrimEnd('\','/') -eq $root.TrimEnd('\','/')) { throw "ABORTAR: raiz de unidade: $resolved" }
  Write-Output "VERIFICACAO 2 OK - alvo permitido: $resolved"
}

# ---------------- Verificacao 2b - inventario (contagem + bytes) ----------------
foreach ($a in $Alvo) {
  $resolved = (Resolve-Path $a).ProviderPath
  $count = 0; $bytes = [long]0
  $item = Get-Item $resolved -Force
  if ($item.PSIsContainer) {
    $objs = Get-ChildItem $resolved -Recurse -Force -ErrorAction SilentlyContinue
    $count = $objs.Count
    $bytes = [long](($objs | Measure-Object Length -Sum -ErrorAction SilentlyContinue).Sum)
  } else {
    $count = 1; $bytes = $item.Length
  }
  Write-Output ("INVENTARIO: {0} | itens={1} | bytes={2:N0}" -f $resolved, $count, $bytes)
}

Write-Output ""
Write-Output "Sem -Mover: nada sera movido; apenas o inventario acima."
Write-Output "Com -Mover: itens SERAO MOVIDOS para a lixeira do projeto (backup), nunca excluidos definitivamente."
Write-Output "Exclusao DEFINITIVA nao existe por este script; quem apaga de vez e o usuario, na Lixeira do Windows."
if (-not $Mover) { exit 0 }

# ---------------- Verificacao 3 - MOVER para lixeira (backup) ----------------
New-Item -ItemType Directory -Path $LIXEIRA -Force | Out-Null
foreach ($a in $Alvo) {
  $resolved = (Resolve-Path $a).ProviderPath
  $nome = Split-Path $resolved -Leaf
  $destino = Join-Path $LIXEIRA $nome
  $i = 1
  while (Test-Path $destino) { $destino = Join-Path $LIXEIRA ("{0} ({1})" -f $nome, $i); $i++ }
  Move-Item $resolved $destino -Force
  Write-Output ("MOVIDO para lixeira: {0} -> {1}" -f $resolved, $destino)
}
Write-Output ""
Write-Output ("Resumo: {0} item(ns) movido(s) | lixeira: {1}" -f $Alvo.Count, $LIXEIRA)
Write-Output "A exclusao definitiva so acontece se VOCE esvaziar a Lixeira no Windows; nada foi apagado para sempre."
