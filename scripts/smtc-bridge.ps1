param(
  [int]$PollMs = 400
)

$ErrorActionPreference = 'SilentlyContinue'
[Console]::InputEncoding = [System.Text.UTF8Encoding]::new($false)
[Console]::OutputEncoding = [System.Text.UTF8Encoding]::new($false)

Add-Type -AssemblyName System.Runtime.WindowsRuntime

$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsTask' -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1'
})[0]

function Await-Op {
  param($Operation, [Type]$ResultType)
  $task = $asTaskGeneric.MakeGenericMethod($ResultType).Invoke($null, @($Operation))
  $task.Wait(-1) | Out-Null
  return $task.Result
}

function Emit-Json {
  param($Object)
  $json = $Object | ConvertTo-Json -Compress -Depth 6
  [Console]::Out.WriteLine($json)
  [Console]::Out.Flush()
}

$asStreamRA = ([System.IO.WindowsRuntimeStreamExtensions].GetMethods() | Where-Object {
  $_.Name -eq 'AsStream' -and
  $_.GetParameters().Count -eq 1 -and
  $_.GetParameters()[0].ParameterType.Name -eq 'IRandomAccessStream'
})[0]

function Get-ImageMime {
  param([byte[]]$Bytes, [string]$Fallback)
  if ($null -ne $Bytes -and $Bytes.Length -ge 12) {
    if ($Bytes[0] -eq 0x89 -and $Bytes[1] -eq 0x50 -and $Bytes[2] -eq 0x4E -and $Bytes[3] -eq 0x47) { return 'image/png' }
    if ($Bytes[0] -eq 0xFF -and $Bytes[1] -eq 0xD8 -and $Bytes[2] -eq 0xFF) { return 'image/jpeg' }
    if ($Bytes[0] -eq 0x47 -and $Bytes[1] -eq 0x49 -and $Bytes[2] -eq 0x46) { return 'image/gif' }
    if ($Bytes[0] -eq 0x52 -and $Bytes[1] -eq 0x49 -and $Bytes[2] -eq 0x46 -and $Bytes[3] -eq 0x46 -and
        $Bytes[8] -eq 0x57 -and $Bytes[9] -eq 0x45 -and $Bytes[10] -eq 0x42 -and $Bytes[11] -eq 0x50) { return 'image/webp' }
  }
  if (-not [string]::IsNullOrWhiteSpace($Fallback)) { return $Fallback }
  return 'image/png'
}

function Read-ThumbnailDataUrl {
  param($ThumbRef)
  if ($null -eq $ThumbRef -or $null -eq $asStreamRA) { return $null }
  $winrtStream = $null
  $netStream = $null
  $ms = $null
  try {
    $winrtStream = Await-Op ($ThumbRef.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType])
    if ($null -eq $winrtStream) { return $null }
    $netStream = $asStreamRA.Invoke($null, @($winrtStream))
    if ($null -eq $netStream) { return $null }
    if ($netStream.CanSeek) { $netStream.Position = 0 }
    $ms = New-Object System.IO.MemoryStream
    $netStream.CopyTo($ms)
    $bytes = $ms.ToArray()
    if ($null -eq $bytes -or $bytes.Length -eq 0 -or $bytes.Length -gt 4194304) {
      return $null
    }
    $mime = Get-ImageMime -Bytes $bytes -Fallback ''
    $b64 = [Convert]::ToBase64String($bytes)
    return "data:$mime;base64,$b64"
  } catch {
    return $null
  } finally {
    if ($null -ne $ms) { $ms.Dispose() }
    if ($null -ne $netStream) { $netStream.Dispose() }
    if ($null -ne $winrtStream) { $winrtStream.Dispose() }
  }
}

try {
  [Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager, Windows.Media.Control, ContentType = WindowsRuntime] | Out-Null
  [Windows.Storage.Streams.DataReader, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
  [Windows.Storage.Streams.IRandomAccessStreamWithContentType, Windows.Storage.Streams, ContentType = WindowsRuntime] | Out-Null
  [Windows.Media.MediaPlaybackAutoRepeatMode, Windows.Media, ContentType = WindowsRuntime] | Out-Null
} catch {
  Emit-Json @{
    type = 'error'
    available = $false
    message = "无法加载 Windows SMTC 组件: $($_.Exception.Message)"
  }
  exit 1
}

$manager = Await-Op ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager]::RequestAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionManager])
if ($null -eq $manager) {
  Emit-Json @{
    type = 'error'
    available = $false
    message = '无法获取系统媒体会话管理器 (SMTC)'
  }
  exit 1
}

$preferredAppId = ''
$lastTrackKey = ''
$cachedArtwork = $null
$lastPayloadHash = ''

# Non-blocking UTF-8 stdin reader via dedicated Runspace (avoids PS 5.1 SyncTextReader blocking on ReadLineAsync)
$cmdQueue = [System.Collections.Concurrent.ConcurrentQueue[string]]::new()
$eofFlag = [hashtable]::Synchronized(@{ done = $false })
$stdinStream = [Console]::OpenStandardInput()
$readerRunspace = [runspacefactory]::CreateRunspace()
$readerRunspace.Open()
$readerRunspace.SessionStateProxy.SetVariable('cmdQueue', $cmdQueue)
$readerRunspace.SessionStateProxy.SetVariable('eofFlag', $eofFlag)
$readerRunspace.SessionStateProxy.SetVariable('stdinStream', $stdinStream)
$readerPS = [powershell]::Create()
$readerPS.Runspace = $readerRunspace
[void]$readerPS.AddScript({
  $sr = [System.IO.StreamReader]::new($stdinStream, [System.Text.UTF8Encoding]::new($false))
  while ($true) {
    $line = $sr.ReadLine()
    if ($null -eq $line) {
      $eofFlag.done = $true
      break
    }
    $cmdQueue.Enqueue($line)
  }
})
$readerHandle = $readerPS.BeginInvoke()

function Get-TargetSession {
  $all = @()
  $sessions = $manager.GetSessions()
  $current = $manager.GetCurrentSession()
  $currentId = if ($null -ne $current) { $current.SourceAppUserModelId } else { '' }
  $target = $current

  if ($null -ne $sessions) {
    foreach ($s in $sessions) {
      $pb = $s.GetPlaybackInfo()
      $statusText = if ($null -ne $pb) { $pb.PlaybackStatus.ToString() } else { 'Unknown' }
      $appId = $s.SourceAppUserModelId
      if ($preferredAppId -and $appId -eq $preferredAppId) {
        $target = $s
      }
      $all += @{
        id = $appId
        isCurrent = ($appId -eq $currentId)
        status = $statusText
      }
    }
  }
  return @{ target = $target; sessions = $all }
}

function Get-SpotifyWindowTrack {
  try {
    $procs = [System.Diagnostics.Process]::GetProcessesByName('Spotify')
    foreach ($p in $procs) {
      $wt = $p.MainWindowTitle
      if ([string]::IsNullOrWhiteSpace($wt)) { continue }
      $trimmed = $wt.Trim()
      if ($trimmed -eq 'Spotify' -or $trimmed -eq 'Spotify Free' -or $trimmed -eq 'Spotify Premium' -or $trimmed -eq 'Drag') {
        continue
      }
      if ($trimmed -eq 'Advertisement') {
        return @{ isAd = $true; artist = 'Spotify'; title = 'Advertisement' }
      }
      $sepIdx = $trimmed.IndexOf(' - ')
      if ($sepIdx -gt 0 -and ($sepIdx + 3) -lt $trimmed.Length) {
        return @{
          isAd = $false
          artist = $trimmed.Substring(0, $sepIdx).Trim()
          title = $trimmed.Substring($sepIdx + 3).Trim()
        }
      }
    }
  } catch {
    # ignore process lookup issues
  }
  return $null
}

function Normalize-CompareText {
  param([string]$Text)
  if ([string]::IsNullOrWhiteSpace($Text)) { return '' }
  return ($Text.ToLowerInvariant() -replace '\s+', '').Trim()
}

function Send-Control {
  param([string]$CmdLine)
  $trimmed = $CmdLine.Trim()
  if (-not $trimmed) { return }

  if ($trimmed.StartsWith('select:')) {
    $script:preferredAppId = $trimmed.Substring(7).Trim()
    $script:lastPayloadHash = ''
    return
  }

  $res = Get-TargetSession
  $session = $res.target
  if ($null -eq $session) {
    Emit-Json @{ type = 'controlResult'; command = $trimmed; ok = $false; reason = 'NO_ACTIVE_SESSION' }
    return
  }

  $ok = $false
  try {
    if ($trimmed -eq 'play') {
      $ok = Await-Op ($session.TryPlayAsync()) ([bool])
    } elseif ($trimmed -eq 'pause') {
      $ok = Await-Op ($session.TryPauseAsync()) ([bool])
    } elseif ($trimmed -eq 'toggle') {
      $ok = Await-Op ($session.TryTogglePlayPauseAsync()) ([bool])
    } elseif ($trimmed -eq 'next') {
      $ok = Await-Op ($session.TrySkipNextAsync()) ([bool])
    } elseif ($trimmed -eq 'previous') {
      $ok = Await-Op ($session.TrySkipPreviousAsync()) ([bool])
    } elseif ($trimmed -eq 'stop') {
      $ok = Await-Op ($session.TryStopAsync()) ([bool])
    } elseif ($trimmed.StartsWith('seek:')) {
      $msStr = $trimmed.Substring(5).Trim()
      $msVal = 0.0
      if ([double]::TryParse($msStr, [ref]$msVal)) {
        $ticks = [int64][Math]::Round([Math]::Max(0, $msVal) * 10000)
        $ok = Await-Op ($session.TryChangePlaybackPositionAsync($ticks)) ([bool])
      }
    } elseif ($trimmed.StartsWith('shuffle:')) {
      $val = $trimmed.Substring(8).Trim().ToLower() -eq 'true'
      $ok = Await-Op ($session.TryChangeShuffleActiveAsync($val)) ([bool])
    } elseif ($trimmed.StartsWith('repeat:')) {
      $modeStr = $trimmed.Substring(7).Trim().ToLower()
      $mode = [Windows.Media.MediaPlaybackAutoRepeatMode]::None
      if ($modeStr -eq 'track') { $mode = [Windows.Media.MediaPlaybackAutoRepeatMode]::Track }
      elseif ($modeStr -eq 'list') { $mode = [Windows.Media.MediaPlaybackAutoRepeatMode]::List }
      $ok = Await-Op ($session.TryChangeAutoRepeatModeAsync($mode)) ([bool])
    } elseif ($trimmed -eq 'refresh') {
      $script:lastPayloadHash = ''
      $script:lastTrackKey = ''
      $ok = $true
    }
  } catch {
    $ok = $false
  }

  $script:lastPayloadHash = ''
  Emit-Json @{ type = 'controlResult'; command = $trimmed; ok = $ok }
}

Emit-Json @{ type = 'ready'; available = $true }

while ($true) {
  # Process any pending stdin commands without blocking
  $line = $null
  while ($cmdQueue.TryDequeue([ref]$line)) {
    if ($line -eq 'exit') {
      exit 0
    }
    Send-Control -CmdLine $line
  }
  if ($eofFlag.done) {
    exit 0
  }

  $res = Get-TargetSession
  $session = $res.target
  $sessions = $res.sessions

  if ($null -eq $session) {
    $state = @{
      type = 'state'
      available = $true
      hasSession = $false
      preferredAppId = $preferredAppId
      sessions = $sessions
      track = $null
      playback = $null
      timeline = $null
      updatedAt = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    }
    $hash = "NONE|$($sessions.Count)|$preferredAppId"
    if ($hash -ne $lastPayloadHash) {
      $lastPayloadHash = $hash
      $lastTrackKey = ''
      $cachedArtwork = $null
      Emit-Json $state
    }
  } else {
    $props = $null
    try {
      $props = Await-Op ($session.TryGetMediaPropertiesAsync()) ([Windows.Media.Control.GlobalSystemMediaTransportControlsSessionMediaProperties])
    } catch {
      $props = $null
    }

    $pb = $session.GetPlaybackInfo()
    $tl = $session.GetTimelineProperties()
    $appId = $session.SourceAppUserModelId
    $title = if ($null -ne $props -and $props.Title) { $props.Title } else { '' }
    $artist = if ($null -ne $props -and $props.Artist) { $props.Artist } else { '' }
    $album = if ($null -ne $props -and $props.AlbumTitle) { $props.AlbumTitle } else { '' }
    $metadataSource = 'smtc'
    $smtcIsStale = $false

    # Cross-check Spotify Desktop real OS window title against Windows SMTC:
    # Spotify on Windows occasionally freezes SMTC metadata/thumbnail on a previous track
    # while its timeline and MainWindowTitle ("Artist - Title") stay accurate.
    if ($appId -match 'spotify') {
      $winTrack = Get-SpotifyWindowTrack
      if ($null -ne $winTrack -and -not $winTrack.isAd) {
        $smtcTitleNorm = Normalize-CompareText $title
        $winTitleNorm = Normalize-CompareText $winTrack.title
        $smtcArtistNorm = Normalize-CompareText $artist
        $winArtistNorm = Normalize-CompareText $winTrack.artist

        $titleMatches = ($smtcTitleNorm -and $winTitleNorm -and (
          $smtcTitleNorm -eq $winTitleNorm -or
          $smtcTitleNorm.Contains($winTitleNorm) -or
          $winTitleNorm.Contains($smtcTitleNorm)
        ))
        $artistMatches = ($smtcArtistNorm -and $winArtistNorm -and (
          $smtcArtistNorm -eq $winArtistNorm -or
          $smtcArtistNorm.Contains($winArtistNorm) -or
          $winArtistNorm.Contains($smtcArtistNorm)
        ))

        if (-not $titleMatches -or ($smtcArtistNorm -and -not $artistMatches)) {
          $title = $winTrack.title
          $artist = $winTrack.artist
          $album = ''
          $metadataSource = 'spotify-window-sync'
          $smtcIsStale = $true
        }
      }
    }

    $trackKey = "$appId|$title|$artist|$album"
    $artworkChanged = $false
    if ($trackKey -ne $lastTrackKey) {
      $lastTrackKey = $trackKey
      if ($smtcIsStale) {
        # Never reuse stale SMTC cover from the previous frozen track
        $cachedArtwork = $null
      } else {
        $cachedArtwork = if ($null -ne $props) { Read-ThumbnailDataUrl -ThumbRef $props.Thumbnail } else { $null }
      }
      $artworkChanged = $true
    } elseif (-not $smtcIsStale -and $null -eq $cachedArtwork -and $null -ne $props -and $null -ne $props.Thumbnail) {
      # Retry lazily in case player populated the thumbnail slightly after track metadata
      $retryArt = Read-ThumbnailDataUrl -ThumbRef $props.Thumbnail
      if ($null -ne $retryArt) {
        $cachedArtwork = $retryArt
        $artworkChanged = $true
      }
    }

    $status = if ($null -ne $pb) { $pb.PlaybackStatus.ToString() } else { 'Unknown' }
    $isShuffle = if ($null -ne $pb -and $null -ne $pb.IsShuffleActive) { [bool]$pb.IsShuffleActive } else { $false }
    $repeatMode = if ($null -ne $pb -and $null -ne $pb.AutoRepeatMode) { $pb.AutoRepeatMode.ToString() } else { 'None' }
    $controls = if ($null -ne $pb -and $null -ne $pb.Controls) {
      @{
        playPause = [bool]$pb.Controls.IsPlayPauseToggleEnabled
        next = [bool]$pb.Controls.IsNextEnabled
        previous = [bool]$pb.Controls.IsPreviousEnabled
        seek = [bool]$pb.Controls.IsPlaybackPositionEnabled
        shuffle = [bool]$pb.Controls.IsShuffleEnabled
        repeat = [bool]$pb.Controls.IsRepeatEnabled
      }
    } else {
      @{ playPause = $false; next = $false; previous = $false; seek = $false; shuffle = $false; repeat = $false }
    }

    $posMs = if ($null -ne $tl) { [math]::Max(0, [int64][math]::Round($tl.Position.TotalMilliseconds)) } else { 0 }
    $durMs = if ($null -ne $tl) { [math]::Max(0, [int64][math]::Round(($tl.EndTime - $tl.StartTime).TotalMilliseconds)) } else { 0 }
    $lastUpdMs = if ($null -ne $tl -and $tl.LastUpdatedTime.Year -gt 1970) { $tl.LastUpdatedTime.ToUnixTimeMilliseconds() } else { [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds() }

    $nowMs = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
    # Fingerprint avoids flooding SSE when paused and unchanged
    $hash = "$trackKey|$status|$posMs|$durMs|$lastUpdMs|$isShuffle|$repeatMode|$($sessions.Count)|$preferredAppId"
    if ($artworkChanged -or $hash -ne $lastPayloadHash) {
      $lastPayloadHash = $hash
      $state = @{
        type = 'state'
        available = $true
        hasSession = $true
        preferredAppId = $preferredAppId
        sessions = $sessions
        track = @{
          key = $trackKey
          appId = $appId
          title = $title
          artist = $artist
          album = $album
          artwork = $cachedArtwork
          metadataSource = $metadataSource
        }
        playback = @{
          status = $status
          isPlaying = ($status -eq 'Playing')
          shuffle = $isShuffle
          repeat = $repeatMode
          controls = $controls
        }
        timeline = @{
          positionMs = $posMs
          durationMs = $durMs
          lastUpdatedAt = $lastUpdMs
        }
        updatedAt = $nowMs
      }
      Emit-Json $state
    }
  }

  Start-Sleep -Milliseconds $PollMs
}
