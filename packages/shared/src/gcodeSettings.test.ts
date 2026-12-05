import { assert, describe, it } from "@effect/vitest";

import {
  mergeGcodeSettingsRecord,
  partitionGcodeSettingsRecord,
  resolveGcodeStateDir,
} from "./gcodeSettings.ts";

const posixJoin = (first: string, ...segments: string[]) => [first, ...segments].join("/");
const posixBasename = (filePath: string) => filePath.split("/").filter(Boolean).at(-1) ?? "";

describe("gcodeSettings", () => {
  it("resolves mirrored gcode state directories", () => {
    assert.strictEqual(
      resolveGcodeStateDir({
        baseDir: "/home/user/.t3",
        stateDir: "/home/user/.t3/userdata",
        joinPath: posixJoin,
        basename: posixBasename,
      }),
      "/home/user/.t3/gcode/userdata",
    );

    assert.strictEqual(
      resolveGcodeStateDir({
        baseDir: "/home/user/.t3",
        stateDir: "/home/user/.t3/dev",
        joinPath: posixJoin,
        basename: posixBasename,
      }),
      "/home/user/.t3/gcode/dev",
    );
  });

  it("deep-merges gcode overrides on top of stock records", () => {
    assert.deepStrictEqual(
      mergeGcodeSettingsRecord(
        {
          fontSizeCode: 13,
          environmentLabel: "Stock",
          nested: { keep: true, overrideMe: "stock", list: [1, 2] },
        },
        {
          environmentLabel: "Work Mac",
          customFlag: true,
          nested: { overrideMe: "gcode", list: [3] },
        },
      ),
      {
        fontSizeCode: 13,
        environmentLabel: "Work Mac",
        customFlag: true,
        nested: { keep: true, overrideMe: "gcode", list: [3] },
      },
    );
  });

  it("partitions fork-owned keys and existing manual overrides into gcode", () => {
    const result = partitionGcodeSettingsRecord({
      record: {
        fontSizeCode: 15,
        sidebarWidth: 280,
        environmentLabel: "Work Mac",
      },
      gcodeKeys: new Set(["environmentLabel"]),
      existingOverrideKeys: new Set(["fontSizeCode"]),
    });

    assert.deepStrictEqual(result.stock, {
      sidebarWidth: 280,
    });
    assert.deepStrictEqual(result.gcode, {
      fontSizeCode: 15,
      environmentLabel: "Work Mac",
    });
  });
});
