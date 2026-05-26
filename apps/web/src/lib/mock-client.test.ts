import { beforeEach, describe, expect, it } from "vitest";

import { mockApi } from "@/lib/api/mock-client";

describe("Mock account project isolation", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("does not show seeded projects to a newly registered user", async () => {
    await mockApi.auth.register("新用户", "new@example.com", "password123");

    const projects = await mockApi.projects.list();
    expect(projects.items).toEqual([]);
  });
});
