import os
import shutil
from typing import List, Optional
from fastapi import APIRouter, Query, HTTPException, status
from pydantic import BaseModel, Field

from backend.app.core.security import validate_safe_path
from backend.app.core.logging import logger

router = APIRouter(prefix="/files", tags=["IDE File Management"])


def get_workspace_root() -> str:
    """Dynamically determine the project root directory."""
    current = os.path.abspath(os.path.dirname(__file__))
    while current and os.path.dirname(current) != current:
        if os.path.exists(os.path.join(current, "DEVELOPMENT_STATUS.md")) or os.path.exists(os.path.join(current, ".env")):
            return current
        current = os.path.dirname(current)
    return os.path.abspath(os.getcwd())


WORKSPACE_ROOT = get_workspace_root()
EXCLUDED_DIRS = {".git", ".venv", "node_modules", "__pycache__", ".pytest_cache", "dist", ".idea", ".vscode"}


class FileNode(BaseModel):
    name: str
    path: str
    is_directory: bool
    size: Optional[int] = None
    children: Optional[List["FileNode"]] = None


class FileContentReadResponse(BaseModel):
    path: str
    name: str
    content: str
    language: str
    size: int


class FileContentWriteRequest(BaseModel):
    path: str = Field(..., description="Relative file path from workspace root")
    content: str = Field(..., description="File content to save")


class FileCreateRequest(BaseModel):
    path: str = Field(..., description="Relative file or folder path from workspace root")
    is_directory: bool = Field(False, description="Whether to create a directory")


class FileDeleteRequest(BaseModel):
    path: str = Field(..., description="Relative path from workspace root to delete")


class FileRenameRequest(BaseModel):
    old_path: str = Field(..., description="Current relative path")
    new_path: str = Field(..., description="New relative path")


def detect_language(file_path: str) -> str:
    ext = os.path.splitext(file_path)[1].lower()
    mapping = {
        ".ts": "typescript",
        ".tsx": "typescript",
        ".js": "javascript",
        ".jsx": "javascript",
        ".py": "python",
        ".json": "json",
        ".md": "markdown",
        ".css": "css",
        ".html": "html",
        ".yml": "yaml",
        ".yaml": "yaml",
        ".sh": "shell",
        ".sql": "sql",
        ".txt": "plaintext",
        ".ini": "ini",
        ".env": "properties"
    }
    return mapping.get(ext, "plaintext")


def build_file_tree(current_dir: str, rel_path: str = "") -> List[FileNode]:
    items: List[FileNode] = []
    try:
        entries = sorted(os.scandir(current_dir), key=lambda e: (not e.is_dir(), e.name.lower()))
        for entry in entries:
            if entry.name in EXCLUDED_DIRS or entry.name.startswith("."):
                continue
            item_rel = os.path.join(rel_path, entry.name).replace("\\", "/")
            if entry.is_dir(follow_symlinks=False):
                children = build_file_tree(entry.path, item_rel)
                items.append(FileNode(
                    name=entry.name,
                    path=item_rel,
                    is_directory=True,
                    children=children
                ))
            else:
                items.append(FileNode(
                    name=entry.name,
                    path=item_rel,
                    is_directory=False,
                    size=entry.stat().st_size
                ))
    except Exception as e:
        logger.error(f"Error reading directory {current_dir}: {e}")
    return items


@router.get("/tree", response_model=List[FileNode])
def get_file_tree():
    """Returns the filtered project file tree for Monaco Explorer."""
    return build_file_tree(WORKSPACE_ROOT)


@router.get("/read", response_model=FileContentReadResponse)
def read_file(path: str = Query(..., description="Relative file path")):
    """Safely reads the content of a file within the workspace."""
    safe_abs_path = validate_safe_path(WORKSPACE_ROOT, path)
    if not os.path.isfile(safe_abs_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"File not found: {path}")

    try:
        with open(safe_abs_path, "r", encoding="utf-8", errors="replace") as f:
            content = f.read()
    except Exception as e:
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Could not read file: {e}")

    file_name = os.path.basename(safe_abs_path)
    return FileContentReadResponse(
        path=path.replace("\\", "/"),
        name=file_name,
        content=content,
        language=detect_language(safe_abs_path),
        size=len(content.encode("utf-8"))
    )


@router.post("/save")
def save_file(payload: FileContentWriteRequest):
    """Safely writes content to an existing or new workspace file."""
    safe_abs_path = validate_safe_path(WORKSPACE_ROOT, payload.path)
    
    # Ensure parent dir exists
    os.makedirs(os.path.dirname(safe_abs_path), exist_ok=True)
    try:
        with open(safe_abs_path, "w", encoding="utf-8") as f:
            f.write(payload.content)
        return {"success": True, "path": payload.path, "bytes_written": len(payload.content.encode("utf-8"))}
    except Exception as e:
        logger.error(f"Failed to save file {payload.path}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to write file: {e}")


@router.post("/create", status_code=status.HTTP_201_CREATED)
def create_file_or_directory(payload: FileCreateRequest):
    """Safely creates a new file or directory within the workspace."""
    clean_path = payload.path.strip().lstrip("/\\")
    if not clean_path:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Path cannot be empty")

    safe_abs_path = validate_safe_path(WORKSPACE_ROOT, clean_path)

    if os.path.exists(safe_abs_path):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File or directory already exists")

    try:
        if payload.is_directory:
            os.makedirs(safe_abs_path, exist_ok=True)
        else:
            os.makedirs(os.path.dirname(safe_abs_path), exist_ok=True)
            with open(safe_abs_path, "w", encoding="utf-8") as f:
                f.write("")
        return {
            "success": True,
            "path": clean_path.replace("\\", "/"),
            "is_directory": payload.is_directory
        }
    except Exception as e:
        logger.error(f"Failed to create {'directory' if payload.is_directory else 'file'} {clean_path}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to create: {e}")


@router.delete("", status_code=status.HTTP_200_OK)
def delete_file_or_directory(path: str = Query(..., description="Relative file or folder path to delete")):
    """Safely deletes a file or directory within the workspace."""
    clean_path = path.strip().lstrip("/\\")
    if not clean_path:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Path cannot be empty")

    safe_abs_path = validate_safe_path(WORKSPACE_ROOT, clean_path)

    if safe_abs_path == WORKSPACE_ROOT:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot delete the workspace root directory")

    if not os.path.exists(safe_abs_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Path not found: {clean_path}")

    try:
        if os.path.isdir(safe_abs_path):
            shutil.rmtree(safe_abs_path)
        else:
            os.remove(safe_abs_path)
        return {"success": True, "path": clean_path.replace("\\", "/")}
    except Exception as e:
        logger.error(f"Failed to delete {clean_path}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to delete: {e}")


@router.post("/rename", status_code=status.HTTP_200_OK)
def rename_file_or_directory(payload: FileRenameRequest):
    """Safely renames or moves a file or directory within the workspace."""
    clean_old = payload.old_path.strip().lstrip("/\\")
    clean_new = payload.new_path.strip().lstrip("/\\")
    if not clean_old or not clean_new:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Old and new paths are required")

    safe_old_path = validate_safe_path(WORKSPACE_ROOT, clean_old)
    safe_new_path = validate_safe_path(WORKSPACE_ROOT, clean_new)

    if not os.path.exists(safe_old_path):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=f"Source path not found: {clean_old}")

    if os.path.exists(safe_new_path):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=f"Destination already exists: {clean_new}")

    try:
        os.makedirs(os.path.dirname(safe_new_path), exist_ok=True)
        os.rename(safe_old_path, safe_new_path)
        return {
            "success": True,
            "old_path": clean_old.replace("\\", "/"),
            "new_path": clean_new.replace("\\", "/")
        }
    except Exception as e:
        logger.error(f"Failed to rename {clean_old} to {clean_new}: {e}")
        raise HTTPException(status_code=status.HTTP_500_INTERNAL_SERVER_ERROR, detail=f"Failed to rename: {e}")


class FileSearchRequest(BaseModel):
    query: str
    match_case: bool = False
    whole_word: bool = False
    max_results: int = 150


class FileReplaceInFilesRequest(BaseModel):
    query: str
    replacement: str
    match_case: bool = False
    paths: Optional[List[str]] = None


@router.post("/search", status_code=status.HTTP_200_OK)
def search_in_files(payload: FileSearchRequest):
    """Searches for a text pattern across all non-excluded files in the workspace."""
    if not payload.query:
        return {"matches": [], "total_matches": 0, "files_scanned": 0}

    query = payload.query if payload.match_case else payload.query.lower()
    matches = []
    files_scanned = 0

    for root, dirs, files in os.walk(WORKSPACE_ROOT):
        dirs[:] = [d for d in dirs if d not in EXCLUDED_DIRS and not d.startswith(".")]
        for file in files:
            if file.startswith(".") or file.endswith((".pyc", ".png", ".jpg", ".jpeg", ".ico", ".svg", ".lock", ".db", ".sqlite")):
                continue
            abs_path = os.path.join(root, file)
            rel_path = os.path.relpath(abs_path, WORKSPACE_ROOT).replace("\\", "/")
            files_scanned += 1
            try:
                with open(abs_path, "r", encoding="utf-8", errors="ignore") as f:
                    for line_idx, line in enumerate(f, 1):
                        search_line = line if payload.match_case else line.lower()
                        idx = search_line.find(query)
                        while idx != -1:
                            matches.append({
                                "path": rel_path,
                                "line_number": line_idx,
                                "line_content": line.strip()[:200],
                                "match_start": idx,
                                "match_end": idx + len(payload.query),
                            })
                            if len(matches) >= payload.max_results:
                                return {"matches": matches, "total_matches": len(matches), "files_scanned": files_scanned}
                            idx = search_line.find(query, idx + len(query))
            except Exception:
                continue

    return {"matches": matches, "total_matches": len(matches), "files_scanned": files_scanned}


@router.post("/replace-in-files", status_code=status.HTTP_200_OK)
def replace_in_files(payload: FileReplaceInFilesRequest):
    """Replaces text occurrences across workspace files."""
    if not payload.query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    modified_files = []
    total_replacements = 0

    target_paths = payload.paths
    if not target_paths:
        search_res = search_in_files(FileSearchRequest(query=payload.query, match_case=payload.match_case))
        target_paths = list(set([m["path"] for m in search_res["matches"]]))

    for rel_path in target_paths:
        try:
            safe_path = validate_safe_path(WORKSPACE_ROOT, rel_path)
            if not os.path.exists(safe_path) or os.path.isdir(safe_path):
                continue
            with open(safe_path, "r", encoding="utf-8", errors="ignore") as f:
                content = f.read()

            if payload.match_case:
                count = content.count(payload.query)
                new_content = content.replace(payload.query, payload.replacement)
            else:
                import re
                escaped = re.escape(payload.query)
                pattern = re.compile(escaped, re.IGNORECASE)
                new_content, count = pattern.subn(payload.replacement, content)

            if count > 0:
                with open(safe_path, "w", encoding="utf-8") as f:
                    f.write(new_content)
                modified_files.append(rel_path)
                total_replacements += count
        except Exception as e:
            logger.error(f"Failed replacing in {rel_path}: {e}")

    return {
        "success": True,
        "modified_files": modified_files,
        "total_replacements": total_replacements
    }
