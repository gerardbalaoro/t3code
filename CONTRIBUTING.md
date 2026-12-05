# Contributing to G Code

The `dev` branch holds [the upstream source pin](release/source.json), [the patch stack](patches/), and the release tooling. GitHub Actions assembles the application from these inputs and builds it from `main`.

## Change a Patch

1. Keep the root checkout on `main`. Develop and test application changes in a checkout under `.worktrees/`.
2. Put each patch in `patches/NN_name/` with a `changes.patch` file and a `README.md` file. Set `title` and `branch` in YAML front matter.
3. Give each patch a unique two-digit prefix. The assembler applies patches in ascending order:
   - `00_gcode` comes first. It holds the G Code changes that stay the same between releases: branding, packaging, the build workflow, and the repository identity files (README, NOTICE, AGENTS, CONTRIBUTING, SECURITY, and GitHub templates).
   - `01` to `98` are feature and fix patches. Develop them on top of `00_gcode`.
   - `99_release` is not stored in `patches/`. The release workflow generates it from the release record, the release notes, and [CHANGELOG.md](CHANGELOG.md).
4. Export the diff with `git diff --binary --full-index --no-renames <base> <tip>`. Use the commits immediately before and after the patch so its diff excludes earlier patches. Refresh any later patches affected by the change.
5. Add a [Changeset](.changeset/) for the `gcode` package. Start each user-facing section with a `####` heading.
6. Run `npm run readme` to compile the feature section from the patch READMEs.
7. Open a PR to `dev` with the patch files, Changeset, and any README update.

## Update the Upstream Nightly

[Check for an upstream nightly](.github/workflows/upstream-nightly.yml) reports when the latest nightly differs from the approved pin.

1. Verify the published nightly tag and the commit it points to. Pin both in [release/source.json](release/source.json).
2. Replay the patch stack on that commit. If assembly reports upstream icon changes, review them, update the distribution patch as needed, and set `iconBase` to the reviewed commit.
3. Add highlights to `release/upstream/<tag>.md`. For an upstream-only update, add a `patch` Changeset with an empty body.
4. Open a PR to `dev` and wait for **Check release inputs**.

## Validate Locally

Use Node.js 24 and jq. Run these commands from the checkout containing your proposed release inputs. Run version validation when the PR adds or updates a Changeset.

```sh
npm ci --ignore-scripts
npm test
node release/scripts/version.mjs validate

mkdir -p .worktrees
candidate="$(mktemp -d .worktrees/gcode.XXXXXX)"
node release/scripts/assemble.mjs "$candidate" https://github.com/gerardsoftware/gcode.git
node release/scripts/check-catalogs.mjs "$candidate" "$(jq -r .upstream.commit release/source.json)"
```

Run tests for the affected application code in the assembled checkout.

## Publish a Release

1. Merge the input PRs you want to ship. [Prepare G Code release](.github/workflows/release-prepare.yml) uses the pending Changesets to generate the version, changelog, and files under `release/versions/`. It opens or updates the release PR from `release`.
2. Review the release notes, source record, and PR checks. The record pins the upstream commit and the exact `dev` commit containing the numbered patches.
3. Merge the release PR after **Check release inputs** passes. [Assemble G Code release](.github/workflows/release-assemble.yml) replays the record and pushes the assembled app to `main`.
4. Follow **Build and publish G Code** through artifact verification and check that the release appears on [GitHub Releases](https://github.com/gerardsoftware/gcode/releases). Finish publication before advancing to the next release.

If assembly fails, rerun **Assemble G Code release** or dispatch it on `dev` for the recorded version. If the build or upload fails, rerun the original `main` build so it uses the same assembled commit.

### Publishing Credentials

Grant this repository access to the organization Actions secrets `RELEASE_APP_CLIENT_ID` and `RELEASE_APP_PRIVATE_KEY`. Install the matching GitHub App on this repository with Contents, Workflows, and Pull Requests write access. The app must be able to update `main` and create release tags.
