import React, { useRef, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { AdvisorChatMessage } from '../../types/aiAdvisor';
import { useForestGuard } from '../../context/ForestGuardContext';

interface AdvisorChatPanelProps {
  targetId: string;
  messages: AdvisorChatMessage[];
  isSending: boolean;
  onSendMessage: (text: string) => void;
}

export const AdvisorChatPanel: React.FC<AdvisorChatPanelProps> = ({
  targetId,
  messages,
  isSending,
  onSendMessage,
}) => {
  const { t } = useForestGuard();
  const [draft, setDraft] = useState('');
  const listRef = useRef<HTMLDivElement | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || isSending) return;
    setDraft('');
    onSendMessage(text);
    requestAnimationFrame(() => {
      listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
    });
  };

  return (
    <aside className="flex flex-col rounded-2xl border border-slate-200/80 bg-white dark:border-slate-800 dark:bg-[#121D17] lg:sticky lg:top-20 lg:h-[calc(100vh-7rem)]">
      <div className="border-b border-slate-100 p-4 dark:border-slate-800">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <MessageSquare className="h-4 w-4 text-[#287A4B]" />
            <h2 className="text-sm font-semibold text-[#17251D] dark:text-white">
              {t.aiAdvisorUi.chatTitle}
            </h2>
          </div>
          <span className="font-mono text-[11px] font-medium text-[#287A4B] dark:text-[#74C69D]">
            {targetId}
          </span>
        </div>
        <p className="mt-1 text-[11px] text-[#64748B] dark:text-slate-400">
          {t.aiAdvisorUi.chatSub}
        </p>
      </div>

      {/* Messages Feed */}
      <div
        ref={listRef}
        className="flex-1 space-y-3 overflow-y-auto p-4 min-h-[260px] max-h-[460px] lg:max-h-none"
      >
        {messages.length === 0 ? (
          <div className="space-y-4 py-2">
            <p className="text-xs leading-relaxed text-[#64748B] dark:text-slate-400">
              {t.aiAdvisorUi.chatEmpty}
            </p>
            <div>
              <div className="mb-2 text-[11px] font-semibold text-[#17251D] dark:text-white">
                {t.aiAdvisorUi.suggestedQuestionsLabel}
              </div>
              <div className="space-y-1.5">
                {t.aiAdvisorUi.suggestedQuestions.map((q, idx) => (
                  <button
                    key={idx}
                    type="button"
                    disabled={isSending}
                    onClick={() => onSendMessage(q)}
                    className="w-full rounded-xl border border-slate-200/80 bg-[#F7F8F7] px-3 py-2 text-left text-xs leading-snug text-[#17251D] transition-colors hover:border-[#287A4B] hover:bg-[#E8F5EC]/60 disabled:opacity-50 dark:border-slate-800 dark:bg-[#192820] dark:text-slate-200 dark:hover:border-[#287A4B]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${
                msg.role === 'user' ? 'items-end' : 'items-start'
              }`}
            >
              <div
                className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed whitespace-pre-line ${
                  msg.role === 'user'
                    ? 'bg-[#163D2B] text-white'
                    : 'border border-slate-200/80 bg-[#F7F8F7] text-[#17251D] dark:border-slate-800 dark:bg-[#192820] dark:text-slate-100'
                }`}
              >
                {msg.content}
              </div>
              <div className="mt-1 flex items-center gap-1.5 px-1 text-[10px] text-[#64748B] dark:text-slate-400">
                <span className="font-mono tabular-nums">{msg.timestamp}</span>
                {msg.provider && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {msg.provider === 'gemini'
                        ? t.aiAdvisorUi.geminiActiveBadge
                        : t.aiAdvisorUi.fallbackBadge}
                    </span>
                  </>
                )}
              </div>
            </div>
          ))
        )}

        {isSending && (
          <div className="flex items-start">
            <div className="rounded-2xl border border-slate-200/80 bg-[#F7F8F7] px-3.5 py-2.5 text-xs text-[#64748B] dark:border-slate-800 dark:bg-[#192820] dark:text-slate-300">
              {t.aiAdvisorUi.analyzingBtn}
            </div>
          </div>
        )}
      </div>

      {/* Quick Prompts strip when conversation already started */}
      {messages.length > 0 && (
        <div className="border-t border-slate-100 px-3 py-2 dark:border-slate-800">
          <div className="flex gap-1.5 overflow-x-auto pb-0.5">
            {t.aiAdvisorUi.suggestedQuestions.slice(0, 2).map((q, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isSending}
                onClick={() => onSendMessage(q)}
                className="max-w-[210px] shrink-0 truncate rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-[#64748B] transition-colors hover:border-[#287A4B] hover:text-[#17251D] dark:border-slate-700 dark:text-slate-400 dark:hover:text-white"
                title={q}
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 border-t border-slate-100 p-3 dark:border-slate-800"
      >
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t.aiAdvisorUi.chatPlaceholder}
          disabled={isSending}
          className="min-h-[40px] flex-1 rounded-xl border border-slate-200 bg-[#F7F8F7] px-3 text-xs text-[#17251D] focus:border-[#287A4B] focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-[#192820] dark:text-white"
        />
        <button
          type="submit"
          disabled={isSending || !draft.trim()}
          aria-label={t.aiAdvisorUi.chatSendBtn}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#163D2B] text-white transition-colors hover:bg-[#287A4B] disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </aside>
  );
};
