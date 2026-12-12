# VetAtlas local server (Windows PowerShell 5.1+)
# Usage: right-click > Run with PowerShell, or:
#   powershell -ExecutionPolicy Bypass -File .\serve.ps1
# Then open http://localhost:8000
#
# Besides the static files, the server exposes a few small local endpoints used
# by the "Account", "Add disease" and "Edit disease" pages:
#   GET  /api/health                 -> { ok: true }
#   POST /api/login                  -> admin sign-in, returns a session token
#   POST /api/logout                 -> ends the current session
#   GET  /api/session                -> current admin session
#   POST /api/upload                 -> saves an image (admin only)
#   POST /api/diseases               -> appends a disease entry (admin only)
#   PUT  /api/diseases/{animal}/{id} -> edits a disease entry (admin only)
#
# Local administration is optional. See README.md to configure a verifier.

param([int]$Port = 8000)

$root = [IO.Path]::GetFullPath((Split-Path -Parent $MyInvocation.MyCommand.Path))
$dataPath = Join-Path $root 'data.json'
$imagesDir = Join-Path $root 'images'
$backupDir = Join-Path $root '.vetatlas-backups'
$prefix = "http://localhost:$Port/"
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add($prefix)
$utf8 = New-Object System.Text.UTF8Encoding($false)
$strictUtf8 = New-Object System.Text.UTF8Encoding($false, $true)
$allowedFiles = @(
  'index.html', 'diseases.html', 'dog-diseases.html', 'cat-diseases.html', 'cattle-diseases.html', 'sheep-diseases.html',
  'favicon.png', 'robots.txt', 'sitemap.xml', 'style.css', 'app.js', 'ai.js', 'ai-locales.js', 'data.json', 'supabase-config.js'
)
$policy = "default-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'; script-src 'self' https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.120.0/dist/umd/supabase.js https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https: http:; connect-src 'self' https://*.supabase.co"
$staticCache = @{}

if (-not (Test-Path -LiteralPath $imagesDir)) {
  New-Item -ItemType Directory -Path $imagesDir -Force | Out-Null
}

try {
  $listener.Start()
} catch {
  Write-Host "Could not start the server on port $Port." -ForegroundColor Red
  Write-Host "Try another port: powershell -ExecutionPolicy Bypass -File .\serve.ps1 -Port 8080"
  Write-Host $_.Exception.Message
  exit 1
}

$mime = @{
  '.txt'  = 'text/plain; charset=utf-8'
  '.xml'  = 'application/xml; charset=utf-8'
  '.html' = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.webp' = 'image/webp'
  '.gif'  = 'image/gif'
}

# ---------------------------------------------------------------- API helpers

function Send-Json {
  param($response, [int]$status, $payload)
  try {
    $text = $payload | ConvertTo-Json -Depth 12 -Compress
  } catch {
    $text = '{"ok":false}'
  }
  $bytes = $utf8.GetBytes($text)
  $response.StatusCode = $status
  $response.ContentType = 'application/json; charset=utf-8'
  $response.Headers['Cache-Control'] = 'no-store'
  $response.ContentLength64 = $bytes.Length
  $response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function Send-Pdf {
  param($response, [byte[]]$bytes, [string]$filename)
  $response.StatusCode = 200
  $response.ContentType = 'application/pdf'
  $response.Headers['Cache-Control'] = 'no-store'
  $response.Headers['Content-Disposition'] = 'attachment; filename="' + $filename + '"'
  $response.ContentLength64 = $bytes.Length
  $response.OutputStream.Write($bytes, 0, $bytes.Length)
}

function ConvertTo-PdfText {
  param([string]$value)
  if ($null -eq $value) { return '' }
  $text = [string]$value
  $text = $text.Replace([char]0x2013, '-').Replace([char]0x2014, '-').Replace([char]0x2019, "'")
  $text = $text.Replace([char]0x00B0, '-').Replace([char]0x2022, '-').Replace([char]0x2026, '.')
  $normalized = $text.Normalize([Text.NormalizationForm]::FormD)
  $builder = New-Object Text.StringBuilder
  foreach ($character in $normalized.ToCharArray()) {
    $category = [Globalization.CharUnicodeInfo]::GetUnicodeCategory($character)
    if ($category -ne [Globalization.UnicodeCategory]::NonSpacingMark) { [void]$builder.Append($character) }
  }
  $ascii = $builder.ToString().Normalize([Text.NormalizationForm]::FormC)
  return [Regex]::Replace($ascii, '[^\x20-\x7E\r\n\t]', '?')
}

function Wrap-PdfLine {
  param([string]$value, [int]$width = 92)
  $value = ConvertTo-PdfText $value
  if ([string]::IsNullOrWhiteSpace($value)) { return @('') }
  $lines = New-Object Collections.Generic.List[string]
  foreach ($paragraph in $value.Replace("`r", '').Split("`n")) {
    $words = @([Regex]::Split($paragraph.Trim(), '\s+') | Where-Object { $_ })
    $current = ''
    foreach ($word in $words) {
      $candidate = if ($current) { $current + ' ' + $word } else { $word }
      if ($candidate.Length -le $width) {
        $current = $candidate
      } else {
        if ($current) { $lines.Add($current) }
        $current = $word
        while ($current.Length -gt $width) {
          $lines.Add($current.Substring(0, $width))
          $current = $current.Substring($width)
        }
      }
    }
    if ($current) { $lines.Add($current) }
    if ([string]::IsNullOrEmpty($current)) { $lines.Add('') }
  }
  return $lines
}

function New-DiseasePdf {
  param($disease)
  $lines = New-Object Collections.Generic.List[string]
  $addText = { param([string]$heading, $content)
    if ($heading) { $lines.Add($heading) }
    if ($content -is [System.Collections.IEnumerable] -and $content -isnot [string]) {
      foreach ($item in $content) { foreach ($line in (Wrap-PdfLine ('- ' + [string]$item))) { $lines.Add($line) } }
    } else {
      foreach ($line in (Wrap-PdfLine ([string]$content))) { $lines.Add($line) }
    }
    $lines.Add('')
  }
  $name = $disease.id
  if ($disease.name -is [string]) { $name = $disease.name }
  elseif ($disease.name.en) { $name = $disease.name.en }
  $summary = ''
  if ($disease.summary -is [string]) { $summary = $disease.summary }
  elseif ($disease.summary.en) { $summary = $disease.summary.en }
  $lines.Add("VetAtlas - Disease Reference")
  $lines.Add('')
  & $addText $name $summary
  & $addText 'Animal' $disease.animal
  & $addText 'Disease type' $disease.type
  & $addText 'Severity' $disease.severity
  & $addText 'Causative agent' $disease.causativeAgent
  & $addText 'Affected animals and age' $disease.affected
  & $addText 'Symptoms' $disease.symptoms
  & $addText 'Diagnosis' $disease.diagnosis
  & $addText 'Post-mortem examination' $disease.postMortem
  & $addText 'Treatment' $disease.treatment
  & $addText 'Prevention and vaccination' $disease.prevention
  $zoonoticText = 'No.'
  if ($disease.zoonotic) { $zoonoticText = 'Yes. ' + $disease.zoonoticNote }
  & $addText 'Zoonotic risk' $zoonoticText
  $notifiableText = 'No.'
  if ($disease.notifiable) { $notifiableText = 'Yes. ' + $disease.notifiableNote }
  & $addText 'Notifiable / reportable' $notifiableText
  $meatText = 'Not safe without official approval. ' + $disease.meatNote
  if ($disease.meatSafe) { $meatText = 'Safe only after official inspection and applicable withdrawal periods. ' + $disease.meatNote }
  & $addText 'Meat safety' $meatText
  $lines.Add('Educational reference only. Consult a licensed veterinarian.')

  $pageSize = 46
  $pageLines = @()
  for ($i = 0; $i -lt $lines.Count; $i += $pageSize) {
    $pageLines += ,@($lines | Select-Object -Skip $i -First $pageSize)
  }
  if ($pageLines.Count -eq 0) { $pageLines = @(,@('VetAtlas')) }

  $objects = New-Object Collections.Generic.List[string]
  $objects.Add('<< /Type /Catalog /Pages 2 0 R >>')
  $kids = ($pageLines.Count | ForEach-Object { for ($p = 0; $p -lt $_; $p++) { (4 + ($p * 2)) } }) -join ' '
  $objects.Add(('<< /Type /Pages /Kids [' + $kids + '] /Count ' + $pageLines.Count + ' >>'))
  $objects.Add('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>')

  foreach ($page in $pageLines) {
    $pageNumber = $pageLines.IndexOf($page) + 1
    $pageObject = 4 + (($pageNumber - 1) * 2)
    $contentObject = $pageObject + 1
    $objects.Add(('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents ' + $contentObject + ' 0 R >>'))
    $content = New-Object Text.StringBuilder
    [void]$content.Append("BT /F1 11 Tf 40 790 Td 16 TL\n")
    foreach ($line in $page) {
      $pdfLine = ([string]$line).Replace('\', '\\').Replace('(', '\(').Replace(')', '\)')
      [void]$content.Append("(").Append($pdfLine).Append(") Tj T*")
    }
    [void]$content.Append(" ET")
    $stream = $content.ToString()
    $objects.Add(('<< /Length ' + ([Text.Encoding]::ASCII.GetByteCount($stream)) + ' >>' + "`nstream`n" + $stream + "`nendstream"))
  }

  $newline = "`n"
  $pdf = New-Object Text.StringBuilder
  [void]$pdf.Append('%PDF-1.4').Append($newline)
  $offsets = New-Object Collections.Generic.List[int]
  for ($index = 0; $index -lt $objects.Count; $index++) {
    $offsets.Add([Text.Encoding]::ASCII.GetByteCount($pdf.ToString()))
    [void]$pdf.Append($index + 1).Append(' 0 obj').Append($newline)
    [void]$pdf.Append($objects[$index]).Append($newline).Append('endobj').Append($newline)
  }
  $xrefOffset = [Text.Encoding]::ASCII.GetByteCount($pdf.ToString())
  [void]$pdf.Append('xref').Append($newline).Append('0 ').Append($objects.Count + 1).Append($newline)
  [void]$pdf.Append('0000000000 65535 f ').Append($newline)
  foreach ($offset in $offsets) {
    [void]$pdf.Append(('{0:D10} 00000 n ' -f $offset)).Append($newline)
  }
  [void]$pdf.Append('trailer').Append($newline)
  [void]$pdf.Append('<< /Size ').Append($objects.Count + 1).Append(' /Root 1 0 R >>').Append($newline)
  [void]$pdf.Append('startxref').Append($newline).Append($xrefOffset).Append($newline).Append('%%EOF')
  return [Text.Encoding]::ASCII.GetBytes($pdf.ToString())
}

function Read-JsonRequest {
  param($request, [int]$limitBytes)
  if ($request.ContentType -notmatch '^application/json\s*(?:;|$)') { throw 'MEDIA:Send an application/json request body.' }
  $length = $request.ContentLength64
  if ($length -le 0) { throw 'VALIDATION:The request body is empty.' }
  if ($length -gt $limitBytes) { throw 'SIZE:The request body is too large.' }
  $buffer = New-Object byte[] $length
  $offset = 0
  while ($offset -lt $length) {
    $read = $request.InputStream.Read($buffer, $offset, $length - $offset)
    if ($read -le 0) { break }
    $offset += $read
  }
  if ($offset -ne $length) { throw 'VALIDATION:The request body is incomplete.' }
  try {
    $json = $strictUtf8.GetString($buffer)
    if ($json.TrimStart()[0] -ne '{') { throw 'Expected a JSON object.' }
    return ConvertFrom-Json -InputObject $json -ErrorAction Stop
  } catch { throw 'VALIDATION:Send a valid JSON object.' }
}

# ---------------------------------------------------------------- Admin auth

$adminUser = 'admin'
$adminSalt = $null
$adminHash = $null
if ($env:VETATLAS_ADMIN_VERIFIER -cmatch '^([a-f0-9]{32}):([a-f0-9]{64})$') {
  $saltHex = $Matches[1]
  $adminHash = $Matches[2]
  $adminSalt = [byte[]]@(for ($i = 0; $i -lt $saltHex.Length; $i += 2) { [Convert]::ToByte($saltHex.Substring($i, 2), 16) })
}
$sessionHours = 8
$sessions = @{}
$loginAttempts = @{}
$nextAuthCleanup = [DateTime]::UtcNow

function Get-PasswordHash {
  param([string]$password)
  $kdf = [Security.Cryptography.Rfc2898DeriveBytes]::new($password, $adminSalt, 600000, [Security.Cryptography.HashAlgorithmName]::SHA256)
  try {
    return [BitConverter]::ToString($kdf.GetBytes(32)).Replace('-', '').ToLowerInvariant()
  } finally {
    $kdf.Dispose()
  }
}

function Test-HashMatch {
  param([string]$left, [string]$right)
  if ($left.Length -ne $right.Length) { return $false }
  $diff = 0
  for ($i = 0; $i -lt $left.Length; $i++) {
    $diff = $diff -bor ([int]$left[$i] -bxor [int]$right[$i])
  }
  return ($diff -eq 0)
}

function New-AdminSession {
  $bytes = New-Object byte[] 32
  $rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
  try { $rng.GetBytes($bytes) } finally { $rng.Dispose() }
  $token = ([BitConverter]::ToString($bytes)).Replace('-', '').ToLowerInvariant()
  $sessions[$token] = [DateTime]::UtcNow.AddHours($sessionHours)
  return $token
}

function Get-BearerToken {
  param($request)
  $header = $request.Headers['Authorization']
  if ($header -and $header -match '^\s*Bearer\s+([a-f0-9]{64})\s*$') { return $Matches[1] }
  $alternate = $request.Headers['X-Admin-Token']
  if ($alternate -and $alternate.Trim() -match '^[a-f0-9]{64}$') { return $alternate.Trim() }
  return ''
}

function Get-AdminSession {
  param($request)
  $token = Get-BearerToken $request
  if (-not $token) { return $null }
  if (-not $sessions.ContainsKey($token)) { return $null }
  if ($sessions[$token] -lt [DateTime]::UtcNow) {
    $sessions.Remove($token)
    return $null
  }
  return [pscustomobject]@{
    Token = $token
    User = $adminUser
    Expires = $sessions[$token]
  }
}

function Require-Admin {
  param($request)
  $session = Get-AdminSession $request
  if (-not $session) { throw 'AUTH:Sign in as the administrator to do that.' }
  return $session
}

function Test-LoginBlocked {
  param([string]$key)
  if (-not $loginAttempts.ContainsKey($key)) { return $false }
  return ($loginAttempts[$key].BlockedUntil -gt [DateTime]::UtcNow)
}

function Register-LoginFailure {
  param([string]$key)
  $now = [DateTime]::UtcNow
  $entry = if ($loginAttempts.ContainsKey($key)) {
    $loginAttempts[$key]
  } else {
    @{ Count = 0; WindowStart = $now; BlockedUntil = $now }
  }
  if (($now - $entry.WindowStart).TotalMinutes -ge 10) {
    $entry.Count = 0
    $entry.WindowStart = $now
  }
  $entry.Count = $entry.Count + 1
  if ($entry.Count -ge 5) {
    $entry.BlockedUntil = $now.AddSeconds(60)
    $entry.Count = 0
  }
  $loginAttempts[$key] = $entry
}

function Clear-ExpiredAuthState {
  $now = [DateTime]::UtcNow
  if ($now -lt $script:nextAuthCleanup) { return }
  $script:nextAuthCleanup = $now.AddMinutes(1)
  foreach ($key in @($sessions.Keys)) { if ($sessions[$key] -le $now) { $sessions.Remove($key) } }
  foreach ($key in @($loginAttempts.Keys)) {
    $entry = $loginAttempts[$key]
    if ($entry.BlockedUntil -le $now -and $entry.WindowStart.AddMinutes(10) -le $now) { $loginAttempts.Remove($key) }
  }
}

function Get-TextValue {
  param($obj, [string]$name)
  if ($null -eq $obj) { return '' }
  $prop = $obj.PSObject.Properties[$name]
  if ($null -eq $prop -or $null -eq $prop.Value) { return '' }
  if ($prop.Value -isnot [string]) { throw "VALIDATION:$name must be text." }
  return $prop.Value.Trim()
}

function Get-BoolValue {
  param($obj, [string]$name)
  if ($null -eq $obj) { return $null }
  $prop = $obj.PSObject.Properties[$name]
  if ($null -eq $prop -or $null -eq $prop.Value) { return $null }
  if ($prop.Value -is [bool]) { return $prop.Value }
  $text = ([string]$prop.Value).Trim().ToLowerInvariant()
  if ($text -eq 'true' -or $text -eq 'yes') { return $true }
  if ($text -eq 'false' -or $text -eq 'no') { return $false }
  return $null
}

function Get-ImageExtension {
  param([byte[]]$bytes)
  if ($bytes.Length -ge 3 -and $bytes[0] -eq 0xFF -and $bytes[1] -eq 0xD8 -and $bytes[2] -eq 0xFF) { return '.jpg' }
  if ($bytes.Length -ge 8 -and $bytes[0] -eq 0x89 -and $bytes[1] -eq 0x50 -and $bytes[2] -eq 0x4E -and $bytes[3] -eq 0x47) { return '.png' }
  if ($bytes.Length -ge 6 -and $bytes[0] -eq 0x47 -and $bytes[1] -eq 0x49 -and $bytes[2] -eq 0x46) { return '.gif' }
  if ($bytes.Length -ge 12 -and $bytes[0] -eq 0x52 -and $bytes[1] -eq 0x49 -and $bytes[2] -eq 0x46 -and $bytes[3] -eq 0x46 -and
      $bytes[8] -eq 0x57 -and $bytes[9] -eq 0x45 -and $bytes[10] -eq 0x42 -and $bytes[11] -eq 0x50) { return '.webp' }
  return $null
}

function Get-Slug {
  param([string]$text)
  $slug = $text.ToLowerInvariant()
  $slug = [regex]::Replace($slug, '[^a-z0-9]+', '-').Trim('-')
  if ($slug.Length -gt 60) { $slug = $slug.Substring(0, 60).Trim('-') }
  if ([string]::IsNullOrWhiteSpace($slug)) { $slug = 'disease' }
  return $slug
}

function Save-UploadedImage {
  param($payload)
  $raw = Get-TextValue $payload 'data'
  if ([string]::IsNullOrWhiteSpace($raw)) { throw 'VALIDATION:No image data was received.' }
  if ($raw -match '^data:[^,]*;base64,') { $raw = $raw.Substring($raw.IndexOf(',') + 1) }
  $raw = $raw -replace '\s', ''
  $bytes = $null
  try { $bytes = [Convert]::FromBase64String($raw) } catch { throw 'VALIDATION:The image data is not valid base64.' }
  if ($bytes.Length -eq 0) { throw 'VALIDATION:The image file is empty.' }
  if ($bytes.Length -gt 5MB) { throw 'VALIDATION:The photo is larger than 5 MB.' }
  $extension = Get-ImageExtension $bytes
  if (-not $extension) { throw 'VALIDATION:Use a JPG, PNG, WebP or GIF image.' }
  if (-not (Test-Path -LiteralPath $imagesDir)) { New-Item -ItemType Directory -Path $imagesDir -Force | Out-Null }
  if ((Get-Item -LiteralPath $imagesDir -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw 'Image directory cannot be a link.'
  }
  $name = 'disease-' + [Guid]::NewGuid().ToString('N') + $extension
  $full = Join-Path $imagesDir $name
  $file = [IO.File]::Open($full, [IO.FileMode]::CreateNew)
  try { $file.Write($bytes, 0, $bytes.Length) } finally { $file.Dispose() }
  Write-Host ("  Saved image: images/" + $name) -ForegroundColor DarkGreen
  return [pscustomobject]@{ Path = "images/$name"; Bytes = $bytes.Length }
}

function Convert-DiseasePayload {
  param($body, $data)

  if ($null -eq $body) { throw 'VALIDATION:No disease data was received.' }
  $errors = New-Object System.Collections.Generic.List[string]

  $animal = (Get-TextValue $body 'animal').ToLowerInvariant()
  $animalIds = @($data.animals | ForEach-Object { $_.id })
  if ($animalIds -notcontains $animal) { $errors.Add('Choose a valid animal.') }

  $nameEn = Get-TextValue $body.name 'en'
  $nameKu = Get-TextValue $body.name 'ku'
  $nameAr = Get-TextValue $body.name 'ar'
  $summaryEn = Get-TextValue $body.summary 'en'
  $summaryKu = Get-TextValue $body.summary 'ku'
  $summaryAr = Get-TextValue $body.summary 'ar'
  if (-not $nameEn) { $errors.Add('The English disease name is required.') }
  if (-not $summaryEn) { $errors.Add('The English summary is required.') }
  if (@($nameEn, $nameKu, $nameAr | Where-Object { $_.Length -gt 160 }).Count -gt 0) { $errors.Add('A disease name is too long.') }
  if (-not $nameKu) { $nameKu = $nameEn }
  if (-not $nameAr) { $nameAr = $nameEn }
  if (-not $summaryKu) { $summaryKu = $summaryEn }
  if (-not $summaryAr) { $summaryAr = $summaryEn }
  if (@($summaryEn, $summaryKu, $summaryAr | Where-Object { $_.Length -gt 1200 }).Count -gt 0) { $errors.Add('A summary is too long.') }

  $type = (Get-TextValue $body 'type').ToLowerInvariant()
  $typeIds = @($data.types | ForEach-Object { $_.id })
  if ($typeIds -notcontains $type) { $errors.Add('Choose a valid disease type.') }

  $severity = (Get-TextValue $body 'severity').ToLowerInvariant()
  $severityIds = @($data.severities | ForEach-Object { $_.id })
  if ($severityIds -notcontains $severity) { $errors.Add('Choose a valid severity.') }

  $systemIds = @($data.systems | ForEach-Object { $_.id })
  $systems = @($body.systems | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_ } | Select-Object -Unique)
  if ($systems.Count -eq 0) { $errors.Add('Choose at least one body system.') }
  foreach ($system in $systems) {
    if ($systemIds -notcontains $system) { $errors.Add("Unknown body system: $system") }
  }

  $causativeAgent = Get-TextValue $body 'causativeAgent'
  $affected = Get-TextValue $body 'affected'
  $diagnosis = Get-TextValue $body 'diagnosis'
  $postMortem = Get-TextValue $body 'postMortem'
  $treatment = Get-TextValue $body 'treatment'
  $prevention = Get-TextValue $body 'prevention'
  if (-not $causativeAgent) { $errors.Add('The causative agent is required.') }
  if (-not $affected) { $errors.Add('The affected animals are required.') }
  if (-not $diagnosis) { $errors.Add('The diagnosis is required.') }
  $companion = $animal -in @('dog', 'cat')
  if (-not $companion -and -not $postMortem) { $errors.Add('The post-mortem findings are required.') }
  if (-not $treatment) { $errors.Add('The treatment is required.') }
  if (-not $prevention) { $errors.Add('The prevention is required.') }
  foreach ($pair in @(
    @('Causative agent', $causativeAgent), @('Affected animals', $affected), @('Diagnosis', $diagnosis),
    @('Post-mortem findings', $postMortem), @('Treatment', $treatment), @('Prevention', $prevention)
  )) {
    if ($pair[1].Length -gt 4000) { $errors.Add(($pair[0] + ' is too long.')) }
  }

  $symptoms = @($body.symptoms | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_ })
  if ($symptoms.Count -eq 0) { $errors.Add('Add at least one symptom.') }
  if ($symptoms.Count -gt 40) { $errors.Add('Please list fewer than 40 symptoms.') }

  $catalogIds = @($data.symptomCatalog | ForEach-Object { $_.id })
  $symptomTags = @($body.symptomTags | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_ } | Select-Object -Unique)
  if ($symptomTags.Count -eq 0) { $errors.Add('Choose at least one symptom-checker tag.') }
  foreach ($tag in $symptomTags) {
    if ($catalogIds -notcontains $tag) { $errors.Add("Unknown symptom tag: $tag") }
  }

  $zoonotic = Get-BoolValue $body 'zoonotic'
  $notifiable = Get-BoolValue $body 'notifiable'
  $meatSafe = Get-BoolValue $body 'meatSafe'
  if ($null -eq $zoonotic) { $errors.Add('Choose whether the disease is zoonotic.') }
  if ($null -eq $notifiable) { $errors.Add('Choose whether the disease is notifiable.') }
  if (-not $companion -and $null -eq $meatSafe) { $errors.Add('Choose whether the meat is safe after inspection.') }

  $zoonoticNote = Get-TextValue $body 'zoonoticNote'
  $notifiableNote = Get-TextValue $body 'notifiableNote'
  $meatNote = Get-TextValue $body 'meatNote'
  if (-not $companion -and -not $meatNote) { $errors.Add('The meat-safety note is required.') }
  foreach ($pair in @(
    @('Zoonotic note', $zoonoticNote), @('Reporting note', $notifiableNote), @('Meat-safety note', $meatNote)
  )) {
    if ($pair[1].Length -gt 2000) { $errors.Add(($pair[0] + ' is too long.')) }
  }

  $aliases = @($body.aliases | ForEach-Object { ([string]$_).Trim() } | Where-Object { $_ } | Select-Object -Unique)

  $image = Get-TextValue $body 'image'
  $imageAlt = Get-TextValue $body 'imageAlt'
  if ($image) {
    if ($image -notmatch '^images/[A-Za-z0-9._-]+$') { $errors.Add('The image path is invalid.') }
    elseif (-not (Test-Path -LiteralPath (Join-Path $root $image) -PathType Leaf)) { $errors.Add('The uploaded image could not be found.') }
  }
  if ($imageAlt.Length -gt 300) { $errors.Add('The photo description is too long.') }

  if ($errors.Count -gt 0) { throw ('VALIDATION:' + ($errors -join ' ')) }

  return [pscustomobject]@{
    Id = ''
    Animal = $animal
    NameEn = $nameEn
    NameKu = $nameKu
    NameAr = $nameAr
    SummaryEn = $summaryEn
    SummaryKu = $summaryKu
    SummaryAr = $summaryAr
    Aliases = $aliases
    Type = $type
    Systems = $systems
    Severity = $severity
    Zoonotic = $zoonotic
    ZoonoticNote = $zoonoticNote
    Notifiable = $notifiable
    NotifiableNote = $notifiableNote
    MeatSafe = $meatSafe
    MeatNote = $meatNote
    CausativeAgent = $causativeAgent
    Affected = $affected
    Symptoms = $symptoms
    SymptomTags = $symptomTags
    Diagnosis = $diagnosis
    PostMortem = $postMortem
    Treatment = $treatment
    Prevention = $prevention
    Image = $image
    ImageAlt = $imageAlt
  }
}

function Get-Utf8Catalog {
  param([string]$path = $dataPath)
  $params = @{ InputObject = [IO.File]::ReadAllText($path, $strictUtf8); ErrorAction = 'Stop' }
  if ((Get-Command ConvertFrom-Json).Parameters.ContainsKey('DateKind')) { $params.DateKind = 'String' }
  ConvertFrom-Json @params
}

function Invoke-CatalogWrite {
  param([scriptblock]$action)
  # File sharing enforces one writer even across servers on different ports.
  $lockPath = Join-Path $root '.vetatlas-catalog.lock'
  try { $lock = [IO.File]::Open($lockPath, [IO.FileMode]::OpenOrCreate, [IO.FileAccess]::ReadWrite, [IO.FileShare]::None) }
  catch [IO.IOException] { throw 'CONFLICT:The catalog is busy. Try again shortly.' }
  try { & $action } finally { $lock.Dispose() }
}

function Get-CatalogHash {
  param([string]$path)
  $stream = [IO.File]::OpenRead($path)
  try {
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [Convert]::ToBase64String($sha.ComputeHash($stream)) } finally { $sha.Dispose() }
  } finally { $stream.Dispose() }
}

function Save-DataJson {
  param([string]$newRaw, [int]$expectedCount)
  $stamp = [DateTime]::UtcNow.ToString('yyyyMMddTHHmmssfff') + '-' + [Guid]::NewGuid().ToString('N')
  $tmp = Join-Path $root ('.catalog-' + $stamp + '.tmp')
  [IO.Directory]::CreateDirectory($backupDir) | Out-Null
  if ((Get-Item -LiteralPath $backupDir -Force).Attributes -band [IO.FileAttributes]::ReparsePoint) {
    throw 'Backup directory cannot be a link.'
  }
  $backup = Join-Path $backupDir ('catalog-' + $stamp + '.json')
  try {
    [IO.File]::WriteAllText($tmp, $newRaw, $utf8)
    $check = Get-Utf8Catalog $tmp
    if (@($check.diseases).Count -ne $expectedCount) {
      throw 'VALIDATION:The edited data file failed validation.'
    }
    [IO.File]::Copy($dataPath, $backup, $false)
    if ((Get-CatalogHash $backup) -ne (Get-CatalogHash $dataPath)) {
      throw 'The catalog backup failed verification.'
    }
    [IO.File]::Replace($tmp, $dataPath, [NullString]::Value)
    return $check
  } finally {
    if (Test-Path -LiteralPath $tmp) { Remove-Item -LiteralPath $tmp -Force }
  }
}

function Send-StaticError {
  param($response, [int]$status, [string]$message, [string]$method)
  $bytes = $utf8.GetBytes($message)
  $response.StatusCode = $status
  $response.ContentType = 'text/plain; charset=utf-8'
  $response.Headers['Cache-Control'] = 'no-store'
  $response.ContentLength64 = $bytes.Length
  if ($method -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
}

function Send-StaticFile {
  param($request, $response, [string]$relative, [string]$method)
  if (-not $relative) { $relative = 'index.html' }
  $document = $allowedFiles -contains $relative
  $image = $relative -match '^images/[a-z0-9_-][a-z0-9._-]*\.(?:jpg|jpeg|png|gif|webp)$'
  if (-not ($document -or $image)) { Send-StaticError $response 404 'Not found' $method; return }
  if ($method -notin @('GET', 'HEAD')) {
    $response.Headers['Allow'] = 'GET, HEAD'
    Send-StaticError $response 405 'Method not allowed' $method
    return
  }
  $full = Join-Path $root $relative
  $file = Get-Item -LiteralPath $full -Force -ErrorAction SilentlyContinue
  if (-not $file -or $file.PSIsContainer -or ($file.Attributes -band [IO.FileAttributes]::ReparsePoint) -or
      ($image -and ((Get-Item -LiteralPath $imagesDir -Force).Attributes -band [IO.FileAttributes]::ReparsePoint))) {
    Send-StaticError $response 404 'Not found' $method
    return
  }
  $etag = 'W/"{0:x}-{1:x}"' -f $file.LastWriteTimeUtc.Ticks, $file.Length
  $response.Headers['ETag'] = $etag
  $response.Headers['Cache-Control'] = 'no-cache'
  if ($document) { $response.Headers['Vary'] = 'Accept-Encoding' }
  if (($request.Headers['If-None-Match'] -split '\s*,\s*') -contains $etag) {
    $response.StatusCode = 304
    return
  }
  $response.ContentType = $mime[$file.Extension.ToLowerInvariant()]
  if ($image) {
    $inputFile = [IO.File]::OpenRead($full)
    try {
      $response.ContentLength64 = $inputFile.Length
      if ($method -ne 'HEAD') { $inputFile.CopyTo($response.OutputStream) }
    } finally { $inputFile.Dispose() }
    return
  }
  $entry = $staticCache[$relative]
  if (-not $entry -or $entry.ETag -ne $etag) {
    $raw = [IO.File]::ReadAllBytes($full)
    $compressed = [IO.MemoryStream]::new()
    try {
      $gzip = [IO.Compression.GZipStream]::new($compressed, [IO.Compression.CompressionLevel]::Fastest, $true)
      try { $gzip.Write($raw, 0, $raw.Length) } finally { $gzip.Dispose() }
      $entry = @{ ETag = $etag; Raw = $raw; Gzip = $compressed.ToArray() }
      $staticCache[$relative] = $entry
    } finally { $compressed.Dispose() }
  }
  $bytes = $entry.Raw
  $encoding = $request.Headers['Accept-Encoding'] -split '\s*,\s*' | Where-Object { $_ -match '^gzip\s*(?:;|$)' } | Select-Object -First 1
  if ($encoding -and $encoding -notmatch ';\s*q\s*=\s*0(?:\.0*)?\s*$' -and $entry.Gzip.Length -lt $bytes.Length) {
    $bytes = $entry.Gzip
    $response.Headers['Content-Encoding'] = 'gzip'
  }
  $response.ContentLength64 = $bytes.Length
  if ($method -ne 'HEAD') { $response.OutputStream.Write($bytes, 0, $bytes.Length) }
}

function Save-Catalog {
  param($catalog)
  if ($catalog.meta -and $catalog.meta.PSObject.Properties['updated']) {
    $catalog.meta.updated = [DateTime]::UtcNow.ToString('yyyy-MM-dd')
  }
  $json = ConvertTo-Json -InputObject $catalog -Depth 100 -ErrorAction Stop -WarningAction Stop
  Save-DataJson ($json + "`n") (@($catalog.diseases).Count) | Out-Null
}

function New-DiseaseRecord {
  param($disease)
  $record = [ordered]@{
    id = $disease.Id
    animal = $disease.Animal
    name = [pscustomobject]@{ en = $disease.NameEn; ku = $disease.NameKu; ar = $disease.NameAr }
    summary = [pscustomobject]@{ en = $disease.SummaryEn; ku = $disease.SummaryKu; ar = $disease.SummaryAr }
    aliases = @($disease.Aliases)
    type = $disease.Type
    systems = @($disease.Systems)
    severity = $disease.Severity
    zoonotic = $disease.Zoonotic
    zoonoticNote = $disease.ZoonoticNote
    notifiable = $disease.Notifiable
    notifiableNote = $disease.NotifiableNote
    meatSafe = $disease.MeatSafe
    meatNote = $disease.MeatNote
    causativeAgent = $disease.CausativeAgent
    affected = $disease.Affected
    symptoms = @($disease.Symptoms)
    symptomTags = @($disease.SymptomTags)
    diagnosis = $disease.Diagnosis
    postMortem = $disease.PostMortem
    treatment = $disease.Treatment
    prevention = $disease.Prevention
  }
  if ($disease.Image) {
    $record['image'] = $disease.Image
    if ($disease.ImageAlt) { $record['imageAlt'] = $disease.ImageAlt }
  }
  return [pscustomobject]$record
}

function Add-DiseaseEntry {
  param($body)
  $catalog = Get-Utf8Catalog
  $disease = Convert-DiseasePayload $body $catalog
  $base = Get-Slug $disease.NameEn
  $used = @{}
  foreach ($existing in $catalog.diseases) { $used[$existing.id] = $true }
  $id = $base
  $sequence = 2
  while ($used.ContainsKey($id)) { $id = "$base-$sequence"; $sequence++ }
  $disease.Id = $id
  $record = New-DiseaseRecord $disease
  $catalog.diseases += $record
  Save-Catalog $catalog
  return [pscustomobject]@{ Id = $id; Animal = $disease.Animal; Disease = $record }
}

function Update-DiseaseEntry {
  param([string]$animal, [string]$id, $body)
  $catalog = Get-Utf8Catalog
  $matches = @($catalog.diseases | Where-Object { $_.animal -eq $animal -and $_.id -eq $id })
  if ($matches.Count -ne 1) { throw 'NOTFOUND:That disease entry could not be found.' }
  $disease = Convert-DiseasePayload $body $catalog
  if ($disease.Animal -ne $animal -and @($catalog.diseases | Where-Object { $_.animal -eq $disease.Animal -and $_.id -eq $id }).Count) {
    throw 'CONFLICT:Another entry already uses that ID for the selected animal.'
  }
  $disease.Id = $id
  $updated = New-DiseaseRecord $disease
  $record = $matches[0]
  foreach ($field in @('name', 'summary')) {
    if ($record.$field -isnot [pscustomobject]) { continue }
    foreach ($translation in $record.$field.PSObject.Properties) {
      if (-not $updated.$field.PSObject.Properties[$translation.Name]) {
        $updated.$field | Add-Member -NotePropertyName $translation.Name -NotePropertyValue $translation.Value
      }
    }
  }
  foreach ($field in @('image', 'imageAlt')) {
    if (-not $updated.PSObject.Properties[$field]) { $record.PSObject.Properties.Remove($field) }
  }
  foreach ($property in $updated.PSObject.Properties) {
    $record | Add-Member -NotePropertyName $property.Name -NotePropertyValue $property.Value -Force
  }
  Save-Catalog $catalog
  return [pscustomobject]@{ Id = $id; Animal = $disease.Animal; Disease = $record }
}

# ---------------------------------------------------------------- HTTP loop

Write-Host ""
Write-Host "  VetAtlas is running at $prefix" -ForegroundColor Green
if ($adminHash) { Write-Host "  Local admin API enabled on loopback." }
Write-Host "  Press Ctrl+C to stop."
Write-Host ""

try {
  while ($listener.IsListening) {
    $context = $listener.GetContext()
    $request = $context.Request
    $response = $context.Response

    $localPath = $request.Url.LocalPath
    $method = $request.HttpMethod.ToUpperInvariant()
    $response.Headers['X-Content-Type-Options'] = 'nosniff'
    $response.Headers['X-Frame-Options'] = 'DENY'
    $response.Headers['Referrer-Policy'] = 'no-referrer'
    $response.Headers['Permissions-Policy'] = 'camera=(), microphone=(), geolocation=()'
    $response.Headers['Content-Security-Policy'] = $policy

    if ($localPath.StartsWith('/api/')) {
      try {
        Clear-ExpiredAuthState
        $origin = $request.Headers['Origin']
        if ($method -in @('POST', 'PUT') -and $origin -and $origin -cne $prefix.TrimEnd('/')) {
          throw 'ORIGIN:Use the same local origin.'
        }
        if ($localPath -eq '/api/health') {
          if ($method -ne 'GET') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else { Send-Json $response 200 @{ ok = $true; service = 'vetatlas'; port = $Port; auth = 'admin' } }
        }
        elseif ($localPath -eq '/api/login') {
          if ($method -ne 'POST') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            if (-not $adminHash) { throw 'DISABLED:Local administrator sign-in is disabled.' }
            $client = $request.RemoteEndPoint.Address.MapToIPv6().ToString()
            if (Test-LoginBlocked $client) {
              throw 'THROTTLE:Too many failed sign-in attempts. Wait a minute and try again.'
            }
            $payload = Read-JsonRequest $request 8KB
            $user = Get-TextValue $payload 'username'
            $passProperty = $payload.PSObject.Properties['password']
            $pass = if ($passProperty.Value -is [string]) { $passProperty.Value } else { '' }
            $valid = $pass.Length -gt 0 -and $pass.Length -le 200 -and (Test-HashMatch (Get-PasswordHash $pass) $adminHash) -and $user -eq $adminUser
            if (-not $valid) {
              Register-LoginFailure $client
              throw 'AUTH:Incorrect username or password.'
            }
            $loginAttempts.Remove($client)
            $token = New-AdminSession
            Write-Host ("  Admin signed in from " + $client) -ForegroundColor DarkGreen
            Send-Json $response 200 @{ ok = $true; token = $token; user = $adminUser; expiresAt = $sessions[$token].ToString('o') }
          }
        }
        elseif ($localPath -eq '/api/logout') {
          if ($method -ne 'POST') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            $token = Get-BearerToken $request
            if ($token -and $sessions.ContainsKey($token)) { $sessions.Remove($token) }
            Send-Json $response 200 @{ ok = $true }
          }
        }
        elseif ($localPath -eq '/api/session') {
          if ($method -ne 'GET') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            $session = Get-AdminSession $request
            if ($session) {
              Send-Json $response 200 @{ ok = $true; user = $session.User; expiresAt = $session.Expires.ToString('o') }
            } else {
              Send-Json $response 401 @{ error = 'Not signed in.'; code = 'unauthorized' }
            }
          }
        }
        elseif ($localPath -eq '/api/upload') {
          if ($method -ne 'POST') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            Require-Admin $request | Out-Null
            $payload = Read-JsonRequest $request 10MB
            $saved = Save-UploadedImage $payload
            Send-Json $response 200 @{ ok = $true; path = $saved.Path; bytes = $saved.Bytes }
          }
        }
        elseif ($localPath -eq '/api/animals') {
          if ($method -ne 'POST') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            Require-Admin $request | Out-Null
            $payload = Read-JsonRequest $request 8KB
            $en = Get-TextValue $payload 'en'
            $ku = Get-TextValue $payload 'ku'
            $ar = Get-TextValue $payload 'ar'
            if (-not $en) { throw 'VALIDATION:The English animal name is required.' }
            if (@($en, $ku, $ar | Where-Object { $_.Length -gt 80 }).Count -gt 0) { throw 'VALIDATION:The animal name is too long.' }
            if (-not $ku) { $ku = $en }
            if (-not $ar) { $ar = $en }
            $id = (($en.ToLowerInvariant() -replace '[^a-z0-9]+', '-') -replace '^-|-$', '')
            if (-not $id) { throw 'VALIDATION:The animal name must contain letters or numbers.' }
            if ($id -in @('all', 'disease', 'compare', 'checker', 'add', 'account', 'edit')) { throw 'VALIDATION:That animal name is reserved.' }
            $animal = [pscustomobject]@{ id = $id; en = $en; ku = $ku; ar = $ar }
            Invoke-CatalogWrite {
              $data = Get-Utf8Catalog
              if (@($data.animals | Where-Object { $_.id -eq $id }).Count -gt 0) { throw 'CONFLICT:That animal already exists.' }
              $data.animals += $animal
              Save-Catalog $data
            }
            Send-Json $response 201 @{ ok = $true; animal = $animal }
          }
        }
        elseif ($localPath -eq '/api/diseases') {
          if ($method -ne 'POST') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            Require-Admin $request | Out-Null
            $payload = Read-JsonRequest $request 2MB
            $created = Invoke-CatalogWrite { Add-DiseaseEntry $payload }
            Send-Json $response 201 @{ ok = $true; id = $created.Id; animal = $created.Animal; disease = $created.Disease }
          }
        }
        elseif ($localPath -match '^/api/diseases/([A-Za-z0-9._-]+)/([A-Za-z0-9._-]+)/pdf$') {
          $routeAnimal = $Matches[1]
          $routeId = $Matches[2]
          if ($method -ne 'GET') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            $data = Get-Utf8Catalog
            $disease = @($data.diseases | Where-Object { $_.animal -eq $routeAnimal -and $_.id -eq $routeId }) | Select-Object -First 1
            if (-not $disease) { throw 'NOTFOUND:Disease entry was not found.' }
            $pdfBytes = New-DiseasePdf $disease
            $title = if ($disease.name -is [string]) { $disease.name } else { $disease.name.en }
            $safeTitle = ([string]$title -replace '[^A-Za-z0-9]+', '-').Trim('-').ToLowerInvariant()
            if (-not $safeTitle) { $safeTitle = Get-Slug $routeId }
            $filename = $safeTitle + '.pdf'
            Send-Pdf $response $pdfBytes $filename
          }
        }
        elseif ($localPath -match '^/api/diseases/([A-Za-z0-9._-]+)/([A-Za-z0-9._-]+)$') {
          $routeAnimal = $Matches[1]
          $routeId = $Matches[2]
          if ($method -ne 'PUT') { Send-Json $response 405 @{ error = 'Method not allowed.' } }
          else {
            Require-Admin $request | Out-Null
            $payload = Read-JsonRequest $request 2MB
            $updated = Invoke-CatalogWrite { Update-DiseaseEntry $routeAnimal $routeId $payload }
            Send-Json $response 200 @{ ok = $true; id = $updated.Id; animal = $updated.Animal; disease = $updated.Disease }
          }
        }
        else {
          Send-Json $response 404 @{ error = 'Unknown API endpoint.' }
        }
      } catch {
        $message = $_.Exception.Message
        if ($message -like 'AUTH:*') {
          Send-Json $response 401 @{ error = $message.Substring(5); code = 'unauthorized' }
        } elseif ($message -like 'THROTTLE:*') {
          $response.Headers['Retry-After'] = '60'
          Send-Json $response 429 @{ error = $message.Substring(9); code = 'throttled' }
        } elseif ($message -like 'MEDIA:*') {
          Send-Json $response 415 @{ error = $message.Substring(6) }
        } elseif ($message -like 'SIZE:*') {
          Send-Json $response 413 @{ error = $message.Substring(5) }
        } elseif ($message -like 'ORIGIN:*') {
          Send-Json $response 403 @{ error = $message.Substring(7) }
        } elseif ($message -like 'DISABLED:*') {
          Send-Json $response 503 @{ error = $message.Substring(9) }
        } elseif ($message -like 'CONFLICT:*') {
          Send-Json $response 409 @{ error = $message.Substring(9) }
        } elseif ($message -like 'VALIDATION:*') {
          Send-Json $response 400 @{ error = $message.Substring(11) }
        } elseif ($message -like 'NOTFOUND:*') {
          Send-Json $response 404 @{ error = $message.Substring(9) }
        } else {
          Write-Host ("  API error: " + $message) -ForegroundColor Red
          Send-Json $response 500 @{ error = 'The server could not complete that request.' }
        }
      }
      try { $response.OutputStream.Close(); $response.Close() } catch { }
      continue
    }

    try {
      Send-StaticFile $request $response $localPath.TrimStart('/') $method
    } catch {
      try { $response.StatusCode = 500 } catch { }
    } finally {
      try { $response.OutputStream.Close(); $response.Close() } catch { }
    }
  }
} finally {
  $listener.Stop()
  $listener.Close()
}
