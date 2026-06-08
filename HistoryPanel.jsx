import { useState } from "react";

export default function HistoryPanel({ open, onClose, items, loading, onSelect, onDelete }) {
  const [confirmId, setConfirmId] = useState(null);

  return (
    <>
      {/* Dark overlay on mobile */}
      <div
        onClick={onClose}
        className={`fixed inset-0 bg-black/40 z-20 transition-opacity sm:hidden ${
          open ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      />

      {/* Sliding panel */}
      <aside
        className={`fixed sm:static z-30 top-0 left-0 h-full w-72 bg-white border-r border-slate-200 flex flex-col transition-transform duration-300 ${
          open ? "translate-x-0" : "-translate-x-full sm:translate-x-0 sm:hidden"
        }`}
      >
        <div className="px-4 py-4 border-b border-slate-200 flex items-center justify-between">
          <h2 className="font-semibold text-slate-800">Chat history</h2>
          <button onClick={onClose} className="sm:hidden text-slate-400 hover:text-slate-600 text-xl leading-none">
            ×
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {loading && <p className="text-sm text-slate-400 px-2 py-3">Loading…</p>}
          {!loading && items.length === 0 && (
            <p className="text-sm text-slate-400 px-2 py-3">No past briefs yet.</p>
          )}

          {items.map((it) => (
            <div
              key={it.session_id}
              className="group relative rounded-xl hover:bg-slate-100 transition mb-1"
            >
              <button
                onClick={() => onSelect(it.session_id)}
                className="w-full text-left px-3 py-2.5 pr-9"
              >
                <div className="text-sm font-medium text-slate-800 truncate">
                  {it.product_name || "Untitled brief"}
                </div>
                <div className="text-xs text-slate-500 truncate">
                  {it.brief_summary || "—"}
                </div>
                <div className="text-[11px] text-slate-400 mt-0.5 flex items-center gap-1.5">
                  {new Date(it.created_at).toLocaleString()}
                  {it.status !== "completed" && (
                    <span className="text-amber-600 bg-amber-50 rounded px-1.5 py-0.5 text-[10px] font-medium">
                      Draft
                    </span>
                  )}
                </div>
              </button>

              {/* Trash icon (appears on hover; always visible on touch) */}
              {confirmId !== it.session_id && (
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setConfirmId(it.session_id);
                  }}
                  title="Delete"
                  className="absolute top-2 right-2 h-7 w-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 sm:opacity-0 sm:group-hover:opacity-100 transition"
                >
                  🗑️
                </button>
              )}

              {/* Inline confirm */}
              {confirmId === it.session_id && (
                <div className="absolute inset-0 bg-white rounded-xl flex items-center justify-between px-3 border border-red-200">
                  <span className="text-xs text-slate-600">Delete this brief?</span>
                  <div className="flex gap-1.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(it.session_id);
                        setConfirmId(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-xs font-medium hover:bg-red-700"
                    >
                      Delete
                    </button>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setConfirmId(null);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-medium hover:bg-slate-200"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </aside>
    </>
  );
}