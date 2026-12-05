import os
from typing import Optional, List
from urllib.parse import urlparse
from backend.app.core.config import settings
from backend.app.core.errors import SecurityViolationException

def validate_safe_path(base_dir: str, target_path: str) -> str:
    """
    Validates that target_path resolves strictly within base_dir to prevent path traversal attacks.
    """
    resolved_base = os.path.abspath(base_dir)
    resolved_target = os.path.abspath(os.path.join(base_dir, target_path))
    
    # Common path check
    if not (resolved_target == resolved_base or resolved_target.startswith(resolved_base + os.sep)):
        raise SecurityViolationException("Access denied: path traversal attempt detected.")
        
    return resolved_target


def validate_target_url(url: str, allowed_override: Optional[list] = None) -> bool:
    """
    Ensures target URL uses allowed domains, has no embedded credentials,
    and is not hitting prohibited private metadata endpoints.
    """
    parsed = urlparse((url or "").strip())
    if parsed.scheme.lower() not in ("http", "https"):
        raise SecurityViolationException("Target URL must use HTTP or HTTPS protocol.")

    if parsed.username or parsed.password:
        raise SecurityViolationException("Target URL must not contain embedded credentials.")

    hostname = (parsed.hostname or "").lower()
    if not hostname:
        raise SecurityViolationException("Invalid target URL hostname.")

    # Check SSRF protections: cloud metadata endpoints & link-local metadata range
    blocked_hosts = {"169.254.169.254", "metadata.google.internal", "instance-data", "0.0.0.0"}
    if hostname in blocked_hosts or hostname.startswith("169.254."):
        raise SecurityViolationException("Targeting internal cloud metadata IP is prohibited.")

    # Allowed domains check
    base_allowed = settings.ALLOWED_TARGET_DOMAINS if isinstance(settings.ALLOWED_TARGET_DOMAINS, list) else [settings.ALLOWED_TARGET_DOMAINS]
    allowed = [d.lower() for d in base_allowed if d]
    if allowed_override:
        for d in allowed_override:
            if d and d.lower() not in allowed:
                allowed.append(d.lower())

    if "*" not in allowed:
        domain_match = any(
            hostname == d or hostname.endswith("." + d)
            for d in allowed
        )
        if not domain_match:
            raise SecurityViolationException(f"Domain '{hostname}' is not in the allowed target domains list: {allowed}")

    return True
