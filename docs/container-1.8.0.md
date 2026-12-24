# Container 1.8.0 compatibility

The desktop app invokes the installed CLI; it does not embed Apple's Swift packages.
Use `container --version` to confirm the CLI version. Version 1.8.0 is the tested and
recommended version; 1.6.0, 1.5.0, and 1.4.1 remain supported. Legacy JSON shapes remain covered where
supported, but releases before 1.4.1 have not been rerun through the live suite.

## 1.8.0 (including 1.6.1 and 1.7.1)

One app change was added for `1.7.1+` / `1.8.0`:

- `container stats --format json` now emits `cpuUtilization` (a fraction of one core,
  where `1.0` = `100.00%` and `2.5` = `250.00%`) derived from the CLI's built-in
  two-second sampling pair (added in 1.7.1). The Info tab now displays CPU utilization
  immediately on the first sample when `cpuUtilization` is a finite non-negative
  number, while falling back to the two-sample `cpuUsageUsec` delta and legacy `cpu`
  string on 1.4.1–1.6.0 or when `cpuUtilization` is absent or invalid.

The rest of the JSON the app reads from `system status`, `ls`, `image ls`, `machine ls`,
`volume ls`, `network ls`, and `builder status` has the same structure as 1.6.0.

Apple's [1.8.0](https://github.com/apple/container/releases/tag/1.8.0),
[1.7.1](https://github.com/apple/container/releases/tag/1.7.1), and
[1.6.1](https://github.com/apple/container/releases/tag/1.6.1) release notes list no
breaking changes to the commands the app uses:

- **1.8.0:** Security fixes (EXT4Reader/Formatter, `UnixSocketConfiguration` and
  kubeconfig permissions), Containerization 0.60.1, `container ls --label` filtering,
  volume/journal validation fixes, and non-zero exit status fixes for `image ls`.
- **1.7.1:** `cpuUtilization` in `container stats --format json`, Containerization
  0.54.0, Kata kernel 4.3.1, Time Machine exclusions, BuildKit/build context fixes,
  and DNS defaults in `config.toml`.
- **1.6.1 & 1.7.1 cluster changes:** Process signal fixes and the `container cluster`
  rename/changes; the app does not expose or invoke the cluster CLI.

The captured `image ls` output for `alpine:latest` includes all platform variants from
the pulled multi-arch index (including `unknown/unknown` attestation entries). The app
still shows the arm64 variant's size.

## 1.6.0

No app code changes were needed. The JSON the app reads from `system status`, `ls`,
`stats`, `image ls`, `machine ls`, `volume ls`, `network ls`, and `builder status` has
the same structure as 1.5.0. Unknown commands still exit 64; the message now also lists
the plugin search paths, so the error path is unchanged.

Apple's [1.6.0 release notes](https://github.com/apple/container/releases/tag/1.6.0)
list no breaking CLI changes. The ones that touch the app:

- `container build` and `container builder` are now CLI plugins. The command lines,
  flags, and `builder status` JSON the app uses are the same, so building and builder
  start/stop work unchanged.
- Built images are now stored under the fully qualified reference, so a build tagged
  `myapp:latest` is listed as `docker.io/library/myapp:latest`. The image list already
  shortens Docker Hub references for display, and removal uses the stored reference.
  The live smoke test accepts either form.
- `image ls` lists only the platform variants present locally rather than every entry
  in a multi-arch index. The app still shows the arm64 variant's size.
- The machine first-boot problem below did not reproduce in a spot check on 1.6.0.
  The workaround stays in the smoke test because 1.4.1 and 1.5.0 still need it.

The other changes (`container commit`, DNS aliases for network attachments,
multi-worker Kubernetes clusters, two security fixes) need no app changes. The new
commands are not exposed by this update.

The captured `ls -a` output includes the stopped `buildkit` builder container, which
the CLI has always listed. Earlier fixtures omitted it. The app's container list shows
it too; that behavior predates 1.6.0.

## 1.5.0

No app code changes were needed. The JSON the app reads from `system status`, `ls`,
`stats`, `image ls`, `machine ls`, `volume ls`, `network ls`, and `builder status` has
the same structure as 1.4.1. Unknown commands still exit nonzero (now 64 with a longer
message), so the error path is unchanged.

Apple's [1.5.0 release notes](https://github.com/apple/container/releases/tag/1.5.0)
list one breaking CLI change, the removal of `container k8s start`. The app does not
use the Kubernetes plugin. The other changes (commands running with an empty image
entrypoint, egress after localhost DNS changes, a kubeconfig security fix) need no app
changes.

The captured `image ls` output lists every platform variant of the multi-arch Alpine
index, including `unknown/unknown` attestation entries. The app still shows the arm64
variant's size.

## 1.4.1

- Recognize tmpfs and named-volume mount types before checking host bind directories.
  Both legacy blank tmpfs sources and the current `"tmpfs"` source work.
- Preserve `system status` JSON for `not running` and `unregistered` responses with exit
  code 1. Other failures remain errors. Invalid status output is an error, and failed
  commands always produce a nonempty diagnostic.
- Show failed status checks as unavailable, with an error and Retry button.
- Read machine CPU and memory from the flat list fields, retaining the older nested
  resource fallback.
- Display numeric memory counters and calculate CPU utilization from successive
  cumulative samples. CPU is unavailable until two samples arrive; 100% is one core.
  The Info tab requests another sample five seconds after the preceding call finishes,
  never overlaps requests, and stops polling when closed or the container stops.

Apple's [1.4.1 release notes](https://github.com/apple/container/releases/tag/1.4.1)
describe the expanded system status, JSON slash encoding, security fixes, and new clean
command. The status field remains at the top level. JSON parsers accept both slash
encodings. The [1.3.0 release](https://github.com/apple/container/releases/tag/1.3.0)
removed `--scheme auto`; the app does not emit that flag. The new clean command is not
exposed by this update.

## Automated checks

From the repository root:

```sh
npm ci
npm test
npm run build
cd src-tauri
cargo fmt --check
cargo clippy --all-targets --locked -- -D warnings
cargo test --locked
cargo build --locked
```

Fixtures under `src/test/fixtures/container-1.8.0/`, `src/test/fixtures/container-1.6.0/`,
`src/test/fixtures/container-1.5.0/`, and `src/test/fixtures/container-1.4.1/` were
captured from the installed CLI of each version on Apple silicon. The frontend and Rust
fixture tests run against all four. Personal paths and disposable resource names are
replaced with test values. They cover system status, containers, stats, images,
machines, volumes, networks, and an existing stopped builder. Container and machine
fixtures come from disposable Alpine resources. The fixture tests run without the CLI
in CI.

## Live smoke test

Use an Apple silicon Mac with container 1.8.0, 1.6.0, 1.5.0, or 1.4.1, virtualization support, network access
for image pulls, and enough memory for the test container, machine, and builder.
After building the frontend:

```sh
container system start
cd src-tauri
cargo test --locked --test cli_compatibility live_smoke -- --ignored --nocapture
```

The test exercises the app's Rust command functions for pull, container lifecycle,
logs, exec, stats, settings recreation, export, volume and network usage, machine
lifecycle/shell/logs/settings, and image build/removal. Recreation checks that the
mounts, environment, published ports, process, labels, and networks survive a CPU edit,
and that named-volume data survives too.

Resources have unique `acd-smoke-` names and are cleaned up, including on assertion
failure. Cleanup never prunes unrelated resources. The Alpine base image stays cached.
An existing stopped builder is started if necessary and stopped afterward. The service
is left running. If the process is forcibly killed, remove only its `acd-smoke-` resources.

For UI acceptance, run `npm run tauri dev` from the repository root. Check the service
banner, container mount warnings, changing CPU/memory stats, machine resource values,
and the settings preview and recreation flow using a disposable container.

## Upstream machine initialization limitation

In 1.4.1 and 1.5.0, the first noninteractive `machine run` immediately after creating a
machine can fail with `Operation not supported by device` or `Inappropriate ioctl for device`.
The CLI's [boot helper](https://github.com/apple/container/blob/1.4.1/Sources/ContainerCommands/Machine/MachineHelpers.swift)
requests a terminal when its snapshot still reports first-time user setup as incomplete.
Stopping the newly created machine before its first shell command lets the next boot
load the persisted setup state. The problem still occurs in 1.5.0; it did not reproduce
in a spot check on 1.6.0. This workaround
passed the live test; the smoke test includes that stop explicitly. The app surfaces CLI errors and does not automatically
retry shell commands, which could execute user work twice.

## Validation record

Validated December 24, 2026 on Apple silicon, macOS 27.3.1 (Build 26C91), container
client/server 1.8.0: 328 frontend tests, 117 default Rust tests, formatting, Clippy
with warnings denied, frontend/native builds, and the opt-in live smoke test passed.

Earlier record for 1.6.0:

Validated October 23, 2026 on Apple silicon, macOS 27.0.1, container client/server 1.6.0:
309 of 311 frontend tests, 117 default Rust tests, formatting, Clippy with warnings
denied, frontend build, and the opt-in live smoke test passed. The two frontend
failures are in `StatusDot.test.tsx`, fail the same way without the 1.6.0 changes, and
are unrelated to the CLI.

Earlier record for 1.5.0:

Validated September 30, 2026 on Apple silicon, macOS 27.0, container client/server 1.5.0:
303 frontend tests, 117 default Rust tests, formatting, Clippy with warnings denied,
frontend/native builds, and the opt-in live smoke test passed. The live test includes
the machine initialization workaround above.

Earlier record for 1.4.1:

Validated September 17, 2026 on Apple silicon, macOS 27.0, container client/server 1.4.1:
295 frontend tests, 117 default Rust tests, formatting, Clippy with warnings denied,
frontend/native builds, and the opt-in live smoke test passed. The live test includes
the machine initialization workaround above. CI remains configured for macOS 26;
this local run does not substitute for that CI result.
