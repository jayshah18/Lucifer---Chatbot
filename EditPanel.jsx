import { useEffect, useState } from "react";

const API_ORIGIN = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/api$/, "");

// Clean iOS-style toggle. Knob stays comfortably inside the track.
function Toggle({ icon, label, value, onChange }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition rounded-xl">
      <span className="flex items-center gap-2.5 text-sm text-slate-700">
        <span className="text-base">{icon}</span>
        {label}
      </span>
      <button
        onClick={() => onChange(!value)}
        role="switch"
        aria-checked={value}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ${
          value ? "bg-violet-600" : "bg-slate-300"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow-sm transition-transform duration-200 ${
            value ? "translate-x-6" : "translate-x-1"
          }`}
        />
      </button>
    </div>
  );
}

// Custom-styled dropdown (matches the rest of the UI).
function Select({ icon, label, value, options, onChange }) {
  return (
    <div className="flex items-center justify-between px-4 py-3 hover:bg-slate-50 transition rounded-xl">
      <span className="flex items-center gap-2.5 text-sm text-slate-700">
        <span className="text-base">{icon}</span>
        {label}
      </span>
      <div className="relative">
        <select
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none text-sm font-medium text-slate-700 bg-slate-100 border border-slate-200 rounded-lg pl-3 pr-8 py-1.5 cursor-pointer hover:bg-slate-200 focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs">▼</span>
      </div>
    </div>
  );
}

// Editable text field with Edit / Save.
function EditableText({ icon, label, value, onSave }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || "");

  useEffect(() => { setDraft(value || ""); }, [value]);

  return (
    <div className="px-4 py-3">
      <div className="flex items-center justify-between mb-1.5">
        <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
          <span className="text-base">{icon}</span>
          {label}
        </span>
        {!editing ? (
          <button onClick={() => setEditing(true)}
            className="text-xs text-violet-600 font-semibold hover:text-violet-800 transition">
            Edit
          </button>
        ) : (
          <div className="flex gap-2">
            <button onClick={() => { onSave(draft); setEditing(false); }}
              className="text-xs text-white bg-violet-600 rounded-md px-2.5 py-1 font-medium hover:bg-violet-700 transition">
              Save
            </button>
            <button onClick={() => { setDraft(value || ""); setEditing(false); }}
              className="text-xs text-slate-500 hover:text-slate-700 transition">
              Cancel
            </button>
          </div>
        )}
      </div>
      {!editing ? (
        <p className="text-sm text-slate-500 leading-relaxed whitespace-pre-wrap pl-[26px]">{value || "—"}</p>
      ) : (
        <textarea
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={3}
          autoFocus
          className="w-full text-sm border border-slate-300 rounded-lg px-3 py-2 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 transition"
        />
      )}
    </div>
  );
}

export default function EditPanel({ open, onClose, brief, loading, onUpdate, onUploadLogo, onUploadVideo, onRemoveVideo, busy }) {
  const set = (field, value) => onUpdate({ [field]: value });

  return (
    <>
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 z-40 transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />
      <aside
        className={`fixed z-50 top-0 right-0 h-full w-full sm:w-[400px] bg-slate-50 shadow-2xl flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "translate-x-full"
        }`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-5 py-4 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-white text-lg leading-tight">Review &amp; Edit</h2>
            <p className="text-violet-100 text-xs">Changes save automatically</p>
          </div>
          <button onClick={onClose}
            className="h-8 w-8 rounded-lg hover:bg-white/15 text-white text-2xl leading-none flex items-center justify-center transition">
            ×
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
          {loading || !brief ? (
            <p className="text-sm text-slate-400 py-4 text-center">Loading…</p>
          ) : (
            <>
              {/* Details card */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden divide-y divide-slate-100">
                <h3 className="px-4 pt-3 pb-1 text-[11px] uppercase tracking-wider text-slate-400 font-bold">Details</h3>
                <EditableText icon="🏷️" label="Product name" value={brief.product_name} onSave={(v) => set("product_name", v)} />
                <EditableText icon="📝" label="Summary" value={brief.brief_summary} onSave={(v) => set("brief_summary", v)} />
                <EditableText icon="📌" label="Selling point" value={brief.selling_point} onSave={(v) => set("selling_point", v)} />
                <EditableText icon="🎯" label="Goals & outcomes" value={brief.goals_outcomes} onSave={(v) => set("goals_outcomes", v)} />
                <EditableText icon="😣" label="Customer pain points" value={brief.customer_pain_points} onSave={(v) => set("customer_pain_points", v)} />
              </section>

              {/* Options card */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-1.5">
                <h3 className="px-2.5 pt-2 pb-1 text-[11px] uppercase tracking-wider text-slate-400 font-bold">Options</h3>
                <Toggle icon="🎙️" label="AI voice-over" value={brief.ai_voiceover_enabled} onChange={(v) => set("ai_voiceover_enabled", v)} />
                <Toggle icon="🎞️" label="Synthetic clip" value={brief.synthetic_clip_enabled} onChange={(v) => set("synthetic_clip_enabled", v)} />
                <Toggle icon="💬" label="Auto captions" value={brief.auto_captions} onChange={(v) => set("auto_captions", v)} />
                <Toggle icon="🎵" label="Background music" value={brief.background_music} onChange={(v) => set("background_music", v)} />
                <Select icon="📐" label="Aspect ratio" value={brief.aspect_ratio}
                  options={[{ label: "Vertical", value: "vertical" }, { label: "Horizontal", value: "horizontal" }]}
                  onChange={(v) => set("aspect_ratio", v)} />
                <Select icon="⏩" label="Speed" value={brief.speed}
                  options={[{ label: "Normal", value: "normal" }, { label: "5% Faster", value: "faster_5" }]}
                  onChange={(v) => set("speed", v)} />
              </section>
              {/* Media card */}
              <section className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden p-4 space-y-4">
                <h3 className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">Media</h3>

                {/* Brand logo */}
                <div>
                  <div className="flex items-center gap-2.5 text-sm font-medium text-slate-700 mb-2">
                    <span className="text-base">🖼️</span> Brand logo
                  </div>
                  <div className="flex items-center gap-3">
                    {brief.brand_outro_logo_url ? (
                      <img
                        src={API_ORIGIN + brief.brand_outro_logo_url}
                        alt="logo"
                        className="h-14 w-14 rounded-lg object-cover border border-slate-200 bg-slate-50"
                      />
                    ) : (
                      <div className="h-14 w-14 rounded-lg border border-dashed border-slate-300 flex items-center justify-center text-slate-300 text-xs">
                        none
                      </div>
                    )}
                    <label className="inline-flex items-center px-3 py-2 rounded-lg bg-violet-50 text-violet-700 text-sm font-medium cursor-pointer hover:bg-violet-100 transition">
                      {brief.brand_outro_logo_url ? "Replace logo" : "Upload logo"}
                      <input type="file" accept="image/*" className="hidden"
                        onChange={(e) => e.target.files[0] && onUploadLogo(e.target.files[0])} />
                    </label>
                  </div>
                </div>

                {/* Videos */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="flex items-center gap-2.5 text-sm font-medium text-slate-700">
                      <span className="text-base">🎬</span> Videos
                    </span>
                    <label className="inline-flex items-center px-3 py-1.5 rounded-lg bg-violet-50 text-violet-700 text-xs font-medium cursor-pointer hover:bg-violet-100 transition">
                      + Add video
                      <input type="file" accept="video/*" className="hidden"
                        onChange={(e) => { if (e.target.files[0]) { onUploadVideo(e.target.files[0]); e.target.value = ""; } }} />
                    </label>
                  </div>

                  {(brief.source_videos || []).length === 0 ? (
                    <p className="text-sm text-slate-400 pl-[26px]">No videos added.</p>
                  ) : (
                    <ul className="space-y-1.5">
                      {(brief.source_videos || []).map((v) => (
                        <li key={v.url} className="flex items-center justify-between bg-slate-50 rounded-lg px-3 py-2">
                          <span className="text-sm text-slate-600 truncate mr-2">🎞️ {v.name || "video"}</span>
                          <button onClick={() => onRemoveVideo(v.url)}
                            className="text-xs text-red-500 hover:text-red-700 font-medium shrink-0">
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {busy && <p className="text-xs text-violet-500">Uploading…</p>}
              </section>
            </>
          )}
        </div>
      </aside>
    </>
  );
}