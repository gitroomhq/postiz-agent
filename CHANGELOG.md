# Changelog

All notable changes to the Postiz CLI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.42] - 2027-01-02

### Added
- Ads manager commands (require the matching Postiz API release, ads turned on for the workspace and a connected ad account): `ads:accounts`, `ads:connect <network>`, `ads:capabilities`, `ads:results`, `ads:check`, `ads:campaigns`, `ads:targeting`, `ads:limit`, `ads:history`, `ads:changes` and `ads:change <id>` read; `ads:pause`, `ads:activate`, `ads:archive`, `ads:budget`, `ads:update`, `ads:duplicate` and `ads:lookalike` change what runs; `ads:promote`, `ads:campaign` and `ads:ad` create from a JSON file.
- Every ads change is a proposal: what adds spend may wait for an admin to approve it in Postiz (status `PROPOSED` with an `approvalUrl`).

## [2.0.41] - 2027-01-02

### Added
- Comment automations, which answer the people who comment on a post with a public reply, a private message or both (requires the matching Postiz API release): `automations:types`, `automations:list`, `automations:get <id>`, `automations:create`, `automations:update <id>` (only what you pass changes), `automations:pause <id>`, `automations:activate <id>` and `automations:delete <id>`.
- `posts:automation <id> -a <automation-id>` sets the automation of a post (`-a ""` removes it) and `posts:automation-results <id>` shows the last 50 comments it handled.
- `posts:create -a <automation-id>` creates the post with an automation.

## [2.0.39] - 2026-12-28

### Changed
- Skill: `integrations:list` entries have a `refreshNeeded` boolean, true when the channel is disconnected; the skill says posts to a `refreshNeeded` or `disabled` channel are accepted but fail if they come due before the user reconnects or enables it, and to check before scheduling (requires the matching Postiz API release). No CLI change.

## [2.0.38] - 2026-12-22

### Changed
- `clipping:create <url>` takes a video from the media library: pass the `path` returned by `upload` or `media:list`. Links to videos on other websites are refused (requires the matching Postiz API release).

## [2.0.37] - 2026-12-22

### Added
- `posts:list --includeAttachments` returns each post's `attachments` (`path`, plus `id`, `alt`, `thumbnail` and `thumbnailTimestamp` when set; unset fields are omitted) so media can be reused when reposting to another channel (requires the matching Postiz API release).

## [2.0.36] - 2026-12-19

### Changed
- Docs: Facebook and LinkedIn `url` notes cover the organization setting for automatic link preview cards (Settings, Global Settings, off by default): when on, a post without media and without `url` gets the first link of its content as the card, and `"url": ""` means no card. No CLI change.

## [2.0.35] - 2026-12-18

### Changed
- Skill and README: tag an Instagram Business or Creator account with `integrations:trigger <instagram-id> mention`, by exact username, on Instagram (Facebook Business) channels; published as `@username` in post, carousel and Reel captions and in comments, not in Stories. An empty `output` covers personal accounts, unknown usernames and channels whose Facebook Page access comes through Business Manager. No CLI change.

## [2.0.34] - 2026-12-18

### Changed
- Docs: LinkedIn settings list the optional `url`, an `http(s)` link Postiz attaches as a preview card (image, title, description from the page) on posts without media. No CLI change.

## [2.0.33] - 2026-12-16

### Changed
- Skill: `posts:list` entries have a `note`, `null` unless there is something the user should know about a published post (for example, Reddit did not return the link of an image or video post, so it links to the subreddit and its comments were not posted); the skill says the post is published, must not be recreated, and to pass the note on to the user. No CLI change.

## [2.0.32] - 2026-12-14

### Changed
- Skill: `integrations:list` entries have a `reconnectSuggested` boolean, true when the channel works but reconnecting it adds features released after it was connected; the skill says it is not an error and to point the user to the reconnect marker on the channel's avatar in the Postiz calendar. No CLI change.

## [2.0.31] - 2026-12-14

### Changed
- Docs: Instagram settings list the optional `paid_partnership` boolean, which adds Instagram's "Paid partnership" label on Facebook Business-linked `instagram` channels (ignored on `instagram-standalone`). No CLI change.

## [2.0.30] - 2026-12-11

### Changed
- Skill: the authentication section now says that CLI credentials (the saved login and `POSTIZ_API_KEY`) belong to the environment the CLI runs in, that a signed-in Postiz MCP server or connector does not authenticate the CLI, and what to tell the user when `auth:status` prints `Not authenticated`, including setting `POSTIZ_API_KEY` in the environment of a scheduled or unattended run. No CLI change.

## [2.0.29] - 2026-11-18

### Added
- `posts:attachments <id> -m "<url>,<url>"` - Replace the attachments of an unpublished (draft or scheduled) post. The list replaces all the existing attachments of the main post, `-m ""` removes them all, and `--alt` sets alt texts in the same order. The content, settings and publish date stay as they are.

### Changed
- `plugins/dsh-postiz`: list the new MCP tool `postAttachmentsTool` in the README tools table and in the model-facing skill text.

## [2.0.28] - 2026-11-18

### Changed
- `plugins/dsh-postiz`: list the new MCP tools `integrationAnalyticsTool` (channel analytics) and `postAnalyticsTool` (post analytics) in the README tools table and in the model-facing skill text. No CLI change: the CLI already has `analytics:platform` and `analytics:post`.

## [2.0.27] - 2026-10-30

### Added
- `posts:create --alt` - Comma-separated alt texts for the media of the corresponding `-m`, in the same order (repeat it per `-c` like `-m`). Entries left empty keep that media without alt text; use `--json` with `image[].alt` for alt texts that contain commas. Instagram sends it as `alt_text` on images (single and carousel), not on videos or stories.

## [2.0.26] - 2026-10-19

### Added
- `upload --adjust` - Adjust the uploaded file to the platforms' limits (videos scaled to 1080p and re-encoded to H.264 MP4 with AAC audio, oversized images scaled down). Off by default. Wait until `media:status` returns `ready` before publishing a post with the returned `path`, or the post uses the original file.
- `media:status <id>` - Check a file uploaded with `--adjust` via `GET /public/v1/media/:id/status`: `processing` until the adjusted file is in place, `ready` after, and `ready` with a `warning` when the adjustment failed and the original is kept.

## [2.0.25] - 2026-10-15

### Changed
- `README.md`: document `media:list` (media section, API endpoint table and quick reference) and add `CONTRIBUTING.md` with the pull request checklist (version bump, changelog entry, docs and release steps), linked from the README.

## [2.0.24] - 2026-10-15

### Fixed
- npm publish workflow: `pnpm publish` ran the `publish` script in `package.json` as a lifecycle hook right after publishing, which started a second publish that failed with `E409`. The script is renamed to `publish-cli` (docs updated) so the workflow publishes once.

### Changed
- `PUBLISHING.md`: the release steps now include the `gh release create` command.

## [2.0.23] - 2026-10-15

### Fixed
- npm publish workflow: install dependencies with `pnpm install` instead of `pnpm install --frozen-lockfile`, since the root `pnpm-lock.yaml` is not tracked in the repo and the 2.0.22 publish job failed at the install step.

## [2.0.22] - 2026-10-15

### Added
- GitHub Actions workflow that publishes the package to npm when a GitHub release is published (requires the `NPM_TOKEN` repository secret; the release tag must match the `package.json` version, and pre-releases are skipped).

### Changed
- `PUBLISHING.md`: the "Continuous Publishing" section now describes this workflow and the release steps instead of the outdated `cli-v*` tag workflow sample.

## [2.0.21] - 2026-10-13

### Added
- Skill and README: tag a LinkedIn company page in a post by looking it up with `integrations:trigger <id> mention` (exact vanity name) and putting the returned id and label in a mention span. Needs the Postiz API version that exposes the LinkedIn `mention` tool.

## [2.0.20] - 2026-10-08

### Added
- `media:list` - List media already uploaded to the media library via `GET /public/v1/media` (newest first, 18 per page, `--search` by original file name, `--page`), so existing uploads can be reused without uploading again.

## [2.0.19] - 2026-09-21

### Added
- `clipping:create <url>` - Turn a long YouTube video into short vertical clips with burned-in captions via `POST /public/v1/clipping` (`--clips` 1-10, `--fit blur|crop`, `--integrations` to draft every clip on the given channels).
- `clipping:status <id>` - Get a clipping's progress and its clips (hosted video URL, title, post text) via `GET /public/v1/clipping/:id`.
- `clipping:list` - List previous clippings via `GET /public/v1/clipping` (`--page`, 20 per page).

## [2.0.18] - 2026-09-11

### Added
- Gemini CLI extension: a root `gemini-extension.json` so the repo installs with `gemini extensions install https://github.com/gitroomhq/postiz-agent`. It exposes the `postiz` skill from `skills/postiz` and declares the hosted Postiz MCP server (`https://mcp.postiz.com/mcp-oauth-dynamic`, OAuth on first connect via Gemini CLI's automatic OAuth discovery). The repo carries the `gemini-cli-extension` topic, so the [Gemini CLI extensions gallery](https://geminicli.com/extensions/browse/) indexes it from the latest tag.
- DeepSeek Harness plugin: `plugins/dsh-postiz` is an installable `dsh` bundle (`dsh plugin --profile web add dsh-postiz`). It mounts one `@deepseek-ai/dsh-mcp-client` row pointed at the hosted Postiz MCP server (`https://mcp.postiz.com/mcp`, Bearer auth from `POSTIZ_API_KEY`) and registers a `postiz` skill describing the integrationList → integrationSchema → schedulePostTool workflow. Self-hosted instances override `baseUrl` on the `postiz` row. Listed on [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin); the repo now carries the `dsh-plugin` topic.

## [2.0.17] - 2026-09-01

### Added
- Grok Build plugin support: `.grok-plugin/plugin.json` and `.grok-plugin/marketplace.json` (validated with xAI's `validate-catalog.py`). The Grok manifest also declares the hosted Postiz MCP server (`https://mcp.postiz.com/mcp-oauth-dynamic`, OAuth on first connect) via its `mcpServers` field. The Claude Code and Cursor plugins stay skill/CLI-only — there is intentionally no root `.mcp.json`, so installing those plugins never registers a second Postiz MCP server next to an existing connector.

## [2.0.16] - 2026-09-01

### Added
- Cursor plugin support: `.cursor-plugin/plugin.json` and `.cursor-plugin/marketplace.json` so the repo installs as a [Cursor plugin](https://cursor.com/docs/reference/plugins) alongside the existing Claude Code plugin. `skills/postiz/SKILL.md` is now a real file instead of a symlink, regenerated from the root `SKILL.md` by a GitHub Action on every published release (or `pnpm sync-skill` locally).
- `posts:settings` - Update a post's provider settings via `PUT /public/v1/posts/:id/settings` (merged — only the keys you pass change; unpublished DRAFT/QUEUE posts only).

### Changed
- `posts:list` responses now include each post's current `settings`.

## [1.0.0] - 2026-02-13

### Added
- Initial release of Postiz CLI
- `posts:create` - Create new social media posts
- `posts:list` - List all posts with pagination and search
- `posts:delete` - Delete posts by ID
- `integrations:list` - List connected social media integrations
- `upload` - Upload media files (images)
- Environment variable configuration (POSTIZ_API_KEY, POSTIZ_API_URL)
- Comprehensive help documentation
- Example scripts for basic usage and AI agent integration
- SKILL.md for AI agent usage patterns

### Features
- Command-line interface for Postiz API
- Support for scheduled posts
- Multi-platform posting via integrations
- Media upload functionality
- User-friendly error messages with emojis
- JSON output for programmatic parsing
- Comprehensive examples for AI agents
