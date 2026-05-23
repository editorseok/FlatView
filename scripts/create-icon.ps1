$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $PSScriptRoot
$buildDir = Join-Path $root "build"
$iconPath = Join-Path $buildDir "icon.ico"

New-Item -ItemType Directory -Force -Path $buildDir | Out-Null

Add-Type -AssemblyName System.Drawing
Add-Type @"
using System;
using System.Runtime.InteropServices;

public static class NativeIconMethods
{
    [DllImport("user32.dll", SetLastError = true)]
    public static extern bool DestroyIcon(IntPtr hIcon);
}
"@

$size = 256
$bitmap = New-Object System.Drawing.Bitmap $size, $size
$graphics = [System.Drawing.Graphics]::FromImage($bitmap)
$graphics.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::AntiAlias
$graphics.TextRenderingHint = [System.Drawing.Text.TextRenderingHint]::AntiAliasGridFit

$background = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 0, 124, 137))
$shadow = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(42, 0, 0, 0))
$white = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 255, 255, 255))
$gold = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 183, 121, 31))
$coral = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(255, 194, 65, 93))
$font = New-Object System.Drawing.Font "Segoe UI", 112, ([System.Drawing.FontStyle]::Bold), ([System.Drawing.GraphicsUnit]::Pixel)

try {
    $graphics.Clear([System.Drawing.Color]::Transparent)
    $graphics.FillRectangle($shadow, 24, 30, 208, 208)
    $graphics.FillRectangle($background, 18, 18, 208, 208)
    $graphics.FillRectangle($white, 48, 54, 118, 26)
    $graphics.FillRectangle($white, 48, 104, 94, 24)
    $graphics.FillRectangle($gold, 48, 154, 46, 46)
    $graphics.FillRectangle($coral, 106, 154, 46, 46)
    $graphics.DrawString("F", $font, $white, 132, 86)

    $handle = $bitmap.GetHicon()
    $icon = [System.Drawing.Icon]::FromHandle($handle)
    $stream = [System.IO.File]::Create($iconPath)

    try {
        $icon.Save($stream)
    }
    finally {
        $stream.Dispose()
        $icon.Dispose()
        [NativeIconMethods]::DestroyIcon($handle) | Out-Null
    }
}
finally {
    $font.Dispose()
    $background.Dispose()
    $shadow.Dispose()
    $white.Dispose()
    $gold.Dispose()
    $coral.Dispose()
    $graphics.Dispose()
    $bitmap.Dispose()
}

Write-Host "Created $iconPath"
