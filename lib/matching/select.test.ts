import { describe, expect, it } from "vitest";
import {
  type Candidate,
  dueDateFor,
  eligibleReviewers,
  normaliseInstitution,
  pickReviewers,
  SCORE_LABEL,
  sharesInstitution,
} from "./select";

const HEALTH = "discipline-health";
const LAW = "discipline-law";

function candidate(id: string, overrides: Partial<Candidate> = {}): Candidate {
  return { id, institution: `Uni ${id}`, disciplineIds: [HEALTH], load: 0, ...overrides };
}

const paper = { disciplineId: HEALTH as string | null, institutions: ["University of Lagos"] };

/** Ties broken in the order given, so the preference rules are what is tested. */
const inOrder = () => {
  let i = 0;
  return () => i++;
};

describe("institutions", () => {
  it("treats differently typed names of one place as the same", () => {
    expect(normaliseInstitution("  University of LAGOS. ")).toBe("university of lagos");
    expect(normaliseInstitution("Université Cheikh Anta Diop")).toBe("universite cheikh anta diop");
    expect(normaliseInstitution("Arts & Sciences")).toBe("arts and sciences");
    expect(normaliseInstitution("")).toBeNull();
    expect(sharesInstitution("university of lagos", ["University of Lagos"])).toBe(true);
    // Somebody with no institution never conflicts.
    expect(sharesInstitution(null, ["University of Lagos"])).toBe(false);
  });
});

describe("who may review a paper", () => {
  it("never the author, nor anyone already asked", () => {
    const result = eligibleReviewers({
      candidates: [candidate("author"), candidate("declined"), candidate("free")],
      excludedIds: ["author", "declined"],
      maxLoad: 3,
    });
    expect(result.map((c) => c.id)).toEqual(["free"]);
  });

  it("never someone whose workload in the conference is full", () => {
    const result = eligibleReviewers({
      candidates: [candidate("full", { load: 3 }), candidate("room", { load: 2 })],
      excludedIds: [],
      maxLoad: 3,
    });
    expect(result.map((c) => c.id)).toEqual(["room"]);
  });

  it("anyone else, whatever their discipline or institution", () => {
    const result = eligibleReviewers({
      candidates: [
        candidate("law", { disciplineIds: [LAW] }),
        candidate("colleague", { institution: "University of Lagos" }),
      ],
      excludedIds: [],
      maxLoad: 3,
    });
    expect(result.map((c) => c.id)).toEqual(["law", "colleague"]);
  });
});

describe("picking reviewers", () => {
  it("chooses the least busy first, so workloads stay even", () => {
    const picked = pickReviewers(
      [
        candidate("busy", { load: 2 }),
        candidate("idle", { load: 0 }),
        candidate("some", { load: 1 }),
      ],
      2,
      paper,
    );
    expect(picked).toEqual(["idle", "some"]);
  });

  it("at equal workload, prefers the paper's discipline", () => {
    const picked = pickReviewers(
      [candidate("law", { disciplineIds: [LAW] }), candidate("health")],
      1,
      paper,
      inOrder(),
    );
    expect(picked).toEqual(["health"]);
  });

  it("then prefers another institution", () => {
    const picked = pickReviewers(
      [candidate("colleague", { institution: "university of lagos" }), candidate("elsewhere")],
      1,
      paper,
      inOrder(),
    );
    expect(picked).toEqual(["elsewhere"]);
  });

  it("falls back to a colleague or another field rather than leave a paper unreviewed", () => {
    const picked = pickReviewers(
      [
        candidate("colleague", { institution: "University of Lagos", disciplineIds: [LAW] }),
        candidate("lawyer", { disciplineIds: [LAW] }),
      ],
      2,
      paper,
      inOrder(),
    );
    expect(picked).toEqual(["lawyer", "colleague"]);
  });

  it("at equal workload, prefers someone whose own paper still needs reviewers", () => {
    const picked = pickReviewers(
      [candidate("done"), candidate("waiting", { waiting: 1, disciplineIds: [LAW] })],
      1,
      paper,
      inOrder(),
    );
    expect(picked).toEqual(["waiting"]);
  });

  it("puts workload before discipline", () => {
    const picked = pickReviewers(
      [candidate("expert", { load: 1 }), candidate("outsider", { disciplineIds: [LAW] })],
      1,
      paper,
    );
    expect(picked).toEqual(["outsider"]);
  });

  it("breaks ties at random, and never picks more than asked or available", () => {
    const pool = [candidate("a"), candidate("b"), candidate("c")];
    const reverse = [0.9, 0.5, 0.1];
    let i = 0;
    expect(pickReviewers(pool, 2, paper, () => reverse[i++]!)).toEqual(["c", "b"]);
    expect(pickReviewers(pool, 10, paper)).toHaveLength(3);
    expect(pickReviewers(pool, 0, paper)).toEqual([]);
  });

  it("treats an Other discipline as no preference", () => {
    const picked = pickReviewers(
      [candidate("law", { disciplineIds: [LAW] }), candidate("health")],
      1,
      { disciplineId: null, institutions: [] },
      inOrder(),
    );
    expect(picked).toEqual(["law"]);
  });
});

describe("a whole conference", () => {
  /** A small seeded generator, so a failure can be reproduced. */
  function seeded(seed: number) {
    let state = seed;
    return () => {
      state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
      return state / 2_147_483_648;
    };
  }

  it("gives everyone the same number of reviews when each submits one paper", () => {
    for (let people = 3; people <= 15; people++) {
      for (let seed = 1; seed <= 40; seed++) {
        const random = seeded(seed * 100 + people);
        const loads = new Map<string, number>();
        const matched = new Set<string>();
        const ids = Array.from({ length: people }, (_, i) => `p${i}`);

        for (const author of ids) {
          const candidates = ids.map((id) => ({
            ...candidate(id),
            load: loads.get(id) ?? 0,
            waiting: id !== author && !matched.has(id) ? 1 : 0,
          }));
          const eligible = eligibleReviewers({ candidates, excludedIds: [author], maxLoad: 5 });
          const chosen = pickReviewers(eligible, 2, paper, random);
          expect(chosen).toHaveLength(2);
          for (const id of chosen) loads.set(id, (loads.get(id) ?? 0) + 1);
          matched.add(author);
        }

        expect([...loads.values()].every((load) => load === 2)).toBe(true);
      }
    }
  });
});

describe("the score scale", () => {
  it("is 3, 2 and 1", () => {
    expect(SCORE_LABEL).toEqual({ 3: "Fully accept", 2: "Partially accept", 1: "Reject" });
  });
});

describe("due dates", () => {
  const now = new Date("2026-10-01T00:00:00Z");

  it("use the conference deadline when there is time", () => {
    const deadline = new Date("2026-11-01T23:59:59Z");
    expect(dueDateFor(deadline, now)).toBe(deadline);
  });

  it("give a late reviewer at least a week", () => {
    const deadline = new Date("2026-10-03T23:59:59Z");
    expect(dueDateFor(deadline, now).toISOString()).toBe("2026-10-08T00:00:00.000Z");
  });
});
