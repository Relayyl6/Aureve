import { afterEach, describe, expect, it } from "vitest";
import {
  clearAiMemory,
  formatAiMemoryForPrompt,
  listAiMemory,
  recordAiMemory,
} from "@/lib/db/ai-memory-db";

const TEST_UID = "usr_test_memory_1234567890abcdef";

describe("AI persistent SQLite memory", () => {
  afterEach(() => {
    clearAiMemory(TEST_UID);
  });

  it("persists memories across different designs/sessions and formats prompt context chronologically", () => {
    recordAiMemory(TEST_UID, {
      designId: "design_living_1",
      roomName: "Parlour",
      themeName: "Quiet Luxury",
      role: "action",
      summary: "Built a travertine coffee table and swapped sofa to ivory boucle",
      actions: ["Add Travertine Table", "Set sofa upholstery to Ivory Bouclé"],
    });
    recordAiMemory(TEST_UID, {
      designId: "design_bed_2",
      roomName: "Single Bedroom",
      themeName: "Anime & Manga Atelier",
      role: "user",
      summary: "Keep warm brass lighting across all my rooms",
    });

    const all = listAiMemory(TEST_UID, { limit: 20 });
    expect(all).toHaveLength(2);

    // Design-scoped query returns only that design's entry
    const bedOnly = listAiMemory(TEST_UID, { designId: "design_bed_2" });
    expect(bedOnly).toHaveLength(1);
    expect(bedOnly[0]?.roomName).toBe("Single Bedroom");

    const promptBlock = formatAiMemoryForPrompt(all);
    expect(promptBlock).toContain("PERSISTENT STUDIO MEMORY");
    expect(promptBlock).toContain("travertine coffee table");
    expect(promptBlock).toContain("warm brass lighting");
  });

  it("clears memories cleanly per user", () => {
    recordAiMemory(TEST_UID, {
      role: "action",
      summary: "Painted feature wall burgundy",
    });
    expect(listAiMemory(TEST_UID).length).toBe(1);
    const deleted = clearAiMemory(TEST_UID);
    expect(deleted).toBe(1);
    expect(listAiMemory(TEST_UID)).toHaveLength(0);
  });
});
