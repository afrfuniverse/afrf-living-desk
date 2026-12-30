<#
.SYNOPSIS
Build and verify one unsigned x64 MSIX from the portable release folder.
.DESCRIPTION
Run tools/package.ps1 first. Use the Identity/Name, Identity/Publisher and
Properties/PublisherDisplayName values from the reserved product in Partner
Center. This script never signs, installs or uploads the package.
.PARAMETER PackageVersion
MSIX identity version. The default increments the product's major component
by one so pre-1.0 releases have a positive Store major, and reserves revision
zero. The EXE and archive retain the original product version.
.EXAMPLE
./tools/Build-Store.ps1 -LocalTest
.EXAMPLE
./tools/Build-Store.ps1 -Name $identityName -Publisher $publisher -PublisherDisplayName $publisherDisplayName
#>
[CmdletBinding(DefaultParameterSetName='Store')]
param(
    [string]$InputDirectory,
    [version]$PackageVersion,
    [Parameter(ParameterSetName='Store')][string]$Name,
    [Parameter(ParameterSetName='Store')][string]$Publisher,
    [Parameter(ParameterSetName='Store')][string]$PublisherDisplayName,
    [Parameter(ParameterSetName='Test', Mandatory)][switch]$LocalTest
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
$project = Split-Path -Parent $PSScriptRoot
$version = ([xml](Get-Content -Raw -LiteralPath "$project\host\LivingDesk.csproj")).Project.PropertyGroup.Version
if ($version -notmatch '^\d+\.\d+\.\d+$') { throw 'Expected a three-part project version.' }
if (!$PackageVersion) {
    $app = [version]$version
    $PackageVersion = [version]::new(($app.Major + 1), $app.Minor, $app.Build, 0)
}
if ($PackageVersion.Major -lt 1 -or $PackageVersion.Major -gt 65535 -or
    $PackageVersion.Minor -gt 65535 -or $PackageVersion.Build -gt 65535 -or $PackageVersion.Revision -ne 0) {
    throw 'Use an MSIX version with four 16-bit components, a positive major and a final zero.'
}
$displayName = 'AFRF Living Desk'
$fileName = "AFRF-Living-Desk-$version-x64.msix"
if ($LocalTest) {
    $Name = 'LOCALTEST.AFRFLivingDesk'
    $Publisher = 'CN=LOCAL TEST ONLY'
    $PublisherDisplayName = 'LOCAL TEST ONLY'
    $displayName += ' (LOCAL TEST ONLY)'
    $fileName = "LOCAL-TEST-ONLY-$fileName"
    $destination = Join-Path (Split-Path -Parent $project) 'output\msix-test'
} else {
    if ($Name -notmatch '^[A-Za-z0-9.-]{3,50}$' -or $Publisher -notmatch '^CN=.+$' -or
        [string]::IsNullOrWhiteSpace($PublisherDisplayName) -or
        "$Name $Publisher $PublisherDisplayName" -match 'LOCAL[ ._-]*TEST|PLACEHOLDER') {
        throw 'Supply -Name, -Publisher and -PublisherDisplayName from Partner Center, or use -LocalTest.'
    }
    $destination = Join-Path $project 'release\store'
}
$package = Join-Path $destination $fileName
if (!$LocalTest -and (Test-Path -LiteralPath $package)) {
    throw "Existing package preserved. Archive it before rebuilding $package"
}
if (!$InputDirectory) { $InputDirectory = Join-Path $project "dist\AFRF-Living-Desk-$version" }
$source = (Resolve-Path -LiteralPath $InputDirectory).ProviderPath
$executable = Get-Item -LiteralPath "$source\AFRF.LivingDesk.exe"
if ($executable.VersionInfo.FileVersion -ne "$version.0" -or $executable.VersionInfo.ProductName -ne 'AFRF Living Desk') {
    throw "Expected AFRF Living Desk $version.0. Rebuild the portable package first."
}
$reader = [IO.BinaryReader]::new($executable.OpenRead())
try {
    $reader.BaseStream.Position = 0x3c
    $reader.BaseStream.Position = $reader.ReadUInt32()
    if ($reader.ReadUInt32() -ne 0x4550 -or $reader.ReadUInt16() -ne 0x8664) { throw 'Expected an x64 executable.' }
} finally { $reader.Dispose() }

# Use an explicit runtime list to keep build docs, logs and QA files out of the MSIX.
$payload = @(
    'web\desk.html','web\desk.js','web\organize.js','web\organize.css','web\notes.js','web\notes.css','web\glass.js','web\glass-model.js','web\glass.css','web\cove.png','web\cove.js',
    'web\hearth.png','web\hearth.js','web\hearth.wav',
    'web\riff.js','web\riff\orbit.png','web\riff\hello.wav','web\about.js','web\about.css',
    'web\brand\AFRF-Universe-Logo.png','web\brand\mini-riff.svg','PRIVACY.md','LICENSE.txt',
    'AFRF.LivingDesk.exe','QuickStart.txt','WebView2-LICENSE.txt','WebView2-NOTICE.txt',
    'dotnet-LICENSE.TXT','dotnet-THIRD-PARTY-NOTICES.TXT',
    'web\index.html','web\studio.css','web\setup.js','web\lighting.js','web\engine.js',
    'web\timer.css','web\quick.js','web\quick.css',
    'web\studio.js','web\garage.js','web\rain.js','web\sky.js',
    'web\afterhours.png','web\rainlight.png','web\skyhaven.png',
    'web\rain\look.png','web\rain\sleep.png','web\sky\mill.png','web\sky\isles.png',
    'web\fonts\Vazirmatn.ttf','web\fonts\OFL.txt'
)
foreach ($file in $payload) {
    if (!(Test-Path -LiteralPath "$source\$file" -PathType Leaf)) { throw "Missing runtime file $file" }
}
foreach ($file in Get-ChildItem -LiteralPath "$source\web" -Recurse -File) {
    $relative = $file.FullName.Substring($source.Length+1)
    if ($relative -notin $payload) { throw "Review unexpected web file before packaging: $relative" }
}
$sdkBin = Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Windows Kits\10\bin'
$sdk = Get-ChildItem -LiteralPath $sdkBin -Directory |
    Where-Object { $_.Name -match '^10\.0\.\d+\.0$' -and [version]$_.Name -ge [version]'10.0.19041.0' -and
        (Test-Path -LiteralPath "$($_.FullName)\x64\makeappx.exe") -and (Test-Path -LiteralPath "$($_.FullName)\x64\makepri.exe") } |
    Sort-Object { [version]$_.Name } -Descending | Select-Object -First 1
if (!$sdk) { throw 'Install Windows SDK 10.0.19041 or newer with MakeAppx and MakePri.' }
function Invoke-PackagingTool([string]$Tool, [string[]]$Arguments) {
    $log = & "$($sdk.FullName)\x64\$Tool.exe" @Arguments 2>&1
    if ($LASTEXITCODE -ne 0) { throw "$Tool failed. $($log -join ' ' -replace '\x00','')" }
}

$workName = '.build-' + [guid]::NewGuid().ToString('N')
$work = Join-Path $destination $workName
$stage = Join-Path $work 'stage'
$check = Join-Path $work 'check'
$manifest = Join-Path $stage 'AppxManifest.xml'
[void][IO.Directory]::CreateDirectory($stage)
try {
    [xml]$xml = @'
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
    xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
    xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
    xmlns:desktop="http://schemas.microsoft.com/appx/manifest/desktop/windows10"
    xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities"
    IgnorableNamespaces="uap desktop rescap">
  <Identity ProcessorArchitecture="x64" />
  <Properties>
    <DisplayName />
    <PublisherDisplayName />
    <Logo>Assets\StoreLogo.png</Logo>
  </Properties>
  <Resources>
    <Resource Language="en-US" />
    <Resource Language="fa-IR" />
  </Resources>
  <Dependencies>
    <TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0" />
  </Dependencies>
  <Applications>
    <Application Id="LivingDesk" Executable="AFRF.LivingDesk.exe"
        uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL">
      <uap:VisualElements BackgroundColor="transparent"
          Description="Interactive wallpapers with glass widgets, local lighting schedules and a focus timer."
          Square44x44Logo="Assets\Square44x44Logo.png" Square150x150Logo="Assets\Square150x150Logo.png" />
      <Extensions>
        <desktop:Extension Category="windows.startupTask" Executable="AFRF.LivingDesk.exe" EntryPoint="Windows.FullTrustApplication">
          <desktop:StartupTask TaskId="LivingDeskStartup" Enabled="false" DisplayName="AFRF Living Desk" />
        </desktop:Extension>
      </Extensions>
    </Application>
  </Applications>
  <Capabilities>
    <rescap:Capability Name="runFullTrust" />
  </Capabilities>
</Package>
'@
    $xml.Package.Identity.SetAttribute('Name', $Name)
    $xml.Package.Identity.SetAttribute('Publisher', $Publisher)
    $xml.Package.Identity.SetAttribute('Version', $PackageVersion.ToString())
    $xml.Package.Properties.DisplayName = $displayName
    $xml.Package.Properties.PublisherDisplayName = $PublisherDisplayName
    $xml.Package.Applications.Application.VisualElements.SetAttribute('DisplayName', $displayName)
    $xml.Save($manifest)
    & "$PSScriptRoot\New-StoreAssets.ps1" -AssetDirectory "$stage\Assets" -ListingIcon "$work\StoreIcon-300x300.png"

    # Keep every icon scale in one PRI and package. Index only the shell assets.
    $config = Join-Path $work 'priconfig.xml'
    Invoke-PackagingTool makepri @('createconfig','/cf',$config,'/dq','en-US','/pv','10.0.0')
    [xml]$pri = Get-Content -LiteralPath $config -Raw
    [void]$pri.resources.RemoveChild($pri.resources.packaging)
    $pri.Save($config)
    Invoke-PackagingTool makepri @('new','/pr',$stage,'/cf',$config,'/mn',$manifest,'/of',"$stage\resources.pri")
    Invoke-PackagingTool makepri @('dump','/if',"$stage\resources.pri",'/of',"$work\index.xml")
    [xml]$map = Get-Content -LiteralPath "$work\index.xml" -Raw
    foreach ($logo in 'StoreLogo.png','Square44x44Logo.png','Square150x150Logo.png') {
        $candidates = $map.SelectNodes("//NamedResource[@name='$logo']/Candidate/Value")
        if (!$candidates.Count) { throw "Missing icon in resources.pri: $logo" }
        foreach ($candidate in $candidates) {
            if (!(Test-Path -LiteralPath (Join-Path $stage $candidate.InnerText) -PathType Leaf)) {
                throw "Missing icon file $($candidate.InnerText)"
            }
        }
    }
    foreach ($file in $payload) {
        [void][IO.Directory]::CreateDirectory((Split-Path -Parent "$stage\$file"))
        Copy-Item -LiteralPath "$source\$file" -Destination "$stage\$file"
    }
    Invoke-PackagingTool makeappx @('pack','/d',$stage,'/p',"$work\$fileName")
    Invoke-PackagingTool makeappx @('unpack','/p',"$work\$fileName",'/d',$check)
    [xml]$packed = Get-Content -LiteralPath "$check\AppxManifest.xml" -Raw
    $tasks = @($packed.SelectNodes("//*[local-name()='Extension' and @Category='windows.startupTask' and @Executable='AFRF.LivingDesk.exe']/*[local-name()='StartupTask']"))
    if ($tasks.Count -ne 1 -or $tasks[0].TaskId -cne 'LivingDeskStartup' -or $tasks[0].Enabled -cne 'false') {
        throw 'Missing or non-opt-in Living Desk startup task'
    }
    $files = @(Get-ChildItem -LiteralPath $stage -File -Recurse)
    foreach ($file in $files) {
        $relative = $file.FullName.Substring($stage.Length+1)
        if ((Get-FileHash -LiteralPath $file.FullName).Hash -ne (Get-FileHash -LiteralPath "$check\$relative").Hash) {
            throw "MSIX content mismatch in $relative"
        }
    }
    Copy-Item -LiteralPath "$work\StoreIcon-300x300.png" -Destination $destination -Force
    Move-Item -LiteralPath "$work\$fileName" -Destination $package -Force:$LocalTest
    [pscustomobject]@{
        Package = $package
        ProductVersion = $version
        Version = $PackageVersion.ToString()
        LocalTest = [bool]$LocalTest
        SDK = $sdk.Name
        VerifiedFiles = $files.Count
        SHA256 = (Get-FileHash -LiteralPath $package).Hash
    }
} finally {
    $resolved = (Resolve-Path -LiteralPath $work).ProviderPath
    if ($resolved -eq (Join-Path $destination $workName) -and $workName -match '^\.build-[0-9a-f]{32}$') {
        Remove-Item -LiteralPath $resolved -Recurse -Force
    }
}
