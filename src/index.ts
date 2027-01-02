import yargs from 'yargs';
import { hideBin } from 'yargs/helpers';
import { createPost, listPosts, deletePost, getMissingContent, connectPost, changePostStatus, updatePostSettings, updatePostAttachments, updatePostAutomation, getPostAutomation } from './commands/posts';
import { listIntegrations, listGroups, getIntegrationSettings, triggerIntegrationTool } from './commands/integrations';
import { getAnalytics, getPostAnalytics } from './commands/analytics';
import { uploadFile, listMedia, getMediaStatus } from './commands/upload';
import { createClipping, listClippings, getClipping } from './commands/clipping';
import { listAutomationTypes, listAutomations, getAutomation, createAutomation, updateAutomation, activateAutomation, pauseAutomation, deleteAutomation } from './commands/automations';
import { listAdAccounts, getAdsConnectUrl, getAdsCapabilities, getAdsResults, getAdsCheck, listAdsCampaigns, searchAdsTargeting, getAdsSpendLimit, getAdsHistory, listAdsChanges, getAdsChange, pauseAds, activateAds, archiveAds, setAdsBudget, updateAds, duplicateAds, createAdsLookalike, promotePost, createAdsCampaign, createAd } from './commands/ads';
import { authLogin, authLogout, authStatus } from './commands/auth';

import type { Argv } from 'yargs';

// --from and --to of the ads commands that read a date range
const adsRange = (yargs: Argv) =>
  yargs
    .positional('account', {
      describe: 'Ad account ID from ads:accounts',
      type: 'string',
    })
    .option('from', {
      describe: "First day, YYYY-MM-DD, in the ad account's timezone",
      type: 'string',
      demandOption: true,
    })
    .option('to', {
      describe: 'Last day (included), YYYY-MM-DD, at most 366 days after --from',
      type: 'string',
      demandOption: true,
    });

// What every ads change may carry
const adsProposal = (yargs: Argv) =>
  yargs
    .option('reason', {
      describe: 'Why, in one sentence, for whoever approves it',
      type: 'string',
    })
    .option('idempotency-key', {
      describe: 'The same key returns the same change instead of making a second one',
      type: 'string',
    })
    .option('finding', {
      describe: 'ID of the ads:check finding this change answers',
      type: 'string',
    })
    .option('undo', {
      describe: 'ID of the applied change this one takes back',
      type: 'string',
    });

// --level and --id of the ads commands that change a campaign, ad set or ad
const adsTarget = (
  yargs: Argv,
  many: boolean,
  levels = ['CAMPAIGN', 'ADSET', 'AD'],
  optional = false
) =>
  adsProposal(
    yargs.positional('account', {
      describe: 'Ad account ID from ads:accounts',
      type: 'string',
    })
  )
    .option('level', {
      alias: 'l',
      describe: 'What the ID is',
      type: 'string',
      choices: levels,
      demandOption: !optional,
    })
    .option('id', {
      describe: many
        ? 'ID from ads:campaigns (can be used multiple times, up to 50)'
        : 'ID from ads:campaigns',
      type: 'string',
      demandOption: !optional,
    });

// The ads commands whose body comes from a JSON file
const adsJson = (yargs: Argv) =>
  yargs
    .positional('account', {
      describe: 'Ad account ID from ads:accounts',
      type: 'string',
    })
    .option('json', {
      alias: 'j',
      describe: 'Path to JSON file with the body',
      type: 'string',
      demandOption: true,
    });

yargs(hideBin(process.argv))
  .scriptName('postiz')
  .usage('$0 <command> [options]')
  .command(
    'posts:create',
    'Create a new post',
    (yargs: Argv) => {
      return yargs
        .option('content', {
          alias: 'c',
          describe: 'Post/comment content (can be used multiple times)',
          type: 'string',
        })
        .option('media', {
          alias: 'm',
          describe: 'Comma-separated media URLs for the corresponding -c (can be used multiple times)',
          type: 'string',
        })
        .option('alt', {
          describe: 'Comma-separated alt texts for the media of the corresponding -m, same order (can be used multiple times, use --json for alt texts containing commas)',
          type: 'string',
        })
        .option('integrations', {
          alias: 'i',
          describe: 'Comma-separated list of integration IDs',
          type: 'string',
        })
        .option('date', {
          alias: 's',
          describe: 'Schedule date (ISO 8601 format) - REQUIRED',
          type: 'string',
        })
        .option('type', {
          alias: 't',
          describe: 'Post type: "schedule" or "draft"',
          type: 'string',
          choices: ['schedule', 'draft'],
          default: 'schedule',
        })
        .option('delay', {
          alias: 'd',
          describe: 'Delay in minutes between comments (default: 0)',
          type: 'number',
          default: 0,
        })
        .option('json', {
          alias: 'j',
          describe: 'Path to JSON file with full post structure',
          type: 'string',
        })
        .option('shortLink', {
          describe: 'Use short links',
          type: 'boolean',
          default: true,
        })
        .option('settings', {
          describe: 'Platform-specific settings as JSON string',
          type: 'string',
        })
        .option('automation', {
          alias: 'a',
          describe: 'ID of a comment automation to run on the post (from automations:list, must be of the same platform as the channel)',
          type: 'string',
        })
        .check((argv) => {
          if (!argv.json && !argv.content) {
            throw new Error('Either --content or --json is required');
          }
          if (!argv.json && !argv.integrations) {
            throw new Error('--integrations is required when not using --json');
          }
          if (!argv.json && !argv.date) {
            throw new Error('--date is required when not using --json');
          }
          return true;
        })
        .example(
          '$0 posts:create -c "Hello World!" -s "2024-12-31T12:00:00Z" -i "twitter-123"',
          'Simple scheduled post'
        )
        .example(
          '$0 posts:create -c "Draft post" -s "2024-12-31T12:00:00Z" -t draft -i "twitter-123"',
          'Create draft post'
        )
        .example(
          '$0 posts:create -c "Main post" -m "img1.jpg,img2.jpg" -s "2024-12-31T12:00:00Z" -i "twitter-123"',
          'Post with multiple images'
        )
        .example(
          '$0 posts:create -c "Main post" -m "img1.jpg,img2.jpg" --alt "first alt,second alt" -s "2024-12-31T12:00:00Z" -i "instagram-123"',
          'Post with alt text per image (same order as -m)'
        )
        .example(
          '$0 posts:create -c "Main post" -m "img1.jpg" -c "First comment" -m "img2.jpg" -c "Second comment" -m "img3.jpg,img4.jpg" -s "2024-12-31T12:00:00Z" -i "twitter-123"',
          'Post with comments, each having their own media'
        )
        .example(
          '$0 posts:create -c "Main" -c "Comment with semicolon; see?" -c "Another!" -s "2024-12-31T12:00:00Z" -i "twitter-123"',
          'Comments can contain semicolons'
        )
        .example(
          '$0 posts:create -c "Thread 1/3" -c "Thread 2/3" -c "Thread 3/3" -d 5 -s "2024-12-31T12:00:00Z" -i "twitter-123"',
          'Twitter thread with 5 minute delay'
        )
        .example(
          '$0 posts:create -c "Comment GUIDE to get the link" -s "2024-12-31T12:00:00Z" -a "automation-123" -i "instagram-123"',
          'Post with a comment automation'
        )
        .example(
          '$0 posts:create --json ./post.json',
          'Complex post from JSON file'
        )
        .example(
          '$0 posts:create -c "Post to subreddit" -s "2024-12-31T12:00:00Z" --settings \'{"subreddit":[{"value":{"subreddit":"programming","title":"My Title","type":"text","url":"","is_flair_required":false}}]}\' -i "reddit-123"',
          'Reddit post with specific subreddit settings'
        )
        .example(
          '$0 posts:create -c "Video description" -s "2024-12-31T12:00:00Z" --settings \'{"title":"My Video","type":"public","tags":[{"value":"tech","label":"Tech"}]}\' -i "youtube-123"',
          'YouTube post with title and tags'
        )
        .example(
          '$0 posts:create -c "Tweet content" -s "2024-12-31T12:00:00Z" --settings \'{"who_can_reply_post":"everyone"}\' -i "twitter-123"',
          'X (Twitter) post with reply settings'
        );
    },
    createPost as any
  )
  .command(
    'posts:list',
    'List all posts',
    (yargs: Argv) => {
      return yargs
        .option('startDate', {
          describe: 'Start date (ISO 8601 format). Default: 30 days ago',
          type: 'string',
        })
        .option('endDate', {
          describe: 'End date (ISO 8601 format). Default: 30 days from now',
          type: 'string',
        })
        .option('customer', {
          describe: 'Customer ID (optional)',
          type: 'string',
        })
        .option('includeAttachments', {
          describe: 'Include each post\'s attachments (media paths) in the output',
          type: 'boolean',
        })
        .example('$0 posts:list', 'List all posts (last 30 days to next 30 days)')
        .example(
          '$0 posts:list --startDate "2024-01-01T00:00:00Z" --endDate "2024-12-31T23:59:59Z"',
          'List posts for a specific date range'
        )
        .example(
          '$0 posts:list --customer "customer-id"',
          'List posts for a specific customer'
        )
        .example(
          '$0 posts:list --includeAttachments',
          'List posts with their attachments (to reuse the media on another channel)'
        );
    },
    listPosts as any
  )
  .command(
    'posts:delete <id>',
    'Delete a post',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID to delete',
          type: 'string',
        })
        .example('$0 posts:delete abc123', 'Delete post with ID abc123');
    },
    deletePost as any
  )
  .command(
    'posts:missing <id>',
    'List available content from the provider for a post with missing release ID',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .example(
          '$0 posts:missing post-123',
          'Get available content to connect to a post'
        );
    },
    getMissingContent as any
  )
  .command(
    'posts:status <id>',
    'Change a post status between draft and schedule',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('status', {
          alias: 's',
          describe: 'New status: "draft" or "schedule"',
          type: 'string',
          choices: ['draft', 'schedule'],
          demandOption: true,
        })
        .example(
          '$0 posts:status post-123 --status draft',
          'Move a scheduled post back to draft (stops the running workflow)'
        )
        .example(
          '$0 posts:status post-123 --status schedule',
          'Schedule a draft post so it is queued for publishing'
        );
    },
    changePostStatus as any
  )
  .command(
    'posts:settings <id>',
    'Update a post\'s provider-specific settings (merged; only unpublished draft/scheduled posts)',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('settings', {
          describe: 'Partial settings as a JSON string — only the keys you pass change; do not include __type',
          type: 'string',
          demandOption: true,
        })
        .example(
          '$0 posts:settings post-123 --settings \'{"content_posting_method":"DIRECT_POST"}\'',
          'Switch a TikTok draft to direct publishing'
        )
        .example(
          '$0 posts:settings post-123 --settings \'{"subreddit":[{"value":{"subreddit":"/r/selfhosted","title":"My title","type":"self","is_flair_required":true}}]}\'',
          'Set a Reddit post\'s subreddit'
        );
    },
    updatePostSettings as any
  )
  .command(
    'posts:attachments <id>',
    'Replace a post\'s attachments (only unpublished draft/scheduled posts)',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('media', {
          alias: 'm',
          describe: 'Comma-separated media URLs that replace all the existing attachments of the post; pass an empty string to remove them all (refused when the post would be left invalid, e.g. with no text and no media)',
          type: 'string',
          demandOption: true,
          nargs: 1,
        })
        .option('alt', {
          describe: 'Comma-separated alt texts for the media of -m, same order',
          type: 'string',
        })
        .example(
          '$0 posts:attachments post-123 -m "https://uploads.postiz.com/a.png,https://uploads.postiz.com/b.png"',
          'Replace the attachments of a post with two images'
        )
        .example(
          '$0 posts:attachments post-123 -m ""',
          'Remove all the attachments of a post'
        );
    },
    updatePostAttachments as any
  )
  .command(
    'posts:automation <id>',
    'Set or remove the comment automation of a post',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('automation', {
          alias: 'a',
          describe: 'Automation ID (from automations:list, must be of the same platform as the post); pass an empty string to remove the automation of the post',
          type: 'string',
          demandOption: true,
          nargs: 1,
        })
        .example(
          '$0 posts:automation post-123 -a "automation-123"',
          'Run an automation on the comments of a post'
        )
        .example(
          '$0 posts:automation post-123 -a ""',
          'Remove the automation of a post'
        );
    },
    updatePostAutomation as any
  )
  .command(
    'posts:automation-results <id>',
    'Show the automation of a post and the last 50 comments it handled',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .example(
          '$0 posts:automation-results post-123',
          'See who the automation answered on a post'
        );
    },
    getPostAutomation as any
  )
  .command(
    'posts:connect <id>',
    'Connect a post to its published content by updating the release ID',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('release-id', {
          describe: 'The platform-specific content ID to connect',
          type: 'string',
          demandOption: true,
        })
        .example(
          '$0 posts:connect post-123 --release-id "7321456789012345678"',
          'Connect a post to its published content'
        );
    },
    connectPost as any
  )
  .command(
    'integrations:list',
    'List all connected integrations',
    (yargs: Argv) => {
      return yargs
        .option('group', {
          describe: 'Filter integrations by group (customer) ID',
          type: 'string',
        })
        .example('$0 integrations:list', 'List all connected integrations')
        .example(
          '$0 integrations:list --group "customer-id"',
          'List integrations for a specific group'
        );
    },
    listIntegrations as any
  )
  .command(
    'integrations:groups',
    'List all groups (customers)',
    {},
    listGroups as any
  )
  .command(
    'integrations:settings <id>',
    'Get settings schema for a specific integration',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .example(
          '$0 integrations:settings reddit-123',
          'Get settings schema for Reddit integration'
        )
        .example(
          '$0 integrations:settings youtube-456',
          'Get settings schema for YouTube integration'
        );
    },
    getIntegrationSettings as any
  )
  .command(
    'integrations:trigger <id> <method>',
    'Trigger an integration tool to fetch additional data',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .positional('method', {
          describe: 'Method name from the integration tools',
          type: 'string',
        })
        .option('data', {
          alias: 'd',
          describe: 'Data to pass to the tool as JSON string',
          type: 'string',
        })
        .example(
          '$0 integrations:trigger reddit-123 getSubreddits',
          'Get list of subreddits'
        )
        .example(
          '$0 integrations:trigger reddit-123 searchSubreddits -d \'{"query":"programming"}\'',
          'Search for subreddits'
        )
        .example(
          '$0 integrations:trigger youtube-123 getPlaylists',
          'Get YouTube playlists'
        );
    },
    triggerIntegrationTool as any
  )
  .command(
    'analytics:platform <id>',
    'Get analytics for a specific integration/channel',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Integration ID',
          type: 'string',
        })
        .option('date', {
          alias: 'd',
          describe: 'Number of days to look back (default: 7)',
          type: 'string',
          default: '7',
        })
        .example(
          '$0 analytics:platform integration-123',
          'Get last 7 days of analytics'
        )
        .example(
          '$0 analytics:platform integration-123 -d 30',
          'Get last 30 days of analytics'
        );
    },
    getAnalytics as any
  )
  .command(
    'analytics:post <id>',
    'Get analytics for a specific post',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Post ID',
          type: 'string',
        })
        .option('date', {
          alias: 'd',
          describe: 'Number of days to look back (default: 7)',
          type: 'string',
          default: '7',
        })
        .example(
          '$0 analytics:post post-123',
          'Get last 7 days of post analytics'
        )
        .example(
          '$0 analytics:post post-123 -d 30',
          'Get last 30 days of post analytics'
        );
    },
    getPostAnalytics as any
  )
  .command(
    'upload <file>',
    'Upload a file',
    (yargs: Argv) => {
      return yargs
        .positional('file', {
          describe: 'File path to upload',
          type: 'string',
        })
        .option('adjust', {
          type: 'boolean',
          default: false,
          describe:
            "Adjust the file to the platforms' limits after the upload: videos are scaled to 1080p and re-encoded to MP4, oversized images are scaled down. Wait until media:status returns ready before publishing a post with the returned path, or the post uses the original file",
        })
        .example('$0 upload ./image.png', 'Upload an image')
        .example('$0 upload ./video.mp4 --adjust', 'Upload a video and adjust it to the platforms\' limits');
    },
    uploadFile as any
  )
  .command(
    'media:status <id>',
    'Check whether a file uploaded with --adjust finished adjusting',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Media ID returned by upload',
          type: 'string',
        })
        .example('$0 media:status media-123', 'Poll while the status is "processing"');
    },
    getMediaStatus as any
  )
  .command(
    'media:list',
    'List media already uploaded to the media library (newest first, 18 per page)',
    (yargs: Argv) => {
      return yargs
        .option('search', {
          alias: 's',
          type: 'string',
          describe: 'Filter by original file name (case-insensitive)',
        })
        .option('page', {
          alias: 'p',
          type: 'number',
          describe: 'Page number, starting at 1',
          default: 1,
        })
        .example('$0 media:list', 'List the most recent uploads')
        .example('$0 media:list -s banner', 'Find uploads whose name contains "banner"');
    },
    listMedia as any
  )
  .command(
    'clipping:create <url>',
    'Turn a long video from your media library into short vertical clips with captions',
    (yargs: Argv) => {
      return yargs
        .positional('url', {
          describe: 'URL of a video in your media library (the path returned by upload or media:list)',
          type: 'string',
        })
        .option('integrations', {
          alias: 'i',
          describe: 'Comma-separated list of integration IDs to create a draft post for every clip (without it the clips only land in the media library)',
          type: 'string',
        })
        .option('clips', {
          alias: 'n',
          describe: 'Maximum number of clips, 1-10 (default: 5)',
          type: 'number',
        })
        .option('fit', {
          alias: 'f',
          describe: 'How the horizontal video fills the vertical clip: "blur" keeps the whole picture over a blurred copy of itself, "crop" fills the clip and cuts the sides (default: blur)',
          type: 'string',
          choices: ['blur', 'crop'],
        })
        .example(
          '$0 clipping:create "https://uploads.postiz.com/my-long-video.mp4"',
          'Clip a video into the media library'
        )
        .example(
          '$0 clipping:create "https://uploads.postiz.com/my-long-video.mp4" -n 3 -f crop -i "tiktok-123,instagram-456"',
          'Make up to 3 cropped clips and draft them on two channels'
        );
    },
    createClipping as any
  )
  .command(
    'clipping:list',
    'List all clippings',
    (yargs: Argv) => {
      return yargs
        .option('page', {
          alias: 'p',
          describe: 'Page number, 20 clippings per page (default: 1)',
          type: 'number',
        })
        .example('$0 clipping:list', 'List the latest clippings')
        .example('$0 clipping:list --page 2', 'List the second page');
    },
    listClippings as any
  )
  .command(
    'clipping:status <id>',
    'Get the status of a clipping and its clips',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Clipping ID returned by clipping:create',
          type: 'string',
        })
        .example(
          '$0 clipping:status clipping-123',
          'Check the progress and get the clip URLs'
        );
    },
    getClipping as any
  )
  .command(
    'automations:types',
    'List the platforms that can run comment automations and their actions',
    {},
    listAutomationTypes as any
  )
  .command(
    'automations:list',
    'List all comment automations',
    {},
    listAutomations as any
  )
  .command(
    'automations:get <id>',
    'Get a comment automation',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Automation ID',
          type: 'string',
        })
        .example('$0 automations:get automation-123', 'Get an automation');
    },
    getAutomation as any
  )
  .command(
    'automations:create',
    'Create a comment automation: answer the people who comment with a public reply, a private message, or both',
    (yargs: Argv) => {
      return yargs
        .option('name', {
          alias: 'n',
          describe: 'Name of the automation (1-100 characters)',
          type: 'string',
        })
        .option('platform', {
          alias: 'p',
          describe: 'Platform identifier from automations:types',
          type: 'string',
        })
        .option('match', {
          describe: 'Which comments are answered: "any" every comment, "contains" a keyword anywhere in the comment, "word" a keyword as a whole word, "exact" the whole comment is a keyword (default: word)',
          type: 'string',
          choices: ['any', 'contains', 'word', 'exact'],
        })
        .option('keyword', {
          alias: 'k',
          describe: 'Keyword that triggers the automation (can be used multiple times, up to 50; at least one unless --match is "any")',
          type: 'string',
        })
        .option('exclude', {
          describe: 'A comment with this text is not answered (can be used multiple times, up to 50)',
          type: 'string',
        })
        .option('reply', {
          describe: 'Public reply text; with several, one is picked at random every time (can be used multiple times, up to 20)',
          type: 'string',
        })
        .option('dm', {
          describe: 'Private message text; with several, one is picked at random every time (can be used multiple times, up to 20)',
          type: 'string',
        })
        .option('channels', {
          describe: 'Comma-separated list of integration IDs of the same platform: the automation runs on every post of these channels that has no automation of its own',
          type: 'string',
        })
        .option('paused', {
          describe: 'Create the automation paused (it is live otherwise)',
          type: 'boolean',
        })
        .option('json', {
          alias: 'j',
          describe: 'Path to JSON file with the full automation body',
          type: 'string',
        })
        .check((argv) => {
          if (!argv.json && !argv.name) {
            throw new Error('--name is required when not using --json');
          }
          if (!argv.json && !argv.platform) {
            throw new Error('--platform is required when not using --json');
          }
          return true;
        })
        .example(
          '$0 automations:create -n "Send the guide" -p instagram -k guide -k link --reply "Sent you a message!" --dm "Here is the guide: https://example.com/guide"',
          'Reply and send a private message when a comment has the word "guide" or "link"'
        )
        .example(
          '$0 automations:create -n "Thank everyone" -p instagram --match any --reply "Thank you!" --reply "Thanks a lot!" --channels "instagram-123"',
          'Answer every comment on every post of a channel with one of two replies'
        )
        .example(
          '$0 automations:create --json ./automation.json',
          'Automation from JSON file'
        );
    },
    createAutomation as any
  )
  .command(
    'automations:update <id>',
    'Update a comment automation (only what you pass changes)',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Automation ID',
          type: 'string',
        })
        .option('name', {
          alias: 'n',
          describe: 'New name of the automation (1-100 characters)',
          type: 'string',
        })
        .option('match', {
          describe: 'Which comments are answered: "any" every comment, "contains" a keyword anywhere in the comment, "word" a keyword as a whole word, "exact" the whole comment is a keyword',
          type: 'string',
          choices: ['any', 'contains', 'word', 'exact'],
        })
        .option('keyword', {
          alias: 'k',
          describe: 'Keyword that triggers the automation (can be used multiple times, up to 50; at least one unless --match is "any"); an empty string clears the list',
          type: 'string',
        })
        .option('exclude', {
          describe: 'A comment with this text is not answered (can be used multiple times, up to 50); an empty string clears the list',
          type: 'string',
        })
        .option('reply', {
          describe: 'Public reply text; with several, one is picked at random every time (can be used multiple times, up to 20); an empty string clears the list',
          type: 'string',
        })
        .option('dm', {
          describe: 'Private message text; with several, one is picked at random every time (can be used multiple times, up to 20); an empty string clears the list',
          type: 'string',
        })
        .option('channels', {
          describe: 'Comma-separated list of integration IDs of the same platform: the automation runs on every post of these channels that has no automation of its own; an empty string clears the list',
          type: 'string',
        })
        .option('json', {
          alias: 'j',
          describe: 'Path to JSON file with the fields to change (flags win over the file)',
          type: 'string',
        })
        .example(
          '$0 automations:update automation-123 --dm "Here is the new guide: https://example.com/guide-2"',
          'Change only the private message'
        )
        .example(
          '$0 automations:update automation-123 --match contains -k guide -k ebook',
          'Replace the keywords and how they are matched'
        )
        .example(
          '$0 automations:update automation-123 --channels ""',
          'Run only on the posts the automation is set on'
        );
    },
    updateAutomation as any
  )
  .command(
    'automations:activate <id>',
    'Turn on a paused comment automation',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Automation ID',
          type: 'string',
        })
        .example('$0 automations:activate automation-123', 'Turn on an automation');
    },
    activateAutomation as any
  )
  .command(
    'automations:pause <id>',
    'Pause a comment automation',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Automation ID',
          type: 'string',
        })
        .example('$0 automations:pause automation-123', 'Pause an automation');
    },
    pauseAutomation as any
  )
  .command(
    'automations:delete <id>',
    'Delete a comment automation',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Automation ID to delete',
          type: 'string',
        })
        .example('$0 automations:delete automation-123', 'Delete an automation');
    },
    deleteAutomation as any
  )
  .command(
    'ads:accounts',
    'List the ad accounts managed in Postiz and the ad networks that can be connected',
    {},
    listAdAccounts as any
  )
  .command(
    'ads:connect <network>',
    'Get a URL to connect an ad network (the user opens it in a browser signed in to Postiz)',
    (yargs: Argv) => {
      return yargs
        .positional('network', {
          describe: 'Ad network identifier from the "networks" of ads:accounts (for example meta)',
          type: 'string',
        })
        .example('$0 ads:connect meta', 'Get the URL to connect Meta ad accounts');
    },
    getAdsConnectUrl as any
  )
  .command(
    'ads:capabilities <account>',
    'What an ad account supports (goals, targeting, budgets, declarations), the identities its ads can run as, its lead forms and conversion events',
    (yargs: Argv) => {
      return yargs
        .positional('account', {
          describe: 'Ad account ID from ads:accounts',
          type: 'string',
        })
        .example('$0 ads:capabilities account-123', 'Read it before promoting a post or creating a campaign');
    },
    getAdsCapabilities as any
  )
  .command(
    'ads:results <account>',
    'Ads results (spend, impressions, clicks, results, cost per result, ROAS) in total and per day',
    (yargs: Argv) => {
      return adsRange(yargs)
        .option('level', {
          describe: 'With --entity: read one campaign, ad set or ad',
          type: 'string',
          choices: ['CAMPAIGN', 'ADSET', 'AD'],
        })
        .option('entity', {
          describe: 'ID of the campaign, ad set or ad (from ads:campaigns), with --level',
          type: 'string',
        })
        .option('breakdown', {
          describe: 'Split the numbers by this',
          type: 'string',
          choices: ['AGE', 'GENDER', 'COUNTRY', 'REGION', 'PLACEMENT', 'DEVICE', 'PLATFORM'],
        })
        .option('increment', {
          describe: 'Rows per day (default) or per week',
          type: 'string',
          choices: ['day', 'week'],
        })
        .example(
          '$0 ads:results account-123 --from 2027-01-01 --to 2027-01-31',
          'Results of the whole ad account'
        )
        .example(
          '$0 ads:results account-123 --from 2027-01-01 --to 2027-01-31 --level CAMPAIGN --entity 1234567890 --breakdown COUNTRY',
          'One campaign, split by country'
        );
    },
    getAdsResults as any
  )
  .command(
    'ads:check <account>',
    'Account check: the problems found (spend without results, rejected ads, pacing...) and the changes that answer them',
    (yargs: Argv) => {
      return adsRange(yargs).example(
        '$0 ads:check account-123 --from 2027-01-01 --to 2027-01-31',
        'Check an ad account'
      );
    },
    getAdsCheck as any
  )
  .command(
    'ads:campaigns <account>',
    'List campaigns, ad sets or ads with their status, delivery, budget and numbers, a page at a time',
    (yargs: Argv) => {
      return adsRange(yargs)
        .option('level', {
          describe: 'CAMPAIGN (default), ADSET or AD',
          type: 'string',
          choices: ['CAMPAIGN', 'ADSET', 'AD'],
        })
        .option('parent', {
          describe: 'With ADSET: a campaign ID; with AD: an ad set ID. Without it: the whole ad account',
          type: 'string',
        })
        .option('status', {
          describe: 'NOT_ARCHIVED (default), ACTIVE, PAUSED or ALL',
          type: 'string',
          choices: ['ACTIVE', 'PAUSED', 'NOT_ARCHIVED', 'ALL'],
        })
        .option('sort', {
          describe: 'spend (default), largest first',
          type: 'string',
          choices: ['spend', 'results', 'costPerResult', 'ctr', 'cpc', 'name'],
        })
        .option('limit', {
          describe: 'How many per page (default 25, up to 100)',
          type: 'number',
        })
        .option('cursor', {
          describe: 'nextCursor of the previous page',
          type: 'string',
        })
        .option('creative', {
          describe: "Add what each ad shows: text, headline, button, link and a thumbnail URL",
          type: 'boolean',
        })
        .example(
          '$0 ads:campaigns account-123 --from 2027-01-01 --to 2027-01-31',
          'List the campaigns'
        )
        .example(
          '$0 ads:campaigns account-123 --from 2027-01-01 --to 2027-01-31 --level ADSET --parent 1234567890',
          'List the ad sets of a campaign'
        );
    },
    listAdsCampaigns as any
  )
  .command(
    'ads:targeting <account>',
    'Search the locations, interests or saved audiences an ad can target',
    (yargs: Argv) => {
      return yargs
        .positional('account', {
          describe: 'Ad account ID from ads:accounts',
          type: 'string',
        })
        .option('type', {
          alias: 't',
          describe: 'What to search',
          type: 'string',
          choices: ['location', 'interest', 'audience'],
          demandOption: true,
        })
        .option('query', {
          alias: 'q',
          describe: 'What to search, at least 2 characters (for audiences it can be left out: all of them)',
          type: 'string',
        })
        .example('$0 ads:targeting account-123 -t location -q Germany', 'Find a location')
        .example('$0 ads:targeting account-123 -t audience', 'List the saved audiences');
    },
    searchAdsTargeting as any
  )
  .command(
    'ads:limit <account>',
    'Show the spend limit and goals of an ad account (only an admin changes it, in Postiz)',
    (yargs: Argv) => {
      return yargs
        .positional('account', {
          describe: 'Ad account ID from ads:accounts',
          type: 'string',
        })
        .example('$0 ads:limit account-123', 'Read it before proposing a spending change');
    },
    getAdsSpendLimit as any
  )
  .command(
    'ads:history <account>',
    'What changed on the ad network itself (by anyone, in any tool), where the network shares it',
    (yargs: Argv) => {
      return adsRange(yargs).example(
        '$0 ads:history account-123 --from 2027-01-01 --to 2027-01-07',
        'See what changed last week'
      );
    },
    getAdsHistory as any
  )
  .command(
    'ads:changes',
    'List the changes made to ads through Postiz (proposed, applied, rejected...), newest first',
    (yargs: Argv) => {
      return yargs
        .option('account', {
          describe: "Only this ad account's changes",
          type: 'string',
        })
        .option('status', {
          describe: 'open (still on their way), closed or all (default)',
          type: 'string',
          choices: ['open', 'closed', 'all'],
        })
        .option('actor', {
          describe: 'Only the changes agents, or people, asked for',
          type: 'string',
          choices: ['agent', 'person'],
        })
        .option('action', {
          describe: 'Only this kind of change',
          type: 'string',
          choices: ['PAUSE', 'ACTIVATE', 'SET_BUDGET', 'ARCHIVE', 'BOOST_POST', 'CREATE_CAMPAIGN', 'CREATE_AD', 'DUPLICATE', 'UPDATE', 'CREATE_AUDIENCE'],
        })
        .option('risk', {
          describe: 'Only this risk class',
          type: 'string',
          choices: ['REDUCES_SPEND', 'NO_SPEND', 'ADDS_SPEND', 'DESTRUCTIVE'],
        })
        .option('group', {
          describe: 'Only the changes proposed together (groupId)',
          type: 'string',
        })
        .option('from', {
          describe: 'Created on or after this day, YYYY-MM-DD (UTC)',
          type: 'string',
        })
        .option('to', {
          describe: 'Created on or before this day, YYYY-MM-DD (UTC)',
          type: 'string',
        })
        .option('limit', {
          describe: 'How many (default 100, up to 500)',
          type: 'number',
        })
        .option('before', {
          describe: 'nextCursor of the previous page',
          type: 'string',
        })
        .example('$0 ads:changes --status open', 'The changes waiting or in progress');
    },
    listAdsChanges as any
  )
  .command(
    'ads:change <id>',
    'Get one ad change with its details and what the ad network created',
    (yargs: Argv) => {
      return yargs
        .positional('id', {
          describe: 'Change ID',
          type: 'string',
        })
        .example('$0 ads:change change-123', 'Follow a change');
    },
    getAdsChange as any
  )
  .command(
    'ads:pause <account>',
    'Pause a campaign, ad set or ad (several --id are sent together)',
    (yargs: Argv) => {
      return adsTarget(yargs, true).example(
        '$0 ads:pause account-123 --level CAMPAIGN --id 1234567890',
        'Pause a campaign'
      );
    },
    pauseAds as any
  )
  .command(
    'ads:activate <account>',
    'Turn on a campaign, ad set or ad (it starts spending, so it may wait for an admin to approve it in Postiz)',
    (yargs: Argv) => {
      return adsTarget(yargs, true).example(
        '$0 ads:activate account-123 --level ADSET --id 1234567890 --reason "Creative approved"',
        'Turn on an ad set'
      );
    },
    activateAds as any
  )
  .command(
    'ads:archive <account>',
    'Archive (or, where the network has no archive, delete) a campaign, ad set or ad. It always waits for an admin to approve it',
    (yargs: Argv) => {
      return adsTarget(yargs, false).example(
        '$0 ads:archive account-123 --level AD --id 1234567890',
        'Archive an ad'
      );
    },
    archiveAds as any
  )
  .command(
    'ads:budget <account>',
    'Change the budget of a campaign or ad set',
    (yargs: Argv) => {
      return adsTarget(yargs, false, ['CAMPAIGN', 'ADSET'])
        .option('type', {
          alias: 't',
          describe: 'Budget type',
          type: 'string',
          choices: ['daily', 'lifetime'],
          demandOption: true,
        })
        .option('amount', {
          alias: 'a',
          describe: "The new budget in the ad account's currency, main units (10.5 is $10.50)",
          type: 'number',
          demandOption: true,
        })
        .option('current', {
          describe: 'The budget the amount was worked out from: refused when the budget is another one now',
          type: 'number',
        })
        .example(
          '$0 ads:budget account-123 --level CAMPAIGN --id 1234567890 -t daily -a 25',
          'Set a daily budget of 25'
        );
    },
    setAdsBudget as any
  )
  .command(
    'ads:update <account>',
    'Rename a campaign, ad set or ad, or change or remove its end date',
    (yargs: Argv) => {
      return adsTarget(yargs, false, undefined, true)
        .option('name', {
          alias: 'n',
          describe: 'New name',
          type: 'string',
        })
        .option('end', {
          describe: 'New end date, ISO 8601',
          type: 'string',
        })
        .option('remove-end', {
          describe: 'Remove the end date',
          type: 'boolean',
        })
        .option('json', {
          alias: 'j',
          describe: 'Path to JSON file with the full body (needed for excludeLocations)',
          type: 'string',
        })
        .check((argv) => {
          if (!argv.json && (!argv.level || !argv.id)) {
            throw new Error('--level and --id are required when not using --json');
          }
          return true;
        })
        .example(
          '$0 ads:update account-123 --level CAMPAIGN --id 1234567890 --end "2027-02-01T00:00:00Z"',
          'End a campaign on a date'
        );
    },
    updateAds as any
  )
  .command(
    'ads:duplicate <account>',
    'Make a paused copy of a campaign, ad set or ad',
    (yargs: Argv) => {
      return adsTarget(yargs, false)
        .option('name', {
          alias: 'n',
          describe: 'Name of the copy',
          type: 'string',
          demandOption: true,
        })
        .example(
          '$0 ads:duplicate account-123 --level CAMPAIGN --id 1234567890 -n "Spring sale (copy)"',
          'Copy a campaign'
        );
    },
    duplicateAds as any
  )
  .command(
    'ads:lookalike <account>',
    'Create a lookalike of a saved audience in one country',
    (yargs: Argv) => {
      return adsProposal(
        yargs.positional('account', {
          describe: 'Ad account ID from ads:accounts',
          type: 'string',
        })
      )
        .option('name', {
          alias: 'n',
          describe: 'Name of the new audience',
          type: 'string',
          demandOption: true,
        })
        .option('source', {
          describe: 'ID of the saved audience to copy (from ads:targeting -t audience)',
          type: 'string',
          demandOption: true,
        })
        .option('country', {
          describe: 'Two-letter country code (US, DE...)',
          type: 'string',
          demandOption: true,
        })
        .option('percent', {
          describe: 'Size, 1 (closest to the source) to 10',
          type: 'number',
          demandOption: true,
        })
        .example(
          '$0 ads:lookalike account-123 -n "Buyers lookalike US 1%" --source 1234567890 --country US --percent 1',
          'Create a lookalike audience'
        );
    },
    createAdsLookalike as any
  )
  .command(
    'ads:promote <account>',
    'Promote a Postiz post (published or scheduled) as an ad',
    (yargs: Argv) => {
      return adsJson(yargs).example(
        '$0 ads:promote account-123 --json ./promote.json',
        'Promote a post with the body from a JSON file'
      );
    },
    promotePost as any
  )
  .command(
    'ads:campaign <account>',
    'Create a campaign with its ad set and first ad',
    (yargs: Argv) => {
      return adsJson(yargs).example(
        '$0 ads:campaign account-123 --json ./campaign.json',
        'Create a campaign with the body from a JSON file'
      );
    },
    createAdsCampaign as any
  )
  .command(
    'ads:ad <account>',
    'Add a new ad to an existing ad set (it keeps its budget, schedule and audience)',
    (yargs: Argv) => {
      return adsJson(yargs).example(
        '$0 ads:ad account-123 --json ./ad.json',
        'Add an ad with the body from a JSON file'
      );
    },
    createAd as any
  )
  .command(
    'auth:login',
    'Authenticate using OAuth2 (device flow)',
    (yargs: Argv) => {
      return yargs
        .option('auth-server', {
          describe: 'Auth server URL (default: https://cli-auth.postiz.com)',
          type: 'string',
        })
        .example(
          '$0 auth:login',
          'Login via OAuth2 device flow'
        );
    },
    authLogin as any
  )
  .command(
    'auth:logout',
    'Remove stored OAuth2 credentials',
    {},
    authLogout as any
  )
  .command(
    'auth:status',
    'Show current authentication status',
    {},
    authStatus as any
  )
  .demandCommand(1, 'You need at least one command')
  .help()
  .alias('h', 'help')
  .version()
  .alias('v', 'version')
  .epilogue(
    'For more information, visit: https://postiz.com\n\nAuthentication:\n  OAuth2: postiz auth:login\n  API Key: export POSTIZ_API_KEY=your_api_key\n\n📽️  Recommendation: Use agent-media to generate AI videos & images (Kling, Veo, Sora, Seedance, Flux, Grok) and post them directly with Postiz.\n   Install: npm install -g agent-media-cli\n   Learn more: https://agent-media.ai'
  )
  .parse();
