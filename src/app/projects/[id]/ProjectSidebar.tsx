'use client';
import { FileText, Image as ImageIcon, Table2, FileSpreadsheet, File, Trash2, ChevronDown, ChevronUp, Plus } from 'lucide-react';
import { useState } from 'react';

export type ProjectFile = {
  id: string;
  file_name: string;
  file_type: string | null;
  file_size: number | null;
  mime_type: string | null;
  summary: string | null;
  source: string;
  public_url?: string | null;
};

function icon(type: string | null | undefined) {
  const t = (type || '').toLowerCase();
  if (t === 'pdf') return FileText;
  if (t === 'doc' || t === 'docx') return File;
  if (t === 'xls' || t === 'xlsx') return FileSpreadsheet;
  if (t === 'ppt' || t === 'pptx') return File;
  if (['jpg','jpeg','png','webp','gif','bmp'].includes(t)) return ImageIcon;
  if (t === 'csv') return Table2;
  return FileText;
}

function fmtSize(bytes: number | null | undefined) {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function ProjectSidebar({ files, onAdd, onDelete }: {
  files: ProjectFile[];
  onAdd: () => void;
  onDelete: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-neutral-200 dark:border-neutral-800">
        <button onClick={onAdd}
          className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-sm font-bold transition">
          <Plus className="w-4 h-4" /> افزودن فایل
        </button>
      </div>

      <div className="px-3 pt-4 pb-2">
        <p className="text-[10px] font-black text-neutral-400">فایل‌های پروژه ({files.length})</p>
      </div>

      <div className="flex-1 overflow-y-auto px-2 pb-3 space-y-1">
        {files.length === 0 ? (
          <p className="text-[11px] text-neutral-500 text-center py-8 px-3">هنوز فایلی اضافه نشده.</p>
        ) : files.map(f => {
          const Icon = icon(f.file_type);
          const open = !!expanded[f.id];
          return (
            <div key={f.id} className="group bg-white dark:bg-[#171717] border border-neutral-200 dark:border-neutral-800 rounded-xl">
              <div className="flex items-center gap-2 p-2.5">
                <div className="w-8 h-8 shrink-0 rounded-lg bg-neutral-100 dark:bg-neutral-800 flex items-center justify-center">
                  <Icon className="w-4 h-4 text-neutral-500" />
                </div>
                <button onClick={() => setExpanded(e => ({ ...e, [f.id]: !open }))} className="flex-1 min-w-0 text-right">
                  <p className="text-xs font-bold text-neutral-900 dark:text-white truncate">{f.file_name}</p>
                  <p className="text-[10px] text-neutral-400">{fmtSize(f.file_size)} {f.source === 'chat' ? '• از گفتگو' : ''}</p>
                </button>
                <button onClick={() => setExpanded(e => ({ ...e, [f.id]: !open }))}
                  className="w-6 h-6 rounded flex items-center justify-center text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800">
                  {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>
                <button onClick={() => onDelete(f.id)} title="حذف"
                  className="w-6 h-6 rounded flex items-center justify-center text-neutral-400 hover:text-rose-500 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition">
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
              {open && f.summary && (
                <div className="px-3 pb-3 text-[11px] leading-relaxed text-neutral-600 dark:text-neutral-400 border-t border-neutral-100 dark:border-neutral-800 pt-2">
                  {f.summary}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
