import { useState } from "react";

export default function InputArea({
  fieldType, options, flagged, loading, done,
  onSend, onChoose, onUploadLogo, onUploadVideo, onDoneVideos, onProceed, onReenter, onSendBriefWithPdf,
}) {
  const [text, setText] = useState("");
  const [pdfFile, setPdfFile] = useState(null);

  if (loading) return null;

  if (done) {
    return (
      <div className="text-center text-slate-500 text-sm py-1">
        Brief complete 🎬 — refresh the page to start a new one.
      </div>
    );
  }

  if (flagged) {
    return (
      <div className="flex flex-col gap-2.5">
        <p className="text-sm text-amber-700 font-medium">That didn't look quite right. What would you like to do?</p>
        <div className="flex flex-wrap gap-2">
          <button onClick={onProceed}
            className="px-4 py-2.5 rounded-xl bg-amber-500 text-white text-sm font-medium shadow-sm hover:bg-amber-600 transition">
            Proceed anyway
          </button>
          <button onClick={onReenter}
            className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-medium hover:bg-slate-200 transition">
            Re-enter
          </button>
        </div>
      </div>
    );
  }

  if (fieldType === "choice") {
    return (
      <div className="flex flex-wrap gap-2">
        {options?.map((o) => (
          <button key={String(o.value)} onClick={() => onChoose(o.value, o.label)}
            className="px-4 py-2.5 rounded-full border-2 border-violet-200 text-violet-700 text-sm font-medium hover:bg-violet-600 hover:text-white hover:border-violet-600 transition">
            {o.label}
          </button>
        ))}
      </div>
    );
  }

  if (fieldType === "upload_logo") {
    return (
      <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-sm font-medium cursor-pointer shadow-sm hover:opacity-90 transition">
        🖼️ Choose logo image
        <input type="file" accept="image/*" className="hidden"
          onChange={(e) => e.target.files[0] && onUploadLogo(e.target.files[0])} />
      </label>
    );
  }

  if (fieldType === "upload_video") {
    return (
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-sm font-medium cursor-pointer shadow-sm hover:opacity-90 transition">
          🎬 Add a video
          <input type="file" accept="video/*" className="hidden"
            onChange={(e) => {
              if (e.target.files[0]) { onUploadVideo(e.target.files[0]); e.target.value = ""; }
            }} />
        </label>
        <button onClick={onDoneVideos}
          className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-medium shadow-sm hover:bg-emerald-700 transition">
          I'm done
        </button>
      </div>
    );
  }

  // default: text input (brief + any typed answers)
  const submit = () => {
    const t = text.trim();
    // On the brief step, allow text and/or a PDF.
    if (fieldType === "brief") {
      if (!t && !pdfFile) return;
      onSendBriefWithPdf(t, pdfFile);
      setText("");
      setPdfFile(null);
      return;
    }
    if (!t) return;
    onSend(t);
    setText("");
  };

  return (
    <div className="flex flex-col gap-2">
      {/* Show selected PDF chip on the brief step */}
      {fieldType === "brief" && pdfFile && (
        <div className="flex items-center justify-between bg-violet-50 border border-violet-200 rounded-lg px-3 py-2">
          <span className="text-sm text-violet-700 truncate">📄 {pdfFile.name}</span>
          <button onClick={() => setPdfFile(null)} className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0 ml-2">
            Remove
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* Attach PDF button — only on the brief step */}
        {fieldType === "brief" && (
          <label className="shrink-0 h-[42px] w-[42px] flex items-center justify-center rounded-xl bg-slate-100 text-slate-600 cursor-pointer hover:bg-slate-200 transition" title="Attach a PDF">
            📎
            <input type="file" accept="application/pdf" className="hidden"
              onChange={(e) => { if (e.target.files[0]) { setPdfFile(e.target.files[0]); e.target.value = ""; } }} />
          </label>
        )}

        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submit(); } }}
          placeholder={fieldType === "brief" ? "Describe your product, or attach a PDF…" : "Type your answer…"}
          className="flex-1 resize-none border border-slate-300 rounded-xl px-4 py-2.5 text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-violet-500 focus:border-transparent max-h-32"
        />
        <button onClick={submit}
          className="shrink-0 px-5 py-2.5 rounded-xl bg-gradient-to-br from-violet-600 to-indigo-600 text-white text-sm font-medium shadow-sm hover:opacity-90 transition">
          Send
        </button>
      </div>
    </div>
  );
}