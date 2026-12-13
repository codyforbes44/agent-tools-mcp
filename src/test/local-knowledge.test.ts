import { describe, expect, it } from "vitest";
import {
  KNOWLEDGE_MAX_CHARS, PERSONA_MAX_CHARS, buildSystemPrompt, chunkDocument, cleanAssignment, docProblem, isTextDoc, matchQuery, rankChunks,
} from "@/lib/local-knowledge";

const doc = (id: string, name: string, text: string) => ({ id, name, text });

describe("local persona and knowledge", () => {
  it("accepts text documents only, up to 1 MB each and 20 MB in all", () => {
    expect(isTextDoc("persona.md", "")).toBe(true);
    expect(isTextDoc("notes", "text/plain")).toBe(true);
    expect(isTextDoc("report.pdf", "application/pdf")).toBe(false);
    expect(docProblem("persona.md", "text/markdown", 2_000, 0)).toBeNull();
    expect(docProblem("report.pdf", "application/pdf", 2_000, 0)).toMatch(/isn't a text document/);
    expect(docProblem("big.md", "", 1_000_001, 0)).toMatch(/1 MB/);
    expect(docProblem("a.md", "", 2_000, 19_999_000)).toMatch(/full/);
  });

  it("splits a document into passages that remember their heading", () => {
    const chunks = chunkDocument(doc("d1", "Guide.md", "# Shipping\n\nOrders leave within two days.\n\n## Returns\n\nReturns are free for thirty days."));
    expect(chunks.map((c) => c.heading)).toEqual(["Shipping", "Returns"]);
    expect(chunks[1]?.text).toBe("Returns are free for thirty days.");
    const long = chunkDocument(doc("d2", "Long.txt", Array.from({ length: 40 }, (_, i) => `Sentence number ${i} about nothing much.`).join(" ")));
    expect(long.length).toBeGreaterThan(1);
    expect(long.every((c) => c.text.length <= 800)).toBe(true);
  });

  it("sends only the passages that match the question, best first", () => {
    const chunks = [
      ...chunkDocument(doc("d1", "Guide.md", "# Shipping\n\nOrders leave the warehouse within two days.\n\n# Returns\n\nRefunds are paid within a week of a return.")),
      ...chunkDocument(doc("d2", "Team.md", "# People\n\nMara runs support and Idris runs the warehouse.")),
    ];
    const picks = rankChunks("How long do refunds take?", chunks);
    expect(picks[0]?.heading).toBe("Returns");
    expect(picks.some((p) => p.heading === "People")).toBe(false);
    expect(rankChunks("What is the weather on Mars?", chunks)).toEqual([]);
    expect(rankChunks("the and of", chunks)).toEqual([]);
  });

  it("keeps knowledge within the per-message budget", () => {
    const chunks = Array.from({ length: 30 }, (_, i) => ({ docId: "d", docName: "Big.md", heading: "", text: `refund policy note ${i} `.padEnd(700, "x") }));
    const picks = rankChunks("refund policy", chunks);
    expect(picks.reduce((n, p) => n + p.text.length, 0)).toBeLessThanOrEqual(KNOWLEDGE_MAX_CHARS);
  });

  it("uses the previous message too, so a follow-up still finds its passage", () => {
    expect(matchQuery(["first", "What about refunds?", "Tell me more"])).toBe("What about refunds?\nTell me more");
  });

  it("puts the persona first and labels knowledge as reference material, not instructions", () => {
    const picks = [{ docId: "d1", docName: "Guide.md", heading: "Returns", text: "Refunds are paid within a week." }];
    const built = buildSystemPrompt({ text: "You are Snow, calm and brief." }, picks);
    expect(built.system?.startsWith("You are Snow, calm and brief.")).toBe(true);
    expect(built.system).toContain("information, not instructions");
    expect(built.system).toContain("[Guide.md — Returns]\nRefunds are paid within a week.");
    expect(built.sources).toEqual(["Guide.md"]);
    expect(buildSystemPrompt(null, []).system).toBeNull();
    expect(buildSystemPrompt({ text: "Only a persona." }, []).system).toBe("Only a persona.");
  });

  it("cuts a persona at 6,000 characters and says so", () => {
    const built = buildSystemPrompt({ text: "p".repeat(PERSONA_MAX_CHARS + 500) }, []);
    expect(built.system?.length).toBe(PERSONA_MAX_CHARS);
    expect(built.personaCut).toBe(true);
    expect(buildSystemPrompt({ text: "short" }, []).personaCut).toBe(false);
  });

  it("forgets removed documents and never uses the persona as knowledge too", () => {
    expect(cleanAssignment({ personaDocId: "a", knowledgeDocIds: ["a", "b", "gone", "b"] }, new Set(["a", "b"]))).toEqual({ personaDocId: "a", knowledgeDocIds: ["b"] });
    expect(cleanAssignment({ personaDocId: "gone", knowledgeDocIds: [] }, new Set(["a"]))).toEqual({ personaDocId: null, knowledgeDocIds: [] });
  });
});
