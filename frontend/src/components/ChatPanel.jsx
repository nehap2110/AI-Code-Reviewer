import { useState, useEffect, useRef } from "react";
import ReactMarkdown from "react-markdown";
import { FaPaperPlane, FaStop, FaTrash } from "react-icons/fa";

const SUGGESTIONS = [
  "What is the most serious problem in this code?",
  "Explain the improved code step by step.",
  "What is the time complexity?",
  "How can I write tests for this?",
];

function ChatPanel({ messages, isStreaming, onSend, onStop, onClear, disabled }) {
  const [input, setInput] = useState("");
  const scrollRef = useRef(null);

  //scroll down when new text arrives

    useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const submit = async (text) => {
    const question = text.trim();
    if (!question || isStreaming || disabled) return;

    setInput("");
    const ok = await onSend(question);
    if (!ok) setInput((current) => current || question); // fail hua to sawal wapas daal do
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit(input);
    }
  };

  return (
    <div className="bg-[var(--surface)] border border-[var(--border)] h-full rounded-xl flex flex-col">
      <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-2">
        <p className="text-sm font-semibold">Ask about your code</p>
        <button
          onClick={onClear}
          disabled={messages.length === 0}
          className="flex items-center gap-2 text-sm bg-[var(--bg)] hover:bg-[var(--border)] px-3 py-1.5 rounded-md transition disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <FaTrash /> Clear chat
        </button>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3">
        {messages.length === 0 ? (
          <div>
            <p className="text-[var(--text-muted)] text-sm mb-3">
              {disabled
                ? "Write or paste some code in the editor to start chatting."
                : "Ask anything about your code or its review. Try one of these:"}
            </p>
            {!disabled && (
              <div className="flex flex-col items-start gap-2">
                {SUGGESTIONS.map((question) => (
                  <button
                    key={question}
                    onClick={() => submit(question)}
                    className="text-sm text-left bg-[var(--brand-soft)] text-[var(--brand)] hover:opacity-80 px-3 py-1.5 rounded-lg transition"
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          messages.map((message) =>
            message.role === "user" ? (
              <div key={message.id} className="flex justify-end">
                <div className="max-w-[85%] whitespace-pre-wrap break-words text-sm bg-[var(--brand)] text-white px-3.5 py-2 rounded-2xl rounded-br-sm">
                  {message.content}
                </div>
              </div>
            ) : (
              <div key={message.id} className="flex justify-start">
                <div className="chat-md max-w-[92%] break-words text-sm bg-[var(--bg)] border border-[var(--border)] px-3.5 py-2.5 rounded-2xl rounded-bl-sm">
                  {message.content ? (
                    <ReactMarkdown>{message.content}</ReactMarkdown>
                  ) : (
                    <span className="text-[var(--text-muted)] animate-pulse">Thinking...</span>
                  )}
                </div>
              </div>
            )
          )
        )}
      </div>

      <div className="border-t border-[var(--border)] p-3 flex items-end gap-2">
        <textarea
          value={input}
          onChange={(event) => setInput(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={2}
          maxLength={4000}
          disabled={disabled}
          placeholder="Ask a follow-up question... (Enter to send, Shift+Enter for a new line)"
          className="flex-1 resize-none text-sm bg-[var(--bg)] border border-[var(--border)] rounded-lg px-3 py-2 outline-none focus:border-[var(--brand)] disabled:opacity-50"
        />
        {isStreaming ? (
          <button
            onClick={onStop}
            className="flex items-center gap-2 text-sm bg-[var(--bg)] hover:bg-[var(--border)] border border-[var(--border)] px-4 py-2.5 rounded-lg transition"
          >
            <FaStop /> Stop
          </button>
        ) : (
          <button
            onClick={() => submit(input)}
            disabled={disabled || !input.trim()}
            className="flex items-center gap-2 text-sm bg-[var(--brand)] hover:bg-[var(--brand-hover)] text-white px-4 py-2.5 rounded-lg transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaPaperPlane /> Send
          </button>
        )}
      </div>
    </div>
  );
}

export default ChatPanel;