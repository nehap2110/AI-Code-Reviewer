import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import CodeEditor from "../components/CodeEditor";
import ReviewPanel from "../components/ReviewPanel";
import ChatPanel from "../components/ChatPanel";
import ActionBar, { ACTIONS } from "../components/ActionBar";
import EditorToolbar from "../components/EditorToolbar";
import LanguageSelector from "../components/LanguageSelector";
import api from "../services/api";
import { streamReview } from "../services/streamReview";
import useChat from "../hooks/useChat";
import { useAuth } from "../context/AuthContext";

const ACTION_LABELS = Object.fromEntries(ACTIONS.map((a) => [a.key, a.label]));

function Editor() {
  const [code, setCode] = useState("");
  const [review, setReview] = useState("");
  const [analysis, setAnalysis] = useState(null); // structured (JSON) review
  const [language, setLanguage] = useState("javascript");
  const [fileName, setFileName] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeAction, setActiveAction] = useState(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const editorRef = useRef(null);
  const abortRef = useRef(null);
  const decorationsRef = useRef(null);
  const [rightTab, setRightTab] = useState("review"); // "review" ya "chat"

  // Chat ka saara logic hook mein hai. Code + review isse AI ko context ke roop mein jaate hain.
  const chat = useChat({ code, language, review });
  const resetChat = chat.reset;

  const historyId = searchParams.get("historyId");
  const savedId = searchParams.get("savedId");

  useEffect(() => {
    if (historyId) {
      api
        .get(`/history/${historyId}`)
        .then((res) => {
          const item = res.data.item;
          setCode(item.code);
          setLanguage(item.language);
          setReview(item.result);
          setAnalysis(null);
          resetChat();
          setActiveAction(item.action);
          setFileName(null);
        })
        .catch(() => toast.error("Could not load that history item"));
    } else if (savedId) {
      api
        .get(`/saved/${savedId}`)
        .then((res) => {
          const item = res.data.item;
          setCode(item.code);
          setLanguage(item.language);
          setReview(item.result);
          setAnalysis(null);
          resetChat();
          setActiveAction(item.action);
          setFileName(null);
        })
        .catch(() => toast.error("Could not load that saved review"));
    }
  }, [historyId, savedId, resetChat]);

  const clearEditor = () => {
    setCode("");
    setReview("");
    setAnalysis(null);
    resetChat();
    setActiveAction(null);
    setFileName(null);
    setSearchParams({});
  };

  const handleUpload = ({ code: newCode, language: newLanguage, fileName: newFileName }) => {
    setCode(newCode);
    setLanguage(newLanguage);
    setFileName(newFileName);
    setReview("");
    setAnalysis(null);
    resetChat();
    setActiveAction(null);
    setSearchParams({});
  };

  const handleFormat = () => {
    const action = editorRef.current?.getAction("editor.action.formatDocument");
    if (action) {
      action.run();
    } else {
      toast.error("Formatting isn't available for this language yet.");
    }
  };

  // Component band ho (page badla) to chalti hui streaming bhi rok do
  useEffect(() => () => abortRef.current?.abort(), []);

  const stopStreaming = () => abortRef.current?.abort();

  // Editor mein buggy lines par rang chadhao (analysis badalte hi chalta hai)
  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;

    decorationsRef.current?.clear();
    if (!analysis) return;

    const decorations = analysis.issues
      .filter((issue) => issue.line)
      .map((issue) => ({
        range: { startLineNumber: issue.line, startColumn: 1, endLineNumber: issue.line, endColumn: 1 },
        options: {
          isWholeLine: true,
          className: `issue-line issue-line-${issue.severity}`,
          hoverMessage: { value: `**${issue.title}**\n\n${issue.description}` },
        },
      }));

    decorationsRef.current = editor.createDecorationsCollection(decorations);
  }, [analysis]);

  // Issue card par "Line N" click karne par editor wahan scroll ho jaaye
  const goToLine = (line) => {
    const editor = editorRef.current;
    if (!editor) return;
    editor.revealLineInCenter(line);
    editor.setPosition({ lineNumber: line, column: 1 });
    editor.focus();
  };

  // Structured review (JSON): poora jawab ek saath aata hai
  const runAnalysis = async () => {
    resetChat(); // naya review = naya context, purani chat hata do
    setRightTab("review");
    setIsLoading(true);
    setReview("");
    setAnalysis(null);
    setActiveAction("review");
    setSearchParams({});

    try {
      const { data } = await api.post("/review/analyze", { code, language });
      setAnalysis(data.analysis);
      setReview(data.markdown); // Copy / Save / Download isi Markdown se chalte hain
      toast.success(`Review complete!${user ? "" : " Log in to save this to your history."}`);
    } catch (err) {
      toast.error(err.response?.data?.message || "Network error. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const runAction = async (action) => {
    if (!code.trim()) {
      toast.error("Please write, paste, or upload some code first.");
      return;
    }

    // Review button -> structured JSON, baaki sab -> live streaming
    if (action === "review") {
      await runAnalysis();
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    resetChat(); // naya review = naya context, purani chat hata do
    setRightTab("review");
    setIsLoading(true);
    setReview(""); // purana review hatao, naya tukde-tukde mein bharega
    setAnalysis(null);
    setActiveAction(action);
    setSearchParams({});

    try {
      await streamReview({
        code,
        language,
        action,
        signal: controller.signal,
        onToken: (text) => setReview((prev) => prev + text),
        onDone: () =>
          toast.success(
            `${ACTION_LABELS[action]} complete!${user ? "" : " Log in to save this to your history."}`
          ),
      });
    } catch (err) {
      if (err.name === "AbortError") {
        toast("Generation stopped.");
      } else {
        toast.error(err.message || "Network error. Please try again.");
      }
    } finally {
      setIsLoading(false);
      abortRef.current = null;
    }
  };

  return (
    <div className="p-4 lg:p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 animate-fade-in">
      <div>
        <div className="flex justify-between items-center mb-3 gap-3">
          <h2 className="text-lg font-display font-semibold">Code Editor</h2>
          <LanguageSelector value={language} onChange={setLanguage} />
        </div>

        <EditorToolbar
          code={code}
          language={language}
          fileName={fileName}
          onUpload={handleUpload}
          onFormat={handleFormat}
          disabled={isLoading}
        />

        <CodeEditor
          code={code}
          setCode={setCode}
          language={language}
          onMount={(editor) => (editorRef.current = editor)}
        />
        <ActionBar onAction={runAction} onClear={clearEditor} isLoading={isLoading} activeAction={activeAction} />
      </div>

      <div className="h-[75vh] lg:h-[calc(65vh+7.5rem)] flex flex-col gap-3">
        {/* Tabs: Review | Chat */}
        <div className="flex gap-2">
          {[
            ["review", "Review"],
            ["chat", chat.messages.length > 0 ? `Chat (${chat.messages.length})` : "Chat"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setRightTab(key)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium border transition-colors ${
                rightTab === key
                  ? "bg-[var(--brand)] text-white border-transparent"
                  : "bg-[var(--surface)] border-[var(--border)] hover:bg-[var(--bg)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 min-h-0">
          {rightTab === "review" ? (
            <ReviewPanel
              review={review}
              analysis={analysis}
              onIssueClick={goToLine}
              isLoading={isLoading && !review}
              isStreaming={isLoading && !!review}
              onStop={stopStreaming}
              action={activeAction}
              code={code}
              language={language}
              canSave={!!user}
            />
          ) : (
            <ChatPanel
              messages={chat.messages}
              isStreaming={chat.isStreaming}
              onSend={chat.send}
              onStop={chat.stop}
              onClear={chat.reset}
              disabled={!code.trim()}
            />
          )}
        </div>
      </div>
    </div>
  );
}

export default Editor;