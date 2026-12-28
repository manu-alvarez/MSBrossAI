<?php
declare(strict_types=1);
// Only two static apps are intended here. Data lives outside the HTTP document root.
// The login remains /acceso/index.php and its private password configuration.
header('Cache-Control: no-store, private, max-age=0');
header('Pragma: no-cache');
header('Vary: Cookie');
header('X-Robots-Tag: noindex, nofollow, noarchive');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');
header('X-Frame-Options: DENY');
header('Cross-Origin-Resource-Policy: same-origin');
function stop(int $status): never { http_response_code($status); exit; }
if (!in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET','HEAD'],true)) stop(405);
$slug=$_GET['app']??'';
$file=$_GET['f']??'';
if (!is_string($slug)||!in_array($slug,['invitaciones-digitales','edelweiss'],true)||!is_string($file)) stop(404);
if ($file==='' || str_ends_with($file,'/')) $file.='index.html';
if (str_contains($file, chr(92)) || preg_match('/[\x00-\x1F\x7F]/',$file)) stop(404);
foreach (explode('/',$file) as $segment) if ($segment==='' || str_starts_with($segment,'.')) stop(404);
$extension=strtolower(pathinfo($file, PATHINFO_EXTENSION));
$types=['html'=>'text/html; charset=UTF-8','css'=>'text/css; charset=UTF-8','js'=>'text/javascript; charset=UTF-8','mjs'=>'text/javascript; charset=UTF-8','json'=>'application/json','svg'=>'image/svg+xml','png'=>'image/png','jpg'=>'image/jpeg','jpeg'=>'image/jpeg','webp'=>'image/webp','avif'=>'image/avif','gif'=>'image/gif','ico'=>'image/x-icon','mp4'=>'video/mp4','webm'=>'video/webm','mp3'=>'audio/mpeg','ogg'=>'audio/ogg','wav'=>'audio/wav','woff'=>'font/woff','woff2'=>'font/woff2','ttf'=>'font/ttf','pdf'=>'application/pdf'];
if (!isset($types[$extension])) stop(404);
ini_set('session.use_strict_mode','1');
session_name('MSB_ACCESS');
session_set_cookie_params(['lifetime'=>0,'path'=>'/acceso/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
session_start();
$authorized=isset($_SESSION['valid_until']) && (int)$_SESSION['valid_until']>=time();
session_write_close();
if (!$authorized) {
 if ($extension==='html') { header('Location: /acceso/index.php?app='.$slug,true,303); exit; }
 stop(401);
}
$private=dirname(__DIR__,3).'/msb-private-apps/'.$slug;
$root=realpath($private); $resolved=realpath($private.'/'.$file);
if (!$root || !$resolved || !str_starts_with($resolved,$root.DIRECTORY_SEPARATOR) || !is_file($resolved) || !is_readable($resolved)) stop(404);
$size=filesize($resolved); if ($size===false) stop(500);
header('Content-Type: '.$types[$extension]); header('Accept-Ranges: bytes');
$start=0; $end=$size-1; $range=$_SERVER['HTTP_RANGE']??'';
if ($range!=='') {
 if ($size===0 || !preg_match('/\Abytes=(\d*)-(\d*)\z/D',$range,$match) || ($match[1]==='' && $match[2]==='')) {header('Content-Range: bytes */'.$size);stop(416);}
 if ($match[1]==='') {$start=max(0,$size-(int)$match[2]);} else {$start=(int)$match[1]; if($match[2]!=='')$end=min($end,(int)$match[2]);}
 if($start>$end || $start>=$size){header('Content-Range: bytes */'.$size);stop(416);}
 http_response_code(206);header("Content-Range: bytes $start-$end/$size");
}
$length=max(0,$end-$start+1);header('Content-Length: '.$length);
if(($_SERVER['REQUEST_METHOD']??'')==='HEAD')exit;
$fh=fopen($resolved,'rb');if(!$fh)stop(500);fseek($fh,$start);
while($length>0&&!feof($fh)){ $b=fread($fh,min(65536,$length)); if($b===false||$b==='')break; echo $b;$length-=strlen($b); if(connection_aborted())break; }
fclose($fh);
