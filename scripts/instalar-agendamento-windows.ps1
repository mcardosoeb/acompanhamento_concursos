# Instala (ou atualiza) a tarefa do Agendador de Tarefas do Windows que verifica
# as publicações a cada 1 hora e logo depois que você entra no Windows.
# Uso (na pasta do projeto):  npm run agendar
$ErrorActionPreference = 'Stop'
$Pasta = Split-Path -Parent $PSScriptRoot
$Nome = 'Acompanhamento de Concursos'
$Vbs = Join-Path $PSScriptRoot 'executar-oculto.vbs'

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  throw 'Node.js não encontrado. Instale a versão LTS em https://nodejs.org e abra o terminal de novo.'
}
if (-not (Test-Path (Join-Path $Pasta '.env'))) {
  throw "Arquivo .env não encontrado em $Pasta. Copie o .env.example para .env e preencha o token e o chat ID."
}
if (-not (Test-Path (Join-Path $Pasta 'node_modules'))) {
  Push-Location $Pasta; npm ci; Pop-Location
}

# Roda sem abrir janela (wscript + .vbs) e com a pasta do projeto como diretório.
$Acao = New-ScheduledTaskAction -Execute 'wscript.exe' -Argument "`"$Vbs`"" -WorkingDirectory $Pasta

# 1) Ao entrar no Windows (com 2 minutos de espera para a internet conectar).
$AoEntrar = New-ScheduledTaskTrigger -AtLogOn -User "$env:USERDOMAIN\$env:USERNAME"
$AoEntrar.Delay = 'PT2M'
# 2) A cada 1 hora, para sempre.
$CadaHora = New-ScheduledTaskTrigger -Once -At (Get-Date).Date -RepetitionInterval (New-TimeSpan -Hours 1)

# StartWhenAvailable: se o PC estava desligado no horário, roda assim que puder.
$Config = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries `
  -RunOnlyIfNetworkAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 10)

Register-ScheduledTask -TaskName $Nome -Action $Acao -Trigger @($AoEntrar, $CadaHora) -Settings $Config `
  -Description 'Verifica novas publicações de concursos e envia ao Telegram.' -Force | Out-Null

Start-ScheduledTask -TaskName $Nome
Write-Host "Pronto! A tarefa '$Nome' foi criada e já está rodando."
Write-Host "Ela roda a cada 1 hora e sempre que você entrar no Windows."
Write-Host "Histórico: $Pasta\logs\verificar.log"
