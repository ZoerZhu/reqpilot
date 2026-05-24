"use client";

import type { UiPageSpec } from "@/lib/api/contracts";
import { uiPageSpecSchema } from "@/lib/ui-spec";

export function UISchemaRenderer({ page, onNavigate }: { page: UiPageSpec; onNavigate: (target: string) => void }) {
  const result = uiPageSpecSchema.safeParse(page);
  if (!result.success) {
    return <p className="error-text">此页面包含未允许的组件类型，无法安全预览。</p>;
  }

  return (
    <section className="prototype-screen" aria-label={`${page.title} 原型预览`}>
      {result.data.components.map((component, index) => {
        switch (component.type) {
          case "PageHeader":
            return (
              <header key={index} style={{ marginBottom: 17 }}>
                <h3 style={{ margin: "0 0 7px", fontSize: 22, letterSpacing: "-.04em" }}>{component.props.title}</h3>
                {component.props.subtitle ? <p className="tiny">{component.props.subtitle}</p> : null}
              </header>
            );
          case "StatCard":
            return (
              <div className="metric" key={index} style={{ width: 150, marginBottom: 12 }}>
                <span className="tiny">{component.props.label}</span>
                <strong className="metric-value">{component.props.value}</strong>
              </div>
            );
          case "DataTable":
            return (
              <div key={index}>
                <table className="prototype-table">
                  <thead><tr>{component.props.columns.map((column) => <th key={column}>{column}</th>)}</tr></thead>
                  <tbody>
                    {component.props.rows.map((row, rowIndex) => (
                      <tr key={rowIndex}>{row.map((cell) => <td key={cell}>{cell}</td>)}</tr>
                    ))}
                  </tbody>
                </table>
                <span className="badge">{component.props.dataSource}</span>
              </div>
            );
          case "StatusBadge":
            return <span className={`badge badge-${component.props.tone}`} key={index}>{component.props.label}</span>;
          case "DetailPanel":
            return (
              <div className="list" key={index} style={{ margin: "15px 0" }}>
                {component.props.rows.map((row) => (
                  <div className="list-row between" key={row.label}><span className="tiny">{row.label}</span><span>{row.value}</span></div>
                ))}
              </div>
            );
          case "Button":
            return (
              <button
                className="btn btn-primary"
                key={index}
                style={{ marginTop: 15 }}
                onClick={() => component.props.target && onNavigate(component.props.target)}
              >
                {component.props.label}
              </button>
            );
          case "Form":
            return (
              <form className="list" key={index} style={{ marginTop: 16 }}>
                {component.props.fields.map((field) => <input className="input" placeholder={field} key={field} readOnly />)}
                <button className="btn btn-primary" type="button">{component.props.submitLabel}</button>
              </form>
            );
          case "KanbanBoard":
            return (
              <div className="kanban" key={index}>
                {component.props.columns.map((column) => (
                  <div className="kanban-column" key={column.name}>
                    <strong className="tiny">{column.name}</strong>
                    {column.cards.map((card) => <div className="kanban-card" key={card}>{card}</div>)}
                  </div>
                ))}
              </div>
            );
        }
      })}
    </section>
  );
}
