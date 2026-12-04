'use client';
import { useEffect } from 'react';

export default function DriveCompletePage() {
  useEffect(() => {
    try { window.close(); } catch {}
    setTimeout(() => {
      try { if (!window.closed) window.location.href = '/projects'; } catch {}
    }, 800);
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50 dark:bg-[#0A0A0A]" dir="rtl">
      <div className="text-center">
        <p className="text-sm font-bold text-neutral-700 dark:text-neutral-300">اتصال به Google Drive برقرار شد</p>
        <p className="text-xs text-neutral-500 mt-2">این پنجره به‌زودی بسته می‌شود...</p>
      </div>
    </div>
  );
}
