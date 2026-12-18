# Render the artwork from tools/icon.ps1 directly at each Windows shell size.
# Running without -AssetDirectory exports only the Partner Center listing icon.
param(
    [string]$AssetDirectory,
    [string]$ListingIcon = (Join-Path $PSScriptRoot '../release/store/StoreIcon-300x300.png')
)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing

function Write-LivingDeskIcon([string]$Path, [int]$Size) {
    # Supersampling keeps the two wave strokes distinct on the small taskbar icons.
    $side = $Size * 4
    $surface = [Drawing.Bitmap]::new($side, $side)
    $g = [Drawing.Graphics]::FromImage($surface)
    $bg = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml('#141824'))
    $box = [Drawing.Drawing2D.GraphicsPath]::new()
    $sun = [Drawing.Drawing2D.LinearGradientBrush]::new(
        [Drawing.Rectangle]::new(0,22,256,216),
        [Drawing.ColorTranslator]::FromHtml('#FFE194'),
        [Drawing.ColorTranslator]::FromHtml('#FF7056'), [single]90)
    $pen = [Drawing.Pen]::new($bg,13)
    $output = [Drawing.Bitmap]::new($Size, $Size)
    $scaled = [Drawing.Graphics]::FromImage($output)
    try {
        $g.SmoothingMode = 'AntiAlias'
        $g.ScaleTransform(($side/256),($side/256))
        $box.AddArc(0,0,108,108,180,90)
        $box.AddArc(148,0,108,108,270,90)
        $box.AddArc(148,148,108,108,0,90)
        $box.AddArc(0,148,108,108,90,90)
        $box.CloseFigure()
        $g.FillPath($bg,$box)
        $g.FillEllipse($sun,32,32,192,192)
        $g.DrawBezier($pen,20,157,100,88,135,202,236,117)
        $g.DrawBezier($pen,20,197,100,128,135,242,236,157)
        $scaled.InterpolationMode = 'HighQualityBicubic'
        $scaled.PixelOffsetMode = 'Half'
        $scaled.DrawImage($surface, 0, 0, $Size, $Size)
        $output.Save($Path, [Drawing.Imaging.ImageFormat]::Png)
    } finally {
        foreach ($item in $scaled,$output,$pen,$sun,$box,$bg,$g,$surface) { $item.Dispose() }
    }
}

$listing = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($ListingIcon)
[void][IO.Directory]::CreateDirectory((Split-Path -Parent $listing))
Write-LivingDeskIcon $listing 300
if ($AssetDirectory) {
    $assets = $ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($AssetDirectory)
    [void][IO.Directory]::CreateDirectory($assets)
    $sizes = @{StoreLogo=50; Square44x44Logo=44; Square150x150Logo=150}
    foreach ($base in $sizes.Keys) {
        foreach ($scale in 100,125,150,200,250,300,400) {
            $size = [int][Math]::Ceiling($sizes[$base]*$scale/100)
            Write-LivingDeskIcon "$assets\$base.scale-$scale.png" $size
        }
    }
    foreach ($size in 16,20,24,30,32,36,40,44,48,60,64,72,80,96,256) {
        $prefix = "$assets\Square44x44Logo.targetsize-$size"
        Write-LivingDeskIcon "$prefix.png" $size
        foreach ($theme in 'unplated','lightunplated') {
            Copy-Item -LiteralPath "$prefix.png" -Destination "$($prefix)_altform-$theme.png" -Force
        }
    }
}
