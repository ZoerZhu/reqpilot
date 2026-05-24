import { describe, expect, it } from "vitest";

import { uiSpecSchema } from "@/lib/ui-spec";

describe("UISpec whitelist", () => {
  it("accepts supported prototype components", () => {
    expect(
      uiSpecSchema.safeParse([
        {
          pageId: "jobs",
          route: "/jobs",
          title: "Jobs",
          roles: ["candidate"],
          components: [{ type: "Button", props: { label: "View", action: "navigate" } }],
        },
      ]).success,
    ).toBe(true);
  });

  it("rejects executable or unknown component types", () => {
    expect(
      uiSpecSchema.safeParse([
        {
          pageId: "unsafe",
          route: "/unsafe",
          title: "Unsafe",
          roles: [],
          components: [{ type: "Script", props: { source: "alert(1)" } }],
        },
      ]).success,
    ).toBe(false);
  });
});
