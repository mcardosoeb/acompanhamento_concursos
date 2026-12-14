# Remove a tarefa agendada (para parar o monitoramento).  Uso: npm run desagendar
Unregister-ScheduledTask -TaskName 'Acompanhamento de Concursos' -Confirm:$false
Write-Host 'Tarefa removida. O monitoramento foi desligado.'
