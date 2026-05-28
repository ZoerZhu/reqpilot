import json

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings
from app.models import GenerationRun, Project, RequirementVersion, User
from app.schemas import ClarificationQuestionRead, RequirementAnalysisRead
from app.services.model_gateway import invoke_model


def calculate_completeness(raw_requirement: str) -> int:
    base = min(48, len(raw_requirement.strip()) // 4)
    signals = ["用户", "流程", "权限", "约束", "页面", "不做", "角色", "数据"]
    return min(92, 24 + base + sum(4 for signal in signals if signal in raw_requirement))


def split_lines(value: str, fallback: list[str]) -> list[str]:
    items = [item.strip(" -\t") for item in value.replace("，", "\n").replace("、", "\n").splitlines() if item.strip()]
    return items[:6] or fallback


def build_fallback_analysis(project: Project, requirement: RequirementVersion) -> RequirementAnalysisRead:
    raw = requirement.raw_requirement
    completeness = calculate_completeness(raw)
    roles = split_lines(project.target_users, ["最终用户", "业务管理员", "平台管理员"])
    included_scope = split_lines(project.core_features, ["需求录入", "结构化分析", "设计产物生成"])
    excluded_scope = split_lines(project.excluded_scope, ["首版暂不处理复杂协同和线上支付"])
    questions = [
        ClarificationQuestionRead(id="permission", question="不同角色的数据访问范围是否已经明确？", reason="影响接口鉴权、列表过滤和数据库隔离。"),
        ClarificationQuestionRead(id="state", question="核心流程是否存在撤回、驳回、取消或超时状态？", reason="影响状态机、历史记录和异常处理。"),
    ]
    if "审批" in raw or "审核" in raw:
        questions.append(ClarificationQuestionRead(id="approval", question="审批通过和驳回后是否允许再次提交？", reason="影响审批记录和重复提交规则。"))
    return RequirementAnalysisRead(
        requirement_version_id=requirement.id,
        summary=project.objective or f"围绕{project.scenario}场景构建可追踪、可迭代的软件设计资产。",
        roles=roles,
        included_scope=included_scope,
        excluded_scope=excluded_scope,
        assumptions=["后续 Agent 将基于当前版本继续生成蓝图、故事、ER、OpenAPI 与原型。"],
        completeness=completeness,
        questions=questions[:5],
    )


async def analyze_with_model_gateway(
    *,
    session: AsyncSession,
    user: User,
    settings: Settings,
    project: Project,
    requirement: RequirementVersion,
) -> RequirementAnalysisRead:
    run = GenerationRun(
        project_id=project.id,
        requirement_version_id=requirement.id,
        status="succeeded",
        requested_by=user.id,
    )
    session.add(run)
    await session.flush()
    fallback = build_fallback_analysis(project, requirement)
    prompt = (
        "你是 ReqPilot 的需求分析 Agent。请从原始需求中提取摘要、角色、范围、排除项、假设和澄清问题。"
        f"\n项目：{project.name}\n场景：{project.scenario}\n需求：{requirement.raw_requirement}"
    )
    invocation = await invoke_model(
        session=session,
        user=user,
        settings=settings,
        run=run,
        node_type="requirement_analysis",
        prompt=prompt,
        fallback_output=fallback.model_dump_json(by_alias=True),
    )
    payload = json.loads(invocation.output_text)
    analysis = RequirementAnalysisRead.model_validate(payload)
    requirement.normalized_requirement = {
        **(requirement.normalized_requirement or {}),
        "summary": analysis.summary,
        "roles": analysis.roles,
        "includedScope": analysis.included_scope,
        "excludedScope": analysis.excluded_scope,
        "assumptions": analysis.assumptions,
        "completeness": analysis.completeness,
        "questions": [question.model_dump(mode="json") for question in analysis.questions],
        "model": {"provider": invocation.provider, "model": invocation.model, "fallbackUsed": invocation.fallback_used},
    }
    return analysis
