# Abre o painel no motor do Internet Explorer 11 (o que o Office 2016/2019 pode usar). Precisa de `npm run build`.
$ErrorActionPreference = 'Stop'
$emulacao = 'HKCU:\Software\Microsoft\Internet Explorer\Main\FeatureControl\FEATURE_BROWSER_EMULATION'
New-Item -Path $emulacao -Force | Out-Null
Set-ItemProperty -Path $emulacao -Name 'powershell.exe' -Value 11001 -Type DWord

$servidor = Start-Process node -ArgumentList 'tests/ie11/servidor.mjs' -PassThru -NoNewWindow
try {
  Start-Sleep -Seconds 4
  Add-Type -AssemblyName System.Windows.Forms
  $browser = New-Object System.Windows.Forms.WebBrowser
  $browser.ScriptErrorsSuppressed = $true
  # Começa pelo endereço do manifesto: o painel tem de passar sozinho para o modo simples.
  $browser.Navigate('http://localhost:8123/taskpane.html?_host_Info=teste')

  $resultado = $null
  $limite = (Get-Date).AddSeconds(120)
  while (-not $resultado -and (Get-Date) -lt $limite) {
    [System.Windows.Forms.Application]::DoEvents()
    Start-Sleep -Milliseconds 50
    if ($browser.Document) {
      $elemento = $browser.Document.GetElementById('resultado')
      if ($elemento) { $resultado = $elemento.InnerText }
    }
  }
  Write-Output "Internet Explorer $($browser.Version)"
  if (-not $resultado) { throw "sem resultado; endereco: $($browser.Url); pagina: $($browser.DocumentText)" }
  Write-Output $resultado
  if (-not $resultado.StartsWith('OK')) { throw 'o teste no IE11 falhou' }
  if ($resultado -notmatch 'classico\.html\?_host_Info=teste') { throw 'nao passou para o modo simples' }
} finally {
  Stop-Process -Id $servidor.Id -ErrorAction SilentlyContinue
}
