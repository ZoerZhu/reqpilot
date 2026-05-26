"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button, Field, GlassCard, Input, Textarea } from "@/components/ui";
import { recruitmentRequirement } from "@/lib/api/mock-client";
import { useCreateProject } from "@/lib/hooks/queries";

const projectSchema = z.object({
  name: z.string().min(3, "项目名称至少 3 个字符"),
  scenario: z.string().min(2, "请选择或填写场景"),
  objective: z.string().min(10, "请说明项目目标"),
  targetUsers: z.string().min(2, "请说明目标用户"),
  coreFeatures: z.string().min(10, "请列出核心功能"),
  permissionNotes: z.string().min(5, "请说明角色权限或数据隔离要求"),
  constraints: z.string().min(5, "请说明关键约束"),
  excludedScope: z.string().min(2, "请明确暂不实现的范围"),
  technicalPreferences: z.string().max(2000),
  rawRequirement: z.string().min(30, "请至少描述 30 个字符，说明角色、流程或约束"),
});

type ProjectValues = z.infer<typeof projectSchema>;

const templates = [
  {
    scenario: "校园招聘",
    name: "校园招聘简历投递系统",
    objective: "帮助学生投递职位并跟踪进度，帮助 HR 管理招聘流程。",
    targetUsers: "求职学生、企业 HR、平台管理员",
    coreFeatures: "简历维护\n职位发布与检索\n职位投递与阶段推进\n企业认证",
    permissionNotes: "学生只查看自己的简历与投递；HR 仅查看所属企业候选人；管理员审核企业。",
    constraints: "禁止重复投递；所有阶段变化保留审计历史；企业认证后方可发布职位。",
    excludedScope: "在线笔试\n即时聊天\n薪资结算",
    technicalPreferences: "生成 Next.js 页面骨架与 PostgreSQL 数据设计",
    rawRequirement: recruitmentRequirement,
  },
  {
    scenario: "工单管理",
    name: "企业内部工单平台",
    objective: "统一受理员工 IT 问题并量化服务处理质量。",
    targetUsers: "普通员工、服务台处理人、系统管理员",
    coreFeatures: "工单提交\n分配与流转\nSLA 计时\n处理评价",
    permissionNotes: "员工只查看本人提交工单；处理人访问被分配工单；管理员维护分类。",
    constraints: "保留状态历史；超时必须标记；附件需要权限校验。",
    excludedScope: "实时客服聊天\n自动扣费",
    technicalPreferences: "生成响应式 Web 管理界面",
    rawRequirement: "设计企业内部 IT 工单平台。员工创建工单，服务台分配处理人并跟踪 SLA，管理员配置分类和优先级。需要保留状态历史与评价记录。",
  },
  {
    scenario: "图书借阅",
    name: "校园图书借阅系统",
    objective: "提升校园图书查询、借阅和归还管理效率。",
    targetUsers: "学生读者、图书管理员",
    coreFeatures: "馆藏检索\n预约与借阅\n归还登记\n逾期提醒",
    permissionNotes: "学生访问自身借阅记录；管理员维护馆藏和借阅状态。",
    constraints: "库存不得为负；逾期记录不可删除；借阅上限可配置。",
    excludedScope: "线上支付\n跨校互借",
    technicalPreferences: "优先桌面端管理体验",
    rawRequirement: "构建校园图书借阅系统。学生检索和借阅图书，管理员入库并处理归还，逾期产生提醒。首版不处理线上支付。",
  },
];

export function NewProjectScreen() {
  const router = useRouter();
  const createProject = useCreateProject();
  const [selectedTemplate, setSelectedTemplate] = useState(0);
  const [requestError, setRequestError] = useState<string>();
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ProjectValues>({ resolver: zodResolver(projectSchema), defaultValues: templates[0] });

  async function submit(values: ProjectValues) {
    setRequestError(undefined);
    try {
      const project = await createProject.mutateAsync(values);
      router.push(`/projects/${project.id}/requirements`);
    } catch (error) {
      setRequestError(error instanceof Error ? error.message : "项目创建失败");
    }
  }

  return (
    <section className="screen">
      <header className="screen-header">
        <div>
          <p className="tiny">新建项目</p>
          <h1>描述你的产品想法</h1>
          <p className="muted">先保存原始需求版本，再进行结构化分析和范围确认。</p>
        </div>
      </header>
      <GlassCard strong>
        <p className="section-title">选择起点</p>
        <div className="template-grid">
          {templates.map((template, index) => (
            <button
              className={`template ${selectedTemplate === index ? "selected" : ""}`}
              key={template.scenario}
              type="button"
              onClick={() => {
                setSelectedTemplate(index);
                reset(template);
              }}
            >
              <strong>{template.scenario}</strong>
              <p className="tiny" style={{ marginTop: 8 }}>{template.name}</p>
            </button>
          ))}
        </div>
        <form className="auth-form" onSubmit={handleSubmit(submit)}>
          <div className="two-col">
            <Field label="项目名称" error={errors.name?.message}>
              <Input {...register("name")} />
            </Field>
            <Field label="业务场景" error={errors.scenario?.message}>
              <Input {...register("scenario")} />
            </Field>
          </div>
          <Field label="项目目标" error={errors.objective?.message}>
            <Textarea {...register("objective")} />
          </Field>
          <div className="two-col">
            <Field label="目标用户与角色" error={errors.targetUsers?.message}>
              <Textarea {...register("targetUsers")} />
            </Field>
            <Field label="核心功能（一行一项）" error={errors.coreFeatures?.message}>
              <Textarea {...register("coreFeatures")} />
            </Field>
          </div>
          <div className="two-col">
            <Field label="权限与数据隔离" error={errors.permissionNotes?.message}>
              <Textarea {...register("permissionNotes")} />
            </Field>
            <Field label="业务规则与关键约束" error={errors.constraints?.message}>
              <Textarea {...register("constraints")} />
            </Field>
          </div>
          <div className="two-col">
            <Field label="暂不实现的范围" error={errors.excludedScope?.message}>
              <Textarea {...register("excludedScope")} />
            </Field>
            <Field label="技术或交付偏好" error={errors.technicalPreferences?.message}>
              <Textarea {...register("technicalPreferences")} />
            </Field>
          </div>
          <Field label="完整需求补充" error={errors.rawRequirement?.message}>
            <Textarea {...register("rawRequirement")} />
          </Field>
          {requestError ? <p className="error-text">{requestError}</p> : null}
          <div className="action-row">
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "正在创建..." : "保存并进入需求分析"}
            </Button>
            <p className="tiny">请勿输入真实密码、证件号或未脱敏企业信息。</p>
          </div>
        </form>
      </GlassCard>
    </section>
  );
}
