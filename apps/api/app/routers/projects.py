from datetime import UTC, datetime
from difflib import SequenceMatcher
from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.database import get_session
from app.core.errors import ApiProblem
from app.dependencies import get_current_user
from app.models import Confirmation, Project, RequirementVersion, User, Workspace, WorkspaceMember
from app.schemas import (
    ConfirmationInput,
    ConfirmationRead,
    PaginatedProjectsRead,
    ProjectCreateInput,
    ProjectRead,
    ProjectUpdateInput,
    RequirementDiffRead,
    RequirementAnalysisRead,
    RequirementInput,
    RequirementRead,
)
from app.services.requirement_analysis import analyze_with_model_gateway, calculate_completeness


router = APIRouter(tags=["projects"])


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
    version_count = await session.scalar(
        select(func.count(RequirementVersion.id)).where(RequirementVersion.project_id == project.id)
    )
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
        requirement_version_count=int(version_count or 0),
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


def requirement_read(version: RequirementVersion, project: Project) -> RequirementRead:
    normalized = version.normalized_requirement or {}
    raw = version.raw_requirement
    return RequirementRead(
        id=version.id,
        project_id=version.project_id,
        version_no=version.version_no,
        raw_requirement=raw,
        parent_version_id=version.parent_version_id,
        completeness=int(normalized.get("completeness", calculate_completeness(raw))),
        word_count=len(raw.strip()),
        is_current=version.id == project.current_requirement_version_id,
        created_at=version.created_at,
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


@router.patch("/projects/{project_id}", response_model=ProjectRead, response_model_by_alias=True)
async def update_project(
    project_id: UUID,
    payload: ProjectUpdateInput,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ProjectRead:
    project = await owned_project(project_id, user, session)
    update = payload.model_dump(exclude_unset=True)
    for field, value in update.items():
        if value is None:
            continue
        setattr(project, field, value.strip() if isinstance(value, str) else value)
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
    project = await owned_project(project_id, user, session)
    return [requirement_read(version, project) for version in versions]


@router.get("/projects/{project_id}/requirements/{requirement_id}", response_model=RequirementRead, response_model_by_alias=True)
async def get_requirement(
    project_id: UUID,
    requirement_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> RequirementRead:
    project = await owned_project(project_id, user, session)
    version = await session.scalar(
        select(RequirementVersion).where(RequirementVersion.project_id == project.id, RequirementVersion.id == requirement_id)
    )
    if version is None:
        raise ApiProblem(404, "REQUIREMENT_NOT_FOUND", "找不到该需求版本。")
    return requirement_read(version, project)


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
    return requirement_read(requirement, project)


@router.post("/projects/{project_id}/requirements/{requirement_id}/activate", response_model=ProjectRead, response_model_by_alias=True)
async def activate_requirement(
    project_id: UUID,
    requirement_id: UUID,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ProjectRead:
    project = await owned_project(project_id, user, session)
    version = await session.scalar(
        select(RequirementVersion).where(RequirementVersion.project_id == project.id, RequirementVersion.id == requirement_id)
    )
    if version is None:
        raise ApiProblem(404, "REQUIREMENT_NOT_FOUND", "找不到该需求版本。")
    project.current_requirement_version_id = version.id
    project.updated_at = datetime.now(UTC)
    await session.commit()
    return await project_read(project, session)


@router.get("/projects/{project_id}/requirement-diff", response_model=RequirementDiffRead, response_model_by_alias=True)
async def diff_requirements(
    project_id: UUID,
    from_version_id: Annotated[UUID, Query(alias="fromVersionId")],
    to_version_id: Annotated[UUID, Query(alias="toVersionId")],
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> RequirementDiffRead:
    await owned_project(project_id, user, session)
    versions = (
        await session.scalars(
            select(RequirementVersion).where(
                RequirementVersion.project_id == project_id,
                RequirementVersion.id.in_([from_version_id, to_version_id]),
            )
        )
    ).all()
    version_map = {version.id: version for version in versions}
    before = version_map.get(from_version_id)
    after = version_map.get(to_version_id)
    if before is None or after is None:
        raise ApiProblem(404, "REQUIREMENT_NOT_FOUND", "找不到用于比较的需求版本。")
    before_lines = before.raw_requirement.splitlines()
    after_lines = after.raw_requirement.splitlines()
    matcher = SequenceMatcher(a=before_lines, b=after_lines)
    added: list[str] = []
    removed: list[str] = []
    for tag, i1, i2, j1, j2 in matcher.get_opcodes():
        if tag in {"replace", "delete"}:
            removed.extend(before_lines[i1:i2])
        if tag in {"replace", "insert"}:
            added.extend(after_lines[j1:j2])
    return RequirementDiffRead(
        from_version_id=before.id,
        to_version_id=after.id,
        from_version_no=before.version_no,
        to_version_no=after.version_no,
        added_lines=added[:20],
        removed_lines=removed[:20],
        unchanged_ratio=round(matcher.ratio(), 3),
    )


@router.post("/projects/{project_id}/analysis-runs", response_model=RequirementAnalysisRead, response_model_by_alias=True)
async def analyze_requirement(
    project_id: UUID,
    payload: dict[str, UUID],
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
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
    analysis = await analyze_with_model_gateway(
        session=session,
        user=user,
        settings=settings,
        project=project,
        requirement=requirement,
    )
    await session.commit()
    return analysis


@router.post("/projects/{project_id}/confirmations", response_model=ConfirmationRead, response_model_by_alias=True)
async def create_confirmation(
    project_id: UUID,
    payload: ConfirmationInput,
    user: Annotated[User, Depends(get_current_user)],
    session: Annotated[AsyncSession, Depends(get_session)],
) -> ConfirmationRead:
    project = await owned_project(project_id, user, session)
    version = await session.scalar(
        select(RequirementVersion).where(
            RequirementVersion.id == payload.requirement_version_id,
            RequirementVersion.project_id == project.id,
        )
    )
    if version is None:
        raise ApiProblem(404, "REQUIREMENT_NOT_FOUND", "找不到待确认的需求版本。")
    confirmation = Confirmation(
        project_id=project.id,
        requirement_version_id=version.id,
        gate=payload.gate,
        snapshot={"answers": payload.answers, "requirementVersionNo": version.version_no},
        confirmed_by=user.id,
    )
    session.add(confirmation)
    await session.commit()
    return ConfirmationRead(
        id=confirmation.id,
        project_id=project.id,
        gate=confirmation.gate,
        requirement_version_id=version.id,
        answers=payload.answers,
        confirmed_at=confirmation.confirmed_at,
    )
