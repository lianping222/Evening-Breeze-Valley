# 从原画的运行图制作小尺寸首屏预览，路径和原图尺寸一起写入，以便按同一帧坐标绘制。
param([string]$Encoder='ffmpeg')
$ErrorActionPreference='Stop'
$root=Split-Path -Parent $PSScriptRoot
New-Item -ItemType Directory -Force -Path (Join-Path $root '.qa') | Out-Null
$small=[ordered]@{}
foreach($pair in @(@('actors-people',432),@('actors-animals',416),@('cottage',576),@('yard',576),@('coast',768),@('liuyi',96),@('produce',256),@('kit',240),@('homestead',240))){
    $key=$pair[0]
    $src=Join-Path $root "assets/$key.webp"
    $width=$pair[1]
    $target=Join-Path $root ".qa/first-$key.webp"
    $info=(& $Encoder -hide_banner -loglevel info -i $src -frames:v 1 -vf "scale=${width}:-2:flags=lanczos" -c:v libwebp -quality 63 -compression_level 4 -y $target 2>&1 | Out-String)
    if($LASTEXITCODE -ne 0 -or $info -notmatch 'Video: webp, [^\r\n]*? (\d+)x(\d+)'){throw $info}
    $bytes=[IO.File]::ReadAllBytes($target)
    $small[$key]=@([int]$Matches[1],[int]$Matches[2],[Convert]::ToBase64String($bytes))
    Write-Output "$key $($Matches[1]) x $($Matches[2]) → $($bytes.Length)"
    Remove-Item -LiteralPath $target
}
$json=ConvertTo-Json -InputObject $small -Compress -Depth 4
[IO.File]::WriteAllText((Join-Path $root 'first-view.js'),"// tests/first-view.ps1`nOpening.previews($json);`n",[Text.UTF8Encoding]::new($false))
