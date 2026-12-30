"use client";

import { useSyncExternalStore } from "react";
import { uid } from "./app-store";
import type { Msg } from "./assistant";

/*
 * The chat panel's conversations. Every page mounts its own shell, so they live here:
 * the panel stays open and keeps its messages while the user moves between pages.
 * Kept in memory only (demo): a refresh starts a new chat.
 */

/** `owner` is the sign-in the chat belongs to, so another demo account never sees it. */
export type Chat = { id: string; owner: string; msgs: Msg[] };

type ChatState = { open: boolean; activeId: string | null; chats: Chat[] };

const initial: ChatState = { open: false, activeId: null, chats: [] };
let state = initial;
const listeners = new Set<() => void>();

function set(change: Partial<ChatState>) {
  state = { ...state, ...change };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

export function useChats() {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => initial,
  );
}

export const setChatOpen = (open: boolean) => set({ open });
/** Null starts a new chat. */
export const showChat = (activeId: string | null) => set({ activeId });

/** Adds a question and its answer to the chat on screen, or starts one (newest first). */
export function addTurn(owner: string, msgs: Msg[]) {
  const active = state.chats.find((c) => c.id === state.activeId && c.owner === owner);
  if (active) {
    set({ chats: state.chats.map((c) => (c === active ? { ...c, msgs: [...c.msgs, ...msgs] } : c)) });
    return;
  }
  const chat = { id: uid(), owner, msgs };
  set({ chats: [chat, ...state.chats], activeId: chat.id });
}
