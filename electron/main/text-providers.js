const fs = require('node:fs');
const path = require('node:path');

const OPTIONS = {
  anthropic: { name: 'Claude (Anthropic)', url: 'https://api.anthropic.com/v1', protocol: 'anthropic' },
  openai: { name: 'OpenAI (GPT)', url: 'https://api.openai.com/v1', protocol: 'responses' },
  qwen: { name: 'Qwen (Alibaba Cloud)', url: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1' },
  xai: { name: 'Grok (xAI)', url: 'https://api.x.ai/v1' },
  deepseek: { name: 'DeepSeek', url: 'https://api.deepseek.com/v1' },
  openrouter: { name: 'OpenRouter', url: 'https://openrouter.ai/api/v1' },
  groq: { name: 'Groq', url: 'https://api.groq.com/openai/v1' },
  custom: { name: 'Custom OpenAI-compatible', url: '' },
};
const LEGACY_KEYS = { openai: 'openai_key.json', openrouter: 'openrouter_key.json', groq: 'groq_key.json' };

const clean = (value) => typeof value === 'string' ? value.trim() : '';
const modelIdValid = (id) => typeof id === 'string' && /^[a-zA-Z0-9._:/@+-]{1,250}$/.test(id);

function endpoint(id, value) {
  const option = Object.hasOwn(OPTIONS, id) && OPTIONS[id];
  if (!option) throw new Error('Unknown provider.');
  if (id !== 'custom' && (id !== 'qwen' || !clean(value))) return option.url;
  let url;
  try { url = new URL(clean(value)); } catch { throw new Error('Enter the provider’s API base URL.'); }
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(local && url.protocol === 'http:'))
      || url.username || url.password || url.search || url.hash) {
    throw new Error('Use an HTTPS API base URL, or HTTP on localhost, without credentials or query parameters.');
  }
  if (id === 'qwen' && (url.protocol !== 'https:' || !(url.hostname.endsWith('.maas.aliyuncs.com')
      || /^(?:cn-hongkong\.)?dashscope(?:-intl|-us)?\.aliyuncs\.com$/.test(url.hostname)))) {
    throw new Error('Enter an Alibaba Cloud Model Studio endpoint for Qwen.');
  }
  return url.href.replace(/\/+$/, '');
}

function httpError(status) {
  if ([401, 403].includes(status)) return 'The provider rejected the API key or denied access to this model.';
  if (status === 429) return 'The provider reported a rate limit or exhausted quota.';
  if (status === 402) return 'The provider requires credits or billing for this request.';
  return `The provider returned HTTP ${status}.`;
}

async function providerRequest(id, url, key, resource, { body, signal } = {}) {
  const headers = { 'content-type': 'application/json' };
  if (OPTIONS[id].protocol === 'anthropic') {
    headers['x-api-key'] = key;
    headers['anthropic-version'] = '2023-06-01';
  } else if (key) headers.authorization = `Bearer ${key}`;
  let response;
  try {
    response = await fetch(`${url}/${resource}`, {
      headers, signal, redirect: 'error', method: body ? 'POST' : 'GET',
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(signal?.aborted ? 'The provider request was cancelled or timed out.' : 'Could not reach the provider.');
  }
  if (!response.ok) return { status: response.status };
  try { return { status: response.status, data: await response.json() }; }
  catch { throw new Error('The provider did not return a valid API response.'); }
}

function toModels(provider, data) {
  const models = new Map();
  for (const entry of Array.isArray(data) ? data.slice(0, 3000) : []) {
    const id = entry?.id;
    if (!modelIdValid(id)) continue;
    if (provider === 'openai' && !/^(gpt-|o[1-9]|chatgpt-)/.test(id)) continue;
    const output = entry.architecture?.output_modalities ?? entry.output_modalities;
    if (Array.isArray(output) ? !output.includes('text')
      : /embed|rerank|(?:^|[-/:])(?:tts|audio|transcribe|realtime|moderation|whisper|image|video|guard|ocr)(?:[-/:]|$)/i.test(id)) continue;
    const free = id.endsWith(':free') || (entry.pricing?.prompt != null && entry.pricing?.completion != null
      && Number(entry.pricing.prompt) === 0 && Number(entry.pricing.completion) === 0);
    models.set(id, {
      id,
      name: clean(entry.display_name || entry.name).slice(0, 180) || id,
      free,
      created: Number(entry.created) || Date.parse(entry.created_at) || 0,
    });
  }
  const priority = (model) => Number(/sonnet|mini|flash|small|lite|(?:^|[-_/])plus(?:[-_/]|$)|:free$/i.test(model.id));
  return [...models.values()].sort((a, b) => Number(b.free) - Number(a.free)
    || priority(b) - priority(a) || b.created - a.created || a.id.localeCompare(b.id, 'en', { numeric: true }))
    .map(({ id, name, free }) => ({ id, name, free }));
}

async function discover(id, url, key, manual) {
  const resource = id === 'openrouter' ? 'models/user' : 'models';
  const signal = AbortSignal.timeout(18000);
  const response = await providerRequest(id, url, key, resource, { signal });
  if (response.status >= 400 && !(manual && [404, 405, 501].includes(response.status))) {
    throw new Error(httpError(response.status));
  }
  const entries = Array.isArray(response.data?.data) ? [...response.data.data] : [];
  let page = response.data;
  const cursors = new Set();
  while (id === 'anthropic' && page?.has_more && page.last_id && !cursors.has(page.last_id)) {
    cursors.add(page.last_id);
    const next = await providerRequest(id, url, key, `models?after_id=${encodeURIComponent(page.last_id)}`, { signal });
    if (next.status >= 400) throw new Error(httpError(next.status));
    page = next.data;
    if (Array.isArray(page?.data)) entries.push(...page.data);
  }

  const models = toModels(id, entries);
  if (manual && !models.some((model) => model.id === manual)) models.push({ id: manual, name: manual, free: false });
  if (!models.length) throw new Error('No compatible text models were listed. Check the API base URL or enter a model ID.');
  return models;
}

async function complete(id, connection, key, model, messages, system, signal) {
  const protocol = OPTIONS[id].protocol;
  const history = messages.slice(-60).filter((message) => ['user', 'assistant'].includes(message?.role) && typeof message.content === 'string')
    .map(({ role, content }) => ({ role, content: content.slice(0, 40000) }));
  if (!history.length || history.at(-1).role !== 'user') throw new Error('A user message is required.');
  const instruction = clean(system).slice(0, 6000);
  const body = protocol === 'anthropic' ? { model, max_tokens: 4096, system: instruction, messages: history }
    : protocol === 'responses' ? { model, instructions: instruction, input: history, store: false }
    : { model, messages: [...(instruction ? [{ role: 'system', content: instruction }] : []), ...history] };
  const resource = protocol === 'anthropic' ? 'messages' : protocol === 'responses' ? 'responses' : 'chat/completions';
  const { status, data } = await providerRequest(id, connection.url, key, resource, { body, signal });
  if (status >= 400) throw new Error(httpError(status));
  const choice = data?.choices?.[0]?.message;
  const blocks = protocol === 'anthropic' ? data?.content
    : protocol === 'responses' ? data?.output?.flatMap((item) => item.type === 'message' ? (item.content ?? []) : [])
    : choice?.content;
  const text = typeof blocks === 'string' ? blocks.trim()
    : Array.isArray(blocks) ? blocks.filter((part) => ['text', 'output_text'].includes(part.type)).map((part) => part.text).join('\n').trim() : '';
  if (!text) throw new Error('The selected model returned no text.');
  return text;
}

function registerTextProviders({ app, ipcMain, safeStorage }, isTrusted) {
  const file = () => path.join(app.getPath('userData'), 'cortexa-text-providers.json');
  const read = () => fs.existsSync(file()) ? JSON.parse(fs.readFileSync(file(), 'utf8')) : { connections: {}, routes: {} };
  const save = (state) => {
    const target = file();
    fs.writeFileSync(target + '.tmp', JSON.stringify(state, null, 2));
    fs.renameSync(target + '.tmp', target);
  };
  const publicState = () => {
    const state = read();
    return {
      routes: state.routes,
      providers: Object.entries(OPTIONS).map(([id, option]) => {
        const connection = state.connections[id];
        return { id, name: option.name, baseUrl: connection?.url || option.url,
          hasKey: Boolean(connection?.secret), connected: Boolean(connection), models: connection?.models || [] };
      }),
    };
  };

  function savedKey(id, stored, url) {
    if (stored && stored.url === url && stored.secret) return safeStorage.decryptString(Buffer.from(stored.secret, 'base64'));
    if (stored || !Object.hasOwn(LEGACY_KEYS, id)) return '';
    const legacy = path.join(app.getPath('userData'), LEGACY_KEYS[id]);
    return fs.existsSync(legacy) ? clean(JSON.parse(fs.readFileSync(legacy, 'utf8')).apiKey) : '';
  }

  const handle = (channel, fn) => ipcMain.handle(channel, async (event, payload = {}) => {
    if (!isTrusted(event)) return { error: 'The provider request must come from the Cortexa AI window.' };
    try { return await fn(event, payload || {}); }
    catch (error) { return { error: clean(error.message) || 'Provider operation failed.' }; }
  });

  handle('text-providers:get', () => publicState());
  handle('text-providers:connect', async (_event, { id, baseUrl, apiKey, manualModel }) => {
    const url = endpoint(id, baseUrl);
    const state = read();
    const previous = state.connections[id];
    const key = clean(apiKey) || savedKey(id, previous, url);
    if (!key && id !== 'custom') throw new Error('Enter an API key to connect this provider.');
    if (key && !safeStorage.isEncryptionAvailable()) throw new Error('Windows credential encryption is unavailable.');
    const manual = clean(manualModel);
    if (manual && !modelIdValid(manual)) throw new Error('Enter a valid model ID.');
    const models = await discover(id, url, key, manual);
    const secret = key ? safeStorage.encryptString(key).toString('base64') : '';
    const latest = read();
    if (JSON.stringify(previous) !== JSON.stringify(latest.connections[id])) {
      throw new Error('This connection changed during discovery. Reopen Settings and try again.');
    }
    latest.connections[id] = { url, secret, models };
    for (const role of ['chat', 'child']) {
      const route = latest.routes[role];
      if (route?.provider === id && !models.some((model) => model.id === route.model)) latest.routes[role] = null;
    }
    save(latest);
    return publicState();
  });
  handle('text-providers:remove', (_event, { id }) => {
    endpoint(id, id === 'custom' ? 'https://localhost' : undefined);
    const state = read();
    delete state.connections[id];
    for (const role of ['chat', 'child']) if (state.routes[role]?.provider === id) state.routes[role] = null;
    save(state);
    return publicState();
  });
  handle('text-providers:route', (_event, { role, route, automatic }) => {
    if (!['chat', 'child'].includes(role)) throw new Error('Unknown model role.');
    const state = read();
    if (automatic === true) {
      delete state.routes[role];
      save(state);
      return publicState();
    }
    if (route !== null && (!Object.hasOwn(OPTIONS, route?.provider)
      || !state.connections[route.provider]?.models.some((model) => model.id === route.model))) {
      throw new Error('Choose a model from a connected provider.');
    }
    state.routes[role] = route === null ? null : { provider: route.provider, model: route.model };
    save(state);
    return publicState();
  });

  const requests = new Map();
  handle('text-providers:complete', async (event, { route, messages, system, requestId }) => {
    const id = route?.provider;
    if (!Object.hasOwn(OPTIONS, id) || !modelIdValid(route?.model) || !Array.isArray(messages) || !modelIdValid(requestId)) {
      throw new Error('Invalid text model request.');
    }
    const connection = read().connections[id];
    if (!connection?.models.some((model) => model.id === route.model)) throw new Error('Connect this provider and select an available model in Settings.');
    const requestKey = `${event.sender.id}:${requestId}`;
    if (requests.has(requestKey)) throw new Error('This request is already running.');
    const controller = new AbortController();
    requests.set(requestKey, controller);
    try {
      const key = savedKey(id, connection, connection.url);
      const text = await complete(id, connection, key, route.model, messages, system,
        AbortSignal.any([controller.signal, AbortSignal.timeout(90000)]));
      return { text };
    } finally {
      requests.delete(requestKey);
    }
  });
  handle('text-providers:cancel', (event, { requestId }) => {
    requests.get(`${event.sender.id}:${requestId}`)?.abort();
    return {};
  });
}

module.exports = { registerTextProviders };
