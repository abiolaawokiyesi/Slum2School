# Rebuilds the Learner Records module inside index.html from the parts in tools\learners\.
# Run from the project folder:  powershell -ExecutionPolicy Bypass -File tools\build-learners.ps1
$root = Split-Path -Parent $PSScriptRoot
$enc = New-Object Text.UTF8Encoding($false)
$parts = Get-ChildItem (Join-Path $PSScriptRoot 'learners') -Filter '*.js' | Sort-Object Name
$js = "(function(){`n" + (($parts | ForEach-Object { [IO.File]::ReadAllText($_.FullName, $enc) }) -join "`n") + "`n})();"
$idx = Join-Path $root 'index.html'
$html = [IO.File]::ReadAllText($idx, $enc)
$nl = if ($html.Contains("`r`n")) { "`r`n" } else { "`n" }
$block = '<script id="s2s-learners">' + $nl + $js + $nl + '</script>'
$rx = [regex]'(?s)<script id="s2s-learners">.*?</script>'
if ($rx.IsMatch($html)) { $html = $rx.Replace($html, { param($m) $block }, 1) }
else {
  $i = $html.LastIndexOf('</body>'); if ($i -lt 0) { throw 'No </body> found' }
  $html = $html.Substring(0, $i) + $block + $nl + $html.Substring($i)
}
[IO.File]::WriteAllText($idx, $html, $enc)
"Learner Records module built into index.html ($($parts.Count) parts, $([int]($js.Length/1024)) KB)"
