export function voicedChildTask(text: string): string | undefined {
  const spoken = text.trim();
  const match = spoken.match(/^(?:please\s+)?(?:ask|tell|have)\s+(?:the\s+)?(?:child(?:\s+agent)?|background\s+worker)(?:\s+to)?[,:]?\s+(.+)$/is)
    ?? spoken.match(/^(?:please\s+)?(?:child\s+agent|چائلڈ\s+ایجنٹ|चाइल्ड\s+एजेंट)\s+(?:(?:se|سے|से)\s+)?(?:kaho|poocho|pucho|کہو|پوچھو|कहो|पूछो)(?:\s+(?:ke|ki|کہ|कि))?[,:،]?\s+(.+)$/is);
  return match?.[1].trim() || undefined;
}
