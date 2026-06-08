import { useEffect, useRef, useState } from "react";
import MessageBubble from "./components/MessageBubble";
import InputArea from "./components/InputArea";
import HistoryPanel from "./components/HistoryPanel";

import EditPanel from "./components/EditPanel";

import {
  startSession, sendMessage, confirmFlagged,
  uploadLogo, uploadVideo, completeSession,
  getHistory, getPastSession, deletePastSession, getSessionState,
  getBrief, updateBriefFields, removeVideo, sendBriefWithPdf,
} from "./api/client";



function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 mb-3 msg-enter">
      <div className="shrink-0 h-8 w-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-sm shadow-sm">
        😈
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-3.5 shadow-sm flex items-center gap-1.5">
        <span className="typing-dot" />
        <span className="typing-dot" />
        <span className="typing-dot" />
      </div>
    </div>
  );
}

export default function App() {
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [fieldType, setFieldType] = useState(null);
  const [options, setOptions] = useState(null);
  const [flagged, setFlagged] = useState(false);
  const [lastValue, setLastValue] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [viewingPast, setViewingPast] = useState(false);
  const startedRef = useRef(false);
  const bottomRef = useRef(null);

  const [editOpen, setEditOpen] = useState(false);
  const [editBrief, setEditBrief] = useState(null);
  const [editLoading, setEditLoading] = useState(false);
  const [editBusy, setEditBusy] = useState(false);
  const pushAssistant = (text) => setMessages((m) => [...m, { role: "assistant", text }]);
  const pushUser = (text) => setMessages((m) => [...m, { role: "user", text }]);




  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    (async () => {
      setLoading(true);
      try {
        const savedId = localStorage.getItem("lucifer_session");

        // Try to resume a saved, unfinished session.
        if (savedId) {
          try {
            const state = await getSessionState(savedId);
            if (!state.completed) {
              setSessionId(state.session_id);
              const resumed = [...state.messages];
              if (state.question) {
                resumed.push({ role: "assistant", text: `👋 Welcome back! Let's pick up where we left off.\n\n${state.question}` });
              }
              setMessages(resumed);
              setFieldType(state.field_type);
              setOptions(state.options || null);
              setViewingPast(false);
              setDone(false);
              setLoading(false);
              return; // resumed — stop here
            }
          } catch {
            // saved session no longer exists; fall through to a new one
          }
          localStorage.removeItem("lucifer_session");
        }

        // Otherwise start a brand-new session.
        const data = await startSession();
        localStorage.setItem("lucifer_session", data.session_id);
        setSessionId(data.session_id);
        pushAssistant(data.message);
        setFieldType("brief");
      } catch {
        pushAssistant("⚠️ Couldn't reach the backend. Make sure it's running on port 5000.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);



  function applyResponse(data) {
    if (!data) return;
    if (data.error) { pushAssistant("⚠️ " + data.error); return; }
    if (data.flagged) { pushAssistant(data.message); setFlagged(true); return; }
    setFlagged(false);
    if (data.recap) pushAssistant(data.recap);
    if (data.message) pushAssistant(data.message);
    if (data.done) {
      setDone(true);
      setFieldType(null);
      localStorage.removeItem("lucifer_session");
      return;
    }
    if (data.field_type) {
      setFieldType(data.field_type);
      setOptions(data.options || null);
    }
  }

  async function run(apiCall, useNext = false) {
    setLoading(true);
    try {
      const data = await apiCall();
      applyResponse(useNext ? data.next : data);
    } catch {
      pushAssistant("⚠️ Couldn't reach the backend. Make sure it's running on port 5000.");
    } finally {
      setLoading(false);
    }
  }

  const onSend = (text) => {
    pushUser(text);
    setLastValue(text);
    run(() => sendMessage(sessionId, { text }));
  };

  const onChoose = (value, label) => {
    pushUser(label);
    run(() => sendMessage(sessionId, { value }));
  };

  const onUploadLogo = (file) => {
    pushUser(`📎 ${file.name}`);
    run(() => uploadLogo(sessionId, file), true);
  };

  const onUploadVideo = async (file) => {
    pushUser(`📎 ${file.name}`);
    setLoading(true);
    try {
      const d = await uploadVideo(sessionId, file);
      pushAssistant(`Got it — ${d.count} video(s) added. Add another, or click "I'm done".`);
    } catch {
      pushAssistant("⚠️ Upload failed. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const onDoneVideos = () => run(() => completeSession(sessionId));
  const onProceed = () => run(() => confirmFlagged(sessionId, lastValue));
  const onReenter = () => setFlagged(false);
  const onSendBriefWithPdf = (text, file) => {
    pushUser(file ? `📄 ${file.name}${text ? " — " + text : ""}` : text);
    setLastValue(text);
    run(() => sendBriefWithPdf(sessionId, text, file));
  };
  async function openHistory() {
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      setHistory(await getHistory());
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }

  async function selectPast(id) {
    setHistoryOpen(false);
    setLoading(true);
    try {
      const state = await getSessionState(id);
      setSessionId(state.session_id);
      setMessages(state.messages);
      setFlagged(false);

      if (state.completed) {
        // Finished brief → read-only view.
        setViewingPast(true);
        setFieldType(null);
        setDone(false);
      } else {
        // Unfinished → resume the live chat where they left off.
        localStorage.setItem("lucifer_session", state.session_id);
        setViewingPast(false);
        setDone(false);
        if (state.question) {
          setMessages([...state.messages, {
            role: "assistant",
            text: `👋 Welcome back! Let's pick up where we left off.\n\n${state.question}`,
          }]);
        }
        setFieldType(state.field_type);
        setOptions(state.options || null);
      }
    } catch {
      pushAssistant("⚠️ Couldn't load that session.");
    } finally {
      setLoading(false);
    }
  }

  async function newChat() {
    localStorage.removeItem("lucifer_session");
    window.location.reload();
  }

  async function deleteHistory(id) {
    // Remove from the visible list immediately for a snappy feel.
    setHistory((list) => list.filter((it) => it.session_id !== id));
    try {
      await deletePastSession(id);
    } catch {
      // If it failed, reload the real list so the UI stays accurate.
      try { setHistory(await getHistory()); } catch {}
    }
    // If you were viewing the session you just deleted, start fresh.
    if (viewingPast) newChat();
  }

  async function openEdit() {
    setEditOpen(true);
    setEditLoading(true);
    try {
      setEditBrief(await getBrief(sessionId));
    } catch {
      setEditBrief(null);
    } finally {
      setEditLoading(false);
    }
  }

  async function applyEdit(updates) {
    // Optimistic update so toggles feel instant.
    setEditBrief((b) => ({ ...b, ...updates }));
    try {
      const res = await updateBriefFields(sessionId, updates);
      setEditBrief(res.brief);
    } catch {
      // On failure, reload the true brief.
      try { setEditBrief(await getBrief(sessionId)); } catch {}
    }
  }

  async function editUploadLogo(file) {
    setEditBusy(true);
    try {
      await uploadLogo(sessionId, file);
      setEditBrief(await getBrief(sessionId));
    } catch {
      /* ignore; brief stays as-is */
    } finally {
      setEditBusy(false);
    }
  }

  async function editUploadVideo(file) {
    setEditBusy(true);
    try {
      await uploadVideo(sessionId, file);
      setEditBrief(await getBrief(sessionId));
    } catch {
      /* ignore */
    } finally {
      setEditBusy(false);
    }
  }

  async function editRemoveVideo(url) {
    setEditBusy(true);
    try {
      const res = await removeVideo(sessionId, url);
      setEditBrief(res.brief);
    } catch {
      try { setEditBrief(await getBrief(sessionId)); } catch {}
    } finally {
      setEditBusy(false);
    }
  }

  return (
    <div className="h-[100dvh] w-full bg-gradient-to-br from-slate-100 to-slate-200 flex">
      {/* History panel */}
      <HistoryPanel
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        items={history}
        loading={historyLoading}
        onSelect={selectPast}
        onDelete={deleteHistory}
      />
      <EditPanel
        open={editOpen}
        onClose={() => setEditOpen(false)}
        brief={editBrief}
        loading={editLoading}
        onUpdate={applyEdit}
        onUploadLogo={editUploadLogo}
        onUploadVideo={editUploadVideo}
        onRemoveVideo={editRemoveVideo}
        busy={editBusy}
      />
      {/* Chat area */}
      <div className="flex-1 flex items-stretch justify-center sm:items-center sm:p-4 min-w-0">
        <div className="flex flex-col w-full h-full sm:h-[90vh] sm:max-w-2xl bg-white sm:rounded-3xl shadow-xl overflow-hidden">
          {/* Header */}
          <header className="bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 px-4 sm:px-6 py-4 flex items-center gap-3">
            <button
              onClick={historyOpen ? () => setHistoryOpen(false) : openHistory}
              className="h-9 w-9 rounded-lg hover:bg-white/15 flex items-center justify-center text-white text-lg"
              title="Chat history"
            >
              ☰
            </button>
            <div className="h-10 w-10 rounded-full bg-white/15 ring-1 ring-white/30 flex items-center justify-center text-xl">
              😈
            </div>
            <div className="flex-1 min-w-0">
              <h1 className="text-white text-lg sm:text-xl font-semibold leading-tight">Lucifer</h1>
              <div className="flex items-center gap-1.5 text-violet-100 text-xs">
                <span className="h-2 w-2 rounded-full bg-emerald-400 inline-block" />
                {viewingPast ? "viewing past session" : "AI ad strategist"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {(done || viewingPast) && sessionId && (
                <button
                  onClick={openEdit}
                  className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-medium"
                >
                  📝 Edit
                </button>
              )}
              <button
                onClick={newChat}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white text-sm font-medium"
              >
                + New
              </button>
            </div>
          </header>

          {/* Messages */}
          <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-4 sm:py-6 bg-slate-50">
            {messages.map((m, i) => (
              <MessageBubble key={i} role={m.role} text={m.text} />
            ))}
            {loading && <TypingIndicator />}
            <div ref={bottomRef} />
          </main>

          {/* Input (hidden while viewing a past, read-only session) */}
          <footer className="border-t border-slate-200 bg-white px-3 sm:px-6 py-3 sm:py-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            {viewingPast ? (
              <div className="text-center text-slate-500 text-sm py-1">
                You're viewing a past session.{" "}
                <button onClick={newChat} className="text-violet-600 font-medium hover:underline">
                  Start a new chat
                </button>
              </div>
            ) : (
              <InputArea
              fieldType={fieldType}
              options={options}
              flagged={flagged}
              loading={loading}
              done={done}
              onSend={onSend}
              onChoose={onChoose}
              onUploadLogo={onUploadLogo}
              onUploadVideo={onUploadVideo}
              onDoneVideos={onDoneVideos}
              onProceed={onProceed}
              onReenter={onReenter}
              onSendBriefWithPdf={onSendBriefWithPdf}
            />
            )}
          </footer>
          
        </div>
      </div>
    </div>
  );
}