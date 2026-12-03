# G Code

G Code is an independent fork of [T3 Code](https://github.com/pingdotgg/t3code), an open-source workspace for coding agents.

## Features

<!-- BEGIN GENERATED FEATURES -->

### [Manage Files and Folders in the Workspace Explorer](patches/01_file-operations/README.md)

Create, rename, move, and delete files and folders from the Files panel. When you create a file at a nested path, G Code creates its missing parent folders.

![Creating a nested file in light mode, then renaming it in dark mode](patches/01_file-operations/preview.webp)

### [Open Workspace Views in Full-Width Tabs](patches/02_tabs/README.md)

Open thread views, such as Files and Terminal, in full-width workspace tabs. Switch between them while keeping the thread and its views open. Choose **Split workspace below** from the main tab bar’s **+** menu to keep a terminal or file visible under the chat. The right sidebar can show its own tabs at the same time.

In **Settings → Appearance**, use **Open new tabs in** to choose Main view or Side panel for new workspace tabs. An explicit pane choice takes precedence.

![Opening and switching between full-width Files and Terminal tabs in dark and light modes](patches/02_tabs/preview.webp)

![Split workspace below in the main tab menu, in light single-pane and dark double-pane layouts](patches/02_tabs/split-workspace-menu.webp)

### [Show Lucide Project Icons on Mobile](patches/03_mobile-icons/README.md)

See the Lucide icon configured for each project in the mobile project list. Projects without a configured icon keep the existing favicon or folder fallback.

<!-- END GENERATED FEATURES -->

## Install the Desktop App

[Download G Code](https://github.com/gerardbalaoro/t3code/releases/latest) for Apple silicon Macs or for Windows and Linux on x64 or ARM64. Desktop builds are unsigned.

Set up and sign in to at least one [supported coding agent](https://github.com/gerardbalaoro/t3code/blob/dev/main/docs/user/install.md#providers) before starting your first thread.

## Install the CLI

In the desktop app, open **Settings → About → gcode command**. You can also install the CLI directly.

On macOS or Linux, run this command.

```sh
curl -fsSL https://github.com/gerardbalaoro/t3code/releases/latest/download/install.sh | sh
```

On Windows, run this command in PowerShell.

```powershell
irm https://github.com/gerardbalaoro/t3code/releases/latest/download/install.ps1 | iex
```

Run `gcode` to start G Code. Run `gcode update` to update the CLI.

## Switch from T3 Code

G Code uses `~/.t3` for your existing projects, threads, and settings. Run one app at a time when they share this directory. If T3 Code runs as a background service, run `t3 service uninstall` before you start G Code.

## Contribute

See [CONTRIBUTING.md](CONTRIBUTING.md) to change a patch, update the upstream nightly, or publish a release.
