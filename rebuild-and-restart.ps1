[CmdletBinding()]
param(
    [int]$CloseTimeoutSeconds = 20,
    [int]$ApiTimeoutSeconds = 30
)

$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSCommandPath
$distPath = Join-Path $projectRoot 'dist'
$pythonPath = Join-Path $projectRoot '.venv\Scripts\python.exe'
$specPath = Join-Path $projectRoot 'SlimRosters.spec'
$exePath = Join-Path $distPath 'SlimRosters-Atualizado.exe'
$apiUri = 'http://127.0.0.1:8767/api/status'

if (-not (Test-Path -LiteralPath $pythonPath -PathType Leaf)) {
    throw "Python da venv não encontrado: $pythonPath"
}
if (-not (Test-Path -LiteralPath $specPath -PathType Leaf)) {
    throw "Spec do PyInstaller não encontrado: $specPath"
}

Write-Host "Projeto: $projectRoot"
Write-Host 'Vou fechar o Slim Rosters, recompilar e abrir o EXE atualizado.'
Write-Host 'Confirme antes que não há publicação em andamento nem formulário com dados não salvos.'
$answer = Read-Host 'Digite S para continuar'
if ($answer -notin @('S', 's', 'Sim', 'sim')) {
    Write-Host 'Cancelado. Nenhum processo foi fechado e nenhum arquivo foi alterado.'
    exit 0
}

$runningApps = @(Get-CimInstance Win32_Process | Where-Object {
    $_.ExecutablePath -and
    [IO.Path]::GetFileName($_.ExecutablePath) -like 'SlimRosters*.exe' -and
    [IO.Path]::GetFullPath($_.ExecutablePath).StartsWith($distPath, [StringComparison]::OrdinalIgnoreCase)
})

if ($runningApps.Count -gt 0) {
    Write-Host "Fechando $($runningApps.Count) processo(s) do Slim Rosters em dist..."
    foreach ($app in $runningApps) {
        $process = Get-Process -Id $app.ProcessId -ErrorAction SilentlyContinue
        if ($process -and $process.MainWindowHandle -ne 0) {
            [void]$process.CloseMainWindow()
        }
    }

    $deadline = (Get-Date).AddSeconds($CloseTimeoutSeconds)
    do {
        Start-Sleep -Milliseconds 500
        $remaining = @(Get-CimInstance Win32_Process | Where-Object {
            $_.ExecutablePath -and
            [IO.Path]::GetFileName($_.ExecutablePath) -like 'SlimRosters*.exe' -and
            [IO.Path]::GetFullPath($_.ExecutablePath).StartsWith($distPath, [StringComparison]::OrdinalIgnoreCase)
        })
    } while ($remaining.Count -gt 0 -and (Get-Date) -lt $deadline)

    if ($remaining.Count -gt 0) {
        Write-Warning 'O app não fechou pela janela; encerrando somente os processos SlimRosters*.exe dentro da pasta dist confirmados acima.'
        foreach ($app in $remaining) {
            Stop-Process -Id $app.ProcessId -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Seconds 2
    }
}

$remaining = @(Get-CimInstance Win32_Process | Where-Object {
    $_.ExecutablePath -and
    [IO.Path]::GetFileName($_.ExecutablePath) -like 'SlimRosters*.exe' -and
    [IO.Path]::GetFullPath($_.ExecutablePath).StartsWith($distPath, [StringComparison]::OrdinalIgnoreCase)
})
if ($remaining.Count -gt 0) {
    throw 'Ainda existe um processo SlimRosters*.exe em dist. Build cancelado para não substituir arquivos em uso.'
}

Write-Host 'Executando PyInstaller...'
& $pythonPath -m PyInstaller --noconfirm $specPath
if ($LASTEXITCODE -ne 0) {
    throw "PyInstaller terminou com código $LASTEXITCODE. O EXE não será aberto."
}
if (-not (Test-Path -LiteralPath $exePath -PathType Leaf)) {
    throw "PyInstaller terminou, mas o artefato esperado não existe: $exePath"
}

Write-Host "Abrindo: $exePath"
$started = Start-Process -FilePath $exePath -WorkingDirectory $projectRoot -PassThru
Write-Host "Processo iniciado: PID $($started.Id)"

$apiDeadline = (Get-Date).AddSeconds($ApiTimeoutSeconds)
$apiStatus = $null
do {
    Start-Sleep -Seconds 1
    try {
        $apiStatus = Invoke-RestMethod -Uri $apiUri -TimeoutSec 2
    } catch {
        $apiStatus = $null
    }
} while (-not $apiStatus -and (Get-Date) -lt $apiDeadline)

if ($apiStatus) {
    Write-Host 'A API local respondeu:'
    $apiStatus | ConvertTo-Json -Depth 5 | Write-Host
} else {
    Write-Warning "O EXE foi iniciado, mas a API não respondeu em $ApiTimeoutSeconds segundos. Confira a janela do app e $apiUri."
}

$started.Refresh()
if ($started.HasExited) {
    Write-Warning "O processo iniciado terminou com código $($started.ExitCode). Confira o log de inicialização do app."
} else {
    Write-Host 'O processo do app continua ativo; confira a janela visível do Slim Rosters.'
}
