import { PostizAPI } from '../api';
import { getConfig } from '../config';
import { readFileSync, existsSync } from 'fs';

function loadJson(jsonPath: string) {
  try {
    if (!existsSync(jsonPath)) {
      console.error(`❌ JSON file not found: ${jsonPath}`);
      process.exit(1);
    }
    return JSON.parse(readFileSync(jsonPath, 'utf-8'));
  } catch (error: any) {
    console.error('❌ Failed to parse JSON file:', error.message);
    process.exit(1);
  }
}

// A flag that can be used multiple times or hold a comma-separated list (--id)
function ids(value: any): string[] {
  if (value === undefined || value === null) {
    return [];
  }

  return (Array.isArray(value) ? value : [value])
    .flatMap((list: any) => String(list).split(','))
    .map((id: string) => id.trim())
    .filter(Boolean);
}

// Only the flags that were passed
function passed(values: Record<string, any>) {
  return Object.fromEntries(
    Object.entries(values).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );
}

// What every proposal may carry
function proposal(args: any) {
  return passed({
    reason: args.reason,
    idempotencyKey: args.idempotencyKey,
    findingId: args.finding,
  });
}

async function run(title: string, failed: string, call: (api: PostizAPI) => Promise<any>) {
  const config = getConfig();
  const api = new PostizAPI(config);

  try {
    const result = await call(api);
    console.log(title);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error(`❌ ${failed}:`, error.message);
    process.exit(1);
  }
}

export async function listAdAccounts() {
  return run('📣 Ad accounts:', 'Failed to list ad accounts', (api) =>
    api.listAdAccounts()
  );
}

export async function getAdsConnectUrl(args: any) {
  return run(
    `🔗 Open this URL in a browser signed in to Postiz to connect ${args.network}:`,
    'Failed to get the connect URL',
    (api) => api.getAdsConnectUrl(args.network)
  );
}

export async function getAdsCapabilities(args: any) {
  return run(
    `📣 Capabilities of ad account ${args.account}:`,
    'Failed to get the capabilities',
    (api) => api.getAdsCapabilities(args.account)
  );
}

export async function getAdsResults(args: any) {
  return run('📊 Ads results:', 'Failed to get the results', (api) =>
    api.getAdsResults(
      args.account,
      passed({
        from: args.from,
        to: args.to,
        level: args.level,
        entityId: args.entity,
        breakdown: args.breakdown,
        timeIncrement: args.increment,
      })
    )
  );
}

export async function getAdsCheck(args: any) {
  return run('🔎 Account check:', 'Failed to run the account check', (api) =>
    api.getAdsCheck(args.account, { from: args.from, to: args.to })
  );
}

export async function listAdsCampaigns(args: any) {
  return run('📣 Campaigns:', 'Failed to list campaigns', (api) =>
    api.listAdsCampaigns(
      args.account,
      passed({
        from: args.from,
        to: args.to,
        level: args.level,
        parentId: args.parent,
        status: args.status,
        sort: args.sort,
        limit: args.limit,
        cursor: args.cursor,
        includeCreative: args.creative ? 'true' : undefined,
      })
    )
  );
}

export async function searchAdsTargeting(args: any) {
  return run('🎯 Targeting options:', 'Failed to search targeting', (api) =>
    api.searchAdsTargeting(args.account, {
      type: args.type,
      q: args.query || '',
    })
  );
}

export async function getAdsSpendLimit(args: any) {
  return run(
    `🛡️ Spend limit of ad account ${args.account}:`,
    'Failed to get the spend limit',
    (api) => api.getAdsSpendLimit(args.account)
  );
}

export async function getAdsHistory(args: any) {
  return run(
    '📜 Changes on the ad network:',
    'Failed to get the history',
    (api) => api.getAdsHistory(args.account, { from: args.from, to: args.to })
  );
}

export async function listAdsChanges(args: any) {
  return run('📝 Ad changes:', 'Failed to list changes', (api) =>
    api.listAdsChanges(
      passed({
        adAccountId: args.account,
        status: args.status,
        actor: args.actor,
        action: args.action,
        riskClass: args.risk,
        groupId: args.group,
        from: args.from,
        to: args.to,
        limit: args.limit,
        before: args.before,
      })
    )
  );
}

export async function getAdsChange(args: any) {
  return run(`📝 Ad change: ${args.id}`, 'Failed to get the change', (api) =>
    api.getAdsChange(args.id)
  );
}

// ads:pause, ads:activate and ads:archive. Several ids are sent together
// (pause and activate only).
function changeStatus(status: 'ACTIVE' | 'PAUSED' | 'ARCHIVED') {
  return async (args: any) => {
    const entityIds = ids(args.id);

    if (!entityIds.length) {
      console.error('❌ --id is required');
      process.exit(1);
    }

    if (entityIds.length > 1 && status === 'ARCHIVED') {
      console.error('❌ ads:archive takes one --id at a time');
      process.exit(1);
    }

    return run('📝 Change:', 'Failed to propose the change', (api) =>
      entityIds.length > 1
        ? api.proposeAdsChange(args.account, 'batch-status', {
            level: args.level,
            entityIds,
            status,
            ...passed({ reason: args.reason }),
          })
        : api.proposeAdsChange(args.account, 'status', {
            level: args.level,
            entityId: entityIds[0],
            status,
            ...passed({ undoOf: args.undo }),
            ...proposal(args),
          })
    );
  };
}

export const pauseAds = changeStatus('PAUSED');
export const activateAds = changeStatus('ACTIVE');
export const archiveAds = changeStatus('ARCHIVED');

export async function setAdsBudget(args: any) {
  return run('📝 Change:', 'Failed to propose the budget', (api) =>
    api.proposeAdsChange(args.account, 'budget', {
      level: args.level,
      entityId: args.id,
      type: String(args.type).toUpperCase(),
      amount: args.amount,
      ...passed({ from: args.current, undoOf: args.undo }),
      ...proposal(args),
    })
  );
}

export async function updateAds(args: any) {
  const data = args.json
    ? loadJson(args.json)
    : {
        level: args.level,
        entityId: args.id,
        ...passed({
          name: args.name,
          endTime: args.end,
          removeEndTime: args.removeEnd ? true : undefined,
          undoOf: args.undo,
        }),
        ...proposal(args),
      };

  return run('📝 Change:', 'Failed to propose the update', (api) =>
    api.proposeAdsChange(args.account, 'update', data)
  );
}

export async function duplicateAds(args: any) {
  return run('📝 Change:', 'Failed to propose the copy', (api) =>
    api.proposeAdsChange(args.account, 'duplicate', {
      level: args.level,
      entityId: args.id,
      name: args.name,
      ...proposal(args),
    })
  );
}

export async function createAdsLookalike(args: any) {
  return run('📝 Change:', 'Failed to propose the lookalike audience', (api) =>
    api.proposeAdsChange(args.account, 'lookalike', {
      name: args.name,
      sourceAudienceId: args.source,
      country: String(args.country).toUpperCase(),
      percent: args.percent,
      ...proposal(args),
    })
  );
}

// ads:promote, ads:campaign and ads:ad take the whole body from a JSON file
function launch(kind: 'boost' | 'campaign' | 'ad', failed: string) {
  return async (args: any) => {
    const data = loadJson(args.json);

    return run('📝 Change:', failed, (api) =>
      api.proposeAdsChange(args.account, kind, data)
    );
  };
}

export const promotePost = launch('boost', 'Failed to propose the promotion');
export const createAdsCampaign = launch('campaign', 'Failed to propose the campaign');
export const createAd = launch('ad', 'Failed to propose the ad');
