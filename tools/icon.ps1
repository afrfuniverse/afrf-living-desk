Add-Type -AssemblyName System.Drawing
$target=Join-Path $PSScriptRoot '../host/LivingDesk.ico'
$out=[IO.BinaryWriter]::new([IO.File]::Create($target))
try {
  $sizes=256,128,64,48,32,24,16
  $out.Write([int16]0)
  $out.Write([int16]1)
  $out.Write([int16]$sizes.Count)
  $offset=6+16*$sizes.Count
  $chunks=@()
  foreach($n in $sizes){
    $im=[Drawing.Bitmap]::new($n,$n)
    $g=[Drawing.Graphics]::FromImage($im)
    $g.SmoothingMode='AntiAlias'
    $g.ScaleTransform(($n/256),($n/256))
    $bg=[Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#141824'))
    $box=[Drawing.Drawing2D.GraphicsPath]::new()
    $box.AddArc(0,0,108,108,180,90)
    $box.AddArc(148,0,108,108,270,90)
    $box.AddArc(148,148,108,108,0,90)
    $box.AddArc(0,148,108,108,90,90)
    $box.CloseFigure()
    $g.FillPath($bg,$box)
    $sun=[Drawing.Drawing2D.LinearGradientBrush]::new([Drawing.Rectangle]::new(0,22,256,216),[Drawing.ColorTranslator]::FromHtml('#FFE194'),[Drawing.ColorTranslator]::FromHtml('#FF7056'),[single]90)
    $g.FillEllipse($sun,32,32,192,192)
    $p=[Drawing.Pen]::new($bg,13)
    $g.DrawBezier($p,20,157,100,88,135,202,236,117)
    $g.DrawBezier($p,20,197,100,128,135,242,236,157)
    $stream=[IO.MemoryStream]::new()
    $im.Save($stream,[Drawing.Imaging.ImageFormat]::Png)
    $chunks+=,$stream.ToArray()
    $out.Write([byte]($n%256)); $out.Write([byte]($n%256)); $out.Write([int16]0); $out.Write([int16]1)
    $out.Write([int16]32); $out.Write([int]$stream.Length); $out.Write([int]$offset)
    $offset+=$stream.Length
    foreach($d in @($g,$im,$bg,$box,$sun,$p,$stream)){$d.Dispose()}
  }
  foreach($bytes in $chunks){$out.Write([byte[]]$bytes)}
} finally {$out.Dispose()}
