"""Password hashing with legacy SHA-256 verification for existing accounts."""
import hashlib
import hmac
import re
import secrets

ITERATIONS = 600_000

def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt, ITERATIONS)
    return f"pbkdf2_sha256${ITERATIONS}${salt.hex()}${digest.hex()}"

def verify_password(password: str, stored: str) -> tuple[bool, bool]:
    """Return (valid, needs_upgrade); never reveal whether the account exists."""
    if not isinstance(stored, str) or not isinstance(password, str) or len(password) > 1024:
        return False, False
    if re.fullmatch(r"[a-f0-9]{64}", stored):
        valid = hmac.compare_digest(hashlib.sha256(password.encode()).hexdigest(), stored)
        return valid, valid
    try:
        scheme, rounds, salt, digest = stored.split("$")
        if scheme != "pbkdf2_sha256" or int(rounds) != ITERATIONS or not re.fullmatch(r"[a-f0-9]{32}",salt) or not re.fullmatch(r"[a-f0-9]{64}",digest):
            return False, False
        value = hashlib.pbkdf2_hmac("sha256",password.encode(),bytes.fromhex(salt),ITERATIONS).hex()
        return hmac.compare_digest(value,digest), False
    except (ValueError,TypeError):
        return False, False
