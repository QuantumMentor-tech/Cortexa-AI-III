export interface ModelMetadata {
  id: string;
  name: string;
  contextWindow: number;
  description: string;
}

export interface ListedGeminiModel {
  name: string;
  displayName?: string;
  inputTokenLimit?: number;
  description?: string;
  supportedGenerationMethods?: string[];
}

export interface ModelSlots {
  mainAssistant: ModelMetadata[];
  childAgent: ModelMetadata[];
}

export interface ModelChoices {
  mainAssistant?: string;
  childAgent?: string;
}

export const EMPTY_MODEL_SLOTS: ModelSlots = { mainAssistant: [], childAgent: [] };

const generation = (id: string) => {
  const match = id.match(/^gemini-(\d+)(?:\.(\d+))?-/);
  if (!match) return 0;
  // Gemini Live has its own version numbering.
  return Number(match[1]) * 100 + Number(match[2] || 0);
};

function compareModels(a: ModelMetadata, b: ModelMetadata, role: keyof ModelSlots) {
  const stability = (id: string) => Number(!/(?:^|-)(?:preview|exp|experimental|latest)(?:-|$)/.test(id));
  const liveRank = (id: string) => id.startsWith('gemini-live-') ? 10000 + Number(id.split('-')[2]) : generation(id);
  const workerTier = (id: string) => {
    if (/^gemini-\d+(?:\.\d+)?-flash-lite(?:-|$)/.test(id)) return 3;
    if (/^gemini-\d+(?:\.\d+)?-flash(?:-|$)/.test(id)) return 2;
    return 1;
  };
  const rank = role === 'mainAssistant' ? liveRank : generation;
  return stability(b.id) - stability(a.id)
    || (role === 'childAgent' ? workerTier(b.id) - workerTier(a.id) : 0)
    || rank(b.id) - rank(a.id)
    || b.contextWindow - a.contextWindow
    || a.id.localeCompare(b.id, 'en', { numeric: true });
}

export function toModelSlots(catalog: ListedGeminiModel[]): ModelSlots {
  const mainAssistant = new Map<string, ModelMetadata>();
  const childAgent = new Map<string, ModelMetadata>();

  for (const model of catalog) {
    const id = model.name?.replace(/^models\//, '');
    if (!id?.startsWith('gemini-')) continue;
    const methods = model.supportedGenerationMethods ?? [];
    const metadata = {
      id,
      name: model.displayName || id,
      contextWindow: model.inputTokenLimit || 0,
      description: model.description || '',
    };

    if (methods.includes('bidiGenerateContent') && !/duplex|translate|transcrib|embedding|tts|robotics/.test(id)) {
      mainAssistant.set(id, metadata);
    }

    if (methods.includes('generateContent') && !/audio|live|tts|image|nano-banana|omni|transcrib|embedding|robotics|computer-use|deep-research/.test(id)) {
      childAgent.set(id, metadata);
    }
  }

  return {
    mainAssistant: [...mainAssistant.values()].sort((a, b) => compareModels(a, b, 'mainAssistant')),
    childAgent: [...childAgent.values()].sort((a, b) => compareModels(a, b, 'childAgent')),
  };
}

export function selectModel(models: ModelMetadata[], preferred?: string) {
  return models.find((model) => model.id === preferred) ?? models[0];
}
