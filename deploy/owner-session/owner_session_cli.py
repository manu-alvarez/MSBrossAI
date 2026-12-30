"""Offline local association/grants only. Never invoke from public HTTP ingress."""
import argparse,os
from pathlib import Path
from central_owner import SessionStore,POLICY

parser=argparse.ArgumentParser();parser.add_argument('--store',required=True);sub=parser.add_subparsers(dest='command',required=True)
issue=sub.add_parser('issue');issue.add_argument('--label',required=True);issue.add_argument('--output',required=True)
grant=sub.add_parser('grant');grant.add_argument('--app',choices=POLICY,required=True);grant.add_argument('--permissions',nargs='*',required=True)
revoke=sub.add_parser('revoke');revoke.add_argument('--label',required=True)
args=parser.parse_args();store=SessionStore(args.store)
if args.command=='grant':store.grant(args.app,set(args.permissions));print('Owner grant updated')
if args.command=='revoke':store.revoke_device(args.label);print('Device association revoked')
if args.command=='issue':
 out=Path(args.output)
 if not out.is_absolute() or out.parent.resolve()!=Path(args.store).parent.resolve():raise SystemExit('Output must remain inside private session directory')
 fd=os.open(out,os.O_WRONLY|os.O_CREAT|os.O_EXCL|os.O_NOFOLLOW,0o600)
 try:
  token=store.issue(args.label);os.write(fd,('https://msbross.me/app/jartosdto/#pair='+token+'\n').encode());os.fsync(fd)
 finally:os.close(fd)
 print('One-use association link saved to private file; never printed')
