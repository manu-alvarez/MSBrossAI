"""Single-process bounded rate guard; no DB, no forwarded client headers."""
from collections import defaultdict, deque
from threading import Lock
from time import monotonic

class LoginGuard:
    def __init__(self, account_limit=5, peer_limit=30, seconds=600, max_accounts=2048):
        self.account_limit=account_limit; self.peer_limit=peer_limit
        self.seconds=seconds; self.max_accounts=max_accounts
        self.accounts=defaultdict(deque); self.peers=defaultdict(deque); self.lock=Lock()

    def reserve(self, account, peer, now=None):
        now=monotonic() if now is None else now
        account=(account or "").strip().casefold()[:100]; peer=str(peer or "local")[:128]
        with self.lock:
            for table in (self.accounts,self.peers):
                for key in list(table):
                    q=table[key]
                    while q and q[0]<=now-self.seconds:q.popleft()
                    if not q: del table[key]
            if ((account not in self.accounts and len(self.accounts)>=self.max_accounts)
                    or (peer not in self.peers and len(self.peers)>=self.max_accounts)):
                return False
            a=self.accounts[account];p=self.peers[peer]
            if len(a)>=self.account_limit or len(p)>=self.peer_limit:return False
            a.append(now);p.append(now);return True
    def success(self,account):
        with self.lock:self.accounts.pop((account or "").strip().casefold()[:100],None)
