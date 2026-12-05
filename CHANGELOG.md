# G Code Changelog

## 0.3.0

#### Unify G Code State and Settings Under `~/.t3/gcode/`

G Code now mirrors `~/.t3/` under `~/.t3/gcode/` for its runtimes, macOS desktop credentials, and settings overrides (`desktop-settings.json`, `client-settings.json`, and `settings.json`). Settings readers deep-merge G Code overrides on top of stock T3 Code settings, and writers keep fork-owned and overridden keys in `~/.t3/gcode/` so stock T3 Code settings stay clean.

#### G Code Downloads and Updates

G Code now downloads installers and updates from the `gerardsoftware/gcode` repository.

#### Regenerate App Icons from Layer Sources

Regenerated the development, nightly, and production raster icons directly from each `app-icon.icon` project's SVG layers, removing residual `T3` ghosting from the blueprint icons and syncing the web public icon copies.

#### Based on T3 Code v0.1.14-nightly.20261205.5748

- Reduce UI re-renders while streaming responses, switching threads, and typing, and bound server history/workflow reads so busy agents and terminals stay responsive.
- Open Linux AppImage deep links reliably from `no_new_privs` processes and remove closed terminals from the right panel even when hidden behind another tab.
- Improve preview reliability across Markdown, spreadsheets, notebooks, Word, PowerPoint, EPUB, and disk images.
- Fix Antigravity mid-reply steering order, shell exit-status reporting, and quoted slash command handling in handoff history.
- Keep composer review comments, `@` project matching, popovers, and mobile thread list scrolling working cleanly across edge cases.

- Hide unused navigation entries on each device and revisit recent thread searches.
- Add images to a chat draft directly from their previews.
- Stop an agent without waiting for queued messages to reach the provider, then review the changes from the stopped turn.
- Keep unsent pull request comments and prevent review drafts in one tab from overwriting saves in another.
- Undo editor changes without overwriting an agent's edits on disk.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261205.5748)

## 0.2.22

#### Identify G Code in the Repository

The repository README, notice, license, contributing guide, security contacts, and GitHub templates identify G Code as an unofficial fork of T3 Code. Contributor and agent instructions direct changes to G Code's patch stack.

#### Based on T3 Code v0.1.14-nightly.20261204.5706

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261204.5706)

## 0.2.21

#### Based on T3 Code v0.1.14-nightly.20261204.5706

- Review workflow runs and answer their questions in the same workspace.
- Load twice as many earlier turns at a time and jump to your last message more reliably.
- Free memory used by the local speech recognition model from Voice settings.
- Keep tool calls, reasoning, and files read when forking the latest Antigravity response.
- Preserve long Claude session histories when a turn fails to start, queue Claude follow-ups that mention skills, and show whether interrupted Codex follow-ups reached the agent.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261204.5706)

## 0.2.20

#### Based on T3 Code v0.1.14-nightly.20261204.5690

- Preview disk image contents in the Files panel and reveal local disk images in Finder.
- Keep Copilot background subagent tool calls and replies visible after the parent turn ends.
- Start the standalone `t3` executable without recompiling its command-line interface on every launch.
- Clear a file’s previous autosave error after a successful save and preserve spreadsheet scroll position when switching sheets times out.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261204.5690)

## 0.2.19

#### Based on T3 Code v0.1.14-nightly.20261203.5677

- Find Claude organization skills in the skill picker.
- Let agents read text from large Word documents and Excel spreadsheets up to the extraction limit.
- Wait until a cold-booted Android emulator and its stream are ready before opening it in the Device panel.
- Show an error when file autosave fails and keep large file previews usable when the initial request stalls.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261203.5677)

## 0.2.18

#### Based on T3 Code v0.1.14-nightly.20261203.5664

- Start turns sooner in projects with many repositories by reusing checkpoints for unchanged repositories.
- Recover T3 Connect tunnel registration after repeated connection timeouts.
- Retry the latest edits when closing a file whose earlier autosave just finished.
- Undo wrapping in the composer while keeping the selected text.
- Keep assistant replies visible when a turn is collapsed.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261203.5664)

## 0.2.17

#### Keep G Code Sign-In Separate on macOS

G Code now keeps its browser profile, T3 Connect sign-in, and saved connections separate from T3 Code. After upgrading, sign in to G Code again and reconnect any saved environments you use.

#### Move Split Workspace Below to the Tab Menu

Use the **+** menu in the main tab bar to split the workspace below. The header keeps the same controls as T3 Code.

#### Based on T3 Code v0.1.14-nightly.20261203.5651

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261203.5651)

## 0.2.16

#### Based on T3 Code v0.1.14-nightly.20261203.5651

- Use configured MCP servers on the first turn of Antigravity threads and delegated tasks.
- Start threads and delegated tasks with models loaded after selecting their provider.
- See available desktop app updates and update connected servers to the latest release.
- Keep changes staged by Git hooks during a partial commit.
- Keep dictation in progress when moving a draft to another project.
- Remove desktop worktrees that contain Electron dependencies.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261203.5651)

## 0.2.15

#### Based on T3 Code v0.1.14-nightly.20261203.5637

- See Antigravity subscription limits again.
- Update npm-installed Codex on Windows from the app.
- Restore deleted worktrees using commits pushed to a separate remote.
- Clean up merged or unchanged worktrees in projects with tracked folders.
- Run workflows with updated local helpers without restarting the server.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261203.5637)

## 0.2.14

#### Clarify G Code Branding and Privacy

Privacy links now identify T3 Tools’ policy and explain where usage data goes. The app, CLI, and documentation use G Code for this fork and identify official T3 Code services.

#### Based on T3 Code v0.1.14-nightly.20261201.5580

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261201.5580)

## 0.2.13

#### Open Subagent Links in Tabs

Click a subagent link in the chat transcript to open it in the pane chosen in Chat settings.

#### Use the Workspace Tab Preference for Pull Requests

Pull requests, issues, files, attachments, and device tabs follow your default pane when opened from a thread without an explicit pane choice.

#### Based on T3 Code v0.1.14-nightly.20261201.5580

- Send follow-ups to supported running fx turns without interrupting their work.
- Keep open threads running when provider settings change.
- Preserve separate syntax color files when importing Open VSX themes.
- Reject oversized workflow messages before storing them.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261201.5580)

## 0.2.12

#### Split the workspace into panes

Open tabs in a resizable pane below the chat while keeping the right sidebar open.

#### Choose Where New Tabs Open

In **Settings → Appearance**, use **Open new tabs in** to choose Main view or Side panel for Browser, Terminal, and Diff tabs.

#### Make workspace tab headers consistent

Use the same tab and title bar styling when a thread has no side tabs.

#### Based on T3 Code v0.1.14-nightly.20261201.5530

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261201.5530)

## 0.2.11

#### Remove Beta from the desktop app name

Stable desktop builds appear as G Code.

#### Based on T3 Code v0.1.14-nightly.20261201.5530

- Improve startup reliability on servers with large thread histories.
- Preserve leading indentation when restoring stashed prompts.
- Fix dropped strokes when annotating images in the gallery and missing offscreen rows when copying ODS previews.
- Refresh pull request head and check information immediately after a push.

- Attach Preview screenshots and recordings to chat.
- Browse GitCafe issues and open pull requests from other worktrees.
- Restore unsent issue comments when you return to an issue in the same session.
- Keep prompts stashed while an agent question is open.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261201.5530)

## 0.2.10

#### Based on T3 Code v0.1.14-nightly.20261130.5492

- Choose a matching checkout when you move a thread to a linked machine. The move continues if you disconnect.
- Preview attached scripts, TSX files, and MDX files on Linux.
- Browser recordings retain the captured portion when they reach the size limit.
- Screen readers can access browser pages when the right panel opens as a sheet.
- Connections can use an available route while other routes time out.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261130.5492)

## 0.2.9

#### Based on T3 Code v0.1.14-nightly.20261130.5479

- Continue a conversation on a linked machine. T3 Code transfers the conversation and its Git work.
- Retry an interrupted worktree setup. T3 Code sends queued messages after checkout completes.
- New worktrees support submodules with recursive submodule operations enabled.
- The desktop updater completes installation on Windows on ARM.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261130.5479)

## 0.2.8

#### Based on T3 Code v0.1.14-nightly.20261129.5425

- Select All targets the preview content in PDFs, notebooks, and PowerPoint speaker notes.
- Copying selected CSV or plain-text preview content includes text outside the visible area.
- Whole-word search finds matches in files with more than 100 earlier partial matches.
- Recovered queued edits display only the attachment chips they still have.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261129.5425)

## 0.2.7

#### Verify workspace tab focus

The release input check now typechecks the assembled web app, including the terminal focus code for closing workspace tabs.

#### Based on T3 Code v0.1.14-nightly.20261128.5413

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261128.5413)

## 0.2.6

#### Based on T3 Code v0.1.14-nightly.20261128.5413

- Refreshing workspace files also reloads open previews for large text, Markdown, PDFs, images, audio, and video.
- Scheduled tasks retain their original creation source when edited. Threads started without a branch record the branch of their checkout.
- Mobile settings and the keyboard palette use the same project order as desktop. Mobile users can delete side chats.
- Service update and uninstall messages explain when the service's data directory cannot be read.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261128.5413)

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261128.5413)

## 0.2.5

#### Full-width workspace tabs

Open Files, Diff, Browser, Terminal, and other thread views as full-width tabs. The sidebar keeps its own tabs, and switching views preserves your draft and scroll position.

#### Based on T3 Code v0.1.14-nightly.20261128.5385

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261128.5385)

## 0.2.4

#### Lucide project icons on mobile

Mobile displays selected Lucide project icons supplied by the server. Cached icons remain available offline.

#### Based on T3 Code v0.1.14-nightly.20261128.5385

- Annotate image attachments in the composer before sending them.
- Attach local folders from the composer.
- Save files opened from chat or the file panel to your machine.
- See resource warnings and CPU, memory, and disk use in thread details.
- Control whether T3 Code can read each agent’s usage history and sign-in information.
- Snooze threads until you choose to bring them back.
- Use T3 Code in Polish.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261128.5385)

## 0.2.3

#### Based on T3 Code v0.1.14-nightly.20261128.5372

- View the agent’s current task list in Thread details.
- Open remote localhost links from chat or the terminal using desktop port forwarding.
- Expand images within the Changes and Uncommitted views.
- See which environment each subagent is using.
- Keep your sidebar search query when opening results.
- Refresh usage limits independently of provider health checks.
- Run Cursor turns when team policy blocks T3 Code’s MCP server.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261128.5372)

## 0.2.2

#### Based on T3 Code v0.1.14-nightly.20261127.5359

- Use enrolled phones and tablets from Simlock pools in the Device panel.
- Post an internal note or a customer reply in Jira Service Management.
- Expand or collapse the thread list in busy project folders.
- Return to your previous position when switching between file previews.
- Open Git controls and the command palette faster.
- Browse folders linked from outside the worktree.
- View pull requests from every repository in a multi-repository project.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261127.5359)

## 0.2.1

#### Based on T3 Code v0.1.14-nightly.20261127.5345

- Connect Jira Cloud and link projects to its issue tracker.
- Download repository files from the Files panel and chat links, including over T3 Relay.
- Sign in to sites protected by HTTP Basic Auth from the Browser panel.
- Keep pasted attachments in their original draft when switching threads, and retain images after a reload.
- Retry a failed Codex rewind without removing extra turns or imported history.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.14-nightly.20261127.5345)

## 0.2.0

#### Install G Code alongside T3 Code

G Code ships its own desktop app, `gcode` launcher, and background service. Both apps can use the projects, settings, and history in `~/.t3`. Close one app and stop its service before starting the other.

This is the first regular G Code release. Install it from the [G Code downloads](https://github.com/gerardbalaoro/t3code/releases/latest) to switch from a G Code nightly.

#### Based on T3 Code v0.1.13-nightly.20261125.5258

- Fix repeated Claude MCP app notes after a server restart.

[Full T3 Code release notes](https://github.com/pingdotgg/t3code/releases/tag/v0.1.13-nightly.20261125.5258)
