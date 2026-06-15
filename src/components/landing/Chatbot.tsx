// src/components/landing/Chatbot.tsx
"use client";

import { useState } from "react";

export default function Chatbot() {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Floating button */}
      <button
        onClick={() => setOpen(!open)}
        className="fixed bottom-4 right-4 w-12 h-12 bg-cyan-500 rounded-full flex items-center justify-center shadow-lg text-white"
        aria-label="AI 챗봇 토글"
      >
        🤖
      </button>

      {/* Simple chat window */}
      {open && (
        <div className="fixed bottom-24 right-4 w-80 bg-[#0F1629] border border-white/10 rounded-xl shadow-xl p-4">
          <div className="flex justify-between items-center mb-2">
            <h3 className="text-white font-semibold">AI 챗봇</h3>
            <button onClick={() => setOpen(false)} className="text-slate-400 hover:text-white">✕</button>
          </div>
          <div className="text-slate-300 text-sm h-40 overflow-y-auto mb-2">
            {/* Placeholder content */}
            안녕하세요! 보안 관련 질문을 해주세요.
          </div>
          <input
            type="text"
            placeholder="메시지를 입력하세요..."
            className="w-full px-2 py-1 bg-[#050B16] border border-white/20 rounded text-sm text-white focus:outline-none"
          />
        </div>
      )}
    </>
  );
}
