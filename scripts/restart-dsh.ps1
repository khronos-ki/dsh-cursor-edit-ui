Get-Process -Name 'DeepSeek Harness' -ErrorAction SilentlyContinue | Stop-Process -Force
Start-Sleep 2
Start-Process 'D:\dsh\DeepSeek Harness.exe' -ArgumentList '--remote-debugging-port=9333'
Start-Sleep 15
