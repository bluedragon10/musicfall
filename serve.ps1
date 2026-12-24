param(
  [int]$Port = 8765,
  [string]$Root = $PSScriptRoot
)

$mimeTypes = @{
  '.html' = 'text/html; charset=utf-8'
  '.htm'  = 'text/html; charset=utf-8'
  '.css'  = 'text/css; charset=utf-8'
  '.js'   = 'application/javascript; charset=utf-8'
  '.json' = 'application/json; charset=utf-8'
  '.svg'  = 'image/svg+xml'
  '.png'  = 'image/png'
  '.jpg'  = 'image/jpeg'
  '.jpeg' = 'image/jpeg'
  '.ico'  = 'image/x-icon'
  '.mid'  = 'audio/midi'
  '.txt'  = 'text/plain; charset=utf-8'
}

$candidates = @($Port, 8080, 5173, 4173, 3000, 8888, 9090, 0) | Select-Object -Unique
$listener = $null
foreach ($p in $candidates) {
  try {
    $ep = [System.Net.IPEndPoint]::new([System.Net.IPAddress]::Loopback, $p)
    $tryListener = [System.Net.Sockets.TcpListener]::new($ep)
    $tryListener.Start()
    $listener = $tryListener
    $Port = ([System.Net.IPEndPoint]$listener.LocalEndpoint).Port
    break
  } catch {
    if ($tryListener) { try { $tryListener.Stop() } catch {} }
  }
}
if (-not $listener) {
  Write-Error "Could not bind any local port."
  exit 1
}
Write-Host "Musicfall running at http://localhost:$Port/ (serving $Root)"
Write-Host "Press Ctrl+C to stop."

try {
  while ($true) {
    $client = $listener.AcceptTcpClient()
    try {
      $stream = $client.GetStream()
      $stream.ReadTimeout = 3000
      $reader = [System.IO.StreamReader]::new($stream, [System.Text.Encoding]::ASCII, $false, 1024, $true)
      $requestLine = $reader.ReadLine()
      if ([string]::IsNullOrWhiteSpace($requestLine)) { continue }

      while ($true) {
        $h = $reader.ReadLine()
        if ([string]::IsNullOrEmpty($h)) { break }
      }

      $parts = $requestLine.Split(' ')
      $rawPath = if ($parts.Length -ge 2) { $parts[1] } else { '/' }
      $pathOnly = ($rawPath -split '\?')[0]
      $pathOnly = [System.Uri]::UnescapeDataString($pathOnly)
      if ($pathOnly -eq '/' -or $pathOnly -eq '') { $pathOnly = '/index.html' }

      $rel = $pathOnly.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
      $fullRoot = [System.IO.Path]::GetFullPath($Root)
      $target = [System.IO.Path]::GetFullPath([System.IO.Path]::Combine($fullRoot, $rel))

      if ($target.StartsWith($fullRoot, [System.StringComparison]::OrdinalIgnoreCase) -and [System.IO.File]::Exists($target)) {
        $ext = [System.IO.Path]::GetExtension($target).ToLowerInvariant()
        $ct = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { 'application/octet-stream' }
        $body = [System.IO.File]::ReadAllBytes($target)
        $headerText = "HTTP/1.1 200 OK`r`nContent-Type: $ct`r`nContent-Length: $($body.Length)`r`nCache-Control: no-cache`r`nConnection: close`r`n`r`n"
        $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
        $stream.Write($headerBytes, 0, $headerBytes.Length)
        $stream.Write($body, 0, $body.Length)
      } else {
        $msg = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
        $headerText = "HTTP/1.1 404 Not Found`r`nContent-Type: text/plain; charset=utf-8`r`nContent-Length: $($msg.Length)`r`nConnection: close`r`n`r`n"
        $headerBytes = [System.Text.Encoding]::ASCII.GetBytes($headerText)
        $stream.Write($headerBytes, 0, $headerBytes.Length)
        $stream.Write($msg, 0, $msg.Length)
      }
      $stream.Flush()
    } catch {
      # Ignore aborted client connections
    } finally {
      $client.Close()
    }
  }
} finally {
  $listener.Stop()
}
