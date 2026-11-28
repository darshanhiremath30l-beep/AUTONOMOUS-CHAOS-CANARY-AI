import re
import uuid
from typing import List, Optional
from urllib.parse import urlparse
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.app.core.config import settings
from backend.app.database.session import get_db
from backend.app.models.project import Project
from backend.app.models.environment import Environment
from backend.app.modules.ai.service import AIService
from backend.app.core.security import validate_target_url
from backend.app.schemas.project import (
    ProjectResponse,
    ProjectCreateRequest,
    ProjectUpdateRequest,
)
from backend.app.schemas.environment import (
    EnvironmentResponse,
    EnvironmentCreateRequest,
    EnvironmentUpdateRequest,
)

router = APIRouter(prefix="/projects", tags=["Project & Environment Management"])
ai_service = AIService()


def _slugify(text: str) -> str:
    cleaned = text.lower().strip()
    cleaned = re.sub(r"[^\w\s-]", "", cleaned)
    slug = re.sub(r"[-\s]+", "-", cleaned).strip("-")
    return slug or "project"


# ---------------------------------------------------------------------------
# Project Endpoints
# ---------------------------------------------------------------------------

@router.get("", response_model=List[ProjectResponse])
def list_projects(
    include_archived: bool = Query(False, description="Include archived projects"),
    search: Optional[str] = Query(None, description="Search query for project name or slug"),
    db: Session = Depends(get_db)
):
    ai_service.ensure_default_context(db)
    query = db.query(Project)

    if not include_archived:
        query = query.filter(Project.is_archived == False)

    if search:
        term = f"%{search.strip().lower()}%"
        query = query.filter((Project.name.ilike(term)) | (Project.slug.ilike(term)))

    projects = query.order_by(desc(Project.is_active), desc(Project.updated_at)).all()
    return projects


@router.post("", response_model=ProjectResponse, status_code=status.HTTP_201_CREATED)
def create_project(payload: ProjectCreateRequest, db: Session = Depends(get_db)):
    ai_service.ensure_default_context(db)

    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Project name cannot be empty")

    slug = payload.slug.strip() if payload.slug else _slugify(name)
    # Ensure unique slug
    existing_slug = db.query(Project).filter(Project.slug == slug).first()
    if existing_slug:
        slug = f"{slug}-{uuid.uuid4().hex[:6]}"

    target_url = (payload.target_url or "http://localhost:3000").strip()
    parsed_target = urlparse(target_url)
    default_domains = ["localhost", "127.0.0.1", "example.com"]
    allowed_domains = list(payload.allowed_domains) if payload.allowed_domains is not None else default_domains
    if parsed_target.hostname and parsed_target.hostname not in allowed_domains:
        allowed_domains.append(parsed_target.hostname)

    # Validate target url against SSRF and allowed domains
    validate_target_url(target_url, allowed_override=allowed_domains)

    project_id = f"proj_{uuid.uuid4().hex[:12]}"
    new_project = Project(
        id=project_id,
        organization_id=settings.DEV_ORGANIZATION_ID,
        name=name,
        slug=slug,
        description=payload.description.strip() if payload.description else None,
        target_url=target_url,
        allowed_domains=allowed_domains,
        verification_settings=payload.verification_settings or {
            "api_prefix": "/api/v1",
            "auth_header": "",
            "auto_sync_check": True
        },
        is_active=False,
        is_archived=False
    )
    db.add(new_project)
    db.flush()

    # Create initial default environment
    initial_env_name = payload.initial_environment_name or "Development"
    initial_env_type = payload.initial_environment_type or "development"
    initial_env = Environment(
        id=f"env_{uuid.uuid4().hex[:12]}",
        project_id=new_project.id,
        name=initial_env_name,
        environment_type=initial_env_type,
        description=f"Default {initial_env_name} environment for {name}",
        target_url=target_url,
        allowed_domains=allowed_domains,
        verification_settings=new_project.verification_settings,
        is_active=True
    )
    db.add(initial_env)

    db.commit()
    db.refresh(new_project)
    return new_project


@router.get("/active", response_model=ProjectResponse)
def get_active_project(db: Session = Depends(get_db)):
    ai_service.ensure_default_context(db)
    active_proj = db.query(Project).filter(Project.is_active == True, Project.is_archived == False).first()
    if not active_proj:
        # If no active project, pick the first non-archived project and make it active
        active_proj = db.query(Project).filter(Project.is_archived == False).order_by(Project.created_at.asc()).first()
        if active_proj:
            active_proj.is_active = True
            db.commit()
            db.refresh(active_proj)
        else:
            active_proj = ai_service.ensure_default_context(db)
    return active_proj


@router.get("/{project_id}", response_model=ProjectResponse)
def get_project(project_id: str, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")
    return proj


@router.patch("/{project_id}", response_model=ProjectResponse)
def update_project(project_id: str, payload: ProjectUpdateRequest, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if payload.allowed_domains is not None:
        proj.allowed_domains = payload.allowed_domains

    if payload.target_url is not None:
        active_domains = payload.allowed_domains if payload.allowed_domains is not None else proj.allowed_domains
        validate_target_url(payload.target_url, allowed_override=active_domains)
        proj.target_url = payload.target_url

    if payload.name is not None:
        proj.name = payload.name.strip()
    if payload.slug is not None:
        proj.slug = payload.slug.strip()
    if payload.description is not None:
        proj.description = payload.description.strip()
    if payload.verification_settings is not None:
        proj.verification_settings = payload.verification_settings
    if payload.is_active is not None:
        if payload.is_active:
            # Set other projects inactive
            db.query(Project).filter(Project.id != project_id).update({Project.is_active: False})
        proj.is_active = payload.is_active
    if payload.is_archived is not None:
        proj.is_archived = payload.is_archived

    db.commit()
    db.refresh(proj)
    return proj


@router.delete("/{project_id}", status_code=status.HTTP_200_OK)
def delete_project(project_id: str, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    was_active = proj.is_active
    db.delete(proj)
    db.commit()

    # If the deleted project was active, make another non-archived project active
    if was_active:
        remaining = db.query(Project).filter(Project.is_archived == False).first()
        if remaining:
            remaining.is_active = True
            db.commit()

    return {"status": "deleted", "id": project_id}


@router.post("/{project_id}/activate", response_model=ProjectResponse)
def activate_project(project_id: str, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    if proj.is_archived:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Cannot activate an archived project. Restore it first.")

    # Deactivate all other projects
    db.query(Project).filter(Project.id != project_id).update({Project.is_active: False})
    proj.is_active = True
    db.commit()
    db.refresh(proj)
    return proj


@router.post("/{project_id}/archive", response_model=ProjectResponse)
def archive_project(project_id: str, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    proj.is_archived = True
    if proj.is_active:
        proj.is_active = False
        # Switch active to another non-archived project if available
        next_active = db.query(Project).filter(Project.id != project_id, Project.is_archived == False).first()
        if next_active:
            next_active.is_active = True

    db.commit()
    db.refresh(proj)
    return proj


@router.post("/{project_id}/restore", response_model=ProjectResponse)
def restore_project(project_id: str, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    proj.is_archived = False
    db.commit()
    db.refresh(proj)
    return proj


# ---------------------------------------------------------------------------
# Environment Endpoints (Scoped strictly to Project)
# ---------------------------------------------------------------------------

@router.get("/{project_id}/environments", response_model=List[EnvironmentResponse])
def list_environments(project_id: str, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    envs = db.query(Environment).filter(Environment.project_id == project_id).order_by(desc(Environment.is_active), Environment.created_at.asc()).all()

    # If no environments exist, seed a default development environment automatically
    if not envs:
        default_env = Environment(
            id=f"env_{uuid.uuid4().hex[:12]}",
            project_id=project_id,
            name="Development",
            environment_type="development",
            description=f"Default development environment for {proj.name}",
            target_url=proj.target_url,
            allowed_domains=proj.allowed_domains,
            verification_settings=proj.verification_settings,
            is_active=True
        )
        db.add(default_env)
        db.commit()
        db.refresh(default_env)
        envs = [default_env]

    return envs


@router.post("/{project_id}/environments", response_model=EnvironmentResponse, status_code=status.HTTP_201_CREATED)
def create_environment(project_id: str, payload: EnvironmentCreateRequest, db: Session = Depends(get_db)):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    name = payload.name.strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Environment name cannot be empty")

    target_url = (payload.target_url or proj.target_url or "http://localhost:3000").strip()
    
    # Merge project allowed domains with any environment specific overrides
    combined_allowed = list(proj.allowed_domains or [])
    if payload.allowed_domains:
        for d in payload.allowed_domains:
            if d and d not in combined_allowed:
                combined_allowed.append(d)

    # Validate target url
    validate_target_url(target_url, allowed_override=combined_allowed)

    # Check if there are existing environments
    existing_envs = db.query(Environment).filter(Environment.project_id == project_id).all()
    
    # If explicitly requested active or this is the first environment, make it active
    is_active = bool(payload.is_active) or (len(existing_envs) == 0)
    if is_active:
        # Deactivate existing siblings
        db.query(Environment).filter(Environment.project_id == project_id).update({Environment.is_active: False})

    env_id = f"env_{uuid.uuid4().hex[:12]}"
    new_env = Environment(
        id=env_id,
        project_id=project_id,
        name=name,
        environment_type=(payload.environment_type or "development").strip().lower(),
        description=payload.description.strip() if payload.description else None,
        target_url=target_url,
        allowed_domains=payload.allowed_domains if payload.allowed_domains is not None else combined_allowed,
        verification_settings=payload.verification_settings or proj.verification_settings,
        is_active=is_active
    )
    db.add(new_env)
    db.commit()
    db.refresh(new_env)
    return new_env


@router.get("/{project_id}/environments/{environment_id}", response_model=EnvironmentResponse)
def get_environment(project_id: str, environment_id: str, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(
        Environment.id == environment_id,
        Environment.project_id == project_id
    ).first()
    if not env:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Environment not found in this project")
    return env


@router.patch("/{project_id}/environments/{environment_id}", response_model=EnvironmentResponse)
def update_environment(
    project_id: str,
    environment_id: str,
    payload: EnvironmentUpdateRequest,
    db: Session = Depends(get_db)
):
    proj = db.query(Project).filter(Project.id == project_id).first()
    if not proj:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

    env = db.query(Environment).filter(
        Environment.id == environment_id,
        Environment.project_id == project_id
    ).first()
    if not env:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Environment not found in this project")

    if payload.allowed_domains is not None:
        env.allowed_domains = payload.allowed_domains

    if payload.target_url is not None:
        effective_allowed = payload.allowed_domains if payload.allowed_domains is not None else (env.allowed_domains or proj.allowed_domains)
        validate_target_url(payload.target_url, allowed_override=effective_allowed)
        env.target_url = payload.target_url.strip()

    if payload.name is not None:
        env.name = payload.name.strip()
    if payload.environment_type is not None:
        env.environment_type = payload.environment_type.strip().lower()
    if payload.description is not None:
        env.description = payload.description.strip()
    if payload.verification_settings is not None:
        env.verification_settings = payload.verification_settings

    if payload.is_active is not None:
        if payload.is_active:
            db.query(Environment).filter(Environment.project_id == project_id, Environment.id != environment_id).update({Environment.is_active: False})
        env.is_active = payload.is_active

    db.commit()
    db.refresh(env)
    return env


@router.delete("/{project_id}/environments/{environment_id}", status_code=status.HTTP_200_OK)
def delete_environment(project_id: str, environment_id: str, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(
        Environment.id == environment_id,
        Environment.project_id == project_id
    ).first()
    if not env:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Environment not found in this project")

    was_active = env.is_active
    db.delete(env)
    db.commit()

    # If active environment was deleted, set another environment as active if available
    if was_active:
        remaining = db.query(Environment).filter(Environment.project_id == project_id).first()
        if remaining:
            remaining.is_active = True
            db.commit()

    return {"status": "deleted", "id": environment_id}


@router.post("/{project_id}/environments/{environment_id}/activate", response_model=EnvironmentResponse)
def activate_environment(project_id: str, environment_id: str, db: Session = Depends(get_db)):
    env = db.query(Environment).filter(
        Environment.id == environment_id,
        Environment.project_id == project_id
    ).first()
    if not env:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Environment not found in this project")

    # Deactivate all environments in project
    db.query(Environment).filter(Environment.project_id == project_id).update({Environment.is_active: False})
    env.is_active = True
    db.commit()
    db.refresh(env)
    return env
