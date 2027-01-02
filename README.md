<p align="center">
  <img src="assets/logo.svg" alt="Postiz" width="96" />
</p>

<p align="center">
  <strong>Schedule posts with agents to:</strong><br />
  <a href="https://postiz.com/chatgpt">ChatGPT</a> ·
  <a href="https://postiz.com/claude">Claude</a> ·
  <a href="https://postiz.com/claude-cowork">Claude Cowork</a> ·
  <a href="https://postiz.com/claude-code">Claude Code</a> ·
  <a href="https://postiz.com/codex">Codex</a> ·
  <a href="https://postiz.com/cursor">Cursor</a> ·
  <a href="https://postiz.com/openclaw">OpenClaw</a> ·
  <a href="https://postiz.com/hermes">Hermes Agent</a> ·
  <a href="https://postiz.com/grok-bot">Grok Bot</a> ·
  <a href="https://postiz.com/grok-build">Grok Build</a> ·
  <a href="https://postiz.com/muse">Muse</a> ·
  <a href="https://postiz.com/perplexity-computer">Perplexity Computer</a> ·
  <a href="https://postiz.com/nanoclaw">nanoclaw</a> ·
  <a href="https://postiz.com/paperclip">Paperclip</a> ·
  <a href="https://postiz.com/mcp">MCP Server</a> ·
  <a href="https://postiz.com/agent">AI Agents CLI</a>
</p>

## Install as a skill

```bash
npx skills add gitroomhq/postiz-agent
```

### Claude Code plugin

```bash
/plugin marketplace add gitroomhq/postiz-agent
/plugin install postiz@postiz-agent
```

### Grok Build plugin

Postiz is listed in the [xAI plugin marketplace](https://github.com/xai-org/plugin-marketplace) — install it from the marketplace inside Grok Build. This repo also carries its own `.grok-plugin/plugin.json` manifest and `.grok-plugin/marketplace.json` catalog, so it can be added as a marketplace source directly.

The Grok plugin also bundles the hosted Postiz MCP server (`https://mcp.postiz.com/mcp-oauth-dynamic`) via the `mcpServers` field in `.grok-plugin/plugin.json` — you'll be asked to sign in to Postiz on first connection; no token or local install needed. The Claude Code and Cursor plugins are skill/CLI-only and do not register an MCP server.

### Cursor plugin

This repo ships a [Cursor plugin](https://cursor.com/docs/reference/plugins) manifest at `.cursor-plugin/plugin.json`.

- **From the marketplace / Customize panel:** open **Customize** in the Cursor sidebar, find **postiz**, and select **Install** (project or user scope).
- **Local install (development):**

  ```bash
  git clone https://github.com/gitroomhq/postiz-agent.git
  ln -s "$(pwd)/postiz-agent" ~/.cursor/plugins/local/postiz
  ```

  then restart Cursor or run **Developer: Reload Window**.

The plugin exposes the `postiz` skill, which drives the `postiz` CLI (the CLI handles media uploads, which is required for image/video posts). Make sure the CLI is installed (`npm install -g postiz`) and authenticated (`postiz auth:login` or `export POSTIZ_API_KEY=...`) before asking the agent to post.

### Gemini CLI extension

This repo is a [Gemini CLI extension](https://geminicli.com/docs/extensions/) (`gemini-extension.json` at the root) and is indexed in the [extensions gallery](https://geminicli.com/extensions/browse/).

```bash
gemini extensions install https://github.com/gitroomhq/postiz-agent
```

It installs the `postiz` skill and the hosted Postiz MCP server (`https://mcp.postiz.com/mcp-oauth-dynamic`). Gemini CLI opens a browser to sign in to Postiz on first use; run `/mcp auth postiz` to re-authenticate. The skill drives the `postiz` CLI for media uploads, so install it with `npm install -g postiz` for image or video posts.

### Qwen Code

Qwen Code installs Claude Code marketplaces directly, so no separate manifest is needed:

```bash
qwen extensions install gitroomhq/postiz-agent:postiz
```

### DeepSeek Harness plugin

This repo ships a [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) (`dsh`) bundle at [`plugins/dsh-postiz`](plugins/dsh-postiz). It connects the agent to the hosted Postiz MCP server and registers a `postiz` workflow skill.

```bash
dsh plugin --profile web add "github:gitroomhq/postiz-agent#path:/plugins/dsh-postiz"
export POSTIZ_API_KEY=your-api-key   # Postiz → Settings → Developers → Public API
dsh web
```

The Postiz tools then appear as `mcp__postiz__*` (`integrationList`, `integrationSchema`, `schedulePostTool`, ...). Self-hosted instances override `baseUrl` on the `postiz` row. See the [plugin README](plugins/dsh-postiz/README.md) for configuration.

# Postiz CLI

**Social media automation CLI for AI agents** - Schedule posts across 28+ platforms programmatically.

The Postiz CLI provides a command-line interface to the Postiz API, enabling developers and AI agents to automate social media posting, manage content, and handle media uploads across platforms like Twitter/X, LinkedIn, Reddit, YouTube, TikTok, Instagram, Facebook, and more.

---

## Installation

### From npm (Recommended)

```bash
npm install -g postiz
# or
pnpm install -g postiz
```

---

## Authentication

### Option 1: OAuth2 (Recommended)

Authenticate using the device flow — no client ID or secret needed:

```bash
postiz auth:login
```

This will:
1. Display a one-time code in your terminal
2. Open your browser to authorize
3. Automatically save credentials to `~/.postiz/credentials.json`

```bash
# Check current auth status (verifies credentials are still valid)
postiz auth:status

# Remove stored credentials
postiz auth:logout
```

#### Self-Hosting the Auth Server

By default, `postiz auth:login` uses the hosted auth server at `cli-auth.postiz.com`. If you want to self-host the OAuth2 device flow server, follow the guide in [`server/SERVER.md`](./server/SERVER.md).

### Option 2: API Key

```bash
export POSTIZ_API_KEY=your_api_key_here
```

**Optional:** Custom API endpoint

```bash
export POSTIZ_API_URL=https://your-custom-api.com
```

> **Note:** OAuth2 credentials take priority over the API key when both are present.

---

## Commands

### Discovery & Settings

**List all connected integrations**
```bash
postiz integrations:list
postiz integrations:list --group "customer-id"
```

Returns integration IDs, provider names, and metadata. Use `--group` to return only the channels assigned to a specific group (customer).

**List all groups (customers)**
```bash
postiz integrations:groups
```

Returns all groups (customers) for your organization as `{id, name}`. Use a group's `id` with `integrations:list --group` to filter channels.

**Get integration settings schema**
```bash
postiz integrations:settings <integration-id>
```

Returns character limits, required settings, and available tools for fetching dynamic data.

**Trigger integration tools**
```bash
postiz integrations:trigger <integration-id> <method-name>
postiz integrations:trigger <integration-id> <method-name> -d '{"key":"value"}'
```

Fetch dynamic data like Reddit flairs, YouTube playlists, LinkedIn companies, etc.

**Examples:**
```bash
# Get Reddit flairs
postiz integrations:trigger reddit-123 getFlairs -d '{"subreddit":"programming"}'

# Get YouTube playlists
postiz integrations:trigger youtube-456 getPlaylists

# Get LinkedIn companies
postiz integrations:trigger linkedin-789 getCompanies

# Find a LinkedIn company page to tag, by its exact vanity name
postiz integrations:trigger linkedin-789 mention -d '{"query":"microsoft"}'

# Find an Instagram Business or Creator account to tag, by its exact username
# (Instagram Facebook Business channels only)
postiz integrations:trigger instagram-123 mention -d '{"query":"natgeo"}'
```

---

### Creating Posts

**Simple scheduled post**
```bash
postiz posts:create -c "Content" -s "2024-12-31T12:00:00Z" -i "integration-id"
```

**Draft post**
```bash
postiz posts:create -c "Content" -s "2024-12-31T12:00:00Z" -t draft -i "integration-id"
```

**Post with media**
```bash
postiz posts:create -c "Content" -m "img1.jpg,img2.jpg" -s "2024-12-31T12:00:00Z" -i "integration-id"
```

**Post with comments** (each comment can have its own media)
```bash
postiz posts:create \
  -c "Main post" -m "main.jpg" \
  -c "First comment" -m "comment1.jpg" \
  -c "Second comment" -m "comment2.jpg,comment3.jpg" \
  -s "2024-12-31T12:00:00Z" \
  -i "integration-id"
```

**Multi-platform post**
```bash
postiz posts:create -c "Content" -s "2024-12-31T12:00:00Z" -i "twitter-id,linkedin-id,facebook-id"
```

**Platform-specific settings**
```bash
postiz posts:create \
  -c "Content" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"subreddit":[{"value":{"subreddit":"programming","title":"Post Title","type":"text"}}]}' \
  -i "reddit-id"
```

**Complex post from JSON file**
```bash
postiz posts:create --json post.json
```

**Options:**
- `-c, --content` - Post/comment content (use multiple times for posts with comments)
- `-s, --date` - Schedule date in ISO 8601 format (REQUIRED)
- `-t, --type` - Post type: "schedule" or "draft" (default: "schedule")
- `-m, --media` - Comma-separated media URLs for corresponding `-c`
- `--alt` - Comma-separated alt texts for the media of the corresponding `-m`, same order (use `--json` with `image[].alt` for alt texts containing commas)
- `-i, --integrations` - Comma-separated integration IDs (required)
- `-d, --delay` - Delay between comments in minutes (default: 0)
- `--settings` - Platform-specific settings as JSON string
- `-a, --automation` - ID of a comment automation to run on the post (see [Comment Automations](#comment-automations))
- `-j, --json` - Path to JSON file with full post structure
- `--shortLink` - Use short links (default: true)

---

### Managing Posts

**List posts**
```bash
postiz posts:list
postiz posts:list --startDate "2024-01-01T00:00:00Z" --endDate "2024-12-31T23:59:59Z"
postiz posts:list --customer "customer-id"
postiz posts:list --includeAttachments
```

Defaults to last 30 days to next 30 days if dates not specified. Each returned post includes its current `settings` (returned as a JSON string — `JSON.parse` it). The intended workflow is `posts:list` (read current settings) → `posts:settings` (patch them).

With `--includeAttachments` each post also carries an `attachments` array (`path`, plus `id`, `alt`, `thumbnail` and `thumbnailTimestamp` when set). To repost or mirror a post on another channel, pass those `path` values as the new post's attachments instead of uploading the file again.

**Delete post**
```bash
postiz posts:delete <post-id>
```

**Change post status (draft ↔ schedule)**
```bash
postiz posts:status <post-id> --status draft
postiz posts:status <post-id> --status schedule
```

Move a scheduled post back to a draft, or promote a draft into the publishing queue. Switching to `draft` also terminates any workflow that's already running for the post, so it won't publish. Switching to `schedule` queues the post for publishing at its stored date.

**Replace a post's attachments**
```bash
postiz posts:attachments <post-id> -m "https://uploads.postiz.com/a.png,https://uploads.postiz.com/b.png"
postiz posts:attachments <post-id> -m "https://uploads.postiz.com/a.png" --alt "A red bicycle"
postiz posts:attachments <post-id> -m ""
```

Replaces the attachments of the main post server-side. The list you pass **replaces** all the existing attachments, so pass the full list the post should have; `-m ""` removes them all. The content, settings and publish date stay as they are. Only **DRAFT/QUEUE** (unpublished) posts can be updated; published posts are rejected. Pass the **main post id**, not a comment id; the attachments of comments are not changed. Removing all the attachments is refused when it would leave the post invalid: a post with no text, or a scheduled post on a platform that requires media.

**Update a post's provider-specific settings**
```bash
postiz posts:settings <post-id> --settings '{"content_posting_method":"DIRECT_POST"}'
postiz posts:settings <post-id> --settings '{"subreddit":[{"value":{"subreddit":"/r/selfhosted","title":"My title","type":"self","is_flair_required":true}}]}'
```

Patches a post's settings server-side. The backend **merges** the object — only the keys you pass change, everything else is preserved — so pass a partial object, not the full settings blob. Only **DRAFT/QUEUE** (unpublished) posts can be updated; published posts are rejected. Pass the **main post id**, not a comment id. Do **not** include `__type` — the backend adds it automatically from the integration.

**Set or remove a post's comment automation**
```bash
postiz posts:automation <post-id> -a "<automation-id>"
postiz posts:automation <post-id> -a ""
postiz posts:automation-results <post-id>
```

See [Comment Automations](#comment-automations).

---

### Analytics

**Get platform analytics**
```bash
postiz analytics:platform <integration-id>
postiz analytics:platform <integration-id> -d 30
```

Returns metrics like followers, impressions, and engagement over time for a specific integration/channel. The `-d` flag specifies the number of days to look back (default: 7).

**Get post analytics**
```bash
postiz analytics:post <post-id>
postiz analytics:post <post-id> -d 30
```

Returns metrics like likes, comments, shares, and impressions for a specific published post.

**⚠️ If `analytics:post` returns `{"missing": true}`**, the post was published but the platform didn't return a usable post ID. You must resolve this before analytics will work:

```bash
# 1. List available content from the provider
postiz posts:missing <post-id>

# 2. Connect the correct content to the post
postiz posts:connect <post-id> --release-id "7321456789012345678"

# 3. Analytics will now work
postiz analytics:post <post-id>
```

---

### Connecting Missing Posts

Some platforms (e.g. TikTok) don't return a post ID immediately after publishing. The post's `releaseId` is set to `"missing"` and analytics won't work until resolved.

**List available content from the provider**
```bash
postiz posts:missing <post-id>
```

Returns an array of `{id, url}` items representing recent content from the provider. Returns an empty array if the provider doesn't support this feature.

**Connect a post to its published content**
```bash
postiz posts:connect <post-id> --release-id "<content-id>"
```

---

### Media Upload

**Upload file and get URL**
```bash
postiz upload <file-path>
```

**⚠️ IMPORTANT: Upload Files Before Posting**

You **must** upload media files to Postiz before using them in posts. Many platforms (especially TikTok, Instagram, and YouTube) require verified/trusted URLs and will reject external links.

**Workflow:**
1. Upload your file using `postiz upload`
2. Extract the returned URL
3. Use that URL in your post's `-m` parameter

**Supported formats:**
- **Images:** PNG, JPG, JPEG, GIF
- **Videos:** MP4

**Example:**
```bash
# 1. Upload the file first
RESULT=$(postiz upload video.mp4)
PATH=$(echo "$RESULT" | jq -r '.path')

# 2. Use the Postiz URL in your post
postiz posts:create -c "Check out my video!" -s "2024-12-31T12:00:00Z" -m "$PATH" -i "tiktok-id"
```

**Adjust media to the platforms' limits**

Platforms reject media that is too large, too small or in an encoding they don't accept. Add `--adjust` (off by default) to adjust the file after the upload: videos get their short side scaled to 1080 px (long side at most 1920 px) and are re-encoded to H.264 MP4 with AAC audio, images are only scaled down to fit 1080 x 1920 and keep their format.
```bash
postiz upload video.mp4 --adjust
postiz media:status <id>       # "processing" until the adjusted file is in place, then "ready"
```

The status is `processing` until the adjusted file replaces the original at the same `path`, usually within seconds. Poll `media:status` and wait until it is `ready` before publishing a post with this `path`: a post published while it is `processing` uses the original, unadjusted file. If the adjustment fails, the original is kept and used for publishing, and the status is `ready` with a `warning`. Without `--adjust` the upload is synchronous and the `path` is ready immediately.

**Reuse already uploaded media**

Files already in your media library do not need uploading again. List them (newest first, 18 per page) and reuse a file's `path`:
```bash
postiz media:list
postiz media:list -s banner    # filter by original file name (case-insensitive)
postiz media:list -p 2         # page number, starting at 1
```

Returns an object with `pages` (the total page count) and `results`, a list of files with `id`, `name`, `originalName`, `path` (the URL to reuse in a post) and `createdAt`.

**Why this is required:**
- **TikTok, Instagram, YouTube** only accept URLs from trusted domains
- **Security:** Platforms verify media sources to prevent abuse
- **Reliability:** Postiz ensures your media is always accessible

---

### Clipping

Turn a long video from your media library into short vertical clips with burned-in captions. Upload the video first (`postiz upload`) or find it with `postiz media:list`, and pass its `path`; links to videos on other websites are refused. The best parts are picked automatically and every clip is saved to your media library. Pass integrations to also get a **draft** post per clip on every channel (nothing is scheduled or published).

**Start a clipping**
```bash
postiz clipping:create "https://uploads.postiz.com/my-long-video.mp4"
postiz clipping:create "https://uploads.postiz.com/my-long-video.mp4" -n 3 -f crop -i "tiktok-id,instagram-id"
```

| Option | Alias | Description |
|--------|-------|-------------|
| `--integrations` | `-i` | Comma-separated integration IDs to create a draft post for every clip |
| `--clips` | `-n` | Maximum number of clips, 1-10 (default: 5) |
| `--fit` | `-f` | `blur` (default) keeps the whole picture over a blurred copy of itself, `crop` fills the clip and cuts the sides |

Returns `{"id": "<clipping-id>"}` right away — clipping takes several minutes.

**Check the status and get the clips**
```bash
postiz clipping:status <clipping-id>
```

The `status` moves through `analysing`, `transcribing`, `picking` and `rendering`, and ends on `completed` or `failed`. When completed, every clip carries its `title`, `content`, hosted video `path` and `thumbnail`. When failed, `error` says why and the clipping minutes are given back.

**List clippings**
```bash
postiz clipping:list
postiz clipping:list --page 2
```

Clipping uses the clipping minutes of your subscription: one minute for every minute of the source video. Only one clipping runs at a time per account.

---

### Comment Automations

An automation answers the people who comment on a post: with a public reply to the comment, a private message to the commenter, or both. It belongs to one platform. It runs on the posts it is set on, and on every post of the channels passed in `--channels` that has no automation of its own.

**List the platforms that can run automations**
```bash
postiz automations:types
```

Returns `[{ identifier, name, actions: [{ type, title, description, maxLength, linksClickable }] }]`. `identifier` is the value for `--platform`, `type` is `reply` (public reply) or `dm` (private message), and `maxLength` is the limit of each text. An empty list means automations are not turned on for the Postiz instance.

**List, get**
```bash
postiz automations:list
postiz automations:get <automation-id>
```

Every automation has `id`, `name`, `platform`, `activated`, `channels`, `trigger` (`match`, `keywords`, `exclude`), `reply` and `dm`. `automations:list` adds `createdAt` and `stats` (`sent`, `failed`, `skipped` over the last 30 days).

**Create**
```bash
postiz automations:create -n "Send the guide" -p instagram -k guide -k link \
  --reply "Sent you a message!" --dm "Here is the guide: https://example.com/guide"

postiz automations:create -n "Thank everyone" -p instagram --match any \
  --reply "Thank you!" --reply "Thanks a lot!" --channels "instagram-id"

postiz automations:create --json ./automation.json
```

**Options:**
- `-n, --name` - Name of the automation, 1-100 characters (required)
- `-p, --platform` - Platform `identifier` from `automations:types` (required, can not be changed later)
- `--match` - `any` every comment, `contains` a keyword anywhere in the comment, `word` a keyword as a whole word (default), `exact` the whole comment is a keyword
- `-k, --keyword` - Keyword that triggers the automation (can be used multiple times, up to 50, each up to 100 characters; at least one unless `--match any`)
- `--exclude` - A comment with this text is not answered (can be used multiple times, up to 50)
- `--reply` - Public reply text (can be used multiple times, up to 20; one is picked at random every time)
- `--dm` - Private message text (can be used multiple times, up to 20; one is picked at random every time)
- `--channels` - Comma-separated list of integration IDs of the same platform (up to 100)
- `--paused` - Create the automation paused (it is live otherwise)
- `-j, --json` - Path to JSON file with the full automation body (`name`, `platform`, `trigger`, `reply`, `dm`, `channels`, `activated`)

At least one `--reply` or `--dm` is required. Returns `{"id": "<automation-id>"}`.

**Update**
```bash
postiz automations:update <automation-id> --dm "Here is the new guide: https://example.com/guide-2"
postiz automations:update <automation-id> --match contains -k guide -k ebook
postiz automations:update <automation-id> --channels ""
```

Takes the same options as `automations:create`, except `--platform` and `--paused`. Only what you pass changes: the CLI reads the automation and sends it back with your changes. A list option replaces the whole list (pass every keyword, not only the new one), and an empty string clears it (`--reply ""`, `--channels ""`). With `--json`, the file holds only the fields to change.

**Pause, turn on, delete**
```bash
postiz automations:pause <automation-id>
postiz automations:activate <automation-id>
postiz automations:delete <automation-id>
```

**Automation of a post**
```bash
postiz posts:create -c "Comment GUIDE to get the link" -s "2024-12-31T12:00:00Z" -a "<automation-id>" -i "instagram-id"
postiz posts:automation <post-id> -a "<automation-id>"
postiz posts:automation <post-id> -a ""
postiz posts:automation-results <post-id>
```

`posts:create -a` sets the automation on every post it creates (in `--json` mode add `automationId` to the items of `posts[]`); an id of another platform than the channel, or of a deleted automation, is ignored and the post is created without an automation. `posts:automation` sets the automation of an existing post, a draft, a scheduled or a published one, and `-a ""` removes it. Pass the **main post id**, not a comment id; a post created for several channels has a separate id per channel. `posts:list` returns the `automationId` of every post.

`posts:automation-results` returns `{ postId, automationId, stats: { queued, sent, failed, skipped }, runs }`: the last 50 comments the automation handled on the post, each with `senderName`, `text`, `status` (`QUEUED`, `SENT`, `FAILED`, `SKIPPED`), `reason`, `replied` (a public reply was sent), `messaged` (a private message was sent) and `createdAt`.

Automations need a plan that includes them (`402` otherwise) and use its monthly automation runs: one run is one person answered on one post. A channel connected before automations existed has to be reconnected in the Postiz dashboard to grant the messaging permissions; until then nothing is sent from it.

### Ads

The ads manager runs ads on the user's own ad accounts (Meta and the other networks turned on for the Postiz instance). The ad network charges the ad account directly, Postiz takes no fee on ad spend. The commands need ads to be turned on for the workspace and an ad account connected in Postiz.

```bash
# 1. The ad accounts (their "id" is <account> below) and the networks that can be connected
postiz ads:accounts
postiz ads:connect meta                      # a URL the user opens in a browser signed in to Postiz

# 2. Read
postiz ads:capabilities <account>            # goals, targeting, budgets, identities, lead forms
postiz ads:results <account> --from 2027-01-01 --to 2027-01-31
postiz ads:results <account> --from 2027-01-01 --to 2027-01-31 --level CAMPAIGN --entity <campaign-id> --breakdown COUNTRY
postiz ads:check <account> --from 2027-01-01 --to 2027-01-31      # problems found and the changes that answer them
postiz ads:campaigns <account> --from 2027-01-01 --to 2027-01-31  # campaigns with status, budget and numbers
postiz ads:campaigns <account> --from 2027-01-01 --to 2027-01-31 --level ADSET --parent <campaign-id>
postiz ads:targeting <account> -t location -q "Germany"
postiz ads:limit <account>                   # the spend limit an admin set
postiz ads:history <account> --from 2027-01-01 --to 2027-01-07    # what changed on the network itself

# 3. Change what runs
postiz ads:pause <account> --level CAMPAIGN --id <campaign-id>
postiz ads:activate <account> --level ADSET --id <ad-set-id> --reason "Creative approved"
postiz ads:budget <account> --level CAMPAIGN --id <campaign-id> -t daily -a 25
postiz ads:update <account> --level CAMPAIGN --id <campaign-id> --end "2027-02-01T00:00:00Z"
postiz ads:duplicate <account> --level CAMPAIGN --id <campaign-id> -n "Spring sale (copy)"
postiz ads:archive <account> --level AD --id <ad-id>
postiz ads:lookalike <account> -n "Buyers lookalike US 1%" --source <audience-id> --country US --percent 1

# 4. Create (the body comes from a JSON file)
postiz ads:promote <account> --json ./promote.json     # promote a Postiz post
postiz ads:campaign <account> --json ./campaign.json   # a new campaign with its ad set and first ad
postiz ads:ad <account> --json ./ad.json               # a new ad in an existing ad set

# 5. Follow the changes
postiz ads:changes --status open
postiz ads:change <change-id>
```

**promote.json** (`ads:promote`)
```json
{
  "postId": "<postiz-post-id>",
  "name": "Promote: spring sale post",
  "goal": "ENGAGEMENT",
  "budget": { "type": "DAILY", "amount": 10 },
  "schedule": { "startTime": "2027-02-01T00:00:00Z", "endTime": "2027-02-08T00:00:00Z" },
  "targeting": {
    "locations": [{ "id": "US", "name": "United States", "type": "country" }],
    "ageMin": 18,
    "ageMax": 45
  },
  "activate": false,
  "reason": "The post did well organically"
}
```

**campaign.json** (`ads:campaign`)
```json
{
  "name": "Spring sale",
  "goal": "TRAFFIC",
  "budget": { "type": "DAILY", "amount": 25 },
  "schedule": { "startTime": "2027-02-01T00:00:00Z" },
  "targeting": {
    "locations": [{ "id": "US", "name": "United States", "type": "country" }]
  },
  "creative": {
    "identityId": "<identity id from ads:capabilities>",
    "text": "20% off everything this week",
    "headline": "Spring sale",
    "link": "https://example.com/sale",
    "callToAction": "SHOP_NOW",
    "media": ["<media id from media:list>"]
  },
  "activate": false
}
```

**ad.json** (`ads:ad`)
```json
{
  "name": "Spring sale - video",
  "adSetId": "<ad set id from ads:campaigns --level ADSET>",
  "creative": {
    "identityId": "<identity id from ads:capabilities>",
    "text": "20% off everything this week",
    "link": "https://example.com/sale",
    "media": ["<media id from media:list>"]
  },
  "activate": false
}
```

- Every change is a **proposal**. The result has a `status`: `APPLIED`/`APPROVED`/`APPLYING` means it is on its way or done, `PROPOSED` means it waits for an admin to approve it in Postiz and comes with an `approvalUrl` to give the user, `WAITING_FOR_POST` means a promotion waits for its scheduled post to be published. Nothing can be approved or rejected from the CLI.
- Pausing, lowering a budget, an earlier end date, a new name, a copy and a lookalike spend nothing more and are applied right away. Turning on, raising a budget, a later end date and anything created with `"activate": true` add spend: they are applied right away only when the ad account's spend limit lets agents apply them (`ads:limit`), otherwise they wait for an admin. `ads:archive` always waits for an admin, and where the network deletes instead of archiving it can not be undone.
- A change over the spend limit is refused with `OVER_LIMIT`, and what an admin protected with `PROTECTED`. Errors come as `{ message, code, retryable, validValues }`: `RATE_LIMITED` and `UNAVAILABLE` can be tried again later, `TOKEN_EXPIRED` means the user connects the ad network again in Postiz, and `ADS_DISABLED` (404) means ads are not turned on for the workspace.
- Money is in the ad account's currency, in main units (`10.5` is $10.50), and days are in the ad account's timezone. Numbers can be up to 15 minutes old (`fetchedAt`).
- `--idempotency-key` returns the change the same key already made instead of a second one: use one per change, and reuse it only to retry the same request.
- `--finding` takes the `id` of an `ads:check` finding the change answers, and `--undo` the id of an applied change to take back.
- Use the targeting options exactly as `ads:targeting` returns them (`id`, `name`, `type`), the goals, calls to action and declarations from `ads:capabilities`, and media ids from `media:list`.
- Lead forms are returned with their name and how many people filled them, never with what people wrote.

---

## Platform-Specific Features

### Reddit
```bash
# Get available flairs
postiz integrations:trigger reddit-id getFlairs -d '{"subreddit":"programming"}'

# Post with subreddit and flair
postiz posts:create \
  -c "Content" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"subreddit":[{"value":{"subreddit":"programming","title":"My Post","type":"text","is_flair_required":true,"flair":{"id":"flair-123","name":"Discussion"}}}]}' \
  -i "reddit-id"
```

### YouTube
```bash
# Get playlists
postiz integrations:trigger youtube-id getPlaylists

# Upload video FIRST (required!)
VIDEO=$(postiz upload video.mp4)
VIDEO_URL=$(echo "$VIDEO" | jq -r '.path')

# Post with uploaded video URL
postiz posts:create \
  -c "Video description" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"title":"Video Title","type":"public","tags":[{"value":"tech","label":"Tech"}],"playlistId":"playlist-id"}' \
  -m "$VIDEO_URL" \
  -i "youtube-id"
```

### TikTok
```bash
# Upload video FIRST (TikTok only accepts verified URLs!)
VIDEO=$(postiz upload video.mp4)
VIDEO_URL=$(echo "$VIDEO" | jq -r '.path')

# Post with uploaded video URL
postiz posts:create \
  -c "Video caption #fyp" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"privacy_level":"PUBLIC_TO_EVERYONE","duet":true,"stitch":true,"content_posting_method":"DIRECT_POST"}' \
  -m "$VIDEO_URL" \
  -i "tiktok-id"
```

### LinkedIn
```bash
# Get companies you can post to
postiz integrations:trigger linkedin-id getCompanies

# Post as company
postiz posts:create \
  -c "Company announcement" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"companyId":"company-123"}' \
  -i "linkedin-id"
```

### X (Twitter)
```bash
# Create thread
postiz posts:create \
  -c "Thread 1/3 🧵" \
  -c "Thread 2/3" \
  -c "Thread 3/3" \
  -s "2024-12-31T12:00:00Z" \
  -d 2000 \
  -i "twitter-id"

# With reply settings
postiz posts:create \
  -c "Tweet content" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"who_can_reply_post":"everyone"}' \
  -i "twitter-id"
```

### Instagram
```bash
# Upload image FIRST (Instagram requires verified URLs!)
IMAGE=$(postiz upload image.jpg)
IMAGE_URL=$(echo "$IMAGE" | jq -r '.path')

# Regular post
postiz posts:create \
  -c "Caption #hashtag" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"post_type":"post"}' \
  -m "$IMAGE_URL" \
  -i "instagram-id"

# Story (upload first)
STORY=$(postiz upload story.jpg)
STORY_URL=$(echo "$STORY" | jq -r '.path')

postiz posts:create \
  -c "" \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"post_type":"story"}' \
  -m "$STORY_URL" \
  -i "instagram-id"
```

**See [PROVIDER_SETTINGS.md](./PROVIDER_SETTINGS.md) for all 28+ platforms.**

---

## Features for AI Agents

### Discovery Workflow
The CLI enables dynamic discovery of integration capabilities:

1. **List integrations** - Get available social media accounts
2. **Get settings** - Retrieve character limits, required fields, and available tools
3. **Trigger tools** - Fetch dynamic data (flairs, playlists, boards, etc.)
4. **Create posts** - Use discovered data in posts
5. **Analyze** - Get post analytics; if `{"missing": true}` is returned, resolve with `posts:missing` + `posts:connect`

This allows AI agents to adapt to different platforms without hardcoded knowledge.

### JSON Mode
For complex posts with multiple platforms and settings:

```bash
postiz posts:create --json complex-post.json
```

JSON structure:
```json
{
  "integrations": ["twitter-123", "linkedin-456"],
  "posts": [
    {
      "provider": "twitter",
      "post": [
        {
          "content": "Tweet version",
          "image": ["twitter-image.jpg"]
        }
      ]
    },
    {
      "provider": "linkedin",
      "post": [
        {
          "content": "LinkedIn version with more context...",
          "image": ["linkedin-image.jpg"]
        }
      ],
      "settings": {
        "__type": "linkedin",
        "companyId": "company-123"
      }
    }
  ]
}
```

### All Output is JSON
Every command outputs JSON for easy parsing:

```bash
INTEGRATIONS=$(postiz integrations:list | jq -r '.')
REDDIT_ID=$(echo "$INTEGRATIONS" | jq -r '.[] | select(.identifier=="reddit") | .id')
```

### Threading Support
Comments are automatically converted to threads/replies based on platform:
- **Twitter/X**: Thread of tweets
- **Reddit**: Comment replies
- **LinkedIn**: Comment on post
- **Instagram**: First comment

```bash
postiz posts:create \
  -c "Main post" \
  -c "Comment 1" \
  -c "Comment 2" \
  -i "integration-id"
```

---

## Common Workflows

### Reddit Post with Flair
```bash
#!/bin/bash
REDDIT_ID=$(postiz integrations:list | jq -r '.[] | select(.identifier=="reddit") | .id')
FLAIRS=$(postiz integrations:trigger "$REDDIT_ID" getFlairs -d '{"subreddit":"programming"}')
FLAIR_ID=$(echo "$FLAIRS" | jq -r '.output[0].id')

postiz posts:create \
  -c "My post content" \
  -s "2024-12-31T12:00:00Z" \
  --settings "{\"subreddit\":[{\"value\":{\"subreddit\":\"programming\",\"title\":\"Post Title\",\"type\":\"text\",\"is_flair_required\":true,\"flair\":{\"id\":\"$FLAIR_ID\",\"name\":\"Discussion\"}}}]}" \
  -i "$REDDIT_ID"
```

### YouTube Video Upload
```bash
#!/bin/bash
VIDEO=$(postiz upload video.mp4)
VIDEO_PATH=$(echo "$VIDEO" | jq -r '.path')

postiz posts:create \
  -c "Video description..." \
  -s "2024-12-31T12:00:00Z" \
  --settings '{"title":"My Video","type":"public","tags":[{"value":"tech","label":"Tech"}]}' \
  -m "$VIDEO_PATH" \
  -i "youtube-id"
```

### Multi-Platform Campaign
```bash
#!/bin/bash
postiz posts:create \
  -c "Same content everywhere" \
  -s "2024-12-31T12:00:00Z" \
  -m "image.jpg" \
  -i "twitter-id,linkedin-id,facebook-id"
```

### Batch Scheduling
```bash
#!/bin/bash
DATES=("2024-02-14T09:00:00Z" "2024-02-15T09:00:00Z" "2024-02-16T09:00:00Z")
CONTENT=("Monday motivation 💪" "Tuesday tips 💡" "Wednesday wisdom 🧠")

for i in "${!DATES[@]}"; do
  postiz posts:create \
    -c "${CONTENT[$i]}" \
    -s "${DATES[$i]}" \
    -i "twitter-id"
done
```

---

## Documentation

**For AI Agents:**
- **[SKILL.md](./SKILL.md)** - Complete skill reference with patterns and examples

**Deep-Dive Guides:**
- **[HOW_TO_RUN.md](./HOW_TO_RUN.md)** - Installation and setup methods
- **[COMMAND_LINE_GUIDE.md](./COMMAND_LINE_GUIDE.md)** - Complete command syntax reference
- **[PROVIDER_SETTINGS.md](./PROVIDER_SETTINGS.md)** - All platform settings schemas
- **[INTEGRATION_TOOLS_WORKFLOW.md](./INTEGRATION_TOOLS_WORKFLOW.md)** - Tools workflow guide
- **[INTEGRATION_SETTINGS_DISCOVERY.md](./INTEGRATION_SETTINGS_DISCOVERY.md)** - Settings discovery
- **[SUPPORTED_FILE_TYPES.md](./SUPPORTED_FILE_TYPES.md)** - Media format reference
- **[PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md)** - Code architecture
- **[PUBLISHING.md](./PUBLISHING.md)** - npm publishing guide

**Examples:**
- **[examples/EXAMPLES.md](./examples/EXAMPLES.md)** - Comprehensive examples
- **[examples/](./examples/)** - Ready-to-use scripts and JSON files

---

## API Endpoints

The CLI interacts with these Postiz API endpoints:

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/public/v1/posts` | POST | Create a post |
| `/public/v1/posts` | GET | List posts |
| `/public/v1/posts/:id` | DELETE | Delete a post |
| `/public/v1/posts/:id/settings` | PUT | Update a post's provider settings (merged; unpublished only) |
| `/public/v1/posts/:id/missing` | GET | Get missing content from provider |
| `/public/v1/posts/:id/release-id` | PUT | Update release ID for a post |
| `/public/v1/integrations` | GET | List integrations (optional `?group=` filter) |
| `/public/v1/groups` | GET | List groups (customers) |
| `/public/v1/integration-settings/:id` | GET | Get integration settings |
| `/public/v1/integration-trigger/:id` | POST | Trigger integration tool |
| `/public/v1/analytics/:integration` | GET | Get platform analytics |
| `/public/v1/analytics/post/:postId` | GET | Get post analytics |
| `/public/v1/upload` | POST | Upload media |
| `/public/v1/media` | GET | List uploaded media (optional `?page=`, `?search=`) |
| `/public/v1/media/:id/status` | GET | Status of a media uploaded with `adjust` |
| `/public/v1/clipping` | POST | Start clipping a media library video |
| `/public/v1/clipping` | GET | List clippings (optional `?page=`) |
| `/public/v1/clipping/:id` | GET | Get a clipping and its clips |
| `/public/v1/automations/types` | GET | List the platforms that can run automations and their actions |
| `/public/v1/automations` | GET | List automations |
| `/public/v1/automations` | POST | Create an automation |
| `/public/v1/automations/:id` | GET | Get an automation |
| `/public/v1/automations/:id` | PUT | Update an automation (full body) |
| `/public/v1/automations/:id/activate` | PUT | Pause or turn on an automation |
| `/public/v1/automations/:id` | DELETE | Delete an automation |
| `/public/v1/posts/:id/automation` | GET | The automation of a post and the comments it handled |
| `/public/v1/posts/:id/automation` | PUT | Set or remove the automation of a post |
| `/public/v1/ads/accounts` | GET | List ad accounts and the networks that can be connected |
| `/public/v1/ads/networks/:network/url` | GET | URL to connect an ad network |
| `/public/v1/ads/accounts/:id/capabilities` | GET | What an ad account supports, its identities, lead forms and conversion events |
| `/public/v1/ads/accounts/:id/results` | GET | Ads results over a date range |
| `/public/v1/ads/accounts/:id/check` | GET | Account check |
| `/public/v1/ads/accounts/:id/campaigns` | GET | List campaigns, ad sets or ads |
| `/public/v1/ads/accounts/:id/targeting` | GET | Search locations, interests and saved audiences |
| `/public/v1/ads/accounts/:id/limit` | GET | Spend limit of an ad account |
| `/public/v1/ads/accounts/:id/history` | GET | Changes made on the ad network itself |
| `/public/v1/ads/accounts/:id/changes/:kind` | POST | Propose a change (`status`, `batch-status`, `budget`, `update`, `duplicate`, `lookalike`, `boost`, `campaign`, `ad`) |
| `/public/v1/ads/changes` | GET | List ad changes |
| `/public/v1/ads/changes/:id` | GET | Get an ad change |

---

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `POSTIZ_API_KEY` | No* | - | Your Postiz API key |
| `POSTIZ_API_URL` | No | `https://api.postiz.com` | Custom API endpoint |
| `POSTIZ_AUTH_SERVER` | No | `https://cli-auth.postiz.com` | Custom auth server URL |

*Either OAuth2 (via `postiz auth:login`) or `POSTIZ_API_KEY` is required.

---

## Error Handling

The CLI provides clear error messages with exit codes:

- **Exit code 0**: Success
- **Exit code 1**: Error occurred

**Common errors:**

| Error | Solution |
|-------|----------|
| `Not authenticated` | Run `postiz auth:login` or set `POSTIZ_API_KEY` |
| `Integration not found` | Run `integrations:list` to get valid IDs |
| `startDate/endDate required` | Use ISO 8601 format: `"2024-12-31T12:00:00Z"` |
| `Invalid settings` | Check `integrations:settings` for required fields |
| `Tool not found` | Check available tools in `integrations:settings` output |
| `Upload failed` | Verify file exists and format is supported |
| `analytics:post` returns `{"missing": true}` | Run `posts:missing <id>` then `posts:connect <id> --release-id "<rid>"` |

---

## Development

### Project Structure

```
src/
├── index.ts              # CLI entry point with yargs
├── api.ts                # PostizAPI client class
├── config.ts             # Configuration (OAuth2 + API key)
└── commands/
    ├── auth.ts           # OAuth2 authentication (login/logout/status)
    ├── posts.ts          # Post management commands
    ├── integrations.ts   # Integration commands
    ├── analytics.ts      # Analytics commands
    └── upload.ts         # Media upload command
examples/                 # Example scripts and JSON files
package.json
tsconfig.json
tsup.config.ts            # Build configuration
README.md                 # This file
SKILL.md                  # AI agent reference
```

### Scripts

```bash
pnpm run dev       # Watch mode for development
pnpm run build     # Build the CLI
pnpm run start     # Run the built CLI
```

### Building

The CLI uses `tsup` for bundling:

```bash
pnpm run build
```

Output in `dist/`:
- `index.js` - Bundled executable with shebang
- `index.js.map` - Source map

---

## Quick Reference

```bash
# Authentication
postiz auth:login                                              # OAuth2 device flow
postiz auth:status                                             # Check auth
postiz auth:logout                                             # Remove credentials
export POSTIZ_API_KEY=your_key                                 # Or use API key

# Discovery
postiz integrations:list                           # List integrations
postiz integrations:list --group "<group-id>"      # List integrations in a group
postiz integrations:groups                         # List groups (customers)
postiz integrations:settings <id>                  # Get settings
postiz integrations:trigger <id> <method> -d '{}'  # Fetch data

# Posting (date is required)
postiz posts:create -c "text" -s "2024-12-31T12:00:00Z" -i "id"                    # Simple
postiz posts:create -c "text" -s "2024-12-31T12:00:00Z" -t draft -i "id"          # Draft
postiz posts:create -c "text" -m "img.jpg" -s "2024-12-31T12:00:00Z" -i "id"      # With media
postiz posts:create -c "main" -c "comment" -s "2024-12-31T12:00:00Z" -i "id"      # With comment
postiz posts:create -c "text" -s "2024-12-31T12:00:00Z" --settings '{}' -i "id"   # Platform-specific
postiz posts:create --json file.json                                               # Complex

# Management
postiz posts:list                                  # List posts
postiz posts:delete <id>                          # Delete post
postiz posts:status <id> --status draft           # Move to draft (stops workflow)
postiz posts:status <id> --status schedule        # Queue draft for publishing
postiz posts:settings <id> --settings '{}'        # Patch a post's settings (merged; DRAFT/QUEUE only)
postiz posts:attachments <id> -m "<url>,<url>"     # Replace a post's attachments (DRAFT/QUEUE only)
postiz upload <file>                              # Upload media
postiz upload <file> --adjust                     # Upload and adjust to the platforms' limits
postiz media:status <id>                          # Check an --adjust upload
postiz media:list -s <name>                       # Find already uploaded media to reuse

# Comment automations
postiz automations:types                          # Platforms that can run automations
postiz automations:list                           # List automations
postiz automations:get <id>                       # Get an automation
postiz automations:create -n "name" -p <platform> -k "keyword" --reply "text" --dm "text"  # Create
postiz automations:update <id> --dm "text"        # Update (only what you pass changes)
postiz automations:pause <id>                     # Pause
postiz automations:activate <id>                  # Turn on
postiz automations:delete <id>                    # Delete
postiz posts:automation <id> -a "<automation-id>" # Set the automation of a post (-a "" removes it)
postiz posts:automation-results <id>              # Comments the automation handled on a post

# Ads
postiz ads:accounts                               # Ad accounts and the networks that can be connected
postiz ads:connect <network>                      # URL to connect an ad network
postiz ads:capabilities <account>                 # What the ad account supports
postiz ads:results <account> --from <day> --to <day>    # Spend, clicks, results, ROAS
postiz ads:check <account> --from <day> --to <day>      # Problems found and suggested changes
postiz ads:campaigns <account> --from <day> --to <day>  # Campaigns (--level ADSET|AD --parent <id>)
postiz ads:targeting <account> -t location -q "text"    # Locations, interests, audiences
postiz ads:limit <account>                        # Spend limit
postiz ads:history <account> --from <day> --to <day>    # Changes made on the network itself
postiz ads:pause <account> -l CAMPAIGN --id <id>  # Pause (ads:activate turns on, ads:archive archives)
postiz ads:budget <account> -l CAMPAIGN --id <id> -t daily -a 25   # Change a budget
postiz ads:update <account> -l CAMPAIGN --id <id> -n "name"        # Rename, --end, --remove-end
postiz ads:duplicate <account> -l CAMPAIGN --id <id> -n "name"     # Paused copy
postiz ads:lookalike <account> -n "name" --source <id> --country US --percent 1
postiz ads:promote <account> --json file.json     # Promote a post
postiz ads:campaign <account> --json file.json    # New campaign
postiz ads:ad <account> --json file.json          # New ad in an existing ad set
postiz ads:changes --status open                  # Changes waiting or in progress
postiz ads:change <id>                            # One change

# Analytics
postiz analytics:platform <id>                    # Platform analytics (7 days)
postiz analytics:platform <id> -d 30             # Platform analytics (30 days)
postiz analytics:post <id>                        # Post analytics (7 days)
postiz analytics:post <id> -d 30                 # Post analytics (30 days)
# If analytics:post returns {"missing": true}, resolve it:
postiz posts:missing <id>                         # List provider content
postiz posts:connect <id> --release-id "<rid>"    # Connect content to post

# Help
postiz --help                                     # Show help
postiz posts:create --help                        # Command help
```

---

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for setup and the pull request checklist (version bump, changelog entry, docs and release steps).

---

## License

AGPL-3.0

---

## Links

- **Website:** [postiz.com](https://postiz.com)
- **API Docs:** [docs.postiz.com](https://docs.postiz.com)
- **GitHub:** [gitroomhq/postiz-app](https://github.com/gitroomhq/postiz-app)
- **Issues:** [Report bugs](https://github.com/gitroomhq/postiz-app/issues)

---

## Supported Platforms

28+ platforms including:

| Platform | Integration Tools | Settings |
|----------|------------------|----------|
| Twitter/X | getLists, getCommunities | who_can_reply_post |
| LinkedIn | getCompanies | companyId, carousel |
| Reddit | getFlairs, searchSubreddits | subreddit, title, flair |
| YouTube | getPlaylists, getCategories | title, type, tags, playlistId |
| TikTok | - | content_posting_method, privacy_level, comment, brand toggles, duet/stitch/video_made_with_ai (video only), autoAddMusic (photo only) |
| Instagram | - | post_type (post/story) |
| Facebook | getPages | - |
| Pinterest | getBoards, getBoardSections | - |
| Discord | getChannels | - |
| Slack | getChannels | - |
| And 18+ more... | | |

**See [PROVIDER_SETTINGS.md](./PROVIDER_SETTINGS.md) for complete documentation.**
