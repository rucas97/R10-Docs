'use client';
import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Send, Loader2, FolderKanban, ChevronDown } , Menu, X } from 'lucide-react';
import { ProjectSidebar, type ProjectFile } from './ProjectSidebar';
import { AddFileModal } from './AddFileModal';
import { ProjectMessageRow, type PMsg } from './ProjectMessage';

type Chat = { id: string; title: string; file_name: string | null; page_count: number | null };

export function ProjectChatClient({
  project, initialFiles, initialMessages, availableChats,
}: {
  project: { id: string; name: string; summary: string | null };
  initialFiles: ProjectFile[];
  initialMessages: PMsg[];
  availableChats: Chat[];
}) {
  const [files, setFiles] = useState<ProjectFile[]>(initialFiles);
  const [messages, setMessages] = useState<PMsg[]>(initialMessages);
  const [projectSummary, setProjectSummary] = useState(project.summary || '');
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [generalModal, setGeneralModal] = useState<{ q: string, loading: boolean } | null>(null);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  
  const fetchGeneralAnswer = async (question: string) => {
    setGeneralModal({ q: question, loading: true });
    try {
      const res = await fetch(`/api/projects/${project.id}/messages/general`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question }),
      });
      const data = await res.json();
      if (data.message) {
        setMessages(prev => [...prev, data.message]);
      }
    } catch (e) {
      alert('خطا در دریافت پاسخ');
    } finally {
      setGeneralModal(null);
    }
  };

  const send = async () => {
    if (!text.trim() || sending) return;
    const content = text.trim();
    setText('');
    const tempId = `tmp-${Date.now()}`;
    setMessages(prev => [...prev, {
      id: tempId, role: 'user', content, created_at: new Date().toISOString(), _local: 'sending',
    }]);
    setSending(true);
    try {
      const res = await fetch(`/api/projects/${project.id}/messages`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      if (!res.ok) throw new Error();
      const data = await res.json();
      setMessages(prev => [
        ...prev.filter(m => m.id !== tempId),
        data.userMessage,
        data.assistantMessage,
      ]);
    } catch {
      setMessages(prev => prev.map(m => m.id === tempId ? { ...m, _local: 'failed' } : m));
    } finally {
      setSending(false);
    }
  };

  const onUploaded = (result: { file: any; systemMessage: any; projectSummary: string }) => {
    setFiles(prev => [...prev, result.file]);
    if (result.systemMessage) setMessages(prev => [...prev, result.systemMessage]);
    if (result.projectSummary) setProjectSummary(result.projectSummary);
  };

  const deleteFile = async (fileId: string) => {
    if (!confirm('این فایل حذف شود؟')) return;
    const res = await fetch(`/api/projects/${project.id}/files/${fileId}`, { method: 'DELETE' });
    if (res.ok) setFiles(prev => prev.filter(f => f.id !== fileId));
    else alert('حذف ناموفق');
  };

  return (
    <div className="flex h-[100dvh] overflow-hidden bg-surface-canvas dark:bg-surface-canvasDark" dir="rtl">
      
      {mobileSidebarOpen && (
        <div className="fixed inset-0 z-[900] bg-black/50 lg:hidden" onClick={() => setMobileSidebarOpen(false)} />
      )}
      <aside className={`fixed inset-y-0 right-0 z-[950] w-72 bg-white dark:bg-surface-canvasDark border-l border-neutral-200 dark:border-neutral-800 overflow-hidden flex flex-col transition-transform duration-300 lg:relative lg:translate-x-0 ${mobileSidebarOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="lg:hidden p-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <span className="text-sm font-bold">فایل‌های پروژه</span>
          <button onClick={() => setMobileSidebarOpen(false)} className="p-1 text-neutral-500"><X className="w-5 h-5"/></button>
        </div>
        <div className="p-3 border-b border-neutral-200 dark:border-neutral-800">
          <Link href="/projects" className="flex items-center gap-2 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white mb-2">
            <ArrowRight className="w-3.5 h-3.5" /> همه پروژه‌ها
          </Link>
          <div className="flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-gold-500" />
            <h2 className="text-sm font-black text-neutral-900 dark:text-white truncate">{project.name}</h2>
          </div>
        </div>
        <ProjectSidebar files={files} onAdd={() => setShowModal(true)} onDelete={deleteFile} />
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden min-w-0">
        <header className="h-14 flex items-center justify-between px-4 border-b border-neutral-200 dark:border-neutral-800 bg-white/80 dark:bg-surface-canvasDark/80 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-3">
            <button onClick={() => setMobileSidebarOpen(true)} className="lg:hidden p-1.5 -mr-1.5 text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/projects" className="flex items-center gap-1.5 text-xs text-neutral-500 hover:text-neutral-900 dark:hover:text-white">
              <ArrowRight className="w-3.5 h-3.5" /> بازگشت
            </Link>
          </div>
          <div className="flex items-center gap-2">
            <FolderKanban className="w-4 h-4 text-gold-500" />
            <span className="text-xs font-bold text-neutral-900 dark:text-white truncate max-w-[200px]">{project.name}</span>
          </div>
          <span className="text-[11px] text-neutral-400">{files.length} فایل</span>
        </header>

        {projectSummary && files.length > 0 && (
          <div className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-[#0A0A0A]">
            <button onClick={() => setSummaryOpen(o => !o)} className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-neutral-700 dark:text-neutral-200">
              <span className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 rounded-full bg-gold-500" />
                خلاصه پروژه
              </span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${summaryOpen ? 'rotate-180' : ''}`} />
            </button>
            {summaryOpen && (
              <div className="px-4 pb-3 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400 whitespace-pre-wrap">
                {projectSummary}
              </div>
            )}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-neutral-50 dark:bg-[#0A0A0A]">
          {messages.length === 0 && files.length === 0 && (
            <div className="text-center py-16 px-4">
              <FolderKanban className="w-12 h-12 text-neutral-400 mx-auto mb-3" />
              <p className="text-sm font-bold text-neutral-700 dark:text-neutral-300 mb-1">پروژه خالی است</p>
              <p className="text-xs text-neutral-500 mb-4">برای شروع، چند فایل اضافه کنید و سوالات خود را بپرسید.</p>
              <button onClick={() => setShowModal(true)} className="px-5 py-2.5 rounded-xl bg-gold-500 text-black text-xs font-bold">افزودن فایل</button>
            </div>
          )}
          {messages.map(m => (
            <div key={m.id}>
              <ProjectMessageRow message={m} />
              {m.content.includes('این سوال در اسناد پروژه یافت نشد') && (
                <div className="flex justify-end mt-1 pr-2">
                  <button onClick={() => {
                    const idx = messages.findIndex(x => x.id === m.id);
                    const q = idx > 0 ? messages[idx - 1].content : 'پاسخ عمومی';
                    fetchGeneralAnswer(q);
                  }} className="text-[11px] text-brand-cobalt hover:underline">
                    مشاهده پاسخ عمومی Docwize 🌐
                  </button>
                </div>
              )}
            </div>
          ))}
          {sending && (
            <div className="flex justify-end">
              <div className="bg-brand-cobalt text-white rounded-2xl px-3 py-2 text-xs flex items-center gap-2">
                <Loader2 className="w-3 h-3 animate-spin" /> در حال پاسخ...
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717]">
          <div className="p-2 flex items-end gap-2">
            <textarea
              value={text}
              onChange={e => {
                setText(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.min(e.target.scrollHeight, 96) + 'px';
              }}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder="از فایل‌های پروژه بپرسید..."
              rows={1}
              disabled={sending}
              className="flex-1 bg-neutral-100 dark:bg-neutral-800 border border-transparent focus:border-brand-cobalt rounded-xl px-3 py-2 text-xs outline-none text-neutral-900 dark:text-white resize-none max-h-24 min-h-[36px] disabled:opacity-50"
            />
            <button onClick={send} disabled={sending || !text.trim()}
              className="w-10 h-9 shrink-0 rounded-xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white flex items-center justify-center transition disabled:opacity-50">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      </main>

      
      {generalModal && (
        <div className="fixed inset-0 z-[99999] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => setGeneralModal(null)} />
          <div className="relative w-full max-w-md bg-white dark:bg-[#171717] text-neutral-900 dark:text-white border border-neutral-200 dark:border-neutral-800 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-sm font-bold mb-4">پاسخ عمومی Docwize</h3>
            <p className="text-xs text-neutral-500 mb-4">{generalModal.q}</p>
            {generalModal.loading ? (
              <div className="flex justify-center py-4"><Loader2 className="w-6 h-6 animate-spin text-brand-cobalt" /></div>
            ) : (
              <div className="text-sm leading-relaxed whitespace-pre-wrap max-h-[60vh] overflow-y-auto">
                {/* The answer is automatically added to the chat via API, but we can also show a confirmation here */}
                پاسخ به چت شما اضافه شد. لطفاً پنجره را ببندید.
              </div>
            )}
            <button onClick={() => setGeneralModal(null)} className="mt-6 w-full py-2.5 rounded-xl bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-900 dark:text-white text-xs font-bold transition">بستن</button>
          </div>
        </div>
      )}

      {showModal && (
        <AddFileModal
          projectId={project.id}
          availableChats={availableChats}
          onClose={() => setShowModal(false)}
          onUploaded={onUploaded}
        />
      )}
    </div>
  );
}
