"use client";

import { useEffect, useRef, useState } from "react";

export function MermaidArtifactView({ source }: { source: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    let active = true;
    async function render() {
      try {
        const mermaid = (await import("mermaid")).default;
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: "strict",
          theme: "neutral",
          fontFamily: "Inter, PingFang SC, sans-serif",
        });
        const result = await mermaid.render(`mermaid-${crypto.randomUUID()}`, source);
        if (active && container.current) {
          container.current.innerHTML = result.svg;
          setError(undefined);
        }
      } catch {
        if (active) setError("图表语法无法渲染，已保留 Mermaid 源码。");
      }
    }
    void render();
    return () => {
      active = false;
    };
  }, [source]);

  return (
    <>
      <div className="diagram" ref={container}>
        {error ? <p className="error-text">{error}</p> : <span className="tiny">正在渲染图表...</span>}
      </div>
      <details style={{ marginTop: 12 }}>
        <summary className="tiny">查看 Mermaid 源码</summary>
        <pre className="code-shell" style={{ marginTop: 10, padding: 16, fontSize: 12 }}>{source}</pre>
      </details>
    </>
  );
}
