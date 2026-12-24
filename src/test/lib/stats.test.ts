import { describe, expect, it } from "vitest";
import { displayStats } from "../../lib/stats";
import stats141 from "../fixtures/container-1.4.1/stats.json";
import stats150 from "../fixtures/container-1.5.0/stats.json";
import stats160 from "../fixtures/container-1.6.0/stats.json";
import stats180 from "../fixtures/container-1.8.0/stats.json";

describe("1.4.1 through 1.6.0 resource counters", () => {
  it.each([
    ["1.4.1", stats141, "3.78 MiB / 512.00 MiB"],
    ["1.5.0", stats150, "4.31 MiB / 512.00 MiB"],
    ["1.6.0", stats160, "2.30 MiB / 512.00 MiB"],
  ])("shows memory from a real %s sample without inventing a CPU percentage", (_, stats, memory) => {
    const result = displayStats({ stats: stats[0], time: 1000 });
    expect(result.memory).toBe(memory);
    expect(result.cpu).toBeUndefined();
  });

  it("calculates CPU across samples and allows more than one full core", () => {
    const previous = { stats: { cpuUsageUsec: 1000 }, time: 1000 };
    expect(displayStats({ stats: { cpuUsageUsec: 3_001_000 }, time: 3000 }, previous).cpu).toBe("150.00%");
  });

  it("does not report a negative rate when a container restarts", () => {
    expect(displayStats({ stats: { cpuUsageUsec: 10 }, time: 3000 }, {
      stats: { cpuUsageUsec: 1000 }, time: 1000,
    }).cpu).toBeUndefined();
  });

  it("handles absent samples, zero memory, and legacy formatted values", () => {
    expect(displayStats({ stats: {}, time: 1 })).toEqual({});
    expect(displayStats({ stats: { memoryUsageBytes: 0 }, time: 1 }).memory).toBe("0.00 KiB");
    expect(displayStats({ stats: { cpu: "1%", memory: "48 MB" }, time: 1 })).toEqual({ cpu: "1%", memory: "48 MB" });
  });
});

describe("1.7.1+ / 1.8.0 cpuUtilization field", () => {
  it("shows CPU percentage and memory immediately from a real 1.8.0 sample", () => {
    const result = displayStats({ stats: stats180[0], time: 1000 });
    expect(result.cpu).toBe("0.00%");
    expect(result.memory).toBe("2.11 MiB / 512.00 MiB");
  });

  it.each([
    [0, "0.00%"],
    [0.25, "25.00%"],
    [1.0, "100.00%"],
    [2.5, "250.00%"],
  ])("formats cpuUtilization %s immediately on the first sample as %s", (cpuUtilization, expectedCpu) => {
    const result = displayStats({
      stats: {
        cpuUtilization,
        cpuUsageUsec: 2000,
        memoryUsageBytes: 2_097_152,
        memoryLimitBytes: 536_870_912,
      },
      time: 1000,
    });
    expect(result.cpu).toBe(expectedCpu);
    expect(result.memory).toBe("2.00 MiB / 512.00 MiB");
  });

  it("prefers finite non-negative cpuUtilization over cpuUsageUsec delta and legacy cpu", () => {
    const previous = { stats: { cpuUsageUsec: 1000 }, time: 1000 };
    const result = displayStats(
      { stats: { cpuUtilization: 0.25, cpuUsageUsec: 3_001_000, cpu: "99%" }, time: 3000 },
      previous,
    );
    expect(result.cpu).toBe("25.00%");
  });

  it.each([
    -0.1,
    Number.NaN,
    Number.POSITIVE_INFINITY,
    Number.NEGATIVE_INFINITY,
  ])("falls back when cpuUtilization is invalid (%s)", invalid => {
    const previous = { stats: { cpuUsageUsec: 1000 }, time: 1000 };
    expect(
      displayStats({ stats: { cpuUtilization: invalid, cpuUsageUsec: 2_001_000 }, time: 3000 }, previous).cpu,
    ).toBe("100.00%");
    expect(displayStats({ stats: { cpuUtilization: invalid, cpuUsageUsec: 1000 }, time: 1000 }).cpu).toBeUndefined();
    expect(displayStats({ stats: { cpuUtilization: invalid, cpu: "12%" }, time: 1000 }).cpu).toBe("12%");
  });
});
