import { ClientSettingsSchema, type ClientSettings } from "@t3tools/contracts";
import {
  GCODE_CLIENT_SETTING_KEYS,
  isPlainRecord,
  mergeGcodeSettingsRecord,
  partitionGcodeSettingsRecord,
} from "@t3tools/shared/gcodeSettings";
import { fromLenientJson } from "@t3tools/shared/schemaJson";
import { resolveSymlinkTarget } from "@t3tools/shared/symlink";
import * as Context from "effect/Context";
import * as SecureRandom from "effect/crypto/SecureRandom";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";
import * as Semaphore from "effect/Semaphore";
import * as Ref from "effect/Ref";

import * as DesktopEnvironment from "../app/DesktopEnvironment.ts";

const ClientSettingsJson = fromLenientJson(ClientSettingsSchema);
const ClientSettingsRecordJson = fromLenientJson(Schema.Record(Schema.String, Schema.Unknown));
const decodeClientSettingsDocument = Schema.decodeEffect(ClientSettingsRecordJson);
const encodeClientSettingsRecordJson = Schema.encodeEffect(ClientSettingsRecordJson);
const decodeClientSettingsValue = Schema.decodeUnknownEffect(ClientSettingsSchema);
const encodeClientSettingsValue = Schema.encodeEffect(ClientSettingsSchema);
const encodeClientSettingsJson = Schema.encodeEffect(ClientSettingsJson);

const readOptionalSettingsString = (
  fileSystem: FileSystem.FileSystem,
  settingsPath: string,
): Effect.Effect<Option.Option<string>, DesktopClientSettingsReadError> =>
  fileSystem.readFileString(settingsPath).pipe(
    Effect.asSome,
    Effect.catchTags({
      PlatformError: (cause) =>
        cause.reason._tag === "NotFound"
          ? Effect.succeed(Option.none<string>())
          : Effect.logWarning("Could not read desktop client settings.", cause).pipe(
              Effect.annotateLogs({ settingsPath }),
              Effect.andThen(
                Effect.fail(
                  new DesktopClientSettingsReadError({
                    operation: "read-file",
                    path: settingsPath,
                    cause,
                  }),
                ),
              ),
            ),
    }),
  );

const decodeClientSettingsDocumentAt = (raw: string, settingsPath: string) =>
  decodeClientSettingsDocument(raw).pipe(
    Effect.catchTags({
      SchemaError: (cause) =>
        Effect.logWarning("Could not decode desktop client settings.", cause).pipe(
          Effect.annotateLogs({ settingsPath }),
          Effect.andThen(
            Effect.fail(
              new DesktopClientSettingsReadError({
                operation: "decode-document",
                path: settingsPath,
                cause,
              }),
            ),
          ),
        ),
    }),
  );

export class DesktopClientSettingsReadError extends Schema.TaggedError<DesktopClientSettingsReadError>()(
  "DesktopClientSettingsReadError",
  {
    operation: Schema.Literals(["read-file", "decode-document"]),
    path: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Desktop client settings read failed during ${this.operation} at ${this.path}.`;
  }
}

const DesktopClientSettingsWriteOperation = Schema.Literals([
  "create-temporary-file-name",
  "resolve-symlink",
  "encode-document",
  "create-directory",
  "write-temporary-file",
  "replace-settings-file",
]);

export class DesktopClientSettingsWriteError extends Schema.TaggedError<DesktopClientSettingsWriteError>()(
  "DesktopClientSettingsWriteError",
  {
    operation: DesktopClientSettingsWriteOperation,
    path: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Desktop client settings write failed during ${this.operation} at ${this.path}.`;
  }
}

export class DesktopClientSettings extends Context.Service<
  DesktopClientSettings,
  {
    readonly get: Effect.Effect<Option.Option<ClientSettings>, DesktopClientSettingsReadError>;
    readonly set: (
      settings: ClientSettings,
    ) => Effect.Effect<void, DesktopClientSettingsWriteError>;
  }
>()("@t3tools/desktop/settings/DesktopClientSettings") {}

const readClientSettings = Effect.fnUntraced(function* (
  fileSystem: FileSystem.FileSystem,
  settingsPath: string,
  gcodeSettingsPath: string,
): Effect.fn.Return<Option.Option<ClientSettings>, DesktopClientSettingsReadError> {
  const stockRaw = yield* readOptionalSettingsString(fileSystem, settingsPath);
  const gcodeRaw = yield* readOptionalSettingsString(fileSystem, gcodeSettingsPath);
  if (Option.isNone(stockRaw) && Option.isNone(gcodeRaw)) {
    return Option.none<ClientSettings>();
  }

  const stockDocument = Option.isSome(stockRaw)
    ? yield* decodeClientSettingsDocumentAt(stockRaw.value, settingsPath)
    : undefined;
  const gcodeDocument = Option.isSome(gcodeRaw)
    ? yield* decodeClientSettingsDocumentAt(gcodeRaw.value, gcodeSettingsPath)
    : undefined;

  // Select the shape before validation so invalid legacy settings cannot become defaults.
  const stockValue: unknown =
    stockDocument !== undefined && Object.hasOwn(stockDocument, "settings")
      ? stockDocument.settings
      : stockDocument;
  const mergedValue: unknown =
    gcodeDocument === undefined
      ? stockValue
      : stockValue === undefined || isPlainRecord(stockValue)
        ? mergeGcodeSettingsRecord(stockValue, gcodeDocument)
        : stockValue;
  const primaryPath = Option.isSome(stockRaw) ? settingsPath : gcodeSettingsPath;

  return Option.some(
    yield* decodeClientSettingsValue(mergedValue).pipe(
      Effect.catchTags({
        SchemaError: (cause) =>
          Effect.logWarning("Could not decode desktop client settings.", cause).pipe(
            Effect.annotateLogs({ settingsPath: primaryPath }),
            Effect.andThen(
              Effect.fail(
                new DesktopClientSettingsReadError({
                  operation: "decode-document",
                  path: primaryPath,
                  cause,
                }),
              ),
            ),
          ),
      }),
    ),
  );
});

const writeEncodedClientSettingsFile = Effect.fnUntraced(function* (input: {
  readonly fileSystem: FileSystem.FileSystem;
  readonly path: Path.Path;
  readonly settingsPath: string;
  readonly encoded: string;
  readonly suffix: string;
}): Effect.fn.Return<void, DesktopClientSettingsWriteError> {
  const targetPath = yield* resolveSymlinkTarget(input.settingsPath).pipe(
    Effect.provideService(FileSystem.FileSystem, input.fileSystem),
    Effect.provideService(Path.Path, input.path),
    Effect.mapError(
      (cause) =>
        new DesktopClientSettingsWriteError({
          operation: "resolve-symlink",
          path: input.settingsPath,
          cause,
        }),
    ),
  );
  const directory = input.path.dirname(targetPath);
  const tempPath = `${targetPath}.${process.pid}.${input.suffix}.tmp`;
  yield* input.fileSystem.makeDirectory(directory, { recursive: true }).pipe(
    Effect.mapError(
      (cause) =>
        new DesktopClientSettingsWriteError({
          operation: "create-directory",
          path: directory,
          cause,
        }),
    ),
  );
  yield* Effect.gen(function* () {
    yield* input.fileSystem.writeFileString(tempPath, `${input.encoded}\n`).pipe(
      Effect.mapError(
        (cause) =>
          new DesktopClientSettingsWriteError({
            operation: "write-temporary-file",
            path: tempPath,
            cause,
          }),
      ),
    );
    yield* input.fileSystem.rename(tempPath, targetPath).pipe(
      Effect.mapError(
        (cause) =>
          new DesktopClientSettingsWriteError({
            operation: "replace-settings-file",
            path: input.settingsPath,
            cause,
          }),
      ),
    );
  }).pipe(Effect.ensuring(input.fileSystem.remove(tempPath, { force: true }).pipe(Effect.ignore)));
});

const writeClientSettings = Effect.fnUntraced(function* (input: {
  readonly fileSystem: FileSystem.FileSystem;
  readonly path: Path.Path;
  readonly settingsPath: string;
  readonly gcodeSettingsPath: string;
  readonly settings: ClientSettings;
  readonly suffix: string;
}): Effect.fn.Return<void, DesktopClientSettingsWriteError> {
  const encodedRecord = yield* encodeClientSettingsValue(input.settings).pipe(
    Effect.mapError(
      (cause) =>
        new DesktopClientSettingsWriteError({
          operation: "encode-document",
          path: input.settingsPath,
          cause,
        }),
    ),
  );
  const previousGcodeRaw = yield* input.fileSystem
    .readFileString(input.gcodeSettingsPath)
    .pipe(Effect.option);
  const previousGcodeDoc = Option.isSome(previousGcodeRaw)
    ? yield* decodeClientSettingsDocument(previousGcodeRaw.value).pipe(Effect.option)
    : Option.none<Record<string, unknown>>();
  const existingOverrideKeys = Option.isSome(previousGcodeDoc)
    ? new Set(Object.keys(previousGcodeDoc.value))
    : new Set<string>();
  const previousGcodeIsValidEmpty =
    Option.isSome(previousGcodeDoc) && existingOverrideKeys.size === 0;
  const partitioned = partitionGcodeSettingsRecord({
    record: encodedRecord as unknown as Record<string, unknown>,
    gcodeKeys: GCODE_CLIENT_SETTING_KEYS,
    existingOverrideKeys,
  });

  const hasGcodeKeys = Object.keys(partitioned.gcode).length > 0;
  const stockEncoded = yield* (
    !hasGcodeKeys
      ? encodeClientSettingsJson(input.settings)
      : encodeClientSettingsRecordJson(partitioned.stock)
  ).pipe(
    Effect.mapError(
      (cause) =>
        new DesktopClientSettingsWriteError({
          operation: "encode-document",
          path: input.settingsPath,
          cause,
        }),
    ),
  );

  let overlayMutated = false;
  if (hasGcodeKeys || (Option.isSome(previousGcodeRaw) && !previousGcodeIsValidEmpty)) {
    const gcodeEncoded = yield* encodeClientSettingsRecordJson(partitioned.gcode).pipe(
      Effect.mapError(
        (cause) =>
          new DesktopClientSettingsWriteError({
            operation: "encode-document",
            path: input.gcodeSettingsPath,
            cause,
          }),
      ),
    );
    yield* writeEncodedClientSettingsFile({
      fileSystem: input.fileSystem,
      path: input.path,
      settingsPath: input.gcodeSettingsPath,
      encoded: gcodeEncoded,
      suffix: `${input.suffix}-gcode`,
    });
    overlayMutated = true;
  }

  yield* writeEncodedClientSettingsFile({
    fileSystem: input.fileSystem,
    path: input.path,
    settingsPath: input.settingsPath,
    encoded: stockEncoded,
    suffix: input.suffix,
  }).pipe(
    Effect.onError(() =>
      overlayMutated
        ? Option.isSome(previousGcodeRaw)
          ? writeEncodedClientSettingsFile({
              fileSystem: input.fileSystem,
              path: input.path,
              settingsPath: input.gcodeSettingsPath,
              encoded: previousGcodeRaw.value.replace(/\n$/, ""),
              suffix: `${input.suffix}-gcode-rollback`,
            }).pipe(Effect.ignore)
          : input.fileSystem.remove(input.gcodeSettingsPath, { force: true }).pipe(Effect.ignore)
        : Effect.void,
    ),
  );
});

export const make = Effect.gen(function* () {
  const environment = yield* DesktopEnvironment.DesktopEnvironment;
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const random = yield* SecureRandom.SecureRandom;
  const writeSemaphore = yield* Semaphore.make(1);

  return DesktopClientSettings.of({
    get: readClientSettings(
      fileSystem,
      environment.clientSettingsPath,
      environment.gcodeClientSettingsPath,
    ).pipe(Effect.withSpan("desktop.clientSettings.get")),
    set: Effect.fn("desktop.clientSettings.set")(function (settings) {
      return writeSemaphore.withPermits(1)(
        random.uuidV4().pipe(
          Effect.map((uuid) => uuid.replace(/-/g, "")),
          Effect.flatMap((suffix) =>
            writeClientSettings({
              fileSystem,
              path,
              settingsPath: environment.clientSettingsPath,
              gcodeSettingsPath: environment.gcodeClientSettingsPath,
              settings,
              suffix,
            }),
          ),
        ),
      );
    }),
  });
});

export const layer = Layer.effect(DesktopClientSettings, make);

export const layerTest = (initialSettings: Option.Option<ClientSettings> = Option.none()) =>
  Layer.effect(
    DesktopClientSettings,
    Effect.gen(function* () {
      const settingsRef = yield* Ref.make(initialSettings);
      return DesktopClientSettings.of({
        get: Ref.get(settingsRef),
        set: Effect.fn("DesktopClientSettings.set")(function (settings) {
          return Ref.set(settingsRef, Option.some(settings));
        }),
      });
    }),
  );
