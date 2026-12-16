# Fails if the old letterhead (or a second letterhead) has crept back into index.html.
# Run from the project folder before every release:  .\tools\check_letterhead.ps1
$root = Split-Path -Parent $PSScriptRoot
$html = [IO.File]::ReadAllText((Join-Path $root 'index.html'), [Text.Encoding]::UTF8)
$bad = @()

# 1. the old background constant must be gone, and nothing may refer to it
if ($html -match 'S2S_BG') { $bad += 'S2S_BG is back. The only letterhead is S2S_LH.' }

# 2. exactly one definition of the letterhead images
$def = [regex]::Matches($html, 'const S2S_LH=\{bg:"data:image/jpeg;base64,').Count
if ($def -ne 1) { $bad += "S2S_LH is defined $def times (it must be exactly once)." }

# 3. the company-format block must reuse it, not carry its own copy
if ($html -notmatch 'const IMG=\{bg:S2S_LH\.bg,logo:S2S_LH\.logo,copy:S2S_LH\.copy,') { $bad += 'IMG no longer points at S2S_LH.' }

# 4. every .s2s-wm rule must come from the one shared definition
$wm = [regex]::Matches($html, '\.s2s-wm\{[^}]*url\(').Count
if ($wm -ne 1) { $bad += "$wm .s2s-wm rules with their own image (only the shared S2S_WM_CSS may have one)." }

# 5. no other large embedded page-size photo: any jpeg data URI over 20 KB must be the letterhead
$jpg = [regex]::Matches($html, 'data:image/jpeg;base64,([A-Za-z0-9+/=]{20000,})')
if ($jpg.Count -ne 1) { $bad += "$($jpg.Count) large embedded photos found (expected 1: the letterhead)." }

# 6. every requisition prints in the company format: the converter must exist and the old printer must not be reachable
if ($html -notmatch 'function toCompany\(d\)') { $bad += 'toCompany is missing: saved requisitions would print in the old design.' }
if ($html -match 'window\.printReqDoc=printReqDoc=function\(d,files\)\{\s*if\(!d\) return;') { } else { $bad += 'The company-format printReqDoc wrapper is missing or changed.' }
if ($html -match 'return _print\.apply\(this,arguments\);\s*\}\s*const go=fl=>printFrame') { $bad += 'printReqDoc can still fall back to the old requisition printer.' }

# 7. nothing may send a signed-in person to the sign-in screen just because the cloud was slow
if ($html -match "forceRelogin\('Please sign in again\. Your last sign-in was saved on this device only") { $bad += 'verifySession throws people out again (use softSignIn).' }
if ($bad.Count) { $bad | ForEach-Object { Write-Host "FAIL: $_" -ForegroundColor Red }; exit 1 }
Write-Host 'Letterhead check passed: one letterhead, no old background.' -ForegroundColor Green
