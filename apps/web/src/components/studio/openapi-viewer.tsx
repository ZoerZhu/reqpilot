import type { GeneratedOpenApi } from "@/lib/api/contracts";

export function OpenAPIViewer({ specification }: { specification: GeneratedOpenApi }) {
  return (
    <div>
      <div className="between" style={{ marginBottom: 17 }}>
        <div>
          <h2 className="section-title" style={{ marginBottom: 5 }}>{specification.title}</h2>
          <p className="tiny">生成业务 API / OpenAPI {specification.version} · 与 ReqPilot 平台 API 分离</p>
        </div>
        <span className="badge badge-success">Validated</span>
      </div>
      <div className="list-row" style={{ padding: 0, overflow: "hidden", marginBottom: 18 }}>
        {specification.operations.map((operation) => (
          <div className="api-row" key={`${operation.method}-${operation.path}`}>
            <span className="method">{operation.method}</span>
            <code>{operation.path}</code>
            <span>{operation.summary}</span>
            <span className="tiny">{operation.role}</span>
          </div>
        ))}
      </div>
      <div className="code-shell">
        <div className="code-header"><span className="code-file active">openapi.yaml</span></div>
        <pre style={{ padding: 17, margin: 0, overflowX: "auto", fontSize: 12, lineHeight: 1.6 }}>{specification.yaml}</pre>
      </div>
    </div>
  );
}
