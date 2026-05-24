"use client";

import dynamic from "next/dynamic";
import { useState } from "react";

import type { CodeFile } from "@/lib/api/contracts";

const Editor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => <div className="empty" style={{ minHeight: 400 }}>正在载入代码查看器...</div>,
});

export function CodeWorkbench({ files }: { files: CodeFile[] }) {
  const [selectedPath, setSelectedPath] = useState(files[0]?.path);
  const selected = files.find((file) => file.path === selectedPath) ?? files[0];
  if (!selected) return null;

  return (
    <div>
      <p className="tiny" style={{ margin: "0 0 14px" }}>
        确定性 Next.js 骨架预览。生成代码仅供导出和开发检查，不在平台内执行。
      </p>
      <div className="code-shell">
        <div className="code-header">
          {files.map((file) => (
            <button
              className={`code-file ${selected.path === file.path ? "active" : ""}`}
              key={file.path}
              onClick={() => setSelectedPath(file.path)}
            >
              {file.path}
            </button>
          ))}
        </div>
        <Editor
          height="474px"
          language={selected.language}
          value={selected.content}
          theme="vs-dark"
          options={{ readOnly: true, minimap: { enabled: false }, fontSize: 13, padding: { top: 18 } }}
        />
      </div>
    </div>
  );
}
