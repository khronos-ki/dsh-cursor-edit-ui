$ids = Get-CimInstance Win32_Process -Filter "Name='DeepSeek Harness.exe'" |
  Where-Object { $_.CommandLine -match '--type=renderer' } |
  Select-Object -ExpandProperty ProcessId
foreach ($id in $ids) {
  $a = (Get-Process -Id $id).CPU
  Start-Sleep 5
  $b = (Get-Process -Id $id).CPU
  "renderer {0}: {1:N2} CPU-s / 5s (> 2 means a busy loop)" -f $id, ($b - $a)
}
