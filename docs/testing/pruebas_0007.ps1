$ErrorActionPreference = 'Continue'
$root = "C:\Workspace\Universidad\Semestre 7(Ultimo)\Administracion de Empresas\Proyecto"
$envText = Get-Content (Join-Path $root "frontend\.env.local") -Raw
$base = ([regex]::Match($envText, 'VITE_SUPABASE_URL=(\S+)')).Groups[1].Value.Trim()
$anon = ([regex]::Match($envText, 'VITE_SUPABASE_ANON_KEY=(\S+)')).Groups[1].Value.Trim()
$pwd = 'NutriDemo2026!'

function Invoke-Api([string]$method, [string]$url, [hashtable]$headers, $body = $null) {
  try {
    $p = @{ Method = $method; Uri = $url; Headers = $headers; UseBasicParsing = $true; TimeoutSec = 60 }
    if ($null -ne $body) {
      $p.Body = [Text.Encoding]::UTF8.GetBytes((ConvertTo-Json $body -Depth 6 -Compress))
      $p.ContentType = 'application/json; charset=utf-8'
    }
    $r = Invoke-WebRequest @p
    return @{ status = [int]$r.StatusCode; body = [string]$r.Content }
  } catch {
    $resp = $_.Exception.Response
    $text = ''; $code = 0
    if ($resp) { $code = [int]$resp.StatusCode; try { $text = $_.ErrorDetails.Message } catch { $text = '' } }
    return @{ status = $code; body = $text }
  }
}
function Get-Token([string]$email) {
  $r = Invoke-Api 'Post' "$base/auth/v1/token?grant_type=password" @{ apikey = $anon } @{ email = $email; password = $pwd }
  if ($r.status -ne 200) { throw "login fallo $email ($($r.status)) $($r.body)" }
  return ($r.body | ConvertFrom-Json).access_token
}
function Hdr([string]$token) { return @{ apikey = $anon; Authorization = "Bearer $token"; Prefer = 'return=representation' } }
function Arr($body) { if ([string]::IsNullOrWhiteSpace($body)) { return @() }; $v = $body | ConvertFrom-Json; if ($v -is [array]) { return @($v) } else { return @($v) } }

$P1='20000000-0000-4000-8000-000000000001'; $P2='20000000-0000-4000-8000-000000000002'; $P5='20000000-0000-4000-8000-000000000005'
$results = New-Object System.Collections.ArrayList
function Add-R([string]$id,[string]$d,[bool]$p,[string]$o){ [void]$results.Add([pscustomobject]@{id=$id;descripcion=$d;resultado=$(if($p){'PASA'}else{'FALLA'});observado=$o}) }

$tokN = Get-Token 'nutri.demo@example.com'
$tokP1 = Get-Token 'paciente.demo1@example.com'
$tokP5 = Get-Token 'paciente.demo5@example.com'
$tokA = $null
try { $tokA = Get-Token 'admin.demo@example.com' } catch { Add-R 'A-00' 'Login administrador demo' $false $_.Exception.Message }

# Admin stats
if ($tokA) {
  $r = Invoke-Api 'Post' "$base/rest/v1/rpc/admin_platform_stats" @{apikey=$anon; Authorization="Bearer $tokA"} @{}
  Add-R 'AD-01' 'Admin consulta estadisticas agregadas' ($r.status -eq 200) "status $($r.status) $(body)"
  $r2 = Invoke-Api 'Post' "$base/rest/v1/rpc/admin_platform_stats" @{apikey=$anon; Authorization="Bearer $tokP1"} @{}
  Add-R 'AD-02' 'Paciente no puede consultar estadisticas admin' ($r2.status -ge 400) "status $($r2.status)"
  $r3 = Invoke-Api 'Get' "$base/rest/v1/profiles?select=id,full_name,role" (Hdr $tokA)
  Add-R 'AD-03' 'Admin lista perfiles (nombre/rol)' ($r3.status -eq 200 -and (Arr $r3.body).Count -ge 6) "status $($r3.status) n=$((Arr $r3.body).Count)"
  $r4 = Invoke-Api 'Get' "$base/rest/v1/food_logs?select=id" (Hdr $tokA)
  Add-R 'AD-04' 'Admin NO ve registros clinicos individuales' ((Arr $r4.body).Count -eq 0) "n=$((Arr $r4.body).Count) status $($r4.status)"
}

# Tickets: paciente 5 sin vinculo no puede crear
$r = Invoke-Api 'Post' "$base/rest/v1/rpc/create_support_ticket" (Hdr $tokP5) @{p_summary='Prueba sin vinculo'; p_priority='media'}
Add-R 'T-01' 'Paciente sin vinculo no puede crear ticket' ($r.status -ge 400) "status $($r.status) $(body)"

# Paciente 1 crea, luego elimina limpieza via API? tickets no tiene delete policy para paciente; se deja y luego se limpia por SQL si pasa
$r = Invoke-Api 'Post' "$base/rest/v1/rpc/create_support_ticket" (Hdr $tokP1) @{p_summary='Prueba automatizada 0007 - se limpia despues'; p_priority='baja'}
$tid = ([string]$r.body).Trim('"')
Add-R 'T-02' 'Paciente vinculado crea ticket' ($r.status -eq 200) "status $($r.status) id_len=$($tid.Length)"
$r = Invoke-Api 'Get' "$base/rest/v1/tickets?select=id&status=eq.abierto" (Hdr $tokN)
Add-R 'T-03' 'Nutriologa ve tickets abiertos' ($r.status -eq 200 -and (Arr $r.body).Count -ge 1) "n=$((Arr $r.body).Count)"

# Reporte
$r = Invoke-Api 'Post' "$base/rest/v1/rpc/create_patient_report" (Hdr $tokN) @{p_patient_id=$P1; p_period_days=7}
Add-R 'R-01' 'Nutriologa genera reporte 7 dias paciente 1' ($r.status -eq 200) "status $($r.status) $(body)"
$rid = ([string]$r.body).Trim('"')
$r = Invoke-Api 'Get' "$base/rest/v1/reports?select=content&period_days=eq.7&order=created_at.desc&limit=1" (Hdr $tokN)
$c = (Arr $r.body)[0].content
Add-R 'R-02' 'Reporte contiene hechos (comidas/dias)' ($c.hechos_registrados.comidas_registradas -ge 1) "comidas=$($c.hechos_registrados.comidas_registradas) dias=$($c.hechos_registrados.dias_con_registros)"
$r = Invoke-Api 'Post' "$base/rest/v1/rpc/create_patient_report" (Hdr $tokP1) @{p_patient_id=$P1; p_period_days=7}
Add-R 'R-03' 'Paciente no genera reportes' ($r.status -ge 400) "status $($r.status)"

# Biblioteca
$r = Invoke-Api 'Get' "$base/rest/v1/educational_content?select=id,status&order=created_at.desc" (Hdr $tokP1)
$rows = Arr $r.body
$pend = @($rows | Where-Object {$_.status -eq 'pendiente'}).Count
Add-R 'B-01' 'Paciente solo ve contenido aprobado (sin pendientes)' ($pend -eq 0 -and $rows.Count -ge 2) "n=$($rows.Count) pendientes_visibles=$pend"
$r = Invoke-Api 'Get' "$base/rest/v1/educational_content?select=id,status" (Hdr $tokN)
Add-R 'B-02' 'Nutriologa ve pendientes y aprobados' ($r.status -eq 200 -and (Arr $r.body).Count -ge 3) "n=$((Arr $r.body).Count)"

# Plan activation guard: paciente no activa plan ajeno
$r = Invoke-Api 'Post' "$base/rest/v1/rpc/set_active_plan" (Hdr $tokP1) @{p_plan_id='40000000-0000-4000-8000-000000000002'}
Add-R 'P-01' 'Paciente no puede activar plan' ($r.status -ge 400) "status $($r.status)"

$results | Format-Table -AutoSize -Wrap | Out-String -Width 300
$results | ConvertTo-Json -Depth 4 | Set-Content -Path (Join-Path $env:TEMP "opencode\resultados_0007.json") -Encoding UTF8
"pasan: $(@($results | Where-Object {$_.resultado -eq 'PASA'}).Count) de $($results.Count)"
"ticket_prueba=$tid reporte_prueba=$rid"

