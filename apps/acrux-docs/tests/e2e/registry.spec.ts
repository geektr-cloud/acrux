import { expect, test } from "@playwright/test";

test("registry JSON 与文档产物一起发布", async ({ request }) => {
  for (const name of ["base", "display", "fields", "page", "actions", "auth"]) {
    const response = await request.get(`/r/acrux-ui/v0/${name}.json`);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body.name).toBe(name);
    expect(Array.isArray(body.files)).toBe(true);
  }
});
