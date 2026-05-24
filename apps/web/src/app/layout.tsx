import type { Metadata } from "next";
import "@xyflow/react/dist/style.css";

import { Providers } from "@/providers";

import "./globals.css";

export const metadata: Metadata = {
  title: "ReqPilot | 从需求到可验证原型",
  description: "AI 驱动的软件需求分析、系统设计与交互原型生成平台",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
