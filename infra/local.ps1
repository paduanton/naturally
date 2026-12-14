param([ValidateSet('up','down','config')][string]$Action = 'up')
$ErrorActionPreference = 'Stop'
$previous = $env:COMPOSE_DISABLE_ENV_FILE
try {
  $env:COMPOSE_DISABLE_ENV_FILE = 'true'
  switch ($Action) {
    'up' { docker compose up --build --wait }
    'down' { docker compose down }
    'config' { docker compose config --quiet }
  }
  if ($LASTEXITCODE -ne 0) { throw "Docker Compose failed: $LASTEXITCODE" }
} finally {
  $env:COMPOSE_DISABLE_ENV_FILE = $previous
}
