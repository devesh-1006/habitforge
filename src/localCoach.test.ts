import { expect, test, vi } from "vitest";
import { askLocalCoach } from "./localCoach";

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
