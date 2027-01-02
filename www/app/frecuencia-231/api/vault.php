<?php
declare(strict_types=1);
ini_set('display_errors','0');
// Dedicated encrypted vault; no data or secret logging. No server-side plaintext.
header('Content-Type: application/json; charset=utf-8');header('Cache-Control: no-store');header('Referrer-Policy: no-referrer');header('X-Content-Type-Options: nosniff');
function reply(int $status,array $body): never { http_response_code($status); echo json_encode($body,JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);exit; }
function fail(int $status,string $code): never {reply($status,['error'=>$code]);}
$public=realpath(dirname(__DIR__,3));$private=$public===false?false:realpath(dirname($public).'/msb-private-apps/frecuencia-231-vault');
$ready=$public!==false&&basename($public)==='www-msbross'&&$private!==false&&$private===dirname($public).'/msb-private-apps/frecuencia-231-vault'&&is_dir($private)&&is_writable($private)&&(fileperms($private)&0077)===0;
if ($_SERVER['REQUEST_METHOD']==='GET') {if(($_SERVER['QUERY_STRING']??'')!=='')fail(400,'invalid');reply(200,['available'=>$ready,'version'=>1]);}
if ($_SERVER['REQUEST_METHOD']!=='POST'||($_SERVER['HTTP_ORIGIN']??'')!=='https://msbross.me'||($_SERVER['HTTP_SEC_FETCH_SITE']??'same-origin')!=='same-origin'||($_SERVER['QUERY_STRING']??'')!=='')fail(403,'origin_denied');
if (!$ready)fail(503,'storage_unavailable');
if (!str_starts_with($_SERVER['CONTENT_TYPE']??'','application/json'))fail(400,'invalid');
$raw=file_get_contents('php://input',false,null,0,2100001);if($raw===false||strlen($raw)>2100000)fail(413,'limit');
try{$d=json_decode($raw,true,12,JSON_THROW_ON_ERROR);}catch(Throwable){fail(400,'invalid');}
if(!is_array($d)||!isset($d['op'],$d['id'],$d['token'])||!is_string($d['id'])||!is_string($d['token'])||!preg_match('/^[a-f0-9]{64}$/D',$d['id'])||!preg_match('/^[a-f0-9]{64}$/D',$d['token'])||!in_array($d['op'],['create','read','write'],true))fail(400,'invalid');
$keys=array_keys($d);sort($keys);$expect=$d['op']==='read'?['id','op','token']:['id','op','rev','snapshot','token'];if($keys!==$expect)fail(400,'invalid');
if($d['op']!=='read') {if(!is_int($d['rev'])||$d['rev']<0||$d['rev']>2147483646||!is_array($d['snapshot']))fail(400,'invalid');$s=$d['snapshot'];$k=array_keys($s);sort($k);if($k!==['ciphertext','format','iv','salt','version']||($s['format']??null)!=='frecuencia231-encrypted'||($s['version']??null)!==1)fail(400,'invalid');foreach(['salt'=>16,'iv'=>12,'ciphertext'=>null] as $n=>$len){if(!is_string($s[$n])||strlen($s[$n])>2000000||($v=base64_decode($s[$n],true))===false||($len!==null&&strlen($v)!==$len)||($n==='ciphertext'&&strlen($v)<16))fail(400,'invalid');}}
umask(0077);$lockpath=$private.'/.lock';if(is_link($lockpath))fail(503,'storage_unavailable');$lock=fopen($lockpath,'c+b');if(!$lock||!flock($lock,LOCK_EX))fail(503,'storage_unavailable');
// Aggregate private hourly counter; no IP or account logs. No quota reset shortcuts.
$rate=$private.'/.rate';if(is_link($rate))fail(503,'storage_unavailable');$now=intdiv(time(),3600);$r=is_file($rate)?json_decode((string)file_get_contents($rate),true):null;$n=is_array($r)&&($r['hour']??null)===$now?(int)($r['count']??0):0;if($n>=600)fail(429,'busy');if(file_put_contents($rate,json_encode(['hour'=>$now,'count'=>$n+1]),LOCK_EX)===false)fail(503,'storage_unavailable');
$file=$private.'/'.$d['id'].'.json';if(is_link($file))fail(503,'storage_unavailable');$record=null;if(is_file($file)){if(filesize($file)>2100000)fail(503,'storage_unavailable');$record=json_decode((string)file_get_contents($file),true);if(!is_array($record))fail(503,'storage_unavailable');}
$auth=hash('sha256',$d['token']);
if($d['op']==='create'){if($record!==null||$d['rev']!==0)fail(409,'conflict');$records=glob($private.'/*.json')?:[];if(count($records)>=100)fail(429,'storage_full');$total=0;foreach($records as $f){if(is_file($f))$total+=filesize($f);}if($total+strlen($raw)>64000000)fail(429,'storage_full');$rev=1;}
else{if($record===null||!is_string($record['auth']??null)||!hash_equals($record['auth'],$auth))fail(404,'not_found');if($d['op']==='read')reply(200,['rev'=>$record['rev'],'snapshot'=>$record['snapshot']]);if($d['rev']!==$record['rev'])fail(409,'conflict');$rev=$record['rev']+1;}
$encoded=json_encode(['auth'=>$auth,'rev'=>$rev,'snapshot'=>$d['snapshot']],JSON_UNESCAPED_SLASHES|JSON_THROW_ON_ERROR);$total=0;foreach(glob($private.'/*.json')?:[] as $f){if($f!==$file&&is_file($f))$total+=filesize($f);}if($total+strlen($encoded)>64000000)fail(429,'storage_full');$tmp=tempnam($private,'.pending-');if($tmp===false)fail(503,'storage_unavailable');if(file_put_contents($tmp,$encoded)===false||!chmod($tmp,0600)||!rename($tmp,$file)){@unlink($tmp);fail(503,'storage_unavailable');}reply(200,['rev'=>$rev]);
