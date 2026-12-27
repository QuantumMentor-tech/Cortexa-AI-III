import { useState } from 'react';
import { providerSettings } from '../../../lib/text-providers';
import type { TextProviderState } from '../../../lib/text-providers';

const field = 'w-full rounded-lg border border-white/10 bg-[#111] px-3 py-2 text-sm text-white';
const action = 'rounded-lg border border-white/15 px-3 py-2 text-xs text-white hover:border-white/40 disabled:opacity-50';

interface Props {
  state?: TextProviderState;
  hasGeminiChat: boolean;
  hasGeminiChild: boolean;
  onChange: (state: TextProviderState) => void;
}

export default function TextProvidersSection({ state, hasGeminiChat, hasGeminiChild, onChange }: Props) {
  const [selected, setSelected] = useState('openrouter');
  const [key, setKey] = useState('');
  const [baseUrl, setBaseUrl] = useState<string>();
  const [manual, setManual] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const provider = state?.providers.find(({ id }) => id === selected);
  const hasEndpoint = selected === 'custom' || selected === 'qwen';
  const displayedUrl = baseUrl ?? provider?.baseUrl ?? '';

  async function update(operation: string, args?: object) {
    setBusy(true);
    setMessage('');
    try {
      onChange(await providerSettings(operation, args));
      setKey('');
      setManual('');
      setMessage(operation === 'connect' ? 'Provider connected. Models are ready to select.' : 'Configuration saved.');
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Provider settings could not be saved.');
    } finally {
      setBusy(false);
    }
  }

  if (!state) return (
    <button className={action} disabled={busy} onClick={() => void update('get')}>
      {busy ? 'Loading…' : 'Load providers'} {message}
    </button>
  );

  return (
    <div className="space-y-7">
      <header>
        <h1 className="text-xl font-medium text-white">Text Model Providers</h1>
        <p className="mt-2 text-xs text-white/60">Use these providers for typed chat and background text tasks. Set up Gemini separately for Live Voice.</p>
      </header>

      <div className="grid gap-4 rounded-xl border border-white/10 p-5">
        <label className="space-y-2 text-sm text-white">
          <span>Provider</span>
          <select className={field} value={selected} disabled={busy} onChange={(event) => {
            setSelected(event.target.value);
            setKey('');
            setBaseUrl(undefined);
            setManual('');
            setMessage('');
          }}>
            {state.providers.map(({ id, name, connected }) => <option key={id} value={id}>{name}{connected ? ' · Connected' : ''}</option>)}
          </select>
        </label>
        {hasEndpoint && <label className="space-y-2 text-sm text-white">
          <span>API base URL</span>
          <input className={field} value={displayedUrl} disabled={busy} placeholder="https://provider.example/v1" onChange={(event) => setBaseUrl(event.target.value)} />
        </label>}
        <label className="space-y-2 text-sm text-white">
          <span>Provider API key</span>
          <input className={field} type="password" value={key} autoComplete="off" disabled={busy}
            placeholder={provider?.hasKey ? 'Saved key · leave blank to keep it' : 'Paste API key'} onChange={(event) => setKey(event.target.value)} />
        </label>
        {(selected === 'custom' || selected === 'qwen') && <label className="space-y-2 text-sm text-white">
          <span>Model ID (optional)</span>
          <input className={field} value={manual} disabled={busy} placeholder="For an endpoint that does not list models" onChange={(event) => setManual(event.target.value)} />
        </label>}
        <div className="flex flex-wrap gap-2">
          <button className={action} disabled={busy || (hasEndpoint && !displayedUrl)} onClick={() => void update('connect', {
            id: selected, baseUrl: displayedUrl, apiKey: key, manualModel: manual,
          })}>{busy ? 'Working…' : provider?.connected ? 'Refresh connection' : 'Connect and detect models'}</button>
          {provider?.connected && <button className={action} disabled={busy} onClick={() => {
            setBaseUrl(undefined);
            void update('remove', { id: selected });
          }}>Remove connection</button>}
        </div>
        {provider?.connected && <p className="text-xs text-white/60">{provider.models.length} text models detected.</p>}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(['chat', 'child'] as const).map((role) => {
          const route = state.routes[role];
          const value = route ? JSON.stringify([route.provider, route.model]) : route === null ? 'gemini' : 'auto';
          const hasGemini = role === 'chat' ? hasGeminiChat : hasGeminiChild;
          return (
            <label key={role} className="space-y-2 text-sm text-white">
              <span>{role === 'chat' ? 'Main typed chat model' : 'Child Agent model'}</span>
              <select aria-label={role === 'chat' ? 'Main typed chat model' : 'Child Agent model'} className={field} value={value} disabled={busy} onChange={(event) => {
                const value = event.target.value;
                if (value === 'auto') {
                  void update('route', { role, automatic: true });
                } else if (value === 'gemini') {
                  void update('route', { role, route: null });
                } else {
                  const [provider, model] = JSON.parse(value);
                  void update('route', { role, route: { provider, model } });
                }
              }}>
                <option value="auto">Automatic · {hasGemini ? 'Gemini' : 'first connected text provider'}</option>
                <option value="gemini">Gemini{hasGemini ? '' : ' · no model connected'}</option>
                {state.providers.filter(({ models }) => models.length).map(({ id, name, models }) =>
                  <optgroup key={id} label={name}>
                    {models.map((model) => <option key={model.id} value={JSON.stringify([id, model.id])}>
                      {model.name}{model.free ? ' · Free' : ''}
                    </option>)}
                  </optgroup>
                )}
              </select>
            </label>
          );
        })}
      </div>
      <p className="text-xs text-white/60">To message an external Child Agent in chat, choose Child Agent under Send to. In Gemini Live, say “Ask the Child Agent to…” followed by the task. Free labels come from the provider catalog and usage limits depend on your account.</p>
      <div className="min-h-4 text-xs text-white/75" role="status">{message}</div>
    </div>
  );
}
