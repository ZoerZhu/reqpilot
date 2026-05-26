from datetime import UTC, datetime
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.core.errors import ApiProblem
from app.dependencies import get_current_user
from app.models import Project, RequirementVersion, User, Workspace, WorkspaceMember
from app.schemas import (
    ClarificationQuestionRead,
    PaginatedProjectsRead,
    ProjectCreateInput,
    ProjectRead,
    RequirementAnalysisRead,
    RequirementInput,
    RequirementRead,
)


router = APIRouter(tags=["projects"])


def calculate_completeness(raw_requirement: str) -> int:
    base = min(48, len(raw_requirement.strip()) // 4)
    signals = ["用户", "流程", "权限", "约束", "页面", "不做"]
    return min(88, 24 + base + sum(4 for signal in signals if signal in raw_requirement))


async def owned_project(project_id: UUID, user: User, session: AsyncSession) -> Project:
    project = await session.scalar(
        select(Project)
        .join(WorkspaceMember, WorkspaceMember.workspace_id == Project.workspace_id)
        .where(Project.id == project_id, WorkspaceMember.user_id == user.id)
    )
    if project is None:
        raise ApiProblem(404, "PROJECT_NOT_FOUND", "项目不存在或当前账户没有访问权限。")
    return project


async def project_read(project: Project, session: AsyncSession) -> ProjectRead:
    latest = None
    if project.current_requirement_version_id:
        latest = await session.scalar(
            select(RequirementVersion).where(RequirementVersion.id == project.current_requirement_version_id)
        )
    artifact_count = 0
    completeness = int((latest.normalized_requirement or {}).get("completeness", 0)) if latest else 0
    return ProjectRead(
        id=project.id,
        name=project.name,
        scenario=project.scenario,
        objective=project.objective,
        target_users=project.target_users,
        core_features=project.core_features,
        permission_notes=project.permission_notes,
        constraints=project.constraints,
        excluded_scope=project.excluded_scope,
        technical_preferences=project.technical_preferences,
        status=project.status,
        current_requirement_version_id=project.current_requirement_version_id,
        completeness=completeness,
        artifact_count=artifact_count,
        updated_at=project.updated_at,
    )


@router.get("/projects", response_model=PaginatedProjectsRead, response_model_by_alias=True)
async def list_projects(
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> PaginatedProjectsRead:
    projects = (
        await session.scalars(
            select(Project)
            .join(WorkspaceMember, WorkspaceMember.workspace_id == Project.workspace_id)
            .where(WorkspaceMember.user_id == user.id, Project.status != "archived")
            .order_by(Project.updated_at.desc())
        )
    ).all()
    items = [await project_read(project, session) for project in projects]
    return PaginatedProjectsRead(total=len(items), items=items)


@router.post("/projects", response_model=ProjectRead, response_model_by_alias=True, status_code=status.HTTP_201_CREATED)
async def create_project(
    payload: ProjectCreateInput,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ProjectRead:
    workspace = await session.scalar(
        select(Workspace)
        .join(WorkspaceMember, WorkspaceMember.workspace_id == Workspace.id)
        .where(WorkspaceMember.user_id == user.id)
        .order_by(Workspace.created_at.asc())
    )
    if workspace is None:
        raise ApiProblem(409, "WORKSPACE_REQUIRED", "当前账户尚未配置工作空间。")
    project = Project(
        workspace_id=workspace.id,
        created_by=user.id,
        name=payload.name.strip(),
        scenario=payload.scenario.strip(),
        objective=payload.objective.strip(),
        target_users=payload.target_users.strip(),
        core_features=payload.core_features.strip(),
        permission_notes=payload.permission_notes.strip(),
        constraints=payload.constraints.strip(),
        excluded_scope=payload.excluded_scope.strip(),
        technical_preferences=payload.technical_preferences.strip(),
    )
    session.add(project)
    await session.flush()
    requirement = RequirementVersion(
        project_id=project.id,
        version_no=1,
        raw_requirement=payload.raw_requirement.strip(),
        normalized_requirement={"completeness": calculate_completeness(payload.raw_requirement)},
        created_by=user.id,
    )
    session.add(requirement)
    await session.flush()
    project.current_requirement_version_id = requirement.id
    project.updated_at = datetime.now(UTC)
    await session.commit()
    return await project_read(project, session)


@router.get("/projects/{project_id}", response_model=ProjectRead, response_model_by_alias=True)
async def get_project(
    project_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ProjectRead:
    return await project_read(await owned_project(project_id, user, session), session)


@router.get("/projects/{project_id}/requirements", response_model=list[RequirementRead], response_model_by_alias=True)
async def list_requirements(
    project_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> list[RequirementRead]:
    await owned_project(project_id, user, session)
    versions = (
        await session.scalars(
            select(RequirementVersion)
            .where(RequirementVersion.project_id == project_id)
            .order_by(RequirementVersion.version_no.asc())
        )
    ).all()
    return [RequirementRead.model_validate(version) for version in versions]


@router.post("/projects/{project_id}/requirements", response_model=RequirementRead, response_model_by_alias=True)
async def create_requirement(
    project_id: UUID,
    payload: RequirementInput,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> RequirementRead:
    project = await owned_project(project_id, user, session)
    latest = await session.scalar(
        select(RequirementVersion)
        .where(RequirementVersion.project_id == project_id)
        .order_by(RequirementVersion.version_no.desc())
        .limit(1)
    )
    requirement = RequirementVersion(
        project_id=project.id,
        version_no=(latest.version_no + 1) if latest else 1,
        parent_version_id=latest.id if latest else None,
        raw_requirement=payload.raw_requirement.strip(),
        normalized_requirement={"completeness": calculate_completeness(payload.raw_requirement)},
        created_by=user.id,
    )
    session.add(requirement)
    await session.flush()
    project.current_requirement_version_id = requirement.id
    project.updated_at = datetime.now(UTC)
    await session.commit()
    return RequirementRead.model_validate(requirement)


@router.post("/projects/{project_id}/analysis-runs", response_model=RequirementAnalysisRead, response_model_by_alias=True)
async def analyze_requirement(
    project_id: UUID,
    payload: dict[str, UUID],
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> RequirementAnalysisRead:
    project = await owned_project(project_id, user, session)
    version_id = payload.get("requirementVersionId")
    requirement = await session.scalar(
        select(RequirementVersion).where(
            RequirementVersion.id == version_id,
            RequirementVersion.project_id == project.id,
        )
    )
    if requirement is None:
        raise ApiProblem(404, "REQUIREMENT_NOT_FOUND", "找不到待分析的需求版本。")
    completeness = calculate_completeness(requirement.raw_requirement)
    return RequirementAnalysisRead(
        requirement_version_id=requirement.id,
        summary=project.objective or f"围绕{project.scenario}场景构建可验证的产品流程与交付资产。",
        roles=[item for item in ["最终用户", "业务管理员", "平台管理员"] if item],
        included_scope=[item.strip() for item in project.core_features.split("\n") if item.strip()][:5],
        excluded_scope=[item.strip() for item in project.excluded_scope.split("\n") if item.strip()][:5],
        assumptions=["模型配置将用于后续 Agent 生成，所有关键结果需人工确认。"],
        completeness=completeness,
        questions=[
            ClarificationQuestionRead(id="permission", question="不同角色的数据访问范围是否已经明确？", reason="影响接口授权与数据隔离。"),
            ClarificationQuestionRead(id="exception", question="主流程失败或撤销时如何处理？", reason="影响状态机与操作记录。"),
        ],
    )
