"""Private single-owner API boundary; never enable on the public portfolio proxy."""
import hmac
import ipaddress
import json
import os
from urllib.parse import urlsplit
from fastapi import HTTPException, Request


def owner_origin():
    value = os.getenv('JARTOS_OWNER_ORIGIN', '')
    try:
        parsed = urlsplit(value)
    except ValueError:
        return ''
    if parsed.scheme != 'https' or not parsed.hostname or parsed.username or parsed.password or parsed.path or parsed.query or parsed.fragment:
        return ''
    return value


def require_owner(request: Request):
    secret = os.getenv('JARTOS_OWNER_PROXY_TOKEN', '')
    login = os.getenv('JARTOS_OWNER_LOGIN', '')
    origin = owner_origin()
    if len(secret.encode()) < 32 or not login or not origin:
        raise HTTPException(503, 'Acceso propietario no configurado')
    try:
        peer = ipaddress.ip_address(request.client.host) if request.client else None
    except ValueError:
        peer = None
    if not peer or not peer.is_loopback:
        raise HTTPException(403, 'Solo proxy privado')
    supplied = request.headers.getlist('x-jartos-owner-token')
    identities = request.headers.getlist('x-jartos-owner-login')
    if len(supplied) != 1 or len(identities) != 1 or not hmac.compare_digest(supplied[0].encode(), secret.encode()) or not hmac.compare_digest(identities[0].encode(), login.encode()):
        raise HTTPException(403, 'Identidad propietaria requerida')
    origins = request.headers.getlist('origin')
    if len(origins) > 1 or (origins and origins[0] != origin) or (request.method not in ('GET','HEAD') and origins != [origin]):
        raise HTTPException(403, 'Origen no autorizado')
    return True


def allowed_local_base(value):
    """Owner can only use preconfigured exact base URLs, never arbitrary browser destinations."""
    if not isinstance(value, str):
        return None
    value = value.rstrip('/')
    try:
        configured = json.loads(os.getenv('JARTOS_LOCAL_BASES', '[]'))
        parsed = urlsplit(value)
        if not isinstance(configured,list) or parsed.scheme not in ('http','https') or not parsed.hostname or parsed.username or parsed.password or parsed.query or parsed.fragment:
            return None
        if value not in configured:
            return None
        return value
    except (ValueError,TypeError):
        return None


def local_rag_enabled():
    from app.db.semantic_owner import ready
    return ready()
