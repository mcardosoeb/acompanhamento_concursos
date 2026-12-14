' Executa a verificação sem abrir janela e grava a saída em logs\verificar.log.
Set fso = CreateObject("Scripting.FileSystemObject")
pasta = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName))
Set sh = CreateObject("WScript.Shell")
sh.CurrentDirectory = pasta
If Not fso.FolderExists(pasta & "\logs") Then fso.CreateFolder(pasta & "\logs")
sh.Run "cmd /c node_modules\.bin\tsx.cmd --env-file=.env src\index.ts check >> logs\verificar.log 2>&1", 0, True
