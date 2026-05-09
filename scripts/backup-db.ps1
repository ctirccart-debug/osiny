param(
  [string]$DatabasePath = "dev.db",
  [string]$BackupDir = "backups"
)

if (!(Test-Path $DatabasePath)) {
  Write-Error "Database file not found: $DatabasePath"
  exit 1
}

if (!(Test-Path $BackupDir)) {
  New-Item -ItemType Directory -Path $BackupDir | Out-Null
}

$timestamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$target = Join-Path $BackupDir "db-$timestamp.sqlite"
Copy-Item $DatabasePath $target -Force
Write-Output "Backup created: $target"
