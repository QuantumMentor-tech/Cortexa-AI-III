type Outcome = { success: true; result: string } | { success: false; error: string };
type Action =
  | { channel: 'desktop-open-drive'; args: { letter: string } }
  | { channel: 'assistant-youtube'; args: { query?: string; play?: boolean } }
  | { channel: 'assistant-whatsapp-chat'; args: { contact: string; message?: string } };

const letters: Record<string, string> = { 'ای': 'E', 'ई': 'E', 'سی': 'C', 'सी': 'C', 'ڈی': 'D', 'डी': 'D', 'ایف': 'F', 'एफ': 'F', 'جی': 'G', 'जी': 'G' };
export function parseAssistantAction(text: string): Action | undefined {
  const command = text.trim().replace(/^(?:now|then|ab|اب|अब)\s*[,،]?\s+/iu, '').replace(/[.!?۔؟।]+$/u, '');
  const drive = command.match(/^(?:please )?(?:open|show) (?:the )?(?:drive ([a-z])\s*:?|([a-z])\s*(?::\s*(?:drive)?|drive))$/i)
    ?? command.match(/^([a-z]|ای|سی|ڈی|ایف|جی|ई|सी|डी|एफ|जी)\s*:?\s*(?:drive|ڈرائیو|ड्राइव)(?: (?:کو|को))? (?:open karo|kholo|khol do|اوپن کرو|کھولو|کھول دو|खोलो|खोल दो)$/iu);
  const letter = drive?.[1] ?? drive?.[2];
  if (letter) return { channel: 'desktop-open-drive', args: { letter: letters[letter] ?? letter } };

  if (/^(?:please )?open youtube$/i.test(command) || /^(?:youtube|یوٹیوب|यूट्यूब) (?:کھولو|खोलो|kholo|open karo)$/iu.test(command)) {
    return { channel: 'assistant-youtube', args: {} };
  }
  const play = command.match(/^(?:please )?play (.+?) on youtube$/i)
    ?? command.match(/^(?:youtube|یوٹیوب|यूट्यूब) (?:par|پر|पर) (.+?) (?:play karo|chalao|چلاؤ|چلا دو|प्ले करो|चलाओ)$/iu);
  if (play) return { channel: 'assistant-youtube', args: { query: play[1], play: true } };
  const search = command.match(/^(?:please )?search (?:for )?(.+?) on youtube$/i)
    ?? command.match(/^(?:youtube|یوٹیوب|यूट्यूब) (?:par|پر|पर) (.+?) (?:search karo|سرچ کرو|सर्च करो)$/iu);
  if (search) return { channel: 'assistant-youtube', args: { query: search[1] } };

  const draft = command.match(/^(?:please )?(?:send|draft|write) (.+?) to (.+?) on whatsapp$/i);
  if (draft) return { channel: 'assistant-whatsapp-chat', args: { contact: draft[2], message: draft[1] } };
  const spokenDraft = command.match(/^(?:whats\s*app|واٹس ایپ|व्हाट्सऐप|व्हाट्सएप) (?:par|پر|पर) (.+?) (?:ko|کو|को) (.+?) (?:bhejo|bhez do|bhej do|بھیجو|بھیج دو|भेजो|भेज दो)$/iu);
  if (spokenDraft) return { channel: 'assistant-whatsapp-chat', args: { contact: spokenDraft[1], message: spokenDraft[2] } };
  const chat = command.match(/^(?:please )?open (.+?)(?:'s)? (?:chat|conversation) on whatsapp$/i)
    ?? command.match(/^(?:whats\s*app|واٹس ایپ|व्हाट्सऐप|व्हाट्सएप) (?:par|پر|पर) (.+?) (?:ki|کی|की) (?:chat|چیٹ|चैट) (?:kholo|khol do|کھولو|کھول دو|खोलो|खोल दो)$/iu);
  if (chat) return { channel: 'assistant-whatsapp-chat', args: { contact: chat[1] } };
  return undefined;
}

export async function runAssistantAction(electronAPI: any, action: Action): Promise<Outcome> {
  try { return await electronAPI.invoke(action.channel, action.args); }
  catch { return { success: false, error: 'Cortexa AI could not reach the desktop action.' }; }
}
