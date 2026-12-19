import * as NodePath from "@effect/platform-node/NodePath";
import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, describe, it } from "@effect/vitest";
import serverPackageJson from "../../../server/package.json" with { type: "json" };
import { buildRemoteT3RunnerScript } from "@t3tools/ssh/tunnel";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";

import * as DesktopConfig from "../app/DesktopConfig.ts";
import * as DesktopEnvironment from "../app/DesktopEnvironment.ts";
import { resolveDesktopSshCliRunner } from "./DesktopSshEnvironment.ts";

const FORK_VERSION = "0.1.17-baroi.2";
const PREVIOUS_FORK_VERSION = "0.1.17-baroi.1";

const resolveRunner = (
  appVersion: string,
  input: {
    readonly isPackaged?: boolean;
    readonly env?: Record<string, string | undefined>;
  } = {},
) =>
  DesktopEnvironment.DesktopEnvironment.pipe(
    Effect.map((environment) => resolveDesktopSshCliRunner(environment, input.env ?? {})),
    Effect.provide(
      DesktopEnvironment.layer({
        dirname: "/repo/apps/desktop/dist-electron",
        homeDirectory: "/Users/alice",
        platform: "darwin",
        processArch: "arm64",
        appVersion,
        appPath: "/Applications/T3 Code.app/Contents/Resources/app.asar",
        isPackaged: input.isPackaged ?? true,
        resourcesPath: "/Applications/T3 Code.app/Contents/Resources",
        runningUnderArm64Translation: false,
      }).pipe(
        Layer.provide(
          Layer.mergeAll(
            NodeServices.layer,
            NodePath.layerPosix,
            DesktopConfig.layerTest(input.env ?? {}),
          ),
        ),
      ),
    ),
  );

describe("resolveDesktopSshCliRunner", () => {
  it.effect("runs the upstream CLI release the fork build is pinned to", () =>
    Effect.gen(function* () {
      const runner = yield* resolveRunner(FORK_VERSION);
      assert.deepEqual(runner, { archiveVersion: "0.1.17" });
      assert.include(buildRemoteT3RunnerScript(runner), "T3_ARCHIVE_VERSION='0.1.17'");
    }),
  );

  it.effect("keeps the pin of an earlier fork build", () =>
    Effect.gen(function* () {
      const runner = yield* resolveRunner(PREVIOUS_FORK_VERSION);
      assert.deepEqual(runner, { archiveVersion: "0.1.16" });
    }),
  );

  it.effect.each(["0.1.16", "0.1.17", "0.1.17-baroi.3", "0.1.17-nightly.20261215.1"])(
    "runs the CLI release matching app version %s",
    (appVersion) =>
      Effect.gen(function* () {
        assert.deepEqual(yield* resolveRunner(appVersion), { archiveVersion: appVersion });
      }),
  );

  it.effect("downloads the pinned release from a configured mirror", () =>
    Effect.gen(function* () {
      const runner = yield* resolveRunner(FORK_VERSION, {
        env: { T3CODE_RELEASE_BASE_URL: " https://mirror.example/t3 " },
      });
      assert.deepEqual(runner, {
        archiveVersion: "0.1.17",
        releaseBaseUrl: "https://mirror.example/t3",
      });
    }),
  );

  it.effect("keeps the development server entry ahead of the pin", () =>
    Effect.gen(function* () {
      const runner = yield* resolveRunner(FORK_VERSION, {
        isPackaged: false,
        env: {
          VITE_DEV_SERVER_URL: "http://localhost:5733",
          T3CODE_DEV_REMOTE_T3_SERVER_ENTRY_PATH: "/srv/t3/bin.mjs",
        },
      });
      assert.deepEqual(runner, {
        nodeScriptPath: "/srv/t3/bin.mjs",
        nodeEngineRange: serverPackageJson.engines.node,
      });
    }),
  );
});
