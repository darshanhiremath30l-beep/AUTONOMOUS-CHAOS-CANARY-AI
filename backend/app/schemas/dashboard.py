from typing import List, Optional, Union, Dict, Any
from pydantic import BaseModel, Field


class StatCardItem(BaseModel):
    key: str
    title: str
    value: Union[int, float, str]
    formatted_value: str
    status: str = Field(description="'available', 'awaiting_engine', 'empty'")
    description: str
    trend: Optional[str] = None
    target_route: Optional[str] = None


class DashboardStatsResponse(BaseModel):
    total_projects: StatCardItem
    total_executions: StatCardItem
    passed_tests: StatCardItem
    failed_tests: StatCardItem
    detected_bugs: StatCardItem
    test_coverage: StatCardItem
    total_environments: StatCardItem
    ai_conversations: StatCardItem


class DashboardProjectItem(BaseModel):
    id: str
    name: str
    slug: str
    target_url: str
    environments_count: int
    active_environment_name: Optional[str] = None
    is_active: bool
    is_archived: bool
    created_at: str
    updated_at: str


class DashboardEnvironmentItem(BaseModel):
    id: str
    project_id: str
    name: str
    environment_type: str
    target_url: str
    is_active: bool
    allowed_domains: List[str] = Field(default_factory=list)
    created_at: str
    updated_at: str


class DashboardActivityItem(BaseModel):
    id: str
    event_type: str
    title: str
    description: str
    timestamp: str
    project_id: Optional[str] = None
    project_name: Optional[str] = None


class DashboardExecutionAnalytics(BaseModel):
    is_available: bool = False
    status_message: str
    labels: List[str] = Field(default_factory=list)
    executions: List[int] = Field(default_factory=list)
    passed: List[int] = Field(default_factory=list)
    failed: List[int] = Field(default_factory=list)


class DashboardFailureAnalytics(BaseModel):
    is_available: bool = False
    status_message: str
    total_failures: int = 0
    critical: int = 0
    high: int = 0
    medium: int = 0
    low: int = 0
    trends: List[Dict[str, Any]] = Field(default_factory=list)


class DashboardCoverageOverview(BaseModel):
    is_available: bool = False
    status_message: str
    workflow_coverage_pct: Optional[float] = None
    network_coverage_pct: Optional[float] = None
    synchronization_coverage_pct: Optional[float] = None
    tested_scenarios: int = 0
    uncovered_scenarios: int = 0


class DashboardAIInsightItem(BaseModel):
    id: str
    category: str
    type: str  # 'info', 'warning', 'success', 'recommendation'
    title: str
    description: str


class DashboardOverviewResponse(BaseModel):
    project_id: Optional[str] = None
    environment_id: Optional[str] = None
    date_range: str
    stats: DashboardStatsResponse
    projects: List[DashboardProjectItem]
    environments: List[DashboardEnvironmentItem]
    recent_activities: List[DashboardActivityItem]
    execution_analytics: DashboardExecutionAnalytics
    failure_analytics: DashboardFailureAnalytics
    coverage_overview: DashboardCoverageOverview
    ai_insights: List[DashboardAIInsightItem]
    generated_at: str


class DashboardActivityPageResponse(BaseModel):
    items: List[DashboardActivityItem]
    total_count: int
    page: int
    page_size: int
    total_pages: int
