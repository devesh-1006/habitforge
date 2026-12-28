import { expect, test, vi } from "vitest";
import { askLocalCoach, supportsLocalCoach } from "./localCoach";

test("only requests the loopback chat endpoint and handles failures", async () => {
  const mock = vi.fn().mockResolvedValueOnce(Response.json({ message: { content: "Start small" } }))
    .mockResolvedValueOnce(new Response(null, { status: 503 }));
  vi.stubGlobal("fetch", mock);
  try {
    expect(await askLocalCoach("{}", "Plan?", "")).toBe("Start small");
    expect(mock.mock.calls[0][0]).toBe("http://127.0.0.1:11434/api/chat");
    await expect(askLocalCoach("{}", "Next?", "Start small")).rejects.toThrow();
  } finally {
    vi.unstubAllGlobals();
  }
});

test("rejects errors and malformed responses", async () => {
  const mock = vi.fn()
    .mockRejectedValueOnce(new TypeError("Connection refused"))
    .mockResolvedValueOnce(Response.json({ message: { content: "  " } }))
    .mockResolvedValueOnce(new Response("not JSON"));
  vi.stubGlobal("fetch", mock);
  try {
    for (let i = 0; i < 3; i++) await expect(askLocalCoach("{}", "Plan?", "")).rejects.toThrow();
  } finally { vi.unstubAllGlobals(); }
});

test("a stalled request times out and can be cancelled", async () => {
  const mock = vi.fn(() => new Promise<Response>(() => {}));
  vi.stubGlobal("fetch", mock);
  try {
    await expect(askLocalCoach("{}", "Plan?", "", { timeoutMs: 10 })).rejects.toThrow(/timed out/);
    const controller = new AbortController();
    const request = askLocalCoach("{}", "Plan?", "", { signal: controller.signal });
    controller.abort();
    await expect(request).rejects.toThrow(/cancelled/);
  } finally { vi.unstubAllGlobals(); }
});

test("generative coaching is local-only", () => {
  expect(supportsLocalCoach("localhost")).toBe(true);
  expect(supportsLocalCoach("127.0.0.1")).toBe(true);
  expect(supportsLocalCoach("habitforge.vercel.app")).toBe(false);
});
