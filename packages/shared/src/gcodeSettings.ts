export type JoinPath = (first: string, ...segments: string[]) => string;
export type BasenamePath = (filePath: string) => string;

const GCODE_DIR_NAME = "gcode";

/**
 * Fork-owned setting keys stored in G Code's mirrored overlay files under
 * `<baseDir>/gcode/<stateSubdir>/` instead of stock T3 Code's JSON files.
 * Feature patches declare their settings using normal upstream names; listing
 * a key here routes it to G Code's overlay without polluting stock files.
 */
export const GCODE_DESKTOP_SETTING_KEYS: ReadonlySet<string> = new Set([]);
export const GCODE_CLIENT_SETTING_KEYS: ReadonlySet<string> = new Set([]);
export const GCODE_SERVER_SETTING_KEYS: ReadonlySet<string> = new Set([]);

export function resolveGcodeStateDir(input: {
  readonly baseDir: string;
  readonly stateDir: string;
  readonly joinPath: JoinPath;
  readonly basename: BasenamePath;
}): string {
  const subdir = input.basename(input.stateDir);
  return input.joinPath(input.baseDir, GCODE_DIR_NAME, subdir.length > 0 ? subdir : "userdata");
}

export function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function mergeGcodeSettingsRecord(
  base: Readonly<Record<string, unknown>> | undefined,
  override: Readonly<Record<string, unknown>> | undefined,
): Record<string, unknown> {
  const result: Record<string, unknown> = { ...base };
  if (override === undefined) {
    return result;
  }

  for (const [key, value] of Object.entries(override)) {
    const existing = result[key];
    result[key] =
      isPlainRecord(existing) && isPlainRecord(value)
        ? mergeGcodeSettingsRecord(existing, value)
        : value;
  }

  return result;
}

export function partitionGcodeSettingsRecord(input: {
  readonly record: Readonly<Record<string, unknown>>;
  readonly gcodeKeys: ReadonlySet<string>;
  readonly existingOverrideKeys?: ReadonlySet<string>;
}): {
  readonly stock: Record<string, unknown>;
  readonly gcode: Record<string, unknown>;
} {
  const stock: Record<string, unknown> = {};
  const gcode: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(input.record)) {
    if (input.gcodeKeys.has(key) || input.existingOverrideKeys?.has(key)) {
      gcode[key] = value;
    } else {
      stock[key] = value;
    }
  }

  return { stock, gcode };
}
