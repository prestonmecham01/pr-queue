import { describe, expect, it } from "vitest";

import { FLAG_CONFIG } from "@/data/get-flags";
import { getFlagDisplays } from "./lookups";

describe("getFlagDisplays", () => {
  it("gives a label and dot color for each flag type", () => {
    expect(getFlagDisplays(FLAG_CONFIG)).toEqual({
      readyToMerge: { label: "Ready to Merge", color: "#1A7F37" },
      ciFailing: { label: "CI Failing", color: "#CF222E" },
      changesRequested: { label: "Changes Requested", color: "#0969DA" },
      reviewRequested: { label: "Review Requested", color: "#8250DF" },
      inactive: { label: `Inactive ${FLAG_CONFIG.inactiveDays}d+`, color: "#9A6700" },
    });
  });

  it("takes the inactive number from the config it is given", () => {
    expect(getFlagDisplays({ ...FLAG_CONFIG, inactiveDays: 30 }).inactive.label).toBe("Inactive 30d+");
  });
});
