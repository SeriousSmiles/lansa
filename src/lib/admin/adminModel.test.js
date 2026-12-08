import { describe, expect, it } from "vitest";
import { ADMIN_PAGES, adminPageFor, attentionLists, backToAppPath, formatMoney, formatStamp, memberHealth, pct, searchMembers, segmentMatrix, weeklySegmentChanges } from "./adminModel";
import { EXPORTS, exportFileName, toCsv } from "./adminExport";

const member = (over = {}) => ({
  user_id: "u1", name: "Ana Maduro", email: "ana@example.com", user_type: "job_seeker", has_profile: true, onboarding_completed: true,
  segment: "green", segment_override: false, intent: null, title: null, location: null, visible_to_employers: true, certified: true, verified: true,
  certified_at: "2026-11-01T12:00:00Z", organization: null, created_at: "2026-10-01T12:00:00Z", email_confirmed_at: "2026-10-01T12:05:00Z",
  last_sign_in_at: "2026-12-07T12:00:00Z", last_active_at: null, last_seen: "2026-12-07T12:00:00Z", ...over,
});
const NOW = new Date("2026-12-08T12:00:00Z");

describe("admin navigation", () => {
  it("gives every page one title and finds it from the address", () => {
    expect(new Set(ADMIN_PAGES.map((p) => p.path)).size).toBe(ADMIN_PAGES.length);
    expect(adminPageFor("/admin").title).toBe("Home");
    expect(adminPageFor("/admin/users/").title).toBe("Members");
    expect(adminPageFor("/admin/unknown").title).toBe("Home");
  });
  it("sends Back to app to the admin's own home", () => {
    expect(backToAppPath("employer")).toBe("/employer-dashboard");
    expect(backToAppPath("mentor")).toBe("/mentor-dashboard");
    expect(backToAppPath("job_seeker")).toBe("/dashboard");
    expect(backToAppPath(undefined)).toBe("/dashboard");
  });
});

describe("admin numbers", () => {
  it("never divides by zero and rounds percentages", () => {
    expect(pct(17, 18)).toBe(94);
    expect(pct(3, 0)).toBe(0);
  });
  it("writes money in XCG from cents", () => {
    expect(formatMoney(10000)).toBe("XCG 100");
    expect(formatMoney(2550, "XCG")).toBe("XCG 25.50");
  });
  it("writes times in Curaçao time", () => {
    expect(formatStamp("2026-12-08T17:45:00Z")).toBe("2026-12-08 13:45");
    expect(formatStamp("2026-12-08T02:00:00Z", false)).toBe("2026-12-07");
    expect(formatStamp(null)).toBe("");
  });
  it("totals segments per account type and skips empty types", () => {
    const m = segmentMatrix([
      { segment: "red", user_type: "job_seeker", users: 147 }, { segment: "green", user_type: "job_seeker", users: 2 },
      { segment: "red", user_type: "employer", users: 9 }, { segment: "unassigned", user_type: "mentor", users: 4 },
    ]);
    expect(m.rows.map((r) => r.type)).toEqual(["job_seeker", "employer"]);
    expect(m.rows[0].total).toBe(149);
    expect(m.totals.red).toBe(156);
    expect(m.total).toBe(158);
  });
  it("groups segment changes by week and counts recoveries", () => {
    const w = weeklySegmentChanges([
      { old_segment: "orange", new_segment: "red", email_sent_at: "2026-12-08T10:00:00Z" },
      { old_segment: "red", new_segment: "green", email_sent_at: "2026-12-07T10:00:00Z" },
      { old_segment: "red", new_segment: "orange", email_sent_at: "2026-11-30T10:00:00Z" },
    ]);
    expect(w.map((r) => r.week)).toEqual(["2026-12-07", "2026-11-30"]);
    expect(w[0]).toMatchObject({ changes: 2, to_drifting: 1, recovered: 1, improved: 1 });
  });
});

describe("support checks", () => {
  it("only says a seeker is shown to employers when certified, verified and visible", () => {
    const shown = (m) => memberHealth(m, NOW).find((c) => c.label === "Shown to employers");
    expect(shown(member()).ok).toBe(true);
    expect(shown(member({ visible_to_employers: false })).ok).toBe(false);
    expect(shown(member({ verified: false, certified: false })).ok).toBe(false);
    expect(shown(member({ user_type: "employer" }))).toBeUndefined();
  });
  it("sorts accounts into the right attention list", () => {
    const lists = attentionLists([
      member({ user_id: "a", email_confirmed_at: null, has_profile: false }),
      member({ user_id: "b", has_profile: false }),
      member({ user_id: "c", onboarding_completed: false, created_at: "2026-11-01T00:00:00Z" }),
      member({ user_id: "d", onboarding_completed: false, created_at: "2026-12-06T00:00:00Z" }),
      member({ user_id: "e", visible_to_employers: false }),
    ], NOW);
    expect(lists.unconfirmed.map((m) => m.user_id)).toEqual(["a"]);
    expect(lists.noProfile.map((m) => m.user_id)).toEqual(["b"]);
    expect(lists.stalled.map((m) => m.user_id)).toEqual(["c"]);
    expect(lists.hiddenCertified.map((m) => m.user_id)).toEqual(["e"]);
  });
  it("finds members by name or email from two letters", () => {
    const all = [member(), member({ user_id: "u2", name: "Rui", email: "rui@serious.cw" })];
    expect(searchMembers(all, "a")).toEqual([]);
    expect(searchMembers(all, "SERIOUS").map((m) => m.user_id)).toEqual(["u2"]);
  });
});

describe("exports", () => {
  it("quotes commas and quotes, and writes yes/no, segments and dates readably", () => {
    const csv = toCsv([member({ name: 'Maduro, "Ana"', segment: "red", segment_override: true })], EXPORTS.users.columns);
    const [head, row] = csv.split("\r\n");
    expect(head.startsWith("Name,Email,Account type")).toBe(true);
    expect(row).toContain('"Maduro, ""Ana"""');
    expect(row).toContain("Job seeker");
    expect(row).toContain("Drifting,Yes");
    expect(row).toContain("2026-10-01 08:00");
  });
  it("keeps one line per row and neutralises spreadsheet formulas", () => {
    const csv = toCsv([{ name: "=HYPERLINK(1)", note: "line\nbreak", n: -5 }], [{ key: "name", header: "Name" }, { key: "note", header: "Note" }, { key: "n", header: "N" }]);
    expect(csv).toBe("Name,Note,N\r\n'=HYPERLINK(1),\"line\nbreak\",-5");
  });
  it("names files with the Curaçao date", () => {
    expect(exportFileName("lansa-members", new Date("2026-12-08T02:00:00Z"))).toBe("lansa-members-2026-12-07.csv");
  });
});
