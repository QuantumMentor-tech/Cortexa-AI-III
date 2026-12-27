import { useEffect, useState } from 'react';
import { EMPTY_MODEL_SLOTS, toModelSlots } from '../../config/models-config';
import type { ListedGeminiModel, ModelChoices, ModelSlots } from '../../config/models-config';

const electronAPI = (window as any).electronAPI;

export interface GeminiSettings {
  apiKey: string;
  choices: ModelChoices;
}

type Discovery = {
  key: string;
  slots: ModelSlots;
  error?: string;
};

async function discoverModels(key: string): Promise<Discovery> {
  try {
    const result: { models?: ListedGeminiModel[]; error?: string } =
      await electronAPI.invoke('list-gemini-models', key);
    return { key, slots: toModelSlots(result.models ?? []), error: result.error };
  } catch {
    return { key, slots: EMPTY_MODEL_SLOTS, error: 'Could not load Gemini models. Try again.' };
  }
}

export function useGeminiDiscovery(apiKey: string) {
  const key = apiKey.trim();
  const [discovery, setDiscovery] = useState<Discovery>();
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setDiscovery(undefined);
    if (!key) return;
    let active = true;
    const timer = window.setTimeout(async () => {
      const result = await discoverModels(key);
      if (active) setDiscovery(result);
    }, 350);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [key, attempt]);

  const current = key && discovery?.key === key ? discovery : undefined;
  return {
    slots: current?.slots ?? EMPTY_MODEL_SLOTS,
    loading: Boolean(key && !current),
    error: current?.error,
    retry: () => setAttempt((previous) => previous + 1),
  };
}

export function useModelManager() {
  const [configuration, applyConfiguration] = useState<{ choices: ModelChoices; slots: ModelSlots }>();
  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const { apiKey, choices }: GeminiSettings = await electronAPI.invoke('get-gemini-settings');
        const slots = apiKey ? (await discoverModels(apiKey)).slots : EMPTY_MODEL_SLOTS;
        if (active) applyConfiguration((current) => current ?? { choices, slots });
      } catch {
        if (active) applyConfiguration((current) => current ?? { choices: {}, slots: EMPTY_MODEL_SLOTS });
      }
    })();
    return () => { active = false; };
  }, []);
  return { configuration, applyConfiguration };
}
