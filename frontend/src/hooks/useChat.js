import { useState, useRef, useCallback, useEffect } from "react";
import toast from "react-hot-toast";
import { streamChat } from "../services/streamChat";


const MAX_MESSAGES = 20;
const MAX_REVIEW_LENGTH = 30000;

/**
 *
 * Yaad rakho: AI ko kuch yaad nahi rehta. Isliye har sawal ke saath
 * poori purani baatcheet (messages) backend ko dobara bhejte hain.
 */
function useChat({ code, language, review }) {
  const [messages, setMessages] = useState([]); // [{ id, role: "user" | "assistant", content }]
  const [isStreaming, setIsStreaming] = useState(false);
  const abortRef = useRef(null);
  const nextId = useRef(1);

  const stop = useCallback(() => abortRef.current?.abort(), []);

  const reset = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setMessages([]);
    setIsStreaming(false);
  }, []);

  
  useEffect(() => () => abortRef.current?.abort(), []);

  // Naya sawal bhejo. true = jawab aaya, false = fail ho gaya (taaki input wapas bhar sakein)
  const send = async (text) => {
    const question = text.trim();
    if (!question || isStreaming) return false;

    const userMessage = { id: nextId.current++, role: "user", content: question };
    const assistantMessage = { id: nextId.current++, role: "assistant", content: "" };
    const bothIds = [userMessage.id, assistantMessage.id];

    // Backend ko sirf role + content chahiye, aur sirf haal ke messages
    const recent = [...messages, userMessage]
      .slice(-MAX_MESSAGES)
      .map(({ role, content }) => ({ role, content }));
    while (recent[0]?.role === "assistant") recent.shift(); // baatcheet hamesha user se shuru

    setMessages((prev) => [...prev, userMessage, assistantMessage]);
    setIsStreaming(true);

    const controller = new AbortController();
    abortRef.current = controller;
    let received = "";

    const rollback = () => setMessages((prev) => prev.filter((m) => !bothIds.includes(m.id)));

    try {
      await streamChat({
        code,
        language,
        review: (review || "").slice(0, MAX_REVIEW_LENGTH),
        messages: recent,
        signal: controller.signal,
        onToken: (chunk) => {
          received += chunk;
          setMessages((prev) =>
            prev.map((m) => (m.id === assistantMessage.id ? { ...m, content: m.content + chunk } : m))
          );
        },
      });
      return true;
    } catch (err) {
      if (err.name === "AbortError") {
        // on clicking stop if we recieve a half answer then kept it if get nothing then remove even question
        if (!received) rollback();
        return !!received;
      }
      rollback();
      toast.error(err.message || "Could not get a reply. Please try again.");
      return false;
    } finally {
      
      if (abortRef.current === controller) {
        abortRef.current = null;
        setIsStreaming(false);
      }
    }
  };

  return { messages, isStreaming, send, stop, reset };
}

export default useChat;