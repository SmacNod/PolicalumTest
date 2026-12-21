# Ejecuta el ERP local usando únicamente el perfil configurado para sandbox.
$ErrorActionPreference = 'Stop'
$backendRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$archivoEnv = Join-Path $backendRoot '.env'
if (-not (Test-Path -LiteralPath $archivoEnv)) { throw 'Falta backend/.env' }
foreach ($linea in [System.IO.File]::ReadAllLines($archivoEnv)) {
    if ($linea -match '^\s*([A-Za-z_][A-Za-z0-9_]*)=(.*)$') {
        $nombre = $Matches[1]
        $valor = $Matches[2].Trim()
        if ($valor.Length -ge 2 -and (($valor.StartsWith('"') -and $valor.EndsWith('"')) -or
            ($valor.StartsWith("'") -and $valor.EndsWith("'")))) {
            $valor = $valor.Substring(1, $valor.Length - 2)
        }
        [Environment]::SetEnvironmentVariable($nombre, $valor, 'Process')
    }
}
if ($env:DB_URL -notmatch '^jdbc:postgresql://(?:localhost|127\.0\.0\.1):[0-9]+/[A-Za-z0-9_]+$') {
    throw 'El lanzador de pruebas exige una base PostgreSQL local.'
}
$configuracion = $env:SPRING_APPLICATION_JSON | ConvertFrom-Json
if ($configuracion.app.facturacion.lucode.ambiente -ne 'SANDBOX' -or
    -not $configuracion.app.facturacion.habilitada -or
    [string]::IsNullOrWhiteSpace($env:APP_FACTURACION_LUCODE_TOKEN)) {
    throw 'Falta la configuración externa del sandbox de Lucode.'
}
$env:APP_SEED_ENABLED = 'false'
$env:SPRING_MAIN_LAZY_INITIALIZATION = 'false'
$env:SHOW_SQL = 'false'
$env:PORT = '8080'
# Permite el frontend local alternativo sin ampliar CORS en producción.
$origenes = @($env:APP_CORS_ORIGINS -split ',' | ForEach-Object { $_.Trim() } | Where-Object { $_ })
$origenes += @('http://localhost:4200', 'http://127.0.0.1:4200', 'http://localhost:4201', 'http://127.0.0.1:4201', 'http://localhost:4202', 'http://127.0.0.1:4202')
$env:APP_CORS_ORIGINS = ($origenes | Select-Object -Unique) -join ','
Push-Location $backendRoot
try {
    & mvn -o spring-boot:run
    exit $LASTEXITCODE
} finally {
    Pop-Location
    Remove-Item Env:APP_FACTURACION_LUCODE_TOKEN -ErrorAction SilentlyContinue
}
