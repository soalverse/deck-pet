# Tells the pets when Spotify is playing. It only listens, and writes a line when something changes:
# {"playing":true,"song":123}, where song is just a number that differs from song to song.
param([int]$Parent)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$asTask = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
$ManagerType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType=WindowsRuntime]
$PropsType = [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties, Windows.Media.Control, ContentType=WindowsRuntime]
function Wait-Op($op, $type) {
  $task = $asTask.MakeGenericMethod($type).Invoke($null, @($op))
  if (-not $task.Wait(4000)) { throw 'Windows did not answer in time' }
  $task.Result
}
$manager = Wait-Op ($ManagerType::RequestAsync()) $ManagerType
$plugin = Get-Process -Id $Parent
$last = ''
while (-not $plugin.HasExited) {
  $line = '{"playing":false}'
  try {
    $session = @($manager.GetSessions()) | Where-Object { $_.SourceAppUserModelId -like '*spotify*' } | Select-Object -First 1
    if ($session -and "$($session.GetPlaybackInfo().PlaybackStatus)" -eq 'Playing') {
      $song = Wait-Op ($session.TryGetMediaPropertiesAsync()) $PropsType
      $line = '{"playing":true,"song":' + "$($song.Title)|$($song.Artist)".GetHashCode() + '}'
    }
  } catch {}
  if ($line -ne $last) { [Console]::Out.WriteLine($line); $last = $line }
  Start-Sleep -Milliseconds 800
}
