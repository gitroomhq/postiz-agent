import { PostizAPI } from '../api';
import { getConfig } from '../config';
import { readFileSync, existsSync } from 'fs';

// A flag that can be used multiple times (-k, --exclude, --reply, --dm).
// undefined when the flag was not passed, an empty string clears the list.
function texts(value: any): string[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return (Array.isArray(value) ? value : [value])
    .map((text: any) => String(text).trim())
    .filter(Boolean);
}

// A comma-separated list of ids (--channels), an empty string clears the list.
function ids(value: any): string[] | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return (Array.isArray(value) ? value : [value])
    .flatMap((list: any) => String(list).split(','))
    .map((id: string) => id.trim())
    .filter(Boolean);
}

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

export async function listAutomationTypes() {
  const config = getConfig();
  const api = new PostizAPI(config);

  try {
    const result = await api.listAutomationTypes();
    console.log('🤖 Automation platforms:');
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to list automation platforms:', error.message);
    process.exit(1);
  }
}

export async function listAutomations() {
  const config = getConfig();
  const api = new PostizAPI(config);

  try {
    const result = await api.listAutomations();
    console.log('🤖 Automations:');
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to list automations:', error.message);
    process.exit(1);
  }
}

export async function getAutomation(args: any) {
  const config = getConfig();
  const api = new PostizAPI(config);

  if (!args.id) {
    console.error('❌ Automation ID is required');
    process.exit(1);
  }

  try {
    const result = await api.getAutomation(args.id);
    console.log(`🤖 Automation: ${args.id}`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to get automation:', error.message);
    process.exit(1);
  }
}

export async function createAutomation(args: any) {
  const config = getConfig();
  const api = new PostizAPI(config);

  let data: any;

  if (args.json) {
    data = loadJson(args.json);
  } else {
    if (!args.name) {
      console.error('❌ --name is required');
      process.exit(1);
    }

    if (!args.platform) {
      console.error('❌ --platform is required');
      console.error('Run "postiz automations:types" to see the available platforms');
      process.exit(1);
    }

    const channels = ids(args.channels) || [];

    data = {
      name: args.name,
      platform: args.platform,
      trigger: {
        match: args.match || 'word',
        keywords: texts(args.keyword) || [],
        exclude: texts(args.exclude) || [],
      },
      reply: texts(args.reply) || [],
      dm: texts(args.dm) || [],
      ...(channels.length ? { channels } : {}),
      ...(args.paused ? { activated: false } : {}),
    };
  }

  try {
    const result = await api.createAutomation(data);
    console.log('✅ Automation created successfully!');
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to create automation:', error.message);
    process.exit(1);
  }
}

export async function updateAutomation(args: any) {
  const config = getConfig();
  const api = new PostizAPI(config);

  if (!args.id) {
    console.error('❌ Automation ID is required');
    process.exit(1);
  }

  const changes: any = args.json ? loadJson(args.json) : {};

  try {
    // The API replaces the whole automation, so everything that was not
    // passed is taken from the current one
    const current: any = await api.getAutomation(args.id);

    const data = {
      name: args.name ?? changes.name ?? current.name,
      // the platform of an automation can not be changed
      platform: current.platform,
      trigger: {
        match: args.match ?? changes.trigger?.match ?? current.trigger?.match,
        keywords:
          texts(args.keyword) ??
          changes.trigger?.keywords ??
          current.trigger?.keywords ??
          [],
        exclude:
          texts(args.exclude) ??
          changes.trigger?.exclude ??
          current.trigger?.exclude ??
          [],
      },
      reply: texts(args.reply) ?? changes.reply ?? current.reply ?? [],
      dm: texts(args.dm) ?? changes.dm ?? current.dm ?? [],
      channels: ids(args.channels) ?? changes.channels ?? current.channels ?? [],
    };

    const result = await api.updateAutomation(args.id, data);
    console.log(`✅ Automation ${args.id} updated`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to update automation:', error.message);
    process.exit(1);
  }
}

export async function activateAutomation(args: any) {
  const config = getConfig();
  const api = new PostizAPI(config);

  if (!args.id) {
    console.error('❌ Automation ID is required');
    process.exit(1);
  }

  try {
    const result = await api.changeAutomationActivation(args.id, true);
    console.log(`✅ Automation ${args.id} turned on`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to turn on automation:', error.message);
    process.exit(1);
  }
}

export async function pauseAutomation(args: any) {
  const config = getConfig();
  const api = new PostizAPI(config);

  if (!args.id) {
    console.error('❌ Automation ID is required');
    process.exit(1);
  }

  try {
    const result = await api.changeAutomationActivation(args.id, false);
    console.log(`✅ Automation ${args.id} paused`);
    console.log(JSON.stringify(result, null, 2));
    return result;
  } catch (error: any) {
    console.error('❌ Failed to pause automation:', error.message);
    process.exit(1);
  }
}

export async function deleteAutomation(args: any) {
  const config = getConfig();
  const api = new PostizAPI(config);

  if (!args.id) {
    console.error('❌ Automation ID is required');
    process.exit(1);
  }

  try {
    await api.deleteAutomation(args.id);
    console.log(`✅ Automation ${args.id} deleted successfully!`);
  } catch (error: any) {
    console.error('❌ Failed to delete automation:', error.message);
    process.exit(1);
  }
}
