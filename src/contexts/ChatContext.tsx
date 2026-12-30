import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

interface ChatContextValue {
  isOpen: boolean;
  pendingPrompt: string | null;
  openChat: (prefillPrompt?: string) => void;
  closeChat: () => void;
  toggleChat: () => void;
  clearPendingPrompt: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);

export function ChatProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const openChat = useCallback((prefillPrompt?: string) => {
    if (prefillPrompt && prefillPrompt.trim()) {
      setPendingPrompt(prefillPrompt.trim());
    }
    setIsOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    setIsOpen(false);
  }, []);

  const toggleChat = useCallback(() => {
    setIsOpen((prev) => !prev);
  }, []);

  const clearPendingPrompt = useCallback(() => {
    setPendingPrompt(null);
  }, []);

  const value = useMemo<ChatContextValue>(
    () => ({
      isOpen,
      pendingPrompt,
      openChat,
      closeChat,
      toggleChat,
      clearPendingPrompt,
    }),
    [isOpen, pendingPrompt, openChat, closeChat, toggleChat, clearPendingPrompt]
  );

  return <ChatContext.Provider value={value}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const ctx = useContext(ChatContext);
  if (!ctx) {
    throw new Error('useChat must be used within a ChatProvider');
  }
  return ctx;
}
