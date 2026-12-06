# Builds the app/installer icon (white rounded tile + black fin) and the tray icon
# (white fin, transparent) from tools\ui\assets\fin.jpg (black fin on white).
param([string]$Assets = (Join-Path $PSScriptRoot 'ui\assets'), [string]$Tools = $PSScriptRoot)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

$src = [Drawing.Bitmap]::new((Join-Path $Assets 'fin.jpg'))
$W = $src.Width; $H = $src.Height
# luminance -> alpha mask, then crop to the shape
$alpha = New-Object 'byte[]' ($W * $H)
$x0 = $W; $y0 = $H; $x1 = 0; $y1 = 0
for ($y = 0; $y -lt $H; $y++) {
  for ($x = 0; $x -lt $W; $x++) {
    $c = $src.GetPixel($x, $y)
    $a = 255 - [int](0.299 * $c.R + 0.587 * $c.G + 0.114 * $c.B)
    if ($a -lt 24) { $a = 0 } elseif ($a -gt 232) { $a = 255 }
    $alpha[$y * $W + $x] = [byte]$a
    if ($a -gt 60) { if ($x -lt $x0) { $x0 = $x }; if ($x -gt $x1) { $x1 = $x }; if ($y -lt $y0) { $y0 = $y }; if ($y -gt $y1) { $y1 = $y } }
  }
}
$src.Dispose()
$cw = $x1 - $x0 + 1; $ch = $y1 - $y0 + 1
function New-Mask([Drawing.Color]$rgb) {
  $b = [Drawing.Bitmap]::new($cw, $ch, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  for ($y = 0; $y -lt $ch; $y++) { for ($x = 0; $x -lt $cw; $x++) { $b.SetPixel($x, $y, [Drawing.Color]::FromArgb($alpha[($y + $y0) * $W + $x + $x0], $rgb)) } }
  return $b
}
$black = New-Mask ([Drawing.Color]::FromArgb(17, 17, 17))
$white = New-Mask ([Drawing.Color]::White)

function Render([int]$size, [Drawing.Bitmap]$fin, [double]$scale, [bool]$tile) {
  $bmp = [Drawing.Bitmap]::new($size, $size, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [Drawing.Graphics]::FromImage($bmp)
  $g.SmoothingMode = 'AntiAlias'; $g.InterpolationMode = 'HighQualityBicubic'; $g.PixelOffsetMode = 'HighQuality'
  if ($tile) {
    $m = [Math]::Max(0.5, $size * 0.03); $s = $size - 2 * $m; $r = $s * 0.22; $d = 2 * $r
    $p = [Drawing.Drawing2D.GraphicsPath]::new()
    $p.AddArc($m, $m, $d, $d, 180, 90); $p.AddArc($m + $s - $d, $m, $d, $d, 270, 90)
    $p.AddArc($m + $s - $d, $m + $s - $d, $d, $d, 0, 90); $p.AddArc($m, $m + $s - $d, $d, $d, 90, 90); $p.CloseFigure()
    $g.FillPath([Drawing.Brushes]::White, $p)
    $pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(40, 0, 0, 0), [Math]::Max(1, $size / 128)); $g.DrawPath($pen, $p)
  }
  $k = ($size * $scale) / [Math]::Max($fin.Width, $fin.Height)
  $dw = $fin.Width * $k; $dh = $fin.Height * $k
  $attr = [Drawing.Imaging.ImageAttributes]::new(); $attr.SetWrapMode([Drawing.Drawing2D.WrapMode]::TileFlipXY)
  $dest = [Drawing.Rectangle]::new([int][Math]::Round(($size - $dw) / 2), [int][Math]::Round(($size - $dh) / 2), [int][Math]::Round($dw), [int][Math]::Round($dh))
  $g.DrawImage($fin, $dest, 0, 0, $fin.Width, $fin.Height, [Drawing.GraphicsUnit]::Pixel, $attr)
  $g.Dispose()
  return $bmp
}
function Save-Ico([string]$path, [int[]]$sizes, [Drawing.Bitmap]$fin, [double]$scale, [bool]$tile) {
  $pngs = foreach ($s in $sizes) { $b = Render $s $fin $scale $tile; $ms = [IO.MemoryStream]::new(); $b.Save($ms, [Drawing.Imaging.ImageFormat]::Png); $b.Dispose(); , $ms.ToArray() }
  $out = [IO.MemoryStream]::new(); $w = [IO.BinaryWriter]::new($out)
  $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$sizes.Count)
  $off = 6 + 16 * $sizes.Count
  for ($i = 0; $i -lt $sizes.Count; $i++) {
    $d = if ($sizes[$i] -ge 256) { 0 } else { $sizes[$i] }
    $w.Write([byte]$d); $w.Write([byte]$d); $w.Write([byte]0); $w.Write([byte]0); $w.Write([uint16]1); $w.Write([uint16]32)
    $w.Write([uint32]$pngs[$i].Length); $w.Write([uint32]$off); $off += $pngs[$i].Length
  }
  foreach ($p in $pngs) { $w.Write([byte[]]$p) }
  $w.Flush(); [IO.File]::WriteAllBytes($path, $out.ToArray())
}
$sizes = 16, 20, 24, 32, 40, 48, 64, 128, 256
Save-Ico (Join-Path $Tools 'app_icon.ico') $sizes $black 0.70 $true
Copy-Item (Join-Path $Tools 'app_icon.ico') (Join-Path $Tools 'installer_icon.ico') -Force
Save-Ico (Join-Path $Assets 'sx-tray.ico') $sizes $white 0.98 $false
Save-Ico (Join-Path $Assets 'sx-taskbar-light.ico') $sizes $black 0.98 $false
$b = Render 256 $black 0.70 $true; $b.Save((Join-Path $Assets 'app-icon-256.png'), [Drawing.Imaging.ImageFormat]::Png); $b.Dispose()
$b = Render 256 $white 0.98 $false; $b.Save((Join-Path $Assets 'sx-tray-256.png'), [Drawing.Imaging.ImageFormat]::Png); $b.Dispose()
"icons written (crop ${cw}x${ch})"
