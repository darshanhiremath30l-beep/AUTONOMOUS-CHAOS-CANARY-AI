import uuid
from datetime import datetime, timezone, timedelta
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import desc

from backend.app.database.session import get_db
from backend.app.models.project import Project
from backend.app.models.environment import Environment
from backend.app.models.chat import ChatConversation, ChatMessage
from backend.app.schemas.dashboard import (
    DashboardOverviewResponse,
    DashboardStatsResponse,
    StatCardItem,
    DashboardProjectItem,
    DashboardEnvironmentItem,
    DashboardActivityItem,
    DashboardExecutionAnalytics,
    DashboardFailureAnalytics,
    DashboardCoverageOverview,
    DashboardAIInsightItem,
    DashboardActivityPageResponse,
)

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


def _get_date_cutoff(date_range: str) -> Optional[datetime]:
    now = datetime.now(timezone.utc)
    if date_range == "today":
        return now.replace(hour=0, minute=0, second=0, microsecond=0)
    elif date_range == "7d":
        return now - timedelta(days=7)
    elif date_range == "30d":
        return now - timedelta(days=30)
    return None


def _make_aware(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


def _is_ge(dt1: Optional[datetime], dt2: Optional[datetime]) -> bool:
    if dt1 is None or dt2 is None:
        return False
    return _make_aware(dt1) >= _make_aware(dt2)


def _is_gt(dt1: Optional[datetime], dt2: Optional[datetime]) -> bool:
    if dt1 is None or dt2 is None:
        return False
    return _make_aware(dt1) > _make_aware(dt2)


def _format_iso(dt: Optional[datetime]) -> str:
    if not dt:
        return datetime.now(timezone.utc).isoformat()
    aware_dt = _make_aware(dt)
    return aware_dt.isoformat()



@router.get("/overview", response_model=DashboardOverviewResponse)
def get_dashboard_overview(
    project_id: Optional[str] = Query(None, description="Filter by project ID"),
    environment_id: Optional[str] = Query(None, description="Filter by environment ID"),
    date_range: Optional[str] = Query("all", pattern="^(today|7d|30d|all)$", description="Date range filter"),
    db: Session = Depends(get_db),
):
    """
    Fetch comprehensive dashboard overview with strictly real database records.
    Metrics awaiting the Phase 3 autonomous testing engine are cleanly flagged
    with 'awaiting_engine' status rather than fake or mock statistics.
    """
    # 1. Validation of Project & Environment
    selected_project = None
    if project_id:
        selected_project = db.query(Project).filter(
            Project.id == project_id,
            Project.is_archived == False
        ).first()
        if not selected_project:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Project '{project_id}' not found or is archived"
            )

    selected_env = None
    if environment_id:
        selected_env = db.query(Environment).filter(Environment.id == environment_id).first()
        if not selected_env:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Environment '{environment_id}' not found"
            )
        if project_id and selected_env.project_id != project_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Environment '{environment_id}' does not belong to project '{project_id}'"
            )
        if not project_id:
            project_id = selected_env.project_id
            selected_project = db.query(Project).filter(Project.id == project_id).first()

    cutoff_date = _get_date_cutoff(date_range)

    # 2. Database Queries: Projects
    projects_query = db.query(Project).filter(Project.is_archived == False)
    all_projects = projects_query.order_by(desc(Project.created_at)).all()
    total_projects_count = len(all_projects)

    # 3. Database Queries: Environments
    env_query = db.query(Environment)
    if project_id:
        env_query = env_query.filter(Environment.project_id == project_id)
    environments_list = env_query.order_by(desc(Environment.created_at)).all()
    total_environments_count = len(environments_list)
    active_env_count = sum(1 for e in environments_list if e.is_active)

    # 4. Database Queries: AI Conversations & Chat Messages
    conv_query = db.query(ChatConversation).filter(ChatConversation.is_archived == False)
    if project_id:
        conv_query = conv_query.filter(ChatConversation.project_id == project_id)
    conversations = conv_query.all()
    if cutoff_date:
        conversations = [c for c in conversations if _is_ge(c.created_at, cutoff_date)]
    total_conversations_count = len(conversations)

    # 5. Build Projects Summary
    project_items: List[DashboardProjectItem] = []
    project_name_map = {}
    for p in all_projects:
        project_name_map[p.id] = p.name
        envs = p.environments or []
        active_env = next((e.name for e in envs if e.is_active), None)
        project_items.append(
            DashboardProjectItem(
                id=p.id,
                name=p.name,
                slug=p.slug,
                target_url=p.target_url,
                environments_count=len(envs),
                active_environment_name=active_env,
                is_active=p.is_active,
                is_archived=p.is_archived,
                created_at=_format_iso(p.created_at),
                updated_at=_format_iso(p.updated_at),
            )
        )

    # 6. Build Environments Summary
    env_items: List[DashboardEnvironmentItem] = []
    for e in environments_list:
        allowed = []
        if isinstance(e.allowed_domains, list):
            allowed = e.allowed_domains
        elif isinstance(e.allowed_domains, dict):
            allowed = e.allowed_domains.get("domains", [])
        env_items.append(
            DashboardEnvironmentItem(
                id=e.id,
                project_id=e.project_id,
                name=e.name,
                environment_type=e.environment_type,
                target_url=e.target_url,
                is_active=e.is_active,
                allowed_domains=allowed,
                created_at=_format_iso(e.created_at),
                updated_at=_format_iso(e.updated_at),
            )
        )

    # 7. Collect Real Chronological Activity Feed
    activity_items: List[DashboardActivityItem] = []

    # Project creation & update events
    for p in all_projects:
        if project_id and p.id != project_id:
            continue
        if not cutoff_date or _is_ge(p.created_at, cutoff_date):
            activity_items.append(
                DashboardActivityItem(
                    id=f"act_p_new_{p.id}",
                    event_type="project_created",
                    title=f"Project Created: {p.name}",
                    description=f"Target URL set to {p.target_url}",
                    timestamp=_format_iso(p.created_at),
                    project_id=p.id,
                    project_name=p.name,
                )
            )
        if _is_gt(p.updated_at, p.created_at):
            if not cutoff_date or _is_ge(p.updated_at, cutoff_date):
                activity_items.append(
                    DashboardActivityItem(
                        id=f"act_p_upd_{p.id}",
                        event_type="project_updated",
                        title=f"Project Updated: {p.name}",
                        description=f"Settings updated for {p.slug}",
                        timestamp=_format_iso(p.updated_at),
                        project_id=p.id,
                        project_name=p.name,
                    )
                )

    # Environment creation & update events
    for e in environments_list:
        p_name = project_name_map.get(e.project_id, "Unknown Project")
        if not cutoff_date or _is_ge(e.created_at, cutoff_date):
            activity_items.append(
                DashboardActivityItem(
                    id=f"act_env_new_{e.id}",
                    event_type="environment_created",
                    title=f"Environment Created: {e.name}",
                    description=f"{e.environment_type.capitalize()} target: {e.target_url}",
                    timestamp=_format_iso(e.created_at),
                    project_id=e.project_id,
                    project_name=p_name,
                )
            )
        if _is_gt(e.updated_at, e.created_at):
            if not cutoff_date or _is_ge(e.updated_at, cutoff_date):
                activity_items.append(
                    DashboardActivityItem(
                        id=f"act_env_upd_{e.id}",
                        event_type="environment_updated",
                        title=f"Environment Updated: {e.name}",
                        description=f"Active status: {'Active' if e.is_active else 'Inactive'}",
                        timestamp=_format_iso(e.updated_at),
                        project_id=e.project_id,
                        project_name=p_name,
                    )
                )

    # AI Conversation events
    for c in conversations:
        p_name = project_name_map.get(c.project_id, "Unknown Project")
        if not cutoff_date or _is_ge(c.created_at, cutoff_date):
            activity_items.append(
                DashboardActivityItem(
                    id=f"act_chat_{c.id}",
                    event_type="ai_chat",
                    title=f"AI Session: {c.title}",
                    description=f"Model: {c.model} - Session initialized",
                    timestamp=_format_iso(c.created_at),
                    project_id=c.project_id,
                    project_name=p_name,
                )
            )

    # Sort activities newest first
    activity_items.sort(key=lambda a: a.timestamp, reverse=True)

    # 8. Stats Cards: Actual values or 'awaiting_engine'
    stats = DashboardStatsResponse(
        total_projects=StatCardItem(
            key="total_projects",
            title="Total Projects",
            value=total_projects_count,
            formatted_value=str(total_projects_count),
            status="available",
            description="Active registered test projects",
            target_route="/projects",
        ),
        total_executions=StatCardItem(
            key="total_executions",
            title="Test Executions",
            value=0,
            formatted_value="0",
            status="awaiting_engine",
            description="Awaiting Phase 3 Autonomous Engine",
            trend=None,
        ),
        passed_tests=StatCardItem(
            key="passed_tests",
            title="Passed Tests",
            value=0,
            formatted_value="--",
            status="awaiting_engine",
            description="Awaiting Phase 3 Autonomous Engine",
            trend=None,
        ),
        failed_tests=StatCardItem(
            key="failed_tests",
            title="Failed Tests",
            value=0,
            formatted_value="--",
            status="awaiting_engine",
            description="Awaiting Phase 3 Autonomous Engine",
            trend=None,
        ),
        detected_bugs=StatCardItem(
            key="detected_bugs",
            title="Detected Bugs",
            value=0,
            formatted_value="--",
            status="awaiting_engine",
            description="Awaiting Phase 3 Autonomous Engine",
            trend=None,
        ),
        test_coverage=StatCardItem(
            key="test_coverage",
            title="Test Coverage",
            value=0.0,
            formatted_value="--%",
            status="awaiting_engine",
            description="Awaiting Phase 3 Autonomous Engine",
            trend=None,
        ),
        total_environments=StatCardItem(
            key="total_environments",
            title="Environments",
            value=total_environments_count,
            formatted_value=str(total_environments_count),
            status="available",
            description=f"{active_env_count} active in current scope",
        ),
        ai_conversations=StatCardItem(
            key="ai_conversations",
            title="AI Sessions",
            value=total_conversations_count,
            formatted_value=str(total_conversations_count),
            status="available",
            description="Gemini test assistant conversations",
        ),
    )

    # 9. Test Execution Analytics: Phase 3 un-executed state
    execution_analytics = DashboardExecutionAnalytics(
        is_available=False,
        status_message="Test execution analytics will appear once the Phase 3 autonomous testing engine runs verification workflows.",
        labels=[],
        executions=[],
        passed=[],
        failed=[],
    )

    # 10. Failure Analytics: Phase 3 un-executed state
    failure_analytics = DashboardFailureAnalytics(
        is_available=False,
        status_message="Failure analytics and severity triage will activate once verification tests detect runtime anomalies in Phase 3.",
        total_failures=0,
        critical=0,
        high=0,
        medium=0,
        low=0,
        trends=[],
    )

    # 11. Coverage Overview: Phase 3 un-executed state
    coverage_overview = DashboardCoverageOverview(
        is_available=False,
        status_message="Coverage analytics require execution tracking from the Phase 3 test engine. Arbitrary percentages are not displayed.",
        workflow_coverage_pct=None,
        network_coverage_pct=None,
        synchronization_coverage_pct=None,
        tested_scenarios=0,
        uncovered_scenarios=0,
    )

    # 12. Evidence-Based AI Insights
    ai_insights: List[DashboardAIInsightItem] = []

    if total_projects_count == 0:
        ai_insights.append(
            DashboardAIInsightItem(
                id="insight_no_projects",
                category="configuration",
                type="warning",
                title="No Projects Configured",
                description="Register a test project with target URL and environments to prepare for autonomous testing.",
            )
        )
    else:
        # Check target URLs
        for p in all_projects:
            if "localhost" in p.target_url or "127.0.0.1" in p.target_url:
                ai_insights.append(
                    DashboardAIInsightItem(
                        id=f"insight_url_{p.id}",
                        category="configuration",
                        type="info",
                        title=f"Local Target Configured: {p.name}",
                        description=f"Project target '{p.target_url}' is a local address. Ensure the local application server is running during test execution.",
                    )
                )

        # Check domain whitelists
        projects_without_allowed = [
            p.name for p in all_projects
            if not p.allowed_domains or (isinstance(p.allowed_domains, list) and len(p.allowed_domains) == 0)
        ]
        if projects_without_allowed:
            ai_insights.append(
                DashboardAIInsightItem(
                    id="insight_domain_whitelist",
                    category="security",
                    type="recommendation",
                    title="SSRF Protection Advisory",
                    description=f"{len(projects_without_allowed)} project(s) ({', '.join(projects_without_allowed[:2])}) do not have strict allowed domains configured. We recommend defining allowed domains before running live network chaos injection.",
                )
            )

        # Environment readiness check
        if total_environments_count == 0:
            ai_insights.append(
                DashboardAIInsightItem(
                    id="insight_no_env",
                    category="configuration",
                    type="warning",
                    title="No Environments Defined",
                    description="Configure staging or development environments to isolate test executions across deployment stages.",
                )
            )
        elif active_env_count == 0:
            ai_insights.append(
                DashboardAIInsightItem(
                    id="insight_no_active_env",
                    category="configuration",
                    type="info",
                    title="No Active Environment Selected",
                    description="Mark an environment active in project settings so autonomous workflows target the intended staging server.",
                )
            )
        else:
            ai_insights.append(
                DashboardAIInsightItem(
                    id="insight_env_ready",
                    category="activity",
                    type="success",
                    title="Target Environments Ready",
                    description=f"{active_env_count} active environment(s) configured and verified for testing dispatch.",
                )
            )

        # Phase 3 readiness insight
        ai_insights.append(
            DashboardAIInsightItem(
                id="insight_phase3_status",
                category="testing",
                type="info",
                title="Phase 3 Verification Engine",
                description="Core database and workspace models are operational. Automated test execution and coverage telemetry will record directly upon Phase 3 activation.",
            )
        )

    return DashboardOverviewResponse(
        project_id=project_id,
        environment_id=environment_id,
        date_range=date_range,
        stats=stats,
        projects=project_items,
        environments=env_items,
        recent_activities=activity_items[:15],  # top 15 recent events
        execution_analytics=execution_analytics,
        failure_analytics=failure_analytics,
        coverage_overview=coverage_overview,
        ai_insights=ai_insights,
        generated_at=datetime.now(timezone.utc).isoformat(),
    )


@router.get("/activity", response_model=DashboardActivityPageResponse)
def get_dashboard_activity(
    project_id: Optional[str] = Query(None, description="Filter by project ID"),
    date_range: Optional[str] = Query("all", pattern="^(today|7d|30d|all)$"),
    page: int = Query(1, ge=1, description="Page number"),
    page_size: int = Query(20, ge=1, le=100, description="Items per page"),
    db: Session = Depends(get_db),
):
    """
    Paginated access to real database-derived activity records.
    """
    cutoff_date = _get_date_cutoff(date_range)
    projects = db.query(Project).filter(Project.is_archived == False).all()
    project_map = {p.id: p.name for p in projects}

    activity_items: List[DashboardActivityItem] = []

    # Projects
    for p in projects:
        if project_id and p.id != project_id:
            continue
        if not cutoff_date or _is_ge(p.created_at, cutoff_date):
            activity_items.append(
                DashboardActivityItem(
                    id=f"act_p_new_{p.id}",
                    event_type="project_created",
                    title=f"Project Created: {p.name}",
                    description=f"Target URL set to {p.target_url}",
                    timestamp=_format_iso(p.created_at),
                    project_id=p.id,
                    project_name=p.name,
                )
            )
        if _is_gt(p.updated_at, p.created_at):
            if not cutoff_date or _is_ge(p.updated_at, cutoff_date):
                activity_items.append(
                    DashboardActivityItem(
                        id=f"act_p_upd_{p.id}",
                        event_type="project_updated",
                        title=f"Project Updated: {p.name}",
                        description=f"Settings updated for {p.slug}",
                        timestamp=_format_iso(p.updated_at),
                        project_id=p.id,
                        project_name=p.name,
                    )
                )

    # Environments
    env_query = db.query(Environment)
    if project_id:
        env_query = env_query.filter(Environment.project_id == project_id)
    environments = env_query.all()
    for e in environments:
        p_name = project_map.get(e.project_id, "Unknown Project")
        if not cutoff_date or _is_ge(e.created_at, cutoff_date):
            activity_items.append(
                DashboardActivityItem(
                    id=f"act_env_new_{e.id}",
                    event_type="environment_created",
                    title=f"Environment Created: {e.name}",
                    description=f"{e.environment_type.capitalize()} target: {e.target_url}",
                    timestamp=_format_iso(e.created_at),
                    project_id=e.project_id,
                    project_name=p_name,
                )
            )
        if _is_gt(e.updated_at, e.created_at):
            if not cutoff_date or _is_ge(e.updated_at, cutoff_date):
                activity_items.append(
                    DashboardActivityItem(
                        id=f"act_env_upd_{e.id}",
                        event_type="environment_updated",
                        title=f"Environment Updated: {e.name}",
                        description=f"Status: {'Active' if e.is_active else 'Inactive'}",
                        timestamp=_format_iso(e.updated_at),
                        project_id=e.project_id,
                        project_name=p_name,
                    )
                )

    # AI Conversations
    conv_query = db.query(ChatConversation).filter(ChatConversation.is_archived == False)
    if project_id:
        conv_query = conv_query.filter(ChatConversation.project_id == project_id)
    conversations = conv_query.all()
    for c in conversations:
        p_name = project_map.get(c.project_id, "Unknown Project")
        if not cutoff_date or _is_ge(c.created_at, cutoff_date):
            activity_items.append(
                DashboardActivityItem(
                    id=f"act_chat_{c.id}",
                    event_type="ai_chat",
                    title=f"AI Session: {c.title}",
                    description=f"Model: {c.model} - Session started",
                    timestamp=_format_iso(c.created_at),
                    project_id=c.project_id,
                    project_name=p_name,
                )
            )


    activity_items.sort(key=lambda a: a.timestamp, reverse=True)
    total_count = len(activity_items)
    start_idx = (page - 1) * page_size
    end_idx = start_idx + page_size
    page_items = activity_items[start_idx:end_idx]
    total_pages = (total_count + page_size - 1) // page_size if total_count > 0 else 1

    return DashboardActivityPageResponse(
        items=page_items,
        total_count=total_count,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
