# G Code Maintenance

Keep the root checkout on `main`. Put application checkouts in `.worktrees/` and preserve existing worktree changes.

- Before editing patches, the upstream pin, or release tooling, read [CONTRIBUTING.md](CONTRIBUTING.md) for the workflow. Target `dev` when a pull request is requested.
- For scheduled nightly maintenance, compare the latest official T3 Code nightly with [the approved source](release/source.json). Report a newer nightly or any patch conflicts for review.

## Patch PRs

- Write a subject-style title in title case and record the feature branch in the patch README front matter. Explain what changes for the user in the body.
- Include an after-only screenshot or demo. For UI changes, show the interaction in light and dark modes. Include any animation that helps explain the behavior.
- Use inline Markdown links with `./` paths for media stored beside the patch README. Run `npm run readme` and commit the compiled root README.
- In the PR, summarize the change, show the after-only evidence, and state what you verified on the assembled app.
- When a feature patch adds a new fork-only setting, declare it with a normal upstream name in the feature patch (so the branch stays standalone against T3 Code) and also add its key to `GCODE_DESKTOP_SETTING_KEYS`, `GCODE_CLIENT_SETTING_KEYS`, or `GCODE_SERVER_SETTING_KEYS` in `00_gcode` (`packages/shared/src/gcodeSettings.ts`) so it persists under `~/.t3/gcode/`.
