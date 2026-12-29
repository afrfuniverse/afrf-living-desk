param([switch]$SkipBuild)
$ErrorActionPreference='Stop'
Set-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
$version=([xml](Get-Content 'host/LivingDesk.csproj' -Raw)).Project.PropertyGroup.Version
$out="dist/AFRF-Living-Desk-$version"
if(!$SkipBuild){
    dotnet publish host/LivingDesk.csproj -c Release -r win-x64 --self-contained true -p:PublishSingleFile=true -p:IncludeNativeLibrariesForSelfExtract=true -p:EnableCompressionInSingleFile=true -o $out
    if($LASTEXITCODE -ne 0){throw 'Publishing failed'}
}
$nugetRoot=if($env:NUGET_PACKAGES){$env:NUGET_PACKAGES}else{Join-Path $env:USERPROFILE '.nuget/packages'}
$packages=(Get-Content 'host/obj/project.assets.json' -Raw | ConvertFrom-Json).libraries.psobject.Properties
$wv=($packages | Where-Object Name -Like 'Microsoft.Web.WebView2/*' | Select-Object -First 1).Value.path
$runtime=($packages | Where-Object Name -Like 'Microsoft.NETCore.App.Runtime.win-x64/*' | Select-Object -First 1).Value.path
if(!$runtime){
    $runtime=Get-ChildItem (Join-Path $nugetRoot 'microsoft.netcore.app.runtime.win-x64') -Directory -Filter '10.0.*' | Sort-Object {[version]$_.Name} -Descending | Select-Object -First 1
    $runtime="microsoft.netcore.app.runtime.win-x64/$($runtime.Name)"
}
foreach($notice in @('LICENSE.txt','NOTICE.txt')){Copy-Item -LiteralPath "$nugetRoot/$wv/$notice" -Destination "$out/WebView2-$notice"}
foreach($notice in @('LICENSE.TXT','THIRD-PARTY-NOTICES.TXT')){Copy-Item -LiteralPath "$nugetRoot/$runtime/$notice" -Destination "$out/dotnet-$notice"}
Copy-Item -LiteralPath 'QuickStart.txt','LICENSE.txt','PRIVACY.md' -Destination $out
Add-Type -AssemblyName System.IO.Compression.FileSystem
$folder=(Resolve-Path $out).Path
$archive=Join-Path (Split-Path $folder -Parent) "AFRF-Living-Desk-$version-win-x64.zip"
if(Test-Path -LiteralPath $archive){$archive=$archive.Replace('.zip',"-$(Get-Date -Format 'yyyyMMdd-HHmmss').zip")}
$zip=[IO.Compression.ZipFile]::Open($archive,'Create')
try{
    $files=@(Get-ChildItem -LiteralPath $folder -File | Where-Object Extension -In '.txt','.exe') + @(Get-Item -LiteralPath "$folder/PRIVACY.md") + @(Get-ChildItem -LiteralPath "$folder/web" -Recurse -File)
    foreach($file in $files){
        $relative=$file.FullName.Substring($folder.Length+1).Replace('\','/')
        [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$file.FullName,"AFRF-Living-Desk/$relative",[IO.Compression.CompressionLevel]::Fastest) | Out-Null
    }
}finally{$zip.Dispose()}
$read=[IO.Compression.ZipFile]::OpenRead($archive)
try{
    if($read.Entries.Count -ne $files.Count){throw 'Wrong number of entries'}
    foreach($entry in $read.Entries){
        $stream=$entry.Open()
        try{
            $hash=(Get-FileHash -InputStream $stream -Algorithm SHA256).Hash
            $source=Join-Path $folder $entry.FullName.Substring('AFRF-Living-Desk/'.Length)
            if($hash -ne (Get-FileHash -LiteralPath $source -Algorithm SHA256).Hash){throw "Mismatch $($entry.FullName)"}
        }finally{$stream.Dispose()}
    }
    "Verified $($read.Entries.Count) files"
}finally{$read.Dispose()}
Get-Item -LiteralPath $archive | Format-List FullName,Length
