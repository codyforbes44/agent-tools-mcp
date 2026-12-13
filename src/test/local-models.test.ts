import { describe, expect, it } from "vitest";
import { formatBytes, ollamaErrorHint, originsCommand, parseChatChunk, parseOllamaTags, trimHistory } from "@/lib/local-models";

describe("local models", () => {
  it("lists each installed model with its details, sorted by name", () => {
    const models = parseOllamaTags({ models: [
      { name: "qwen3:1.7b", size: 1_400_000_000, modified_at: "2026-12-10T00:00:00Z", details: { family: "qwen3", parameter_size: "1.7B", quantization_level: "Q4_K_M" } },
      { name: "nomic-embed-text:latest", size: 274_000_000, details: { family: "nomic-bert" } },
      { size: 5 }, "junk",
    ] });
    expect(models.map((m) => m.name)).toEqual(["nomic-embed-text:latest", "qwen3:1.7b"]);
    expect(models[1]).toMatchObject({ family: "qwen3", parameterSize: "1.7B", size: 1_400_000_000, chat: true });
    expect(parseOllamaTags(null)).toEqual([]);
    expect(parseOllamaTags({ models: "x" })).toEqual([]);
  });
  it("offers Run only for chat models", () => {
    const [embed] = parseOllamaTags({ models: [{ name: "nomic-embed-text", details: { family: "nomic-bert" } }] });
    expect(embed?.chat).toBe(false);
  });
  it("shows sizes the way Ollama does", () => {
    expect(formatBytes(1_400_000_000)).toBe("1.4 GB");
    expect(formatBytes(274_000_000)).toBe("274 MB");
    expect(formatBytes(0)).toBe("—");
  });
  it("trims long conversations to the newest turns, starting with the owner's message", () => {
    const msgs = Array.from({ length: 30 }, (_, i) => ({ role: i % 2 === 0 ? "user" as const : "assistant" as const, content: `m${i}` }));
    const kept = trimHistory(msgs, 5);
    expect(kept.map((m) => m.content)).toEqual(["m26", "m27", "m28", "m29"]);
    const big = [{ role: "user" as const, content: "a".repeat(50) }, { role: "assistant" as const, content: "b".repeat(50) }, { role: "user" as const, content: "c".repeat(50) }];
    expect(trimHistory(big, 20, 60).map((m) => m.content[0])).toEqual(["c"]);
    expect(trimHistory([{ role: "user", content: "x".repeat(100) }], 20, 10)).toHaveLength(1);
  });
  it("reads streamed reply lines and errors", () => {
    expect(parseChatChunk('{"message":{"role":"assistant","content":"Hi"},"done":false}')).toEqual({ content: "Hi", done: false, error: null });
    expect(parseChatChunk('{"done":true}').done).toBe(true);
    expect(parseChatChunk('{"error":"model not found"}')).toEqual({ content: "", done: true, error: "model not found" });
    expect(parseChatChunk("not json").content).toBe("");
  });
  it("gives the setup command for the Hub's address and explains failures", () => {
    expect(originsCommand("https://tah.3bi.io")).toBe('setx OLLAMA_ORIGINS "https://tah.3bi.io"');
    expect(originsCommand("https://preview.example")).toBe('setx OLLAMA_ORIGINS "https://tah.3bi.io,https://preview.example"');
    expect(originsCommand("http://localhost:8080")).toBe('setx OLLAMA_ORIGINS "https://tah.3bi.io"');
    expect(ollamaErrorHint(null)).toMatch(/Couldn't reach Ollama/);
    expect(ollamaErrorHint(403)).toMatch(/refused/);
  });
});
