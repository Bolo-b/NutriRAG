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
    $text = ''
    $code = 0
    if ($resp) {
      $code = [int]$resp.StatusCode
      try { $text = (New-Object IO.StreamReader($resp.GetResponseStream())).ReadToEnd() } catch { $text = '' }
    }
    return @{ status = $code; body = $text }
  }
}

function Get-Token([string]$email) {
  $r = Invoke-Api 'Post' "$base/auth/v1/token?grant_type=password" @{ apikey = $anon } @{ email = $email; password = $pwd }
  if ($r.status -ne 200) { throw "login fallo para $email (status $($r.status)): $($r.body)" }
  return ($r.body | ConvertFrom-Json).access_token
}

function Hdr([string]$token) { return @{ apikey = $anon; Authorization = "Bearer $token"; Prefer = 'return=representation' } }

$P = @{
  p1 = '20000000-0000-4000-8000-000000000001'; p2 = '20000000-0000-4000-8000-000000000002'
  p3 = '20000000-0000-4000-8000-000000000003'; p4 = '20000000-0000-4000-8000-000000000004'
  p5 = '20000000-0000-4000-8000-000000000005'
}
$N = '10000000-0000-4000-8000-000000000001'
$results = New-Object System.Collections.ArrayList

function Add-Result([string]$id, [string]$desc, [string]$expected, [string]$observed, [bool]$pass) {
  [void]$results.Add([pscustomobject]@{ id = $id; descripcion = $desc; esperado = $expected; observado = $observed; resultado = $(if ($pass) { 'PASA' } else { 'FALLA' }) })
}

$tokNut = Get-Token 'nutri.demo@example.com'
$tokP1 = Get-Token 'paciente.demo1@example.com'
$tokP2 = Get-Token 'paciente.demo2@example.com'
$tokP5 = Get-Token 'paciente.demo5@example.com'
Add-Result 'A-01' 'Inicio de sesion de nutriologa y de pacientes demo' 'Token valido en las cuatro cuentas' 'Token obtenido en nutriologa, paciente 1, 2 y 5' $true

# Aislamiento de registros de comida
$r = Invoke-Api 'Get' "$base/rest/v1/food_logs?select=id,patient_id" (Hdr $tokP1)
$rows = ($r.body | ConvertFrom-Json)
$foreign = @($rows | Where-Object { $_.patient_id -ne $P.p1 }).Count
Add-Result 'S-01' 'Paciente 1 consulta todos los registros de comidas' 'Solo sus 4 registros (ninguno ajeno)' "$($rows.Count) registros, $foreign ajenos (status $($r.status))" ($rows.Count -eq 4 -and $foreign -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/food_logs?select=id&patient_id=eq.$($P.p2)" (Hdr $tokP1)
$n = @(($r.body | ConvertFrom-Json)).Count
Add-Result 'S-02' 'Paciente 1 pide registros del paciente 2 por ID' 'Lista vacia' "$n registros (status $($r.status))" ($n -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/profiles?select=id,full_name&id=eq.$($P.p2)" (Hdr $tokP1)
$n = @(($r.body | ConvertFrom-Json)).Count
Add-Result 'S-03' 'Paciente 1 consulta el perfil del paciente 2' 'Lista vacia' "$n perfiles (status $($r.status))" ($n -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/nutritional_plans?select=id,patient_id&patient_id=eq.$($P.p2)" (Hdr $tokP1)
$n = @(($r.body | ConvertFrom-Json)).Count
Add-Result 'S-04' 'Paciente 1 consulta el plan del paciente 2' 'Lista vacia' "$n planes (status $($r.status))" ($n -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/documents_rag?select=id" (Hdr $tokP1)
Add-Result 'S-05' 'Paciente consulta documents_rag directamente' 'Acceso denegado' "status $($r.status) $($r.body)" ($r.status -ge 400 -or $r.body -eq '[]' -and $false -or ($r.status -ge 400))

$r = Invoke-Api 'Post' "$base/rest/v1/rpc/match_documents" @{ apikey = $anon; Authorization = "Bearer $tokP1" } @{ p_query_embedding = ('[' + (@(0) * 1536 -join ',') + ']'); p_patient_id = $P.p1; p_match_count = 3 }
Add-Result 'S-06' 'Paciente ejecuta match_documents' 'Acceso denegado (solo service_role)' "status $($r.status) $($r.body)" ($r.status -ge 400)

$r = Invoke-Api 'Post' "$base/rest/v1/rpc/match_documents" @{ apikey = $anon } @{ p_query_embedding = ('[' + (@(0) * 1536 -join ',') + ']'); p_patient_id = $P.p1; p_match_count = 3 }
Add-Result 'S-07' 'Cliente anonimo ejecuta match_documents' 'Acceso denegado' "status $($r.status) $($r.body)" ($r.status -ge 400)

$r = Invoke-Api 'Post' "$base/rest/v1/rpc/create_invitation" (Hdr $tokP1) @{ p_expires_in_days = 7 }
Add-Result 'S-08' 'Paciente intenta crear una invitacion' 'Error: solo nutriologos' "status $($r.status) $($r.body)" ($r.status -ge 400)

$r = Invoke-Api 'Patch' "$base/rest/v1/profiles?id=eq.$($P.p1)" (Hdr $tokP1) @{ role = 'admin' }
$check = (Invoke-Api 'Get' "$base/rest/v1/profiles?select=role&id=eq.$($P.p1)" (Hdr $tokP1)).body | ConvertFrom-Json
$role = $check[0].role
Add-Result 'S-09' 'Paciente intenta cambiar su propio rol a administrador' 'Rechazado; el rol sigue siendo patient' "status $($r.status); rol actual: $role" ($role -eq 'patient')

$r = Invoke-Api 'Patch' "$base/rest/v1/profiles?id=eq.$($P.p2)" (Hdr $tokP1) @{ full_name = 'Nombre cambiado por otro' }
$check = (Invoke-Api 'Get' "$base/rest/v1/profiles?select=full_name&id=eq.$($P.p2)" (Hdr $tokP2)).body | ConvertFrom-Json
Add-Result 'S-10' 'Paciente 1 intenta modificar el perfil del paciente 2' 'Sin cambios en el perfil del paciente 2' "nombre actual: $($check[0].full_name)" ($check[0].full_name -eq 'Paciente Demo Dos')

# NutriÃ³loga: solo sus pacientes vinculados
$r = Invoke-Api 'Get' "$base/rest/v1/food_logs?select=id,patient_id" (Hdr $tokNut)
$rows = @(($r.body | ConvertFrom-Json))
$p5Visible = @($rows | Where-Object { $_.patient_id -eq $P.p5 }).Count
Add-Result 'S-11' 'Nutrologa consulta registros de comidas' 'Registros de pacientes 1 a 4 (9); ninguno del paciente 5' "$($rows.Count) registros; del paciente 5: $p5Visible (status $($r.status))" ($rows.Count -eq 9 -and $p5Visible -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/profiles?select=id,full_name&id=eq.$($P.p5)" (Hdr $tokNut)
$n = @(($r.body | ConvertFrom-Json)).Count
Add-Result 'S-12' 'Nutrologa consulta el perfil del paciente 5 (no vinculado)' 'Lista vacia' "$n perfiles (status $($r.status))" ($n -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/nutritional_plans?select=id,patient_id" (Hdr $tokNut)
$n = @(($r.body | ConvertFrom-Json)).Count
Add-Result 'S-13' 'Nutrologa consulta planes' 'Los 4 planes de sus pacientes vinculados' "$n planes (status $($r.status))" ($n -eq 4)

$r = Invoke-Api 'Post' "$base/rest/v1/rpc/create_invitation" (Hdr $tokNut) @{ p_expires_in_days = 7 }
$code = [string]($r.body | ConvertFrom-Json)
Add-Result 'S-14' 'Nutrologa genera una invitacion' 'Codigo de 64 caracteres' "status $($r.status); longitud $($code.Length)" ($r.status -eq 200 -and $code.Length -eq 64)

# Paciente 5 canjea la invitaciÃ³n (flujo de vinculaciÃ³n) y luego la deja terminada para restaurar el estado demo
$r = Invoke-Api 'Post' "$base/rest/v1/rpc/redeem_invitation" (Hdr $tokP5) @{ p_code = $code }
Add-Result 'S-15' 'Paciente 5 canjea la invitacion' 'Vinculacion creada' "status $($r.status) $($r.body)" ($r.status -eq 200)

$r2 = Invoke-Api 'Post' "$base/rest/v1/rpc/redeem_invitation" (Hdr $tokP5) @{ p_code = $code }
Add-Result 'S-16' 'Paciente 5 vuelve a canjear el mismo codigo' 'Rechazado: codigo de un solo uso' "status $($r2.status) $($r2.body)" ($r2.status -ge 400)

$rel = @(($r.body | ConvertFrom-Json))
$links = Invoke-Api 'Get' "$base/rest/v1/patient_nutritionist_relationships?select=id,status&patient_id=eq.$($P.p5)&status=eq.active" (Hdr $tokP5)
$linkId = ($links.body | ConvertFrom-Json)[0].id
$end = Invoke-Api 'Patch' "$base/rest/v1/patient_nutritionist_relationships?id=eq.$linkId" (Hdr $tokP5) @{ status = 'ended'; ended_at = (Get-Date).ToUniversalTime().ToString('o') }
Add-Result 'S-17' 'Paciente 5 termina la vinculacion de prueba (restaura el estado demo)' 'Vinculacion terminada' "status $($end.status)" ($end.status -eq 200 -or $end.status -eq 204)

# Registro de comida por RPC: idempotencia y limpieza
$clientId = 'test-' + [guid]::NewGuid().ToString()
$items = @( @{ food_name = 'Prueba de registro'; quantity = 1; unit = 'pieza' } )
$body = @{ p_logged_at = (Get-Date).ToUniversalTime().ToString('o'); p_meal_type = 'otro'; p_notes = 'Registro de prueba automatizada'; p_client_request_id = $clientId; p_items = $items }
$a = Invoke-Api 'Post' "$base/rest/v1/rpc/create_food_log" (Hdr $tokP1) $body
$b = Invoke-Api 'Post' "$base/rest/v1/rpc/create_food_log" (Hdr $tokP1) $body
$idA = [string]($a.body | ConvertFrom-Json)
$idB = [string]($b.body | ConvertFrom-Json)
Add-Result 'F-01' 'Paciente 1 registra una comida por texto' 'Se crea un registro' "status $($a.status); id devuelto" ($a.status -eq 200 -and $idA.Length -gt 10)
Add-Result 'F-02' 'Reenvio con el mismo client_request_id (idempotencia)' 'Mismo id, sin duplicado' "status $($b.status); mismo id: $($idA -eq $idB)" ($b.status -eq 200 -and $idA -eq $idB)

$items2 = @( @{ food_name = ''; quantity = 1; unit = 'pieza' } )
$c = Invoke-Api 'Post' "$base/rest/v1/rpc/create_food_log" (Hdr $tokP1) @{ p_logged_at = (Get-Date).ToUniversalTime().ToString('o'); p_meal_type = 'otro'; p_notes = ''; p_client_request_id = ('test-' + [guid]::NewGuid().ToString()); p_items = $items2 }
Add-Result 'F-03' 'Registro con alimento sin nombre' 'Rechazado por validacion' "status $($c.status) $($c.body)" ($c.status -ge 400)

$d = Invoke-Api 'Post' "$base/rest/v1/rpc/create_food_log" @{ apikey = $anon } $body
Add-Result 'F-04' 'Registro de comida sin sesion' 'Rechazado' "status $($d.status) $($d.body)" ($d.status -ge 400)

$del = Invoke-Api 'Delete' "$base/rest/v1/food_logs?client_request_id=eq.$clientId" (Hdr $tokP1)
$check = (Invoke-Api 'Get' "$base/rest/v1/food_logs?select=id&client_request_id=eq.$clientId" (Hdr $tokP1)).body | ConvertFrom-Json
Add-Result 'F-05' 'Paciente elimina su registro de prueba' 'Registro eliminado' "status $($del.status); restantes: $(@($check).Count)" (@($check).Count -eq 0)

$r = Invoke-Api 'Get' "$base/rest/v1/food_logs?select=id&patient_id=eq.$($P.p1)" (Hdr $tokP1)
Add-Result 'F-06' 'Conteo final de registros del paciente 1 (estado demo)' '4 registros' "$(@(($r.body | ConvertFrom-Json)).Count) registros" (@(($r.body | ConvertFrom-Json)).Count -eq 4)

$results | Format-Table -AutoSize -Wrap | Out-String -Width 400
$json = Join-Path $env:TEMP "opencode\resultados_pruebas.json"
$results | ConvertTo-Json -Depth 4 | Set-Content -Path $json -Encoding UTF8
"pasan: $(@($results | Where-Object { $_.resultado -eq 'PASA' }).Count) de $($results.Count)"

