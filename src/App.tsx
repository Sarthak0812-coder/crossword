import { useState, useRef, useEffect, useCallback } from "react";

type Sender = "user" | "ai" | "agent";

interface Message {
  id: string;
  sender: Sender;
  text: string;
  timestamp: Date;
  agentName?: string;
  isHandoffEvent?: boolean;
}

interface ConversationTurn {
  role: "user" | "assistant";
  content: string;
}

const AGENT_NAME = "Maya Chen";


function createId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function AIAvatar() {
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, #2a4a9e 0%, #4a7cdc 100%)" }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2a2 2 0 0 1 2 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 0 1 7 7h1a1 1 0 0 1 1 1v3a1 1 0 0 1-1 1h-1v1a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-1H2a1 1 0 0 1-1-1v-3a1 1 0 0 1 1-1h1a7 7 0 0 1 7-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 0 1 2-2z"/>
        <circle cx="9" cy="14" r="1" fill="white" stroke="none"/>
        <circle cx="15" cy="14" r="1" fill="white" stroke="none"/>
      </svg>
    </div>
  );
}

function AgentAvatar({ name }: { name: string }) {
  const initials = name.split(" ").map((n) => n[0]).join("").slice(0, 2);
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold text-white" style={{ background: "linear-gradient(135deg, #1a5c42 0%, #3dba8c 100%)" }}>
      {initials}
    </div>
  );
}

function UserAvatar() {
  return (
    <div className="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center" style={{ background: "linear-gradient(135deg, #2d3a7a 0%, #5b6ef5 100%)" }}>
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
        <circle cx="12" cy="7" r="4"/>
      </svg>
    </div>
  );
}

function HandoffDivider({ agentName }: { agentName: string }) {
  return (
    <div className="flex items-center gap-3 py-1 msg-enter">
      <div className="flex-1 h-px" style={{ background: "var(--color-border)" }} />
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-mono" style={{ background: "#0f2318", color: "var(--color-agent-accent)", border: "1px solid #1a3a28", whiteSpace: "nowrap" }}>
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
          <circle cx="9" cy="7" r="4"/>
          <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
          <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
        </svg>
        {agentName} joined · AI handoff complete
      </div>
      <div className="flex-1 h-px" style={{ background: "var(--color-border)" }} />
    </div>
  );
}

function TypingIndicator({ isAgent, agentName }: { isAgent?: boolean; agentName?: string }) {
  return (
    <div className="flex gap-3 items-end msg-enter">
      {isAgent ? <AgentAvatar name={agentName || "Agent"} /> : <AIAvatar />}
      <div className="flex flex-col gap-1">
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-mono font-medium" style={{ color: isAgent ? "var(--color-agent-accent)" : "var(--color-ai-accent)" }}>
            {isAgent ? agentName : "AI Assistant"}
          </span>
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>is typing</span>
        </div>
        <div className="px-4 py-3 rounded-2xl rounded-bl-sm flex gap-1 items-center" style={{ background: isAgent ? "var(--color-agent-bubble)" : "var(--color-ai-bubble)", border: `1px solid ${isAgent ? "#1a3a2a" : "var(--color-border-subtle)"}` }}>
          <div className="typing-dot w-1.5 h-1.5 rounded-full" style={{ background: isAgent ? "var(--color-agent-accent)" : "var(--color-ai-accent)" }} />
          <div className="typing-dot w-1.5 h-1.5 rounded-full" style={{ background: isAgent ? "var(--color-agent-accent)" : "var(--color-ai-accent)" }} />
          <div className="typing-dot w-1.5 h-1.5 rounded-full" style={{ background: isAgent ? "var(--color-agent-accent)" : "var(--color-ai-accent)" }} />
        </div>
      </div>
    </div>
  );
}

function MessageBubble({ message }: { message: Message }) {
  const isUser = message.sender === "user";
  const isAgent = message.sender === "agent";
  const isAI = message.sender === "ai";

  if (isUser) {
    return (
      <div className="flex gap-3 items-end justify-end msg-enter">
        <div className="flex flex-col gap-1 items-end max-w-[72%]">
          <div className="px-4 py-3 rounded-2xl rounded-br-sm text-sm leading-relaxed" style={{ background: "var(--color-user-bubble)", color: "#c5cff8", border: "1px solid #3d4d9a" }}>
            {message.text}
          </div>
          <span className="font-mono text-xs px-1" style={{ color: "var(--color-text-muted)" }}>{formatTime(message.timestamp)}</span>
        </div>
        <UserAvatar />
      </div>
    );
  }

  return (
    <div className="flex gap-3 items-end msg-enter">
      {isAgent ? <AgentAvatar name={message.agentName || "Agent"} /> : <AIAvatar />}
      <div className="flex flex-col gap-1 max-w-[72%]">
        <div className="flex items-center gap-2 px-1">
          <span className="text-xs font-mono font-medium" style={{ color: isAgent ? "var(--color-agent-accent)" : "var(--color-ai-accent)" }}>
            {isAgent ? message.agentName : "AI Assistant"}
          </span>
          {isAgent && (
            <span className="text-xs px-1.5 py-0.5 rounded font-mono" style={{ background: "#0f2a1f", color: "var(--color-agent-accent)", border: "1px solid #1a3a2a" }}>
              Human
            </span>
          )}
          {isAI && (
            <span className="text-xs px-1.5 py-0.5 rounded font-mono" style={{ background: "#0f1a30", color: "var(--color-ai-accent)", border: "1px solid #1a2a45" }}>
              AI
            </span>
          )}
          <span className="font-mono text-xs" style={{ color: "var(--color-text-muted)" }}>{formatTime(message.timestamp)}</span>
        </div>
        <div className="px-4 py-3 rounded-2xl rounded-bl-sm text-sm leading-relaxed whitespace-pre-wrap" style={{ background: isAgent ? "var(--color-agent-bubble)" : "var(--color-ai-bubble)", color: "var(--color-text-primary)", border: `1px solid ${isAgent ? "#1a3a2a" : "var(--color-border-subtle)"}` }}>
          {message.text}
        </div>
      </div>
    </div>
  );
}

function StatusBar({ isHandedOff, agentName }: { isHandedOff: boolean; agentName: string }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2 text-xs font-mono" style={{ color: "var(--color-text-muted)", borderBottom: "1px solid var(--color-border-subtle)" }}>
      {!isHandedOff ? (
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--color-ai-accent)", boxShadow: "0 0 4px var(--color-ai-accent)" }} />
          <span>AI Assistant · active</span>
        </div>
      ) : (
        <>
          <div className="flex items-center gap-1.5">
            <div className="w-1.5 h-1.5 rounded-full" style={{ background: "var(--color-agent-accent)", boxShadow: "0 0 4px var(--color-agent-accent)" }} />
            <span>{agentName} · handling this conversation</span>
          </div>
          <span style={{ color: "var(--color-border)" }}>·</span>
          <span style={{ color: "var(--color-text-muted)" }}>AI on standby</span>
        </>
      )}
      <div className="ml-auto">Ticket #TKT-20482</div>
    </div>
  );
}

// Input hint shown in composer
function ComposerHint({ isHandedOff, agentName }: { isHandedOff: boolean; agentName: string }) {
  if (isHandedOff) {
    return (
      <div className="flex items-center gap-1.5 mt-2 px-1">
        <div className="w-1.5 h-1.5 rounded-full flex-shrink-0" style={{ background: "var(--color-agent-accent)" }} />
        <span className="text-xs font-mono" style={{ color: "var(--color-agent-accent)" }}>
          {agentName} is handling this conversation
        </span>
        <span className="text-xs font-mono ml-auto" style={{ color: "var(--color-text-muted)" }}>Enter to send</span>
      </div>
    );
  }
  return (
    <div className="flex items-center justify-between mt-2 px-1">
      <span className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>Enter to send · Shift+Enter for new line</span>
      <span className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>Responses may be reviewed</span>
    </div>
  );
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [isHandedOff, setIsHandedOff] = useState(false);
  const [input, setInput] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [typingState, setTypingState] = useState<{ active: boolean; isAgent?: boolean; agentName?: string }>({ active: false });
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const sessionIdRef = useRef(createId());
  const stopRef = useRef(false);
  const aiResponseIdx = useRef(0);
  const agentResponseIdx = useRef(0);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, typingState]);

  const stopGeneration = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const sendMessage = useCallback(async () => {
    const text = input.trim();
    if (!text || isGenerating) return;

    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: "user",
      text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMsg]);

    const controller = new AbortController();
    abortRef.current = controller;
    setError("");
    setIsGenerating(true);
    setTypingState({ active: true, isAgent: false });

    try {
      const history: ConversationTurn[] = messages
        .filter((message) => !message.isHandoffEvent)
        .map((message) => ({
          role: message.sender === "user" ? "user" : "assistant",
          content: message.text,
        }));
      const response = await fetch("/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: text,
          session_id: sessionIdRef.current,
          history,
        }),
      });
      const data = await response.json() as { reply?: string; detail?: string };
      const reply = data.reply;
      if (!response.ok || !reply) {
        throw new Error(data.detail || "The support service could not answer right now.");
      }
      setMessages((prev) => [...prev, {
        id: createId(),
        sender: "ai",
        text: reply,
        timestamp: new Date(),
      }]);
    } catch (requestError) {
      if ((requestError as Error).name !== "AbortError") {
        setError(requestError instanceof Error ? requestError.message : "Unable to reach the support service.");
      }
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
      setTypingState({ active: false });
      setIsGenerating(false);
    }
    return;

    setIsGenerating(true);
    stopRef.current = false;

    await new Promise((r) => setTimeout(r, 500));
    if (stopRef.current) { setIsGenerating(false); return; }

    if (isHandedOff) {
      // Human agent responds
      setTypingState({ active: true, isAgent: true, agentName: AGENT_NAME });
      await new Promise((r) => setTimeout(r, 1600 + Math.random() * 1000));
      if (stopRef.current) { setTypingState({ active: false }); setIsGenerating(false); return; }

      const reply = AGENT_RESPONSES[agentResponseIdx.current % AGENT_RESPONSES.length];
      agentResponseIdx.current++;
      setTypingState({ active: false });
      setMessages((prev) => [...prev, {
        id: Date.now().toString(),
        sender: "agent",
        agentName: AGENT_NAME,
        text: reply,
        timestamp: new Date(),
      }]);
    } else {
      // AI responds — may escalate on the 4th AI response
      setTypingState({ active: true, isAgent: false });
      await new Promise((r) => setTimeout(r, 1200 + Math.random() * 800));
      if (stopRef.current) { setTypingState({ active: false }); setIsGenerating(false); return; }

      const idx = aiResponseIdx.current % AI_RESPONSES.length;
      const aiText = AI_RESPONSES[idx];
      aiResponseIdx.current++;
      const willHandoff = idx === 3; // last AI response triggers handoff

      setTypingState({ active: false });
      setMessages((prev) => [...prev, {
        id: Date.now().toString(),
        sender: "ai",
        text: aiText,
        timestamp: new Date(),
      }]);

      if (willHandoff) {
        // Show handoff divider after a short pause, then agent joins
        await new Promise((r) => setTimeout(r, 800));
        if (stopRef.current) { setIsGenerating(false); return; }

        setMessages((prev) => [...prev, {
          id: `handoff-${Date.now()}`,
          sender: "ai",
          text: "",
          timestamp: new Date(),
          isHandoffEvent: true,
        }]);
        setIsHandedOff(true);

        // Agent sends first message
        await new Promise((r) => setTimeout(r, 1000));
        if (stopRef.current) { setIsGenerating(false); return; }

        setTypingState({ active: true, isAgent: true, agentName: AGENT_NAME });
        await new Promise((r) => setTimeout(r, 1800));
        if (stopRef.current) { setTypingState({ active: false }); setIsGenerating(false); return; }

        setTypingState({ active: false });
        setMessages((prev) => [...prev, {
          id: Date.now().toString(),
          sender: "agent",
          agentName: AGENT_NAME,
          text: "Hi! I've been briefed by the AI on your situation. I'm here to help you directly — please go ahead.",
          timestamp: new Date(),
        }]);
      }
    }

    setIsGenerating(false);
  }, [input, isGenerating, isHandedOff]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInput(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 140) + "px";
  };

  const resetSession = () => {
    abortRef.current?.abort();
    setMessages([]);
    setIsHandedOff(false);
    setIsGenerating(false);
    setTypingState({ active: false });
    setError("");
    setInput("");
    sessionIdRef.current = createId();
    aiResponseIdx.current = 0;
    agentResponseIdx.current = 0;
  };

  return (
    <div className="flex flex-col h-full" style={{ background: "var(--color-background)" }}>
      {/* Header */}
      <div className="flex items-center gap-3 px-5 py-4" style={{ borderBottom: "1px solid var(--color-border)", background: "var(--color-surface)" }}>
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "linear-gradient(135deg, #1a2a5e 0%, #3a5ecc 100%)" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
            </svg>
          </div>
          <div>
            <div className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Support Chat</div>
            <div className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>AI-powered</div>
          </div>
        </div>
        <div className="ml-auto">
          <button
            className="text-xs font-mono px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
            style={{ background: "var(--color-surface-raised)", color: "var(--color-text-secondary)", border: "1px solid var(--color-border)" }}
            onClick={resetSession}
          >
            New session
          </button>
        </div>
      </div>

      {/* Status bar */}
      <StatusBar isHandedOff={isHandedOff} agentName={AGENT_NAME} />

      {/* Chat area */}
      <div ref={scrollRef} className="chat-scroll flex-1 overflow-y-auto px-4 py-5 flex flex-col gap-5">
        {messages.length === 0 && (
          <div className="flex-1 flex flex-col items-center justify-center gap-3 py-16" style={{ color: "var(--color-text-muted)" }}>
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-2" style={{ background: "var(--color-surface-raised)", border: "1px solid var(--color-border)" }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
            <p className="text-sm font-medium" style={{ color: "var(--color-text-secondary)" }}>Start a conversation</p>
            <p className="text-xs font-mono text-center max-w-xs">Ask about your account, billing, or technical issues. Our AI will assist and escalate to a human agent when needed.</p>
          </div>
        )}
        {messages.map((msg) =>
          msg.isHandoffEvent ? (
            <HandoffDivider key={msg.id} agentName={AGENT_NAME} />
          ) : (
            <MessageBubble key={msg.id} message={msg} />
          )
        )}
        {typingState.active && (
          <TypingIndicator isAgent={typingState.isAgent} agentName={typingState.agentName} />
        )}
        <div style={{ height: 1 }} />
      </div>

      {error && (
        <div className="mx-4 mb-2 px-3 py-2 rounded-lg text-xs" role="alert" style={{ background: "#2a1a1a", color: "#f2a5a5", border: "1px solid #5a2a2a" }}>
          {error}
        </div>
      )}

      {/* Composer */}
      <div className="px-4 pb-4 pt-3" style={{ borderTop: "1px solid var(--color-border-subtle)", background: "var(--color-surface)" }}>
        <div
          className="flex items-end gap-3 px-4 py-3 rounded-2xl transition-colors"
          style={{
            background: "var(--color-surface-raised)",
            border: `1px solid ${isHandedOff ? "#1a3a28" : "var(--color-border)"}`,
          }}
        >
          <textarea
            ref={textareaRef}
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            disabled={isGenerating}
            rows={1}
            placeholder={isHandedOff ? `Message ${AGENT_NAME}…` : "Message support…"}
            className="flex-1 bg-transparent outline-none resize-none text-sm leading-relaxed placeholder:text-sm"
            style={{ color: "var(--color-text-primary)", fontFamily: "var(--font-sans)", minHeight: "24px", maxHeight: "140px", opacity: isGenerating ? 0.5 : 1 }}
          />
          <div className="flex items-center gap-2 flex-shrink-0">
            {isGenerating ? (
              <button
                onClick={stopGeneration}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-medium transition-all cursor-pointer"
                style={{ background: "#2a1a14", color: "var(--color-stop-btn)", border: "1px solid #3a2820" }}
              >
                <svg width="10" height="10" viewBox="0 0 12 12" fill="currentColor">
                  <rect x="1" y="1" width="10" height="10" rx="1.5"/>
                </svg>
                Stop
              </button>
            ) : (
              <button
                onClick={sendMessage}
                disabled={!input.trim()}
                className="flex items-center justify-center w-8 h-8 rounded-xl transition-all cursor-pointer"
                style={{
                  background: input.trim() ? (isHandedOff ? "var(--color-agent-accent)" : "var(--color-send-btn)") : "var(--color-surface)",
                  color: input.trim() ? "white" : "var(--color-text-muted)",
                  border: `1px solid ${input.trim() ? "transparent" : "var(--color-border)"}`,
                  opacity: input.trim() ? 1 : 0.6,
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 2L11 13"/>
                  <path d="M22 2L15 22 11 13 2 9l20-7z"/>
                </svg>
              </button>
            )}
          </div>
        </div>
        <ComposerHint isHandedOff={isHandedOff} agentName={AGENT_NAME} />
      </div>
    </div>
  );
}
