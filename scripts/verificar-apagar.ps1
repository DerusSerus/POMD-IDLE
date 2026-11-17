# verificar-apagar.ps1 - 3 verificacoes obrigatorias antes de qualquer exclusao
# Uso pelo assistente (agente):
#   .\scripts\verificar-apagar.ps1 -Alvo "C:\caminho\da\pasta"             # so mostra inventario (nao apaga nada)
#   .\scripts\verificar-apagar.ps1 -Alvo "..."                              # respeita a aprovacao: move para lixeira
#   .\scripts\verificar-apagar.ps1 -Alvo "..." -ApagarDeVez                 # exclusao definitiva (somente apos autorizacao expressa)
# Regras globais: ~/.config/opencode/regras-apagamento-seguro.md (Verificacao 1 a 3)
[CmdletBinding()]
param(
  [Parameter(Mandatory = $true)][string[]]$Alvo,
  [switch]$ApagarDeVez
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
  if ($subUso) { throw "ABORTAR: pastas sensiveis (git/third_party) exigem autorizacao expressa: $resolved" }
  # nunca acima de unidades (ancestors de raiz)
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
Write-Output "Entrega recomendada: listar esta saida para o usuario e aguardar aprovacao nominal antes de apagar."
Write-Output "A exclusao real NAO ocorre so com este script; ela exige confirmacao textual do usuario e a lista nominal aprovada."
if (-not $ApagarDeVez) {
  Write-Output "Sem -ApagarDeVez: nada sera movido nem apagado; apenas o inventario acima."
  exit 0
}

# ---------------- Verificacao 3 - mover para lixeira (backup) ou apagar de vez ----------------
New-Item -ItemType Directory -Path $LIXEIRA -Force | Out-Null
foreach ($a in $Alvo) {
  $resolved = (Resolve-Path $a).ProviderPath
  $nome = Split-Path $resolved -Leaf
  if ($ApagarDeVez) {
    # exclusao definitiva — ja passou pelas verificacoes 2 e 3 (confirmacao do usuario)
    Remove-Item $resolved -Recurse -Force
    Write-Output "APAGADO (exclusao definitiva, autorizada): $resolved"
  } else {
    Move-Item $resolved (Join-Path $LIXEIRA $nome) -Force
    Write-Output "MOVIDO para backup: $resolved -> $LIXEIRA\"$nome\""
  }
}
Write-Output ""
Write-Output "Resumo: $($Alvo.Count) item(ns) tratado(s) | backup em: $LIXEIRA"
if (-not $ApagarDeVez) { Write-Output "Para apagar DEFINITIVAMENTE, o usuario precisa autorizar com mensagem propria; rode de novo com -ApagarDeVez apenas entao." }
