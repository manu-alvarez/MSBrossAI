<?php
declare(strict_types=1);
header('Cache-Control: no-store, private');
// Public experiences are intentionally no longer gated at the catalog.
$publicApps=[
    'beca-laud-crm'=>'https://manuelalvarez.dev/MSB/apps/beca-laud-crm/',
    'oraculo-del-no-tiempo'=>'https://manuelalvarez.dev/oraculo/'
];
$requestedApp=$_GET['app']??'';
if (is_string($requestedApp) && isset($publicApps[$requestedApp])) {
    header('Location: '.$publicApps[$requestedApp],true,303);
    exit;
}

header('Referrer-Policy: no-referrer');
header('X-Content-Type-Options: nosniff');
header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
header('X-Robots-Tag: noindex, nofollow');
ini_set('session.use_strict_mode', '1');
session_name('MSB_ACCESS');
session_set_cookie_params(['lifetime'=>0,'path'=>'/acceso/','secure'=>true,'httponly'=>true,'samesite'=>'Lax']);
session_start();
$configPath = dirname(__DIR__,2).'/msb-access-config.php';
if (!is_file($configPath)) { http_response_code(503); exit('Acceso temporalmente no disponible.'); }
$config = require $configPath;
// These static programs are served only through the session-protected file controller.
$config['apps']['invitaciones-digitales']=['name'=>'Invitaciones digitales','url'=>'/acceso/privado/index.php?app=invitaciones-digitales'];
$config['apps']['edelweiss']=['name'=>'Edelweiss · estimulación visual','url'=>'/acceso/privado/index.php?app=edelweiss'];

$slug = (string)($_GET['app'] ?? '');
if (!preg_match('/\A[a-z0-9-]{1,60}\z/D',$slug) || !isset($config['apps'][$slug])) { http_response_code(404); exit('No se encuentra este acceso.'); }
$app=$config['apps'][$slug];
$now=time();
$error='';
if (isset($_SESSION['valid_until']) && (int)$_SESSION['valid_until'] < $now) { unset($_SESSION['valid_until']); }
if (!isset($_SESSION['csrf'])) $_SESSION['csrf']=bin2hex(random_bytes(32));
if ($_SERVER['REQUEST_METHOD']==='POST') {
    if (!hash_equals($_SESSION['csrf'], (string)($_POST['csrf']??''))) { http_response_code(400); exit('Solicitud no válida.'); }
    $entry = hash_hmac('sha256', (string)($_SERVER['REMOTE_ADDR']??'unknown'), $config['rate_salt']);
    $ratePath=dirname($configPath).'/tmp/msb-access-rate.json';
    $f=fopen($ratePath,'c+');
    if (!$f || !flock($f,LOCK_EX)) { http_response_code(503); exit('Acceso temporalmente no disponible.'); }
    $raw=stream_get_contents($f); $rates=json_decode($raw?:'{}',true); if(!is_array($rates)) $rates=[];
    foreach($rates as $key=>$v) if(!is_array($v)||($v['time']??0)<$now-300) unset($rates[$key]);
    $record=$rates[$entry]??['time'=>$now,'count'=>0];
    if ($record['count']>=5) { $error='Demasiados intentos. Espera cinco minutos y vuelve a probar.'; http_response_code(429); }
    else {
        $password=(string)($_POST['password']??'');
        $computed=hash_pbkdf2('sha256',$password,$config['salt'],600000,64,false);
        if (hash_equals($config['hash'],$computed)) {
            unset($rates[$entry]); session_regenerate_id(true); $_SESSION['valid_until']=$now+28800;
        } else { $record['count']++; $rates[$entry]=$record; $error='La clave no es correcta.'; http_response_code(401); }
    }
    if(count($rates)>256) $rates=array_slice($rates,-256,null,true);
    rewind($f); ftruncate($f,0); fwrite($f,json_encode($rates,JSON_THROW_ON_ERROR)); fflush($f); flock($f,LOCK_UN); fclose($f);
}
if (isset($_SESSION['valid_until'])) {
    header('Location: '.$app['url'],true,303); exit;
}
$name=htmlspecialchars($app['name'],ENT_QUOTES,'UTF-8');
$csrf=htmlspecialchars($_SESSION['csrf'],ENT_QUOTES,'UTF-8');
$msg=htmlspecialchars($error,ENT_QUOTES,'UTF-8');
?>
<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>MSBross · Acceso personal</title><style>:root{color-scheme:dark;--accent:#66e8f4;--text:#e9f2ff;--muted:#a2b3c9}*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;background:radial-gradient(ellipse at 20% 20%,#11264a,transparent 55%),#030711;color:var(--text);font:16px system-ui}main{margin:16px;width:min(440px,calc(100% - 32px));padding:32px;border:1px solid #2c536b;border-radius:26px;background:#0a1221;box-shadow:0 12px 70px #0009,0 0 42px #28cfe218}a{color:var(--accent);text-decoration:none}h1{font-size:clamp(22px,6vw,32px);line-height:1.15}p{color:var(--muted);line-height:1.5}label{display:block;font-weight:600;margin:24px 0 8px}input,button{width:100%;font:inherit;padding:15px 16px;border-radius:14px}input{background:#050a14;color:white;border:1px solid #3b536d}button{margin-top:14px;border:0;background:var(--accent);color:#061422;font-weight:800;cursor:pointer}.error{color:#ffb4b4}.eyebrow{letter-spacing:.15em;font-size:.73rem;font-weight:800;color:var(--accent)}small{display:block;color:var(--muted);margin-top:20px;line-height:1.5}</style></head><body><main><a href="/">← MSBross</a><p class="eyebrow">ACCESO PERSONAL</p><h1><?=$name?></h1><p>Introduce tu clave personal para abrir la aplicación.</p><?php if($error!==''):?><p class="error" role="alert"><?=$msg?></p><?php endif;?><form method="post"><input type="hidden" name="csrf" value="<?=$csrf?>"><label for="password">Clave de acceso</label><input id="password" name="password" type="password" autocomplete="current-password" required><button type="submit">EJECUTAR APLICACIÓN</button></form><small>Las aplicaciones privadas locales protegen sus archivos con esta sesión. Las aplicaciones remotas pueden requerir su propia autenticación o conexión VPN.</small></main></body></html>
