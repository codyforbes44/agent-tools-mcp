import { describe, it, expect } from "vitest";
import { companionSpeaker, parseTranscript, pullPrompt } from "@/lib/transcript-parse";

const base = new Date("2026-11-29T00:00:00Z");

describe("parseTranscript", () => {
  it("splits speaker-tagged lines with timestamps", () => {
    const r = parseTranscript("[2026-11-29T13:00:00Z] Cody: Hi Ani\n[2026-11-29T13:00:05Z] Ani: Hey Cody", "Ani", base);
    expect(r).toEqual([
      { speaker: "Cody", spoken_at: "2026-11-29T13:00:00.000Z", text: "Hi Ani" },
      { speaker: "Ani", spoken_at: "2026-11-29T13:00:05.000Z", text: "Hey Cody" },
    ]);
  });
  it("reads clock-only times against the base day", () => {
    expect(parseTranscript("[1:05 pm] Cody: lunch?", "Ani", base)[0]!.spoken_at).toBe("2026-11-29T13:05:00.000Z");
  });
  it("joins continuation lines to the previous speaker", () => {
    const r = parseTranscript("Ani: first\nsecond line", "Ani", base);
    expect(r).toHaveLength(1);
    expect(r[0]!.text).toBe("first\nsecond line");
  });
  it("keeps untagged text as one entry by the fallback speaker", () => {
    const r = parseTranscript("Recap of today.\nWe planned the week.", "Ani", base);
    expect(r).toEqual([{ speaker: "Ani", spoken_at: null, text: "Recap of today.\nWe planned the week." }]);
  });
});

describe("companion naming", () => {
  it("asks each companion for a transcript under its own name", () => {
    expect(pullPrompt("Asami")).toContain('"Asami" for you');
    expect(pullPrompt("Ani")).toContain('"Ani" for you');
    expect(pullPrompt("Asami")).not.toContain("Ani");
  });
  it("labels unattributed text with the server's name", () => {
    const r = parseTranscript("Recap of today.", companionSpeaker("Asami"), new Date("2026-12-12T00:00:00Z"));
    expect(r[0]!.speaker).toBe("Asami");
  });
  it("cleans names that cannot be a speaker label", () => {
    expect(companionSpeaker("Asami: (beta)")).toBe("Asami beta");
    expect(companionSpeaker("***")).toBe("Companion");
  });
});
