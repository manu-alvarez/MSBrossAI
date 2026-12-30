"""Local launch helper: config outside repo, mode 0600. No secrets in arguments."""
import ipaddress,json,os,stat,sys,socket
from pathlib import Path
from contextlib import ExitStack
import uvicorn

base=Path(sys.argv[1]).resolve(); role=sys.argv[2]; cfg=base/'private.json'
if cfg.stat().st_uid!=os.getuid() or stat.S_IMODE(cfg.stat().st_mode)&0o077:raise RuntimeError('Private config permissions')
config=json.loads(cfg.read_text());os.environ.update(config['environment']);os.umask(0o077)
release=base/'release'
if role=='backend':
    os.chdir(release/'server');sys.path.insert(0,str(release/'server'))
    uvicorn.run('app.main:app',host='127.0.0.1',port=config['backend_port'],proxy_headers=False,access_log=False,workers=1)
elif role=='proxy':
    os.chdir(release/'deployment');sys.path.insert(0,str(release/'deployment'))
    ranges=(ipaddress.ip_network('100.64.0.0/10'),ipaddress.ip_network('fd7a:115c:a1e0::/48'))
    with ExitStack() as stack:
        listeners=[]
        for raw in config['tailnet_bind_ips']:
            ip=ipaddress.ip_address(raw)
            if not any(ip in net for net in ranges):raise RuntimeError('Refuse non-tailnet bind')
            listener=stack.enter_context(socket.socket(socket.AF_INET if ip.version==4 else socket.AF_INET6,socket.SOCK_STREAM))
            listener.setsockopt(socket.SOL_SOCKET,socket.SO_REUSEADDR,1)
            if ip.version==6:listener.setsockopt(socket.IPPROTO_IPV6,socket.IPV6_V6ONLY,1)
            listener.bind((str(ip),config['tailnet_https_port']));listener.listen(128);listeners.append(listener)
        if not listeners:raise RuntimeError('No tailnet IPs configured')
        uvicorn.Server(uvicorn.Config('owner_proxy:app',proxy_headers=False,access_log=False,workers=1,
            ssl_certfile=str(base/'tls/owner.crt'),ssl_keyfile=str(base/'tls/owner.key'))).run(sockets=listeners)
else:raise RuntimeError('Unknown role')
