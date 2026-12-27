import ContactsModal from './components/modals/ContactsModal';
import React, { useEffect, useRef, useState } from 'react';

import { useAppLogic } from './hooks/useAppLogic';

import MemoryModal from './components/modals/MemoryModal';
import HistoryModal from './components/modals/HistoryModal';
import UserProfileModal from './components/modals/UserProfileModal';
import DashboardSettingsModal from './components/modals/DashboardSettingsModal';
import SettingsModal from './components/modals/SettingsModal';
import SkillsManager from './components/SkillsManager';
import LoadingScreen from './components/modules/LoadingScreen';
import YouTubePlayer from './components/modules/YouTubePlayer';
import EmbeddedBrowser from './components/modules/EmbeddedBrowser';
import LeftSidebar from './components/layout/LeftSidebar';
import CenterPanel from './components/layout/CenterPanel';
import RightPanel from './components/layout/RightPanel';
import Navbar from './components/layout/Navbar';

function App() {
    const {
        isAISpeaking,
        isMemoryModalOpen, setIsMemoryModalOpen,
        isUserModalOpen, setIsUserModalOpen,
        isHistoryModalOpen, setIsHistoryModalOpen,
        voiceHistory, handleDeleteHistoryItem, handleClearHistory,
        isDashboardModalOpen, setIsDashboardModalOpen,
        isSettingsModalOpen, setIsSettingsModalOpen,
        settingsSection,
        hasCheckedKey,
        isLoading,
        isInitialLoading, setIsInitialLoading,
        rightPanelMode, setRightPanelMode,
        centerView, setCenterView,
        onGeminiSaved, textProviders, setTextProviders, textChatLabel, textChildLabel,
        mainAssistantModelMeta,
        childAgentModelMeta,
        memories,
        userProfile,
        newMemoryInput, setNewMemoryInput,
        dashboardSettings,
        notes, handleSaveNote, handleDeleteNote,
        tasks, handleSaveTasks,
        chatInput, setChatInput,
        activeBackgroundRuns,
        handleManualChatSend, isTextAgentProcessing, chatRecipient, setChatRecipient, canChatWithChild,
        chats, activeChatId, handleNewChat, handleSwitchChat, handleDeleteChat,
        attachedFiles, setAttachedFiles,
        activeVideoId, setActiveVideoId,
        messagesEndRef,
        memoryInputRef,
        isCameraOn,
        isCameraLoading,
        isScreenSharing,
        isScreenLoading,
        videoRef, previewVideoRef, canvasRef,
        currentRightWidth,
        windowWidth,
        isResizingRight,
        playClick, handleUpdateDashboardSettings, handleUpdateProfile, handleAddMemory,
        handleDeleteMemory, handleNativeFileSelect, removeFile, toggleCamera, toggleScreenShare,
        startResizingRight, handleStartStop,
        connect, disconnect, status, error, messages, analyser, micAnalyser, currentOutput, isThinking,
        currentThought, thinkingEnabled, setThinkingEnabled, logs,
        isStreamingOpenRouter, stopOpenRouterChat,
        currentTokenUsage, maxTokenWindow,
        chatContextUsage, chatContextLimit,
        bootstrapContextUsage, bootstrapContextLimit,
        voiceContextUsage, voiceContextLimit,
        voiceBootstrapMetrics, voiceSessionBootstrapState,
        liveCompressionTriggerTokens, liveCompressionTargetTokens,
        isMicMuted, toggleMic,
        voiceAssistantMode,
        generatedImage, setGeneratedImage,
        generatedDiagram, setGeneratedDiagram,
        isVisualizing,
        isVisualHubExpanded, setIsVisualHubExpanded,
        dashboardData,
    } = useAppLogic();

    const [isSkillsModalOpen, setIsSkillsModalOpen] = useState(false);
    const [showContacts, setShowContacts] = useState(false);
    const [contacts, setContacts] = useState<{ id: string; name: string; phone: string; timestamp: number }[]>([]);
    const contactsApi = (window as any).electronAPI;
    const openContacts = async () => {
        const saved = await contactsApi.invoke('load-contacts');
        setContacts(Array.isArray(saved) ? saved : []);
        setShowContacts(true);
    };
    const updateContacts = async (next: typeof contacts) => {
        if (await contactsApi.invoke('save-contacts', next)) setContacts(next);
    };

    const svgContainerRef = useRef<HTMLDivElement>(null);
    const circleRef = useRef<HTMLDivElement>(null);

    // Native Window Routing: Check if this is a standalone player window
    const getParam = (name: string) => {
        const searchParams = new URLSearchParams(window.location.search);
        if (searchParams.has(name)) return searchParams.get(name);
        
        const hash = window.location.hash.substring(1);
        const hashParams = new URLSearchParams(hash);
        return hashParams.get(name);
    };

    const urlVideoId = getParam('videoId');
    const isPlayerMode = getParam('mode') === 'player';
    const isBrowserMode = getParam('mode') === 'browser';
    const urlInitialUrl = getParam('url');

    useEffect(() => {
        if (isPlayerMode || isBrowserMode) return;
        (window as any).electronAPI.send('compact-voice:update', {
            status, muted: isMicMuted, speaking: isAISpeaking, error: Boolean(error),
        });
    }, [status, isMicMuted, isAISpeaking, error, isPlayerMode, isBrowserMode]);

    useEffect(() => {
        if (isPlayerMode || isBrowserMode) return;
        return (window as any).electronAPI.on('compact-voice:command', (action: string) => {
            if (action === 'voice' && status !== 'CONNECTING') handleStartStop();
            if (action === 'mic' && status === 'CONNECTED') toggleMic();
        });
    }, [handleStartStop, toggleMic, status, isPlayerMode, isBrowserMode]);

    const openCompactVoice = () => {
        if (mainAssistantModelMeta && status !== 'CONNECTED' && status !== 'CONNECTING') void connect();
        void (window as any).electronAPI.invoke('compact-voice:open');
    };

    if (isPlayerMode && urlVideoId) {
        return (
            <div className="h-screen w-screen bg-transparent overflow-hidden">
                <YouTubePlayer 
                    videoId={urlVideoId} 
                    onClose={() => (window as any).electronAPI.invoke('close-window')}
                />
            </div>
        );
    }

    if (isBrowserMode) {
        return (
            <div className="h-screen w-screen bg-transparent overflow-hidden">
                <EmbeddedBrowser 
                    initialUrl={urlInitialUrl || undefined}
                    onClose={() => (window as any).electronAPI.invoke('close-window')}
                />
            </div>
        );
    }

    if (!hasCheckedKey) return <div className="h-screen w-screen bg-j-void" />;
    if (isInitialLoading) return <LoadingScreen onFinished={() => setIsInitialLoading(false)} />;
    if (isLoading) return <LoadingScreen />;

    return (
        <div className="h-screen w-screen bg-transparent text-j-text-primary font-sans overflow-hidden selection:bg-j-cyan/20 flex flex-col">
            <div className="absolute inset-0 bg-hex-grid opacity-[0.05] pointer-events-none z-0"></div>

            {/* Title Bar */}
            <Navbar onCompactVoice={openCompactVoice} onContacts={() => void openContacts()} />

            <div className="flex-1 flex flex-col relative z-10 bg-transparent p-4 min-h-0">

                <ContactsModal isOpen={showContacts} onClose={() => setShowContacts(false)} contacts={contacts}
                    handleAddContact={(name, phone) => void updateContacts([
                        ...contacts, { id: crypto.randomUUID(), name: name.trim(), phone: phone.trim(), timestamp: Date.now() },
                    ])}
                    handleDeleteContact={(id) => void updateContacts(contacts.filter((contact) => contact.id !== id))} />
                <MemoryModal
                    isOpen={isMemoryModalOpen}
                    onClose={() => setIsMemoryModalOpen(false)}
                    memories={memories}
                    newMemoryInput={newMemoryInput}
                    setNewMemoryInput={setNewMemoryInput}
                    handleAddMemory={handleAddMemory}
                    handleDeleteMemory={handleDeleteMemory}
                    memoryInputRef={memoryInputRef}
                />
                <UserProfileModal
                    isOpen={isUserModalOpen}
                    onClose={() => setIsUserModalOpen(false)}
                    userProfile={userProfile}
                    handleUpdateProfile={handleUpdateProfile}
                />
                <HistoryModal
                    isOpen={isHistoryModalOpen}
                    onClose={() => setIsHistoryModalOpen(false)}
                    voiceHistory={voiceHistory}
                    handleDeleteHistoryItem={handleDeleteHistoryItem}
                    handleClearHistory={handleClearHistory}
                />
                <DashboardSettingsModal
                    isOpen={isDashboardModalOpen}
                    onClose={() => setIsDashboardModalOpen(false)}
                    dashboardSettings={dashboardSettings}
                    handleUpdateDashboardSettings={handleUpdateDashboardSettings}
                />
                <SettingsModal
                    isOpen={isSettingsModalOpen}
                    onClose={() => setIsSettingsModalOpen(false)}
                    initialSection={settingsSection}
                    onGeminiSaved={onGeminiSaved}
                    textProviders={textProviders}
                    onTextProvidersChanged={setTextProviders}
                />
                <SkillsManager
                    isOpen={isSkillsModalOpen}
                    onClose={() => setIsSkillsModalOpen(false)}
                />

                <main className="flex-1 flex overflow-hidden z-10 relative bg-transparent gap-2 md:gap-4 h-full w-full">
                    {/* 1. Left Sidebar */}
                    <LeftSidebar 
                        isCameraOn={isCameraOn}
                        isScreenSharing={isScreenSharing}
                        previewVideoRef={previewVideoRef}
                        toggleCamera={toggleCamera}
                        toggleScreenShare={toggleScreenShare}
                        isCameraLoading={isCameraLoading}
                        isScreenLoading={isScreenLoading}
                        playClick={playClick}
                        newsData={dashboardData?.news}
                    />

                    {/* 2. Center Panel (Contains TopControls, MainAICircle, SubAgents, VisualHub) */}
                    <div className="flex-1 min-w-0 relative h-full flex flex-col">
                        <CenterPanel
                            isCameraOn={isCameraOn}
                            isScreenSharing={isScreenSharing}
                            videoRef={videoRef}
                            previewVideoRef={previewVideoRef}
                            canvasRef={canvasRef}
                            toggleCamera={toggleCamera}
                            toggleScreenShare={toggleScreenShare}
                            isCameraLoading={isCameraLoading}
                            isScreenLoading={isScreenLoading}
                            voiceAssistantMode={voiceAssistantMode}
                            status={status}
                            isAISpeaking={isAISpeaking}
                            analyser={analyser}
                            micAnalyser={micAnalyser}
                            handleStartStop={handleStartStop}
                            circleRef={circleRef}
                            windowWidth={windowWidth}
                            isMicMuted={isMicMuted}
                            activeBackgroundRuns={activeBackgroundRuns}
                            stopOpenRouterChat={stopOpenRouterChat}
                            toggleMic={toggleMic}
                            setIsMemoryModalOpen={setIsMemoryModalOpen}
                            setIsHistoryModalOpen={setIsHistoryModalOpen}
                            setIsSettingsModalOpen={setIsSettingsModalOpen}
                            playClick={playClick}
                            setIsSkillsModalOpen={setIsSkillsModalOpen}
                            generatedImage={generatedImage}
                            generatedDiagram={generatedDiagram}
                            isVisualizing={isVisualizing}
                            isVisualHubExpanded={isVisualHubExpanded}
                            onToggleVisualHubExpand={() => setIsVisualHubExpanded(v => !v)}
                            onResetVisualHub={() => { setGeneratedImage(null); setGeneratedDiagram(null); }}
                        />
                    </div>

                    {/* 3. Right Panel (Chat, Notes, Logs) */}
                    <RightPanel
                        currentRightWidth={currentRightWidth}
                        isResizingRight={isResizingRight}
                        rightPanelMode={rightPanelMode}
                        setRightPanelMode={setRightPanelMode}
                        notes={notes}
                        handleSaveNote={handleSaveNote}
                        handleDeleteNote={handleDeleteNote}
                        tasks={tasks}
                        handleSaveTasks={handleSaveTasks}
                        messages={messages}
                        logs={logs}
                        status={status}
                        attachedFiles={attachedFiles}
                        chatInput={chatInput}
                        setChatInput={setChatInput}
                        handleManualChatSend={handleManualChatSend}
                        chatRecipient={chatRecipient}
                        setChatRecipient={setChatRecipient}
                        canChatWithChild={canChatWithChild}
                        isTextAgentProcessing={isTextAgentProcessing}
                        chats={chats}
                        activeChatId={activeChatId}
                        handleNewChat={handleNewChat}
                        handleSwitchChat={handleSwitchChat}
                        handleDeleteChat={handleDeleteChat}
                        handleNativeFileSelect={handleNativeFileSelect}
                        setAttachedFiles={setAttachedFiles}
                        removeFile={removeFile}
                        messagesEndRef={messagesEndRef}
                        startResizingRight={startResizingRight}
                        isThinking={isThinking}
                        currentThought={currentThought}
                        thinkingEnabled={thinkingEnabled}
                        setThinkingEnabled={setThinkingEnabled}
                        usesTextProvider={Boolean(textChatLabel)}
                        mainAssistantModelLabel={textChatLabel || mainAssistantModelMeta?.name || 'No model selected'}
                        childAgentModelLabel={textChildLabel || childAgentModelMeta?.name || 'No model selected'}
                        currentOutput={currentOutput}
                        isStreamingOpenRouter={isStreamingOpenRouter}
                        stopOpenRouterChat={stopOpenRouterChat}
                        currentTokenUsage={currentTokenUsage}
                        maxTokenWindow={maxTokenWindow}
                        chatContextUsage={chatContextUsage}
                        chatContextLimit={chatContextLimit}
                        bootstrapContextUsage={bootstrapContextUsage}
                        bootstrapContextLimit={bootstrapContextLimit}
                        voiceContextUsage={voiceContextUsage}
                        voiceContextLimit={voiceContextLimit}
                        voiceBootstrapMetrics={voiceBootstrapMetrics}
                        voiceSessionBootstrapState={voiceSessionBootstrapState}
                        liveCompressionTriggerTokens={liveCompressionTriggerTokens}
                        liveCompressionTargetTokens={liveCompressionTargetTokens}
                        currentUser={null}
                        onManageSubscription={() => {}}
                        onLogout={() => {}}
                    />
                </main>


                {activeVideoId && (
                    <YouTubePlayer
                        videoId={activeVideoId}
                        onClose={() => setActiveVideoId(null)}
                    />
                )}
            </div>
        </div>
    );
}

export default App;
