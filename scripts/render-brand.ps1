# Draw the original Luma mark at each target resolution. Run from project root on Windows.
using namespace System.Drawing
using namespace System.Drawing.Drawing2D
Add-Type -AssemblyName System.Drawing
$ErrorActionPreference='Stop'
function New-LumaInk([string]$hex) { [SolidBrush]::new([ColorTranslator]::FromHtml($hex)) }
$paper=New-LumaInk '#FFF9EB'
$gold=New-LumaInk '#FFD179'
$blue=New-LumaInk '#38459B'
function New-LumaCanvas($width,$height,$transparent) {
  $format=if($transparent -or $width -eq 512){[Imaging.PixelFormat]::Format32bppArgb}else{[Imaging.PixelFormat]::Format24bppRgb}
  $script:bitmap=[Bitmap]::new($width,$height,$format)
  $script:g=[Graphics]::FromImage($bitmap)
  $g.SmoothingMode='AntiAlias'
  $g.TextRenderingHint='AntiAliasGridFit'
  if(!$transparent){
    $bg=[LinearGradientBrush]::new([Rectangle]::new(-2,-2,($width+4),($height+4)),[ColorTranslator]::FromHtml('#5364C5'),[ColorTranslator]::FromHtml('#222C73'),55.0)
    $g.FillRectangle($bg,0,0,$width,$height)
    $bg.Dispose()
  }
}
function Save-LumaCanvas($path){
  $bitmap.Save([IO.Path]::GetFullPath($path),[Imaging.ImageFormat]::Png)
  $g.Dispose()
  $bitmap.Dispose()
}
function Add-LumaMark([float]$x,[float]$y,[float]$size,[bool]$mono){
  $state=$g.Save()
  $g.TranslateTransform($x,$y)
  $g.ScaleTransform(($size/600),($size/600))
  $page=[GraphicsPath]::new()
  $page.AddArc(20,72,184,184,180,90)
  $page.AddArc(396,72,184,184,270,90)
  $page.AddArc(396,396,184,184,0,90)
  $page.AddArc(20,396,184,184,90,90)
  $page.CloseFigure()
  $moon=[GraphicsPath]::new()
  $moon.AddBezier(319,209,122,212,105,513,315,513)
  $moon.AddBezier(315,513,390,513,448,467,464,397)
  $moon.AddBezier(464,397,346,451,228,320,319,209)
  $moon.CloseFigure()
  $star=[GraphicsPath]::new()
  $star.AddBezier(405,195,413,244,424,255,470,262)
  $star.AddBezier(470,262,424,270,413,281,405,329)
  $star.AddBezier(405,329,397,281,386,270,340,262)
  $star.AddBezier(340,262,386,255,397,244,405,195)
  $star.CloseFigure()
  if($mono){
    $page.AddPath($moon,$false)
    $page.AddPath($star,$false)
  }
  $g.FillPath($paper,$page)
  if(!$mono){
    $g.FillPath($blue,$moon)
    $g.FillPath((New-LumaInk '#F3A837'),$star)
  }
  foreach($left in 146,390){
    $p=[Pen]::new($paper,82)
    $p.StartCap=$p.EndCap='Round'
    $g.DrawLine($p,$left+32,62,$left+32,123)
    if(!$mono){
      $p.Width=62
      $p.Color=$gold.Color
      $g.DrawLine($p,$left+32,48,$left+32,121)
    }
    $p.Dispose()
  }
  $g.Restore($state)
}
foreach($n in 64,192,512,1024){
  New-LumaCanvas $n $n $false
  $s=$n*0.69
  Add-LumaMark ($n/2-$s/2) ($n/2-$s/2) $s $false
  Save-LumaCanvas "assets/brand/luma-$n.png"
}
foreach($name in 'foreground','monochrome','splash'){
  New-LumaCanvas 1024 1024 $true
  $s=if($name -eq 'splash'){960}else{542}
  Add-LumaMark (512-$s/2) (512-$s/2) $s ($name -eq 'monochrome')
  Save-LumaCanvas "assets/brand/$name.png"
}
Copy-Item assets/brand/luma-512.png docs/store/play-icon.png
Copy-Item assets/brand/luma-192.png public/icon-192.png
Copy-Item assets/brand/luma-512.png public/icon-512.png
foreach($lang in 'vi','en'){
  New-LumaCanvas 1024 500 $false
  foreach($r in 172,213,252,310,390,495,623){
    $orbit=[Pen]::new([Color]::FromArgb(45,212,224,255),1.4)
    $g.DrawEllipse($orbit,(755-$r),(247-$r),(2*$r),(2*$r))
    $orbit.Dispose()
  }
  foreach($pt in @(@(622,76,9),@(879,414,6),@(540,332,5),@(972,137,6),@(718,453,4),@(916,63,4))){
    $g.FillEllipse($gold,$pt[0],$pt[1],$pt[2],$pt[2])
  }
  Add-LumaMark 615 107 280 $false
  $font=[Font]::new('Segoe UI',60,[FontStyle]::Bold,[GraphicsUnit]::Pixel)
  $sub=[Font]::new('Segoe UI',29,[FontStyle]::Regular,[GraphicsUnit]::Pixel)
  $g.DrawString('Luma Calendar',$font,$paper,64,163)
  $text=if($lang -eq 'vi'){'Lịch âm dương và công việc'}else{'Lunar calendar and tasks'}
  $g.DrawString($text,$sub,$paper,72,255)
  Save-LumaCanvas "docs/store/feature-$lang.png"
}

