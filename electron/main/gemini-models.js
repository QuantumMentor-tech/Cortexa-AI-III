const MODEL_LIST_URL = 'https://generativelanguage.googleapis.com/v1beta/models';

async function listGeminiModels(apiKey, request = fetch) {
  const models = [];
  const signal = AbortSignal.timeout(12000);
  const seenTokens = new Set();
  let pageToken;

  do {
    const url = new URL(MODEL_LIST_URL);
    url.searchParams.set('pageSize', '100');
    if (pageToken) url.searchParams.set('pageToken', pageToken);

    const response = await request(url, {
      headers: { 'x-goog-api-key': apiKey },
      signal,
    });
    if (!response.ok) {
      if ([400, 401, 403].includes(response.status)) {
        return { error: 'Gemini rejected this API key. Check the key and its Gemini API permissions.' };
      }
      return { error: `Gemini model discovery failed (HTTP ${response.status}). Try again.` };
    }

    const page = await response.json();
    models.push(...(page.models ?? []));
    pageToken = page.nextPageToken;
    if (seenTokens.has(pageToken)) throw new Error('Repeated Gemini page token');
    seenTokens.add(pageToken);
  } while (pageToken);

  return { models };
}

module.exports = { listGeminiModels };
