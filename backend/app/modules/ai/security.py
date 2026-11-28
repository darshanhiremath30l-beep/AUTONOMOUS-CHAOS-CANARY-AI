import os
import re
from typing import Tuple

# Sensitive directory names (exact or path components)
FORBIDDEN_DIR_TOKENS = {
    "node_modules",
    ".venv",
    "venv",
    "env",
    "__pycache__",
    ".git",
    ".pytest_cache",
    "dist",
    "build",
    ".next",
    ".nuxt",
    ".aws",
    ".gcp",
    ".azure",
    "gcloud",
}

# Sensitive file extensions
FORBIDDEN_EXTENSIONS = {
    # Keys & Certificates
    ".pem",
    ".key",
    ".crt",
    ".cer",
    ".p12",
    ".pfx",
    ".pub",
    # Database dumps & binaries
    ".sql",
    ".dump",
    ".sqlite",
    ".sqlite3",
    ".db",
    # Executables & archives
    ".exe",
    ".dll",
    ".so",
    ".dylib",
    ".bin",
    ".iso",
    ".zip",
    ".tar",
    ".gz",
    ".7z",
    ".rar",
    # Media & binary documents
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".ico",
    ".mp4",
    ".mov",
    ".pdf",
    ".wasm",
}

# Exact forbidden file patterns or names
FORBIDDEN_FILE_PATTERNS = [
    re.compile(r"^\.env(\..+)?$", re.IGNORECASE),
    re.compile(r"^id_(rsa|ed25519|ecdsa|dsa)(\.pub)?$", re.IGNORECASE),
    re.compile(r"^(known_hosts|authorized_keys)$", re.IGNORECASE),
    re.compile(r"^credentials(\.json|\.csv)?$", re.IGNORECASE),
    re.compile(r"^secrets?(\.ya?ml|\.json)?$", re.IGNORECASE),
    re.compile(r"^service[-_]?account.*\.json$", re.IGNORECASE),
    re.compile(r"^(passwd|shadow|master\.key)$", re.IGNORECASE),
    re.compile(r"^htpasswd$", re.IGNORECASE),
    re.compile(r"^token(\.txt|\.json)?$", re.IGNORECASE),
]


def is_sensitive_path(file_path: str) -> Tuple[bool, str]:
    """
    Evaluates whether a given file path is sensitive, secret, or unsuitable for AI context.
    Returns (is_sensitive, reason).
    """
    if not file_path:
        return True, "Empty file path."

    # Normalize path separators
    normalized = file_path.replace("\\", "/").strip().lower()
    parts = [p for p in normalized.split("/") if p]
    filename = parts[-1] if parts else ""

    # 1. Check directory components
    for part in parts[:-1]:
        if part in FORBIDDEN_DIR_TOKENS:
            return True, f"File resides inside excluded directory: {part}"

    # 2. Check forbidden file patterns
    for pattern in FORBIDDEN_FILE_PATTERNS:
        if pattern.match(filename):
            return True, f"File matches sensitive pattern: {filename}"

    # 3. Check forbidden extensions
    _, ext = os.path.splitext(filename)
    if ext in FORBIDDEN_EXTENSIONS:
        return True, f"File has excluded binary or sensitive extension: {ext}"

    # 4. Check for keyword tokens inside filename
    if any(secret_word in filename for secret_word in ["password", "private_key", "secret_key"]):
        return True, f"File name contains sensitive credentials keyword: {filename}"

    return False, ""
