"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button, Field, GlassCard, Input, Textarea } from "@/components/ui";
import { api } from "@/lib/api/client";
import { recruitmentRequirement } from "@/lib/api/mock-client";
import { useCreateProject } from "@/lib/hooks/queries";

const projectSchema = z.object({
  name: z.string().min(3, "项目名称至少 3 个字符"),
  scenario: z.string().min(2, "请选择或填写场景"),
  rawRequirement: z.string().min(30, "请至少描述 30 个字符，说明角色、流程或约束"),
});

type ProjectValues = z.infer<typeof projectSchema>;

const templates = [
  { scenario: "校园招聘", name: "校园招聘简历投递系统", requirement: recruitmentRequirement },
  { scenario: "工单管理", name: "企业内部工单平台", requirement: "设计企业内部 IT 工单平台。员工创建工单，服务台分配处理人并跟踪 SLA，管理员配置分类和优先级。需要保留状态历史与评价记录。" },
  { scenario: "图书借阅", name: "校园图书借阅系统", requirement: "构建校园图书借阅系统。学生检索和借阅图书，管理员入库并处理归还，逾期产生提醒。首版不处理线上支付。" },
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
      const project = await createProject.mutateAsync({ name: values.name, scenario: values.scenario });
      await api.requirements.create(project.id, values.rawRequirement);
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
          <Field label="原始需求" error={errors.rawRequirement?.message}>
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
