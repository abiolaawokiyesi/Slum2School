# Rebuilds the Learner Records and Daily Tracker modules inside index.html from tools\learners and tools\perf.
# Run from the project folder:  powershell -ExecutionPolicy Bypass -File tools\build.ps1
$root = Split-Path -Parent $PSScriptRoot
$enc = New-Object Text.UTF8Encoding($false)
$idx = Join-Path $root 'index.html'
$html = [IO.File]::ReadAllText($idx, $enc)
$nl = if ($html.Contains("`r`n")) { "`r`n" } else { "`n" }
foreach ($m in @(@{ dir = 'learners'; id = 's2s-learners' }, @{ dir = 'perf'; id = 's2s-perf' }, @{ dir = 'payfix'; id = 's2s-payfix' }, @{ dir = 'thirteenth'; id = 's2s-thirteenth' }, @{ dir = 'activity'; id = 's2s-activity' }, @{ dir = 'stability'; id = 's2s-stability' })) {
  $parts = Get-ChildItem (Join-Path $PSScriptRoot $m.dir) -Filter '*.js' | Sort-Object Name
  $js = "(function(){`n" + (($parts | ForEach-Object { [IO.File]::ReadAllText($_.FullName, $enc) }) -join "`n") + "`n})();"
  $block = '<script id="' + $m.id + '">' + $nl + $js + $nl + '</script>'
  $rx = [regex]('(?s)<script id="' + $m.id + '">.*?</script>')
  if ($rx.IsMatch($html)) { $html = $rx.Replace($html, { param($x) $block }, 1) }
  else { $i = $html.LastIndexOf('</body>'); if ($i -lt 0) { throw 'No </body> found' }; $html = $html.Substring(0, $i) + $block + $nl + $html.Substring($i) }
  "$($m.id): $($parts.Count) file(s), $([int]($js.Length/1024)) KB"
}
[IO.File]::WriteAllText($idx, $html, $enc)
