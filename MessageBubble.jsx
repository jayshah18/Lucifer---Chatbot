export default function MessageBubble({ role, text }) {
  const isUser = role === "user";

  if (isUser) {
    return (
      <div className="flex justify-end mb-3 msg-enter">
        <div className="max-w-[85%] sm:max-w-[75%] bg-gradient-to-br from-violet-600 to-indigo-600 text-white rounded-2xl rounded-tr-sm px-4 py-2.5 text-[0.95rem] leading-relaxed shadow-sm whitespace-pre-wrap">
          {text}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 mb-3 msg-enter">
      <div className="shrink-0 h-8 w-8 rounded-full bg-gradient-to-br from-violet-500 to-indigo-600 flex items-center justify-center text-sm shadow-sm mt-0.5">
        😈
      </div>
      <div className="max-w-[85%] sm:max-w-[75%] bg-white text-slate-800 border border-slate-200 rounded-2xl rounded-tl-sm px-4 py-2.5 text-[0.95rem] leading-relaxed shadow-sm whitespace-pre-wrap">
        {text}
      </div>
    </div>
  );
}