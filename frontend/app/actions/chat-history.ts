"use server";

import { getAdminDb, requireUser } from "@/lib/firebase/admin";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  screenshot?: string;
  timestamps?: Array<{ seconds: number; description: string }>;
}

async function requireVideoOwner(idToken: string, videoId: string) {
  const user = await requireUser(idToken);
  const db = getAdminDb();
  const video = await db.collection("videos").doc(videoId).get();
  if (!video.exists || video.data()?.user_id !== user.uid) {
    throw new Error("Video not found.");
  }
  return db;
}

export async function getChatHistory(input: { idToken: string; videoId: string }) {
  try {
    const db = await requireVideoOwner(input.idToken, input.videoId);
    const docSnap = await db.collection("video_chats").doc(input.videoId).get();
    
    if (docSnap.exists) {
      return { ok: true, messages: (docSnap.data()?.messages || []) as ChatMessage[] };
    }
    return { ok: true, messages: [] };
  } catch {
    // Removed the unused 'error' variable binding to satisfy ESLint
    return { ok: false, messages: [], message: "Failed to load chat history." };
  }
}

export async function saveChatHistory(input: { idToken: string; videoId: string; messages: ChatMessage[] }) {
  try {
    const db = await requireVideoOwner(input.idToken, input.videoId);
    
    await db.collection("video_chats").doc(input.videoId).set({
      messages: input.messages,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
    
    return { ok: true };
  } catch {
    return { ok: false, message: "Failed to save chat history." };
  }
}

export async function clearChatHistory(input: { idToken: string; videoId: string }) {
  try {
    const db = await requireVideoOwner(input.idToken, input.videoId);
    await db.collection("video_chats").doc(input.videoId).delete();
    return { ok: true };
  } catch {
    return { ok: false, message: "Failed to clear chat history." };
  }
}