import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X, Info } from 'lucide-react';

export function NexoraLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width="30"
        height="30"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="8" fill="#0F2A2E" />
        <rect x="0.5" y="0.5" width="31" height="31" rx="7.5" stroke="#14B8A6" strokeOpacity="0.5" />
        <circle cx="9.5" cy="22.5" r="2.75" fill="#F59E0B" />
        <circle cx="9.5" cy="9.5" r="2.75" fill="#14B8A6" />
        <circle cx="22.5" cy="9.5" r="2.75" fill="#2DD4BF" />
        <circle cx="22.5" cy="22.5" r="2.75" fill="#14B8A6" />
        <path
          d="M9.5 20V12M11.6 11.4L20.4 20.6M22.5 20V12"
          stroke="#F1F5F4"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
      </svg>
      {!compact && (
        <span className="font-display text-lg font-bold tracking-tight text-[#0F1F1C] dark:text-[#F1F5F4] whitespace-nowrap">
          NEXORA
        </span>
      )}
    </div>
  );
}

const AVATAR_PALETTES = [
  'bg-teal-500/15 text-teal-800 dark:text-teal-300 border-teal-500/30',
  'bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-500/30',
  'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
  'bg-cyan-500/15 text-cyan-800 dark:text-cyan-300 border-cyan-500/30',
  'bg-orange-500/15 text-orange-800 dark:text-orange-300 border-orange-500/30',
];

export function UserAvatar({
  name,
  avatarUrl,
  size = 'md',
}: {
  name: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [avatarUrl]);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) % AVATAR_PALETTES.length;
  }
  const palette = AVATAR_PALETTES[Math.abs(hash) % AVATAR_PALETTES.length];

  const dims =
    size === 'sm'
      ? 'w-8 h-8 text-xs'
      : size === 'lg'
        ? 'w-12 h-12 text-sm'
        : size === 'xl'
          ? 'w-16 h-16 text-lg'
          : 'w-10 h-10 text-xs';

  if (avatarUrl && avatarUrl.trim() && !imgFailed) {
    return (
      <img
        src={avatarUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${dims} rounded-full object-cover border border-slate-200 dark:border-[#24324D] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} ${palette} rounded-full border font-display font-semibold flex items-center justify-center shrink-0 select-none`}
      aria-label={name}
    >
      {initials || 'NX'}
    </div>
  );
}

export interface ToastMessage {
  id: number;
  type: 'success' | 'error' | 'info';
  text: string;
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: number) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-lg border shadow-lg text-sm transition-all ${
            t.type === 'error'
              ? 'bg-white dark:bg-[#182338] border-rose-500/40 text-slate-900 dark:text-[#F4F6FC]'
              : t.type === 'success'
                ? 'bg-white dark:bg-[#182338] border-[#35C9B5]/45 text-slate-900 dark:text-[#F4F6FC]'
                : 'bg-white dark:bg-[#182338] border-[#796BFF]/45 text-slate-900 dark:text-[#F4F6FC]'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          ) : t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#35C9B5] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#796BFF] shrink-0 mt-0.5" />
          )}
          <p className="flex-1 leading-snug text-[13px]">{t.text}</p>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </div>
  );
}
