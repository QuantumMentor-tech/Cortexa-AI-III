export interface TextRoute { provider: string; model: string }
export type TextRole = 'chat' | 'child';
export interface TextProviderModel { id: string; name: string; free: boolean }
export interface TextProvider {
  id: string;
  name: string;
  baseUrl: string;
  hasKey: boolean;
  connected: boolean;
  models: TextProviderModel[];
}
export interface TextProviderState {
  providers: TextProvider[];
  routes: Partial<Record<TextRole, TextRoute | null>>;
}

const electronAPI = (window as any).electronAPI;
export async function providerSettings(action: string, payload?: object): Promise<TextProviderState> {
  const result = await electronAPI.invoke(`text-providers:${action}`, payload);
  if (result?.error) throw new Error(result.error);
  return result;
}

export function effectiveTextRoute(state: TextProviderState | undefined, role: TextRole, hasGemini: boolean) {
  if (state?.routes[role] !== undefined) return state.routes[role];
  if (hasGemini) return null;
  const provider = state?.providers.find((entry) => entry.models.length);
  return provider ? { provider: provider.id, model: provider.models[0].id } : null;
}

export function describeTextRoute(state: TextProviderState | undefined, route: TextRoute | null | undefined) {
  const provider = state?.providers.find((entry) => entry.id === route?.provider);
  const model = provider?.models.find((entry) => entry.id === route?.model);
  return provider && model ? `${model.name} · ${provider.name}` : undefined;
}

type TextMessage = { role: 'user' | 'assistant'; content: string };
export async function requestProviderText(route: TextRoute, messages: TextMessage[], system: string, signal: AbortSignal) {
  const requestId = crypto.randomUUID();
  if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
  const cancel = () => { void electronAPI.invoke('text-providers:cancel', { requestId }).catch(() => {}); };
  signal.addEventListener('abort', cancel, { once: true });
  try {
    const result = await electronAPI.invoke('text-providers:complete', { route, messages, system, requestId });
    if (signal.aborted) throw new DOMException('Cancelled', 'AbortError');
    if (result?.error || !result?.text) throw new Error(result?.error || 'The provider returned no text.');
    return result.text as string;
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}
