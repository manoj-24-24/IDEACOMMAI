"use client";

import { useCallback, useMemo, useState } from "react";

import { EMPTY_REQUIREMENTS } from "@/lib/constants";
import type {
  CommunicationRequirements,
  GeneratedCommunication,
  IdeaSession,
  IdeaSource,
  IdeaUnderstanding,
} from "@/types";

/**
 * In-memory store for the current browser session.
 *
 * Deliberately has no persistence layer: refreshing the page clears every
 * idea, matching the "nothing is saved" product promise.
 */

function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `idea-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export interface CreateIdeaInput {
  requirements?: Partial<CommunicationRequirements>;
  source: IdeaSource;
  transcript?: string;
  transcriptModel?: string | null;
  transcriptLanguage?: string | null;
  understanding?: IdeaUnderstanding | null;
  understandingSource?: string | null;
  result?: GeneratedCommunication | null;
  title?: string | null;
  hasRecording?: boolean;
}

export function useIdeaSessions() {
  const [sessions, setSessions] = useState<IdeaSession[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);

  const createIdea = useCallback((input: CreateIdeaInput): string => {
    const id = createId();
    const session: IdeaSession = {
      id,
      createdAt: Date.now(),
      title: input.title ?? null,
      transcript: input.transcript ?? "",
      transcriptModel: input.transcriptModel ?? null,
      transcriptLanguage: input.transcriptLanguage ?? null,
      understanding: input.understanding ?? null,
      understandingSource: input.understandingSource ?? null,
      result: input.result ?? null,
      meaningCheck: null,
      requirements: { ...EMPTY_REQUIREMENTS, ...input.requirements },
      source: input.source,
      hasRecording: input.hasRecording ?? false,
    };

    setSessions((previous) => [session, ...previous]);
    setActiveId(id);
    return id;
  }, []);

  const updateIdea = useCallback((id: string, patch: Partial<IdeaSession>) => {
    setSessions((previous) =>
      previous.map((session) => (session.id === id ? { ...session, ...patch } : session)),
    );
  }, []);

  const deleteIdea = useCallback((id: string) => {
    setSessions((previous) => previous.filter((session) => session.id !== id));
    setActiveId((previous) => (previous === id ? null : previous));
  }, []);

  const clearAll = useCallback(() => {
    setSessions([]);
    setActiveId(null);
  }, []);

  const activeSession = useMemo(
    () => sessions.find((session) => session.id === activeId) ?? null,
    [sessions, activeId],
  );

  return {
    sessions,
    activeId,
    activeSession,
    createIdea,
    updateIdea,
    deleteIdea,
    clearAll,
    setActiveId,
  };
}
