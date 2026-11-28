"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { HowItWorksCard } from "@/components/dashboard/HowItWorksCard";
import { RecentSessions } from "@/components/dashboard/RecentSessions";
import { VoiceInputCard } from "@/components/dashboard/VoiceInputCard";
import { WelcomePanel } from "@/components/dashboard/WelcomePanel";
import { AppHeader } from "@/components/layout/AppHeader";
import { SettingsDialog } from "@/components/layout/SettingsDialog";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { WorkflowSection } from "@/components/workflow/WorkflowSection";
import { ApiClientError, postAudioFile, postJson } from "@/lib/api/client";
import { MAX_AUDIO_BYTES } from "@/lib/constants";
import { generationFromResponse } from "@/lib/generation";
import { meaningCheckFromResponse } from "@/lib/meaning";
import { useIdeaSessions } from "@/lib/session/useIdeaSessions";
import { understandingFromResponse } from "@/lib/understanding";
import { getWorkflowSteps } from "@/lib/workflow";
import type {
  AudioClip,
  CommunicationRequirements,
  GeneratedCommunication,
  GenerationResponse,
  IdeaUnderstanding,
  MeaningValidationResponse,
  Transcript,
  UnderstandingResponse,
  WorkflowStep,
} from "@/types";

export function Dashboard() {
  const store = useIdeaSessions();
  const [clips, setClips] = useState<Record<string, AudioClip>>({});
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [focusSignal, setFocusSignal] = useState(0);

  // Transcription lives with the session it belongs to, so switching ideas
  // never shows another idea's progress or error.
  type TranscriptionState = {
    sessionId: string;
    status: "loading" | "error";
    message?: string;
  };
  const [transcription, setTranscription] = useState<TranscriptionState | null>(null);

  // Understanding is scoped to its session for the same reason.
  type UnderstandingState = {
    sessionId: string;
    status: "loading" | "error";
    message?: string;
  };
  const [understanding, setUnderstanding] = useState<UnderstandingState | null>(null);

  // Generation is scoped to its session, like the other AI steps.
  type GenerationState = {
    sessionId: string;
    status: "loading" | "error";
    message?: string;
  };
  const [generation, setGeneration] = useState<GenerationState | null>(null);

  // AI meaning checks are scoped to their session and superseded per session.
  type MeaningState = {
    sessionId: string;
    status: "loading" | "error";
    message?: string;
  };
  const [meaning, setMeaning] = useState<MeaningState | null>(null);
  const meaningRequests = useRef<Record<string, number>>({});

  // In-flight guards: state updates are asynchronous, so a fast double click
  // could otherwise start the same AI request twice.
  const transcriptionInFlight = useRef<Set<string>>(new Set());
  const understandingInFlight = useRef<Set<string>>(new Set());
  const generationInFlight = useRef(false);
  const meaningInFlight = useRef<Set<string>>(new Set());

  // Revoke any remaining audio object URLs when the dashboard unmounts.
  const clipsRef = useRef(clips);
  useEffect(() => {
    clipsRef.current = clips;
  }, [clips]);
  useEffect(() => {
    return () => {
      Object.values(clipsRef.current).forEach((clip) => URL.revokeObjectURL(clip.url));
    };
  }, []);

  const active = store.activeSession;
  const activeClip = active ? clips[active.id] ?? null : null;
  const steps = getWorkflowSteps(active);
  const activeTranscription =
    active && transcription?.sessionId === active.id ? transcription : null;
  const isTranscribing = activeTranscription?.status === "loading";
  const activeUnderstanding =
    active && understanding?.sessionId === active.id ? understanding : null;
  const isUnderstanding = activeUnderstanding?.status === "loading";
  const activeGeneration = active && generation?.sessionId === active.id ? generation : null;
  const isGenerating = activeGeneration?.status === "loading";
  const activeMeaning = active && meaning?.sessionId === active.id ? meaning : null;
  const isMeaningChecking = activeMeaning?.status === "loading";

  const scrollToStep = useCallback((id: WorkflowStep) => {
    const prefersReducedMotion =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const target = document.getElementById(`step-${id}`);
    if (!target) return;

    // Offset for the sticky header.
    const top = target.getBoundingClientRect().top + window.scrollY - 88;
    window.scrollTo({
      top: Math.max(0, top),
      behavior: prefersReducedMotion || document.visibilityState === "hidden" ? "auto" : "smooth",
    });
  }, []);

  const handleNewIdea = useCallback(() => {
    store.createIdea({ source: "typed" });
    setFocusSignal((previous) => previous + 1);
  }, [store]);

  const handleTypeIdea = useCallback(() => {
    if (!store.activeId) {
      store.createIdea({ source: "typed" });
    }
    setFocusSignal((previous) => previous + 1);
  }, [store]);

  const handleRecorded = useCallback(
    (clip: AudioClip) => {
      const id = store.activeId ?? store.createIdea({ source: "recording" });
      const existing = clips[id];
      if (existing) URL.revokeObjectURL(existing.url);
      setClips((previous) => ({ ...previous, [id]: clip }));
      store.updateIdea(id, { hasRecording: true, source: "recording" });
      setTranscription((current) => (current?.sessionId === id ? null : current));
      setUnderstanding((current) => (current?.sessionId === id ? null : current));
      setGeneration((current) => (current?.sessionId === id ? null : current));
    },
    [clips, store],
  );

  const handleDiscardClip = useCallback(() => {
    if (!active) return;
    const existing = clips[active.id];
    if (existing) URL.revokeObjectURL(existing.url);
    setClips((previous) => {
      const next = { ...previous };
      delete next[active.id];
      return next;
    });
    store.updateIdea(active.id, { hasRecording: false });
  }, [active, clips, store]);

  const handleDelete = useCallback(
    (id: string) => {
      const existing = clips[id];
      if (existing) URL.revokeObjectURL(existing.url);
      setClips((previous) => {
        const next = { ...previous };
        delete next[id];
        return next;
      });
      setTranscription((current) => (current?.sessionId === id ? null : current));
      setUnderstanding((current) => (current?.sessionId === id ? null : current));
      setGeneration((current) => (current?.sessionId === id ? null : current));
      setMeaning((current) => (current?.sessionId === id ? null : current));
      store.deleteIdea(id);
    },
    [clips, store],
  );

  const handleClearSession = useCallback(() => {
    Object.values(clips).forEach((clip) => URL.revokeObjectURL(clip.url));
    setClips({});
    setTranscription(null);
    setUnderstanding(null);
    setGeneration(null);
    setMeaning(null);
    store.clearAll();
    setSettingsOpen(false);
  }, [clips, store]);

  const handleTranscriptChange = useCallback(
    (value: string) => {
      if (!active) return;
      store.updateIdea(active.id, { transcript: value });
    },
    [active, store],
  );

  /** Spoken-language hint for transcription; "auto" lets the provider detect it. */
  const [speechLanguage, setSpeechLanguage] = useState("auto");

  /** Uploads the in-memory clip to our server route and stores the result. */
  const transcribeClip = useCallback(
    async (sessionId: string, clip: AudioClip) => {
      if (transcriptionInFlight.current.has(sessionId)) return;

      if (clip.sizeBytes > MAX_AUDIO_BYTES) {
        setTranscription({
          sessionId,
          status: "error",
          message:
            "That recording is too large to transcribe. Keep recordings under 25 MB (roughly 10 minutes).",
        });
        return;
      }

      transcriptionInFlight.current.add(sessionId);
      setTranscription({ sessionId, status: "loading" });

      try {
        const result = await postAudioFile<Transcript>(
          "/api/transcribe",
          clip.blob,
          clip.fileName,
          { language: speechLanguage },
        );
        store.updateIdea(sessionId, {
          transcript: result.text,
          transcriptModel: result.model,
          transcriptLanguage: result.language ?? null,
          hasRecording: true,
          source: "recording",
        });
        setTranscription((current) => (current?.sessionId === sessionId ? null : current));
      } catch (error) {
        setTranscription({
          sessionId,
          status: "error",
          message:
            error instanceof ApiClientError
              ? error.message
              : "Transcription failed. Please try again.",
        });
      } finally {
        transcriptionInFlight.current.delete(sessionId);
      }
    },
    [store, speechLanguage],
  );

  const handleContinueFromRecording = useCallback(() => {
    scrollToStep("transcript");
    if (!active || !activeClip || isTranscribing) return;
    void transcribeClip(active.id, activeClip);
  }, [active, activeClip, isTranscribing, scrollToStep, transcribeClip]);

  const handleTranscribe = useCallback(() => {
    if (!active || !activeClip || isTranscribing) return;
    void transcribeClip(active.id, activeClip);
  }, [active, activeClip, isTranscribing, transcribeClip]);

  /** Runs the understanding engine only for the edited, current transcript. */
  const understandIdea = useCallback(
    async (sessionId: string, transcript: string) => {
      const text = transcript.trim();
      if (text.length < 3) {
        setUnderstanding({
          sessionId,
          status: "error",
          message: "Add a few words to the transcript first.",
        });
        return;
      }

      if (understandingInFlight.current.has(sessionId)) return;
      understandingInFlight.current.add(sessionId);
      setUnderstanding({ sessionId, status: "loading" });

      try {
        const result = await postJson<UnderstandingResponse>("/api/understand", {
          transcript: text,
        });
        store.updateIdea(sessionId, {
          understanding: understandingFromResponse(result),
          understandingSource: text,
        });
        setUnderstanding((current) => (current?.sessionId === sessionId ? null : current));
      } catch (error) {
        setUnderstanding({
          sessionId,
          status: "error",
          message:
            error instanceof ApiClientError
              ? error.message
              : "Understanding failed. Please try again.",
        });
      } finally {
        understandingInFlight.current.delete(sessionId);
      }
    },
    [store],
  );

  const handleContinueToUnderstand = useCallback(() => {
    scrollToStep("understand");
    if (!active || isTranscribing || isUnderstanding) return;

    const current = active.transcript.trim();
    const source = active.understandingSource?.trim() ?? null;
    const needsRun = !active.understanding || source === null || source !== current;
    if (needsRun) void understandIdea(active.id, current);
  }, [active, isTranscribing, isUnderstanding, scrollToStep, understandIdea]);

  const handleUnderstand = useCallback(() => {
    if (!active || isUnderstanding) return;
    void understandIdea(active.id, active.transcript);
  }, [active, isUnderstanding, understandIdea]);

  const handleUnderstandingChange = useCallback(
    (next: IdeaUnderstanding) => {
      if (!active) return;
      store.updateIdea(active.id, { understanding: next });
    },
    [active, store],
  );

  const handleRequirementsChange = useCallback(
    (patch: Partial<CommunicationRequirements>) => {
      if (!active) return;
      store.updateIdea(active.id, {
        requirements: { ...active.requirements, ...patch },
      });
    },
    [active, store],
  );

  /** Runs the AI Meaning Protection audit for one exact result. */
  const checkMeaning = useCallback(
    async (
      sessionId: string,
      result: GeneratedCommunication,
      transcript: string,
      mainIdea: string,
      keyPoints: string[],
    ) => {
      if (meaningInFlight.current.has(sessionId)) return;
      meaningInFlight.current.add(sessionId);

      const token = (meaningRequests.current[sessionId] ?? 0) + 1;
      meaningRequests.current[sessionId] = token;
      setMeaning({ sessionId, status: "loading" });

      try {
        const response = await postJson<MeaningValidationResponse>("/api/validate", {
          transcript: transcript.trim(),
          main_idea: mainIdea,
          key_points: keyPoints,
          generated_message: result.message.trim(),
        });

        if (meaningRequests.current[sessionId] !== token) return;

        store.updateIdea(sessionId, {
          meaningCheck: meaningCheckFromResponse(response, {
            result,
            transcript,
            keyPoints,
          }),
        });
        setMeaning((current) => (current?.sessionId === sessionId ? null : current));
      } catch (error) {
        if (meaningRequests.current[sessionId] !== token) return;
        setMeaning({
          sessionId,
          status: "error",
          message:
            error instanceof ApiClientError
              ? error.message
              : "The meaning check could not be completed. Please try again.",
        });
      } finally {
        meaningInFlight.current.delete(sessionId);
      }
    },
    [store],
  );

  /** Sends the original transcript, the understanding and every choice to /api/generate. */
  const handleGenerate = useCallback(async () => {
    if (!active || isGenerating || generationInFlight.current) return;

    const requirements = active.requirements;
    const sessionId = active.id;

    if (!active.understanding) {
      setGeneration({
        sessionId,
        status: "error",
        message: "Run understanding on your transcript first.",
      });
      return;
    }

    if (!requirements.purpose || !requirements.audience || !requirements.tone || !requirements.format) {
      setGeneration({
        sessionId,
        status: "error",
        message: "Choose a purpose, audience, tone and format before generating.",
      });
      return;
    }

    const source = active.understandingSource?.trim() ?? null;
    if (source !== null && source !== active.transcript.trim()) {
      setGeneration({
        sessionId,
        status: "error",
        message: "Your transcript changed. Re-run understanding, then generate again.",
      });
      return;
    }

    const understanding = active.understanding;
    generationInFlight.current = true;
    setGeneration({ sessionId, status: "loading" });

    try {
      const response = await postJson<GenerationResponse>("/api/generate", {
        transcript: active.transcript.trim(),
        main_idea: understanding.mainIdea,
        highlighted_keywords: understanding.highlightedKeywords,
        key_points: understanding.keyPoints,
        supporting_details: understanding.supportingDetails,
        purpose: requirements.purpose,
        audience: requirements.audience,
        tone: requirements.tone,
        format: requirements.format,
        custom_instructions: requirements.customInstructions.trim() || undefined,
      });
      const result = generationFromResponse(response, {
        purpose: requirements.purpose,
        audience: requirements.audience,
        tone: requirements.tone,
        format: requirements.format,
      });

      store.updateIdea(sessionId, { result, meaningCheck: null });
      setGeneration((current) => (current?.sessionId === sessionId ? null : current));
      setMeaning((current) => (current?.sessionId === sessionId ? null : current));
      scrollToStep("message");

      void checkMeaning(
        sessionId,
        result,
        active.transcript.trim(),
        understanding.mainIdea,
        understanding.keyPoints,
      );
    } catch (error) {
      setGeneration({
        sessionId,
        status: "error",
        message:
                      error instanceof ApiClientError
              ? error.message
              : "The communication could not be generated. Please try again.",
      });
    } finally {
      generationInFlight.current = false;
    }
  }, [active, checkMeaning, isGenerating, store, scrollToStep]);

  const handleGenerateClick = useCallback(() => {
    void handleGenerate();
  }, [handleGenerate]);

  const handleResultChange = useCallback(
    (next: GeneratedCommunication) => {
      if (!active) return;
      // The stored check stays, but the UI marks it stale after an edit.
      store.updateIdea(active.id, { result: next });
    },
    [active, store],
  );

  const handleCheckMeaning = useCallback(() => {
    if (!active || isMeaningChecking) return;

    const result = active.result;
    const understanding = active.understanding;

    if (!result) return;
    if (!understanding) {
      setMeaning({
        sessionId: active.id,
        status: "error",
        message: "Run understanding on your transcript first.",
      });
      return;
    }

    const source = active.understandingSource?.trim() ?? null;
    if (source !== null && source !== active.transcript.trim()) {
      setMeaning({
        sessionId: active.id,
        status: "error",
        message: "Your transcript changed. Re-run understanding, then check the message again.",
      });
      return;
    }

    void checkMeaning(
      active.id,
      result,
      active.transcript.trim(),
      understanding.mainIdea,
      understanding.keyPoints,
    );
  }, [active, checkMeaning, isMeaningChecking]);

  const handleStartNewIdea = useCallback(() => {
    // Start at the recorder without the transcript focus jump, then scroll
    // once the result panel has collapsed. Collapsing a tall result can leave
    // a smooth scroll queued, so force one instant scroll for this jump.
    store.createIdea({ source: "typed" });
    window.setTimeout(() => {
      const target = document.getElementById("step-record");
      if (!target) return;
      const top = Math.max(0, target.getBoundingClientRect().top + window.scrollY - 88);
      const root = document.documentElement;
      const previous = root.style.scrollBehavior;
      root.style.scrollBehavior = "auto";
      window.scrollTo({ top, behavior: "auto" });
      root.style.scrollBehavior = previous;
    }, 120);
  }, [store]);

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        ideaCount={store.sessions.length}
        onNewIdea={handleNewIdea}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-16 sm:px-6 lg:px-8">
        <WelcomePanel />

        <div className="mt-8 grid gap-5 lg:grid-cols-12 lg:gap-6">
          <div className="min-w-0 lg:col-span-7">
            <VoiceInputCard
              clip={activeClip}
              onRecorded={handleRecorded}
              onDiscard={handleDiscardClip}
              onTypeIdea={handleTypeIdea}
              onContinueToTranscript={handleContinueFromRecording}
              language={speechLanguage}
              onLanguageChange={setSpeechLanguage}
            />
          </div>

          <aside className="min-w-0 space-y-5 lg:col-span-5">
            <RecentSessions
              sessions={store.sessions}
              activeId={store.activeId}
              onSelect={store.setActiveId}
              onDelete={handleDelete}
              onNewIdea={handleNewIdea}
            />
            <HowItWorksCard />
          </aside>
        </div>

        <div className="mt-10" id="workflow">
          <WorkflowSection
            session={active}
            steps={steps}
            focusSignal={focusSignal}
            onSelectStep={scrollToStep}
            onTranscriptChange={handleTranscriptChange}
            onRequirementsChange={handleRequirementsChange}
            hasClip={Boolean(activeClip)}
            transcribing={Boolean(isTranscribing)}
            transcriptionError={
              activeTranscription?.status === "error"
                ? activeTranscription.message ?? "Transcription failed. Please try again."
                : null
            }
            onTranscribe={handleTranscribe}
            onContinueToUnderstand={handleContinueToUnderstand}
            understandingLoading={Boolean(isUnderstanding)}
            understandingError={
              activeUnderstanding?.status === "error"
                ? activeUnderstanding.message ?? "Understanding failed. Please try again."
                : null
            }
            onUnderstand={handleUnderstand}
            onUnderstandingChange={handleUnderstandingChange}
            generationLoading={Boolean(isGenerating)}
            generationError={
              activeGeneration?.status === "error"
                ? activeGeneration.message ?? "The communication could not be generated."
                : null
            }
            onGenerate={handleGenerateClick}
            onRegenerate={handleGenerateClick}
            onResultChange={handleResultChange}
            meaningCheck={active?.meaningCheck ?? null}
            meaningLoading={Boolean(isMeaningChecking)}
            meaningError={
              activeMeaning?.status === "error"
                ? activeMeaning.message ?? "The meaning check could not be completed."
                : null
            }
            onCheckMeaning={handleCheckMeaning}
            onStartNewIdea={handleStartNewIdea}
          />
        </div>
      </main>

      <SiteFooter />

      <SettingsDialog
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        sessionCount={store.sessions.length}
        onClearSession={handleClearSession}
      />
    </div>
  );
}
