"""Run central owner adapter as dedicated loopback listener; staging, no public bind."""
import argparse,json,os,stat
from pathlib import Path
import uvicorn
from central_owner import SessionStore,create_gateway

def private_json(path):
 p=Path(path);s=p.lstat()
 if not p.is_absolute() or not stat.S_ISREG(s.st_mode) or s.st_uid!=os.getuid() or stat.S_IMODE(s.st_mode)&0o077:raise RuntimeError('Private config required')
 return json.loads(p.read_text())

def main():
 p=argparse.ArgumentParser();p.add_argument('--config',required=True);a=p.parse_args();cfg=private_json(a.config);owner=private_json(cfg['jartos_owner_config'])['environment']
 local=cfg['jartos_local_base'];allowed=json.loads(owner['JARTOS_LOCAL_BASES'])
 if local not in allowed:raise RuntimeError('Local model endpoint not permitted')
 if owner['JARTOS_OWNER_ORIGIN']!='https://msbross.me':raise RuntimeError('Backend origin cutover not approved/configured')
 store=SessionStore(cfg['session_store']);port=int(cfg['loopback_port'])
 if not 1024<=port<=65535:raise RuntimeError('Invalid port')
 app=create_gateway(store,owner['JARTOS_OWNER_BACKEND'],owner['JARTOS_OWNER_PROXY_TOKEN'],owner['JARTOS_OWNER_LOGIN'],local)
 uvicorn.run(app,host='127.0.0.1',port=port,proxy_headers=False,access_log=False,workers=1)
if __name__=='__main__':main()
