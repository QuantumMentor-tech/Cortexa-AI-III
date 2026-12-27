const targets = new Map<string, string>([
  ['this pc', 'this-pc'], ['my computer', 'this-pc'], ['dis pc', 'this-pc'], ['dis p c', 'this-pc'], ['this p c', 'this-pc'],
  ['दिस पीसी', 'this-pc'], ['दिस पी सी', 'this-pc'], ['दिस पी.सी', 'this-pc'],
  ['دس پی سی', 'this-pc'], ['دس پی سی ایپ', 'this-pc'], ['ڈس پی سی', 'this-pc'],
  ['دِس پی سی', 'this-pc'], ['دیس پی سی', 'this-pc'], ['میرا کمپیوٹر', 'this-pc'],
  ['chrome', 'chrome'], ['google chrome', 'chrome'], ['گوگل کروم', 'chrome'], ['کروم', 'chrome'],
  ['calculator', 'calculator'], ['windows calculator', 'calculator'], ['کیلکولیٹر', 'calculator'],
  ['whatsapp', 'whatsapp'], ['whats app', 'whatsapp'], ['واٹس ایپ', 'whatsapp'],
  ['whatsapp desktop', 'whatsapp-desktop'], ['whatsapp desktop application', 'whatsapp-desktop'],
  ['واٹس ایپ ڈیسک ٹاپ', 'whatsapp-desktop'],
  ['notepad', 'Notepad'], ['note pad', 'Notepad'], ['نوٹ پیڈ', 'Notepad'], ['نوٹپیڈ', 'Notepad'],
  ['नोटपैड', 'Notepad'], ['नोट पैड', 'Notepad'],
  ['display settings', 'display-settings'], ['ڈسپلے سیٹنگز', 'display-settings'], ['डिस्प्ले सेटिंग्स', 'display-settings'],
  ['settings', 'Settings'], ['windows settings', 'Settings'], ['ونڈوز سیٹنگز', 'Settings'],
  ['سیٹنگز', 'Settings'], ['ونڈوز کی سیٹنگز', 'Settings'], ['ونڈوز سیٹنگ', 'Settings'],
  ['विंडोज सेटिंग्स', 'Settings'], ['विंडोज़ सेटिंग्स', 'Settings'], ['सेटिंग्स', 'Settings'],
  ['پینٹ', 'Paint'], ['पेंट', 'Paint'], ['مائیکروسافٹ ایج', 'Microsoft Edge'],
  ['مائیکروسافٹ ورڈ', 'Word'], ['مائیکروسافٹ ایکسل', 'Excel'], ['فائر فاکس', 'Firefox'],
]);

export function parseWindowsAppCommand(text: string, knownAppsOnly = false): string | undefined {
  const command = text.normalize('NFKC').trim().toLowerCase()
    .replace(/\bp\s*\.\s*c\b\.?/g, 'pc')
    .replace(/^(?:now|then|ab|اب|अब)\s*[,،]?\s+/u, '')
    .replace(/[.!?؟۔।]+$/u, '')
    .replace(/\s+/g, ' ');
  const english = command.match(/^(?:please )?(?:can you |could you )?(?:open|launch|start) (?:the |a new )?(.+?)(?: (?:application|app|window))?(?: (?:on windows|in windows|for me))?(?: now)?(?: please)?$/);
  const urdu = command.match(/^(?:(?:براہ کرم|براہ مہربانی|میرے لیے|ذرا) )*(.+?)(?: کو| का| को)? (?:اوپن (?:کرو|کریں|کر دو|کر دیں|کر دو نا)|کھولو|کھول (?:دو|دیں|دیجیے|دینا)|کھولیں|چلاؤ|چلا (?:دو|دیں)|open karo|open kar do|kholo|khol do|chalao|खोलो|खोल दो|खोल दें|ओपन करो|ओपन कर दो)(?: پلیز| please| نا)?$/u);
  const spokenOpen = command.match(/^(?:اوپن|ओपन) (.+?)(?: (?:کرو|کریں|کر دو|करो|कर दो))?$/u);
  const name = (english?.[1] ?? urdu?.[1] ?? spokenOpen?.[1])?.trim();
  if (!name) return undefined;

  const known = targets.get(name);
  if (known || knownAppsOnly) return known;
  if (name.length > 100 || !/^[\p{L}\p{M}\p{N} .+&'()_-]+$/u.test(name)) return undefined;
  return name;
}

type LaunchResult = { success: true; result: string } | { success: false; error: string };
type LauncherIPC = { invoke: (channel: string, args: { appName: string }) => Promise<LaunchResult> };

export async function launchWindowsApp(electronAPI: LauncherIPC, appName: string): Promise<LaunchResult> {
  try {
    return await electronAPI.invoke('desktop-open-application', { appName });
  } catch {
    return { success: false, error: 'Could not reach the Windows app launcher.' };
  }
}
