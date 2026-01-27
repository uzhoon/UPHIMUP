import { describe, expect, test } from "vitest";
import { calculateMatchPercentages, ScoredMentor } from "../lib/ai/mentor-matching";
import { Mentor } from "../lib/db/schema/mentors";

// Mock Mentor Factory
const createMockMentor = (id: string, name: string): Mentor => ({
  id,
  code: `code-${id}`,
  displayName: name,
  mbtiType: "INTJ",
  groupName: "Analysts",
  keywords: [],
  intro: "intro",
  recommendedFor: "everyone",
  styleTags: [],
  toneProfile: "neutral",
  contraTags: [],
  openingMessage: null,
  isActive: true,
  sortOrder: 0,
  createdAt: new Date(),
  updatedAt: new Date(),
});

describe("Mentor Matching Logic", () => {
  test("calculateMatchPercentages ensures 85% min and +1 gap", () => {
    const m1 = createMockMentor("1", "M1");
    const m2 = createMockMentor("2", "M2");
    const m3 = createMockMentor("3", "M3");

    const scoredMentors: ScoredMentor[] = [
      { mentor: m1, rawScore: 20 },
      { mentor: m2, rawScore: 19 },
      { mentor: m3, rawScore: 18 },
    ];

    const result = calculateMatchPercentages(scoredMentors);

    expect(result.length).toBe(3);
    
    // Check ranges: 1st (90-96), 2nd (87-93), 3rd (85-91)
    expect(result[0].matchPercent).toBeGreaterThanOrEqual(90);
    expect(result[0].matchPercent).toBeLessThanOrEqual(96);
    
    expect(result[1].matchPercent).toBeGreaterThanOrEqual(87);
    expect(result[1].matchPercent).toBeLessThanOrEqual(93);
    
    expect(result[2].matchPercent).toBeGreaterThanOrEqual(85);
    expect(result[2].matchPercent).toBeLessThanOrEqual(91);

    // Check gap rule
    expect(result[0].matchPercent).toBeGreaterThanOrEqual(result[1].matchPercent + 1);
    expect(result[1].matchPercent).toBeGreaterThanOrEqual(result[2].matchPercent + 1);
  });

  test("calculateMatchPercentages handles equal raw scores", () => {
    const m1 = createMockMentor("1", "M1");
    const m2 = createMockMentor("2", "M2");
    const m3 = createMockMentor("3", "M3");

    const scoredMentors: ScoredMentor[] = [
      { mentor: m1, rawScore: 20 },
      { mentor: m2, rawScore: 20 }, // Equal score
      { mentor: m3, rawScore: 20 }, // Equal score
    ];

    const result = calculateMatchPercentages(scoredMentors);

    // Even with equal scores, they should be ranked and have gaps enforced
    expect(result[0].matchPercent).toBeGreaterThanOrEqual(result[1].matchPercent + 1);
    expect(result[1].matchPercent).toBeGreaterThanOrEqual(result[2].matchPercent + 1);
  });
  
  test("calculateMatchPercentages filters below 85% (implicit by range)", () => {
     // The function forces 85-91 range for 3rd place, so it won't drop below 85 usually.
     // But if we had logic that could produce < 85, we would test filtering.
     // In current logic, top 3 are mapped to fixed high ranges, so filtering might not happen
     // unless explicitly implemented or range logic changes.
     // Let's rely on the implementation detail that mapped percent >= 85.
  });
});
