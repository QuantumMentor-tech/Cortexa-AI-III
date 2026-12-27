import TextProvidersSection from '../modules/settings/TextProvidersSection';
import type { TextProviderState } from '../../lib/text-providers';
import React, { useEffect, useState } from 'react';
import { X, Key, BookOpen, CheckCircle2, Sparkles } from 'lucide-react';
import { useAudio } from '../../hooks/useAudio';
import { selectModel } from '../../config/models-config';
import type { ModelChoices, ModelSlots } from '../../config/models-config';
import { useGeminiDiscovery } from '../../hooks/app-logic/useModelManager';
import type { GeminiSettings } from '../../hooks/app-logic/useModelManager';

export type SettingsSection = 'api' | 'providers' | 'guide';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSection?: SettingsSection;
  textProviders?: TextProviderState;
  onTextProvidersChanged: (state: TextProviderState) => void;
  onGeminiSaved: (configuration: { choices: ModelChoices; slots: ModelSlots }, keyChanged: boolean) => void;
}

const SettingsModal: React.FC<SettingsModalProps> = ({ isOpen, onClose, initialSection = 'api', onGeminiSaved, textProviders, onTextProvidersChanged }) => {
  const [activeSection, setActiveSection] = useState<SettingsSection>(initialSection);
  const [geminiKey, setGeminiKey] = useState('');
  const [savedKey, setSavedKey] = useState('');
  const [choices, setChoices] = useState<ModelChoices>({});
  const [isLoadingSettings, setIsLoadingSettings] = useState(true);
  const { slots, loading, error: discoveryError, retry } = useGeminiDiscovery(isOpen ? geminiKey : '');
  const mainAssistantModel = selectModel(slots.mainAssistant, choices.mainAssistant)?.id ?? '';
  const childAgentModel = selectModel(slots.childAgent, choices.childAgent)?.id ?? '';
  const [geminiVoice, setGeminiVoice] = useState('Charon');
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { playClick } = useAudio();
  const electronAPI = (window as any).electronAPI;

  useEffect(() => {
    if (!isOpen) return;
    setActiveSection(initialSection);
  }, [initialSection, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    let active = true;
    setIsLoadingSettings(true);
    setMessage(null);
    electronAPI.invoke('get-gemini-settings').then(({ apiKey, choices }: GeminiSettings) => {
      if (!active) return;
      setGeminiKey(apiKey);
      setSavedKey(apiKey);
      setChoices(choices);
      setIsLoadingSettings(false);
    }).catch(() => {
      if (active) setMessage({ type: 'error', text: 'Could not load the saved Gemini settings.' });
    });
    setGeminiVoice(localStorage.getItem('GEMINI_VOICE_NAME') || 'Charon');
    return () => { active = false; };
  }, [electronAPI, isOpen]);

  const saveSettings = async () => {
    playClick();
    setIsSaving(true);
    setMessage(null);

    try {
      const key = geminiKey.trim();
      const validChoices = {
        mainAssistant: choices.mainAssistant === mainAssistantModel ? choices.mainAssistant : undefined,
        childAgent: choices.childAgent === childAgentModel ? choices.childAgent : undefined,
      };
      if (!await electronAPI.invoke('save-gemini-token', key, validChoices)) {
        throw new Error('Gemini settings could not be saved.');
      }
      localStorage.setItem('GEMINI_VOICE_NAME', geminiVoice);
      onGeminiSaved({ choices: validChoices, slots }, savedKey !== key);
      setSavedKey(key);
      setMessage({ type: 'success', text: 'Configuration saved' });
    } catch {
      setMessage({ type: 'error', text: 'Gemini settings could not be saved.' });
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="absolute inset-0" onClick={onClose}></div>

      <div className="relative w-full max-w-5xl h-[80vh] bg-[#0a0a0a] border border-white/[0.08] rounded-2xl flex overflow-hidden shadow-2xl">
        <div className="w-64 border-r border-white/5 bg-[#0a0a0a] flex flex-col">
          <div className="p-6 border-b border-white/5 space-y-4">
            <div>
              <p className="text-[10px] font-semibold uppercase tracking-wider text-white/40 mb-1">Developer Mode</p>
              <h2 className="text-base font-medium text-white tracking-tight flex items-center gap-2">
                <Sparkles size={14} className="text-white/60" /> Settings
              </h2>
            </div>
            <p className="text-[11px] text-white/40 leading-relaxed font-light">
              Connect Gemini Live and other text model providers.
            </p>
          </div>

          <div className="flex-1 p-4 space-y-2">
            {([
              { id: 'api', label: 'Gemini API Key', icon: <Key size={14} /> },
              { id: 'providers', label: 'Other Providers', icon: <Key size={14} /> },
              { id: 'guide', label: 'Developer Guide', icon: <BookOpen size={14} /> },
            ] as const).map((section) => (
              <button
                key={section.id}
                onClick={() => { playClick(); setActiveSection(section.id); }}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                  activeSection === section.id
                    ? 'bg-white/10 text-white shadow-sm'
                    : 'text-white/50 hover:bg-white/[0.04] hover:text-white'
                }`}
              >
                {section.icon}
                <span>{section.label}</span>
              </button>
            ))}
          </div>

          <div className="p-4 mt-auto">
            <button
              onClick={onClose}
              className="w-full flex items-center justify-center gap-2 py-2 rounded-lg border border-transparent hover:border-white/10 text-white/40 hover:text-white hover:bg-white/5 transition-all text-xs font-medium"
            >
              <X size={14} />
              Close
            </button>
          </div>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden bg-[#0a0a0a]">
          <div className="flex-1 overflow-y-auto custom-scrollbar px-10 py-10">
            {activeSection === 'api' && (
              <div className="max-w-4xl mx-auto space-y-10">
                <header className="space-y-2 border-b border-white/10 pb-6">
                  <h1 className="text-xl font-medium text-white tracking-tight">Unified Assistant Configuration</h1>
                  <p className="text-xs text-white/50 leading-relaxed font-light">
                    Cortexa AI detects Gemini Live models for the main assistant and Gemini text models for background tasks.
                  </p>
                </header>

                <section className="space-y-4">
                  <h3 className="text-sm font-medium text-white">Provider Keys</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ProviderKeyCard
                      label="Gemini API Key"
                      helper="Main + child agents"
                      value={geminiKey}
                      disabled={isSaving || isLoadingSettings}
                      onChange={(value) => {
                        if (value.trim() !== geminiKey.trim()) setChoices({});
                        setGeminiKey(value);
                        setMessage(null);
                      }}
                    />
                  </div>
                </section>

                <section className="space-y-4 pt-4 border-t border-white/5">
                  <h3 className="text-sm font-medium text-white">Model Slots</h3>
                  <div className="text-xs text-white/60" role="status">
                    {loading && 'Detecting Gemini models…'}
                    {discoveryError && (
                      <>
                        {discoveryError}{' '}
                        <button type="button" className="underline" onClick={retry}>Retry</button>
                      </>
                    )}
                    {!geminiKey.trim() && 'Enter a Gemini API key to detect models.'}
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModelSlotCard
                      title="Main Assistant"
                      description="All voice AI and right-side typed chat use this same live model."
                      value={mainAssistantModel}
                      onChange={(id) => setChoices((current) => ({ ...current, mainAssistant: id }))}
                      options={slots.mainAssistant}
                      disabled={isSaving}
                      emptyLabel={!geminiKey.trim() || loading || discoveryError ? 'No model selected' : 'No compatible models found'}
                    />
                    <ModelSlotCard
                      title="Child Agent"
                      description="Background delegated tasks use this dedicated worker model only."
                      value={childAgentModel}
                      onChange={(id) => setChoices((current) => ({ ...current, childAgent: id }))}
                      options={slots.childAgent}
                      disabled={isSaving}
                      emptyLabel={!geminiKey.trim() || loading || discoveryError ? 'No model selected' : 'No compatible models found'}
                    />
                  </div>
                </section>

                <section className="space-y-4 pt-4 border-t border-white/5">
                  <h3 className="text-sm font-medium text-white">Voice Selection</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <ModelSlotCard
                      title="AI Persona Voice"
                      description="Select the voice persona for the live Gemini assistant."
                      value={geminiVoice}
                      onChange={setGeminiVoice}
                      options={[
                        { id: 'Charon', name: 'Male', description: '' },
                        { id: 'Aoede', name: 'Female', description: '' },
                      ]}
                    />
                  </div>
                </section>

                <div className="pt-6">
                  <button
                    onClick={saveSettings}
                    disabled={isSaving || isLoadingSettings || loading || Boolean(discoveryError)}
                    className="px-6 py-2 rounded-lg bg-white text-black font-semibold text-xs hover:bg-white/90 focus:ring-2 focus:ring-white/20 transition-all disabled:opacity-50"
                  >
                    {isSaving ? 'Saving...' : 'Save Configuration'}
                  </button>
                </div>
              </div>
            )}

            {activeSection === 'providers' && (
              <TextProvidersSection state={textProviders} onChange={onTextProvidersChanged}
                hasGeminiChat={Boolean(mainAssistantModel)} hasGeminiChild={Boolean(childAgentModel)} />
            )}

            {activeSection === 'guide' && (
              <div className="max-w-3xl mx-auto space-y-6">
                <header className="space-y-2 border-b border-white/10 pb-6">
                  <h1 className="text-xl font-medium text-white tracking-tight">Setup Guide</h1>
                  <p className="text-xs text-white/50 leading-relaxed font-light">
                    Focused setup for the unified Gemini Live assistant stack.
                  </p>
                </header>

                <GuideStep
                  title="1. Add Gemini key"
                  content="Gemini powers Live Voice. Use Other Providers to connect a model for typed chat or delegated text tasks."
                />
                <GuideStep
                  title="2. Check the detected models"
                  content="Cortexa AI selects a recommended model for each role. You can choose a different compatible model in either slot."
                />
                <GuideStep
                  title="3. Save your configuration"
                  content="Save to apply the key and selected models. Clear the API key and save to remove both selections."
                />
                <GuideStep
                  title="4. Start a live session"
                  content="Voice start and right-side manual chat now share the same Gemini Live session. If the session is off, manual chat will auto-connect it."
                />
              </div>
            )}
          </div>
        </div>

        {message && (
          <div className={`absolute bottom-6 right-6 flex items-center gap-2 px-4 py-2 rounded-md shadow-lg border animate-in fade-in slide-in-from-bottom-2 duration-300 ${
            message.type === 'success' ? 'bg-[#0a0a0a] border-emerald-500/30 text-emerald-400' : 'bg-[#0a0a0a] border-red-500/30 text-red-500'
          }`}>
            <CheckCircle2 size={14} />
            <span className="text-[11px] font-medium">{message.text}</span>
          </div>
        )}
      </div>
    </div>
  );
};

const ProviderKeyCard: React.FC<{
  label: string;
  helper: string;
  disabled?: boolean;
  value: string;
  onChange: (value: string) => void;
}> = ({ label, helper, value, onChange, disabled }) => (
  <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01] hover:border-white/10 transition-colors space-y-3">
    <div className="flex justify-between items-center">
      <h4 className="text-xs font-medium text-white/90">{label}</h4>
      <span className="text-[10px] text-white/30 font-mono hidden sm:block">{helper}</span>
    </div>
    <input
      type="password"
      aria-label={label}
      disabled={disabled}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Paste your key here..."
      className="w-full bg-transparent border border-white/10 rounded-lg px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-white/30 focus:bg-white/[0.03] transition-all"
    />
  </div>
);

const ModelSlotCard: React.FC<{
  title: string;
  description: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  emptyLabel?: string;
  options: ReadonlyArray<{ id: string; name: string; description: string }>;
}> = ({ title, description, value, onChange, options, disabled, emptyLabel }) => (
  <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01] space-y-4">
    <div>
      <h4 className="text-xs font-medium text-white/90">{title}</h4>
      <p className="text-[10px] text-white/40 mt-1">{description}</p>
    </div>
    <select
      aria-label={title}
      disabled={disabled || options.length === 0}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="w-full bg-transparent border border-white/10 rounded-lg px-3 py-2 text-white text-xs font-mono focus:outline-none focus:border-white/30 focus:bg-white/[0.03] transition-all"
    >
      {options.length === 0 && <option value="">{emptyLabel}</option>}
      {options.map((option) => (
        <option key={option.id} value={option.id} className="bg-[#0a0a0a]">
          {option.name}
        </option>
      ))}
    </select>
    <p className="text-[10px] text-white/30 leading-relaxed">
      {options.find((option) => option.id === value)?.description}
    </p>
  </div>
);

const GuideStep: React.FC<{ title: string; content: string }> = ({ title, content }) => (
  <div className="p-4 rounded-xl border border-white/5 bg-white/[0.01] hover:border-white/10 transition-colors space-y-1.5">
    <h4 className="text-[13px] font-medium text-white/90">{title}</h4>
    <p className="text-[11px] text-white/50 leading-relaxed font-light">{content}</p>
  </div>
);

export default SettingsModal;
