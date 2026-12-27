const fs = require('node:fs');
const path = require('node:path');

const videoId = /^[A-Za-z0-9_-]{11}$/;
const clean = (value, max = 250) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const failure = (error) => ({ success: false, error });
const ok = (result) => ({ success: true, result });

function firstSearchVideo(html) {
  const markup = String(html);
  const initial = markup.match(/(?:var\s+ytInitialData\s*=\s*|window\["ytInitialData"\]\s*=\s*)(\{.*?\})\s*;\s*<\/script>/s);
  if (initial) {
    try {
      const data = JSON.parse(initial[1]);
      const renderer = data.contents?.twoColumnSearchResultsRenderer?.primaryContents;
      const sections = renderer?.sectionListRenderer?.contents || [];
      for (const section of sections) {
        for (const item of section.itemSectionRenderer?.contents || []) {
          const id = item.videoRenderer?.videoId;
          if (videoId.test(id || '')) return id;
        }
      }
    } catch {}
    return null;
  }
  return null;
}

function registerAssistantActions({ app, ipcMain, shell, isTrusted }) {
  const handle = (name, fn) => ipcMain.handle(name, async (event, args) => {
    if (!isTrusted(event)) return failure('Open Cortexa AI to use this action.');
    try { return await fn(args ?? {}); }
    catch { return failure('Cortexa AI could not complete this action.'); }
  });

  handle('desktop-open-drive', async ({ letter }) => {
    if (process.platform !== 'win32' || typeof letter !== 'string' || !/^[a-z]$/i.test(letter)) {
      return failure('Supply a single Windows drive letter.');
    }
    const root = letter.toUpperCase() + ':\\';
    try {
      if (!(await fs.promises.stat(root)).isDirectory()) return failure(`Drive ${root} is unavailable.`);
    } catch {
      return failure(`Drive ${root} is unavailable or inaccessible.`);
    }
    const error = await shell.openPath(root);
    return error ? failure(`Windows could not open drive ${root}.`) : ok(`Opened drive ${root} in File Explorer.`);
  });

  handle('assistant-youtube', async ({ query, play }) => {
    const term = clean(query);
    const search = new URL(term ? 'https://www.youtube.com/results' : 'https://www.youtube.com/');
    if (term) search.searchParams.set('search_query', term);
    if (term && play === true) {
      const response = await fetch(search, {
        signal: AbortSignal.timeout(10000),
        headers: { 'accept-language': 'en-US,en;q=0.9' },
      }).catch(() => null);
      const match = response?.ok ? firstSearchVideo(await response.text()) : null;
      if (match) {
        const video = new URL('https://www.youtube.com/watch');
        video.searchParams.set('v', match);
        await shell.openExternal(video.href);
        return ok('Opened the first matching video on YouTube.');
      }
      await shell.openExternal(search.href);
      return ok('Opened YouTube search results. A playable match could not be selected automatically.');
    }
    await shell.openExternal(search.href);
    return ok(term ? 'Opened YouTube search results.' : 'Opened YouTube.');
  });

  const openWhatsAppChat = async ({ contact, message }) => {
    const name = clean(contact).normalize('NFKC');
    const draft = clean(message, 4000);
    if (!name) return failure('Give a saved contact name or a full international phone number.');
    let number;
    if (/^\+?[1-9][\d .()-]{5,23}$/.test(name)) {
      number = name.replace(/\D/g, '');
    } else {
      const file = path.join(app.getPath('userData'), 'contacts.json');
      const contacts = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : [];
      const matches = Array.isArray(contacts) ? contacts.filter((entry) =>
        clean(entry.name).normalize('NFKC').toLocaleLowerCase() === name.toLocaleLowerCase()) : [];
      if (matches.length !== 1) return failure(matches.length
        ? 'More than one saved contact has that name. Use the full international number.'
        : 'That contact was not found. Add it in WhatsApp contacts or give the full international number.');
      const phone = clean(matches[0].phone);
      if (!/^\+?[1-9][\d .()-]{5,23}$/.test(phone)) return failure('The saved contact needs a full international phone number.');
      number = phone.replace(/\D/g, '');
    }
    if (!/^[1-9]\d{6,14}$/.test(number)) return failure('Use a full international phone number with the country code.');
    const link = new URL(number, 'https://wa.me/');
    if (draft) link.searchParams.set('text', draft);
    await shell.openExternal(link.href);
    return ok(draft ? 'Opened the WhatsApp chat with your draft. Review it and press Send in WhatsApp.' : 'Opened the WhatsApp chat link.');
  };
  handle('assistant-whatsapp-chat', openWhatsAppChat);
  handle('send-whatsapp-keyboard', ({ name, message }) => openWhatsAppChat({ contact: name, message }));
}

module.exports = { registerAssistantActions };
