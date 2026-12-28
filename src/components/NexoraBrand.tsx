import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, X, Info } from 'lucide-react';

export function NexoraLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="inline-flex items-center gap-2.5 shrink-0 select-none">
      <svg
        width="28"
        height="28"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect width="32" height="32" rx="4" className="fill-[#171512] dark:fill-[#F4EFE6]" />
        <path
          d="M9.5 22.5V9.5L22.5 22.5V9.5"
          className="stroke-[#F5F2EC] dark:stroke-[#13110F]"
          strokeWidth="2.4"
          strokeLinecap="square"
          strokeLinejoin="miter"
        />
        <rect x="20" y="7" width="5" height="5" className="fill-[#C84B31] dark:fill-[#E06348]" />
      </svg>
      {!compact && (
        <span className="font-display text-[15px] font-bold tracking-[0.14em] uppercase text-[#171512] dark:text-[#F4EFE6] whitespace-nowrap">
          Nexora
        </span>
      )}
    </div>
  );
}

const AVATAR_PALETTES = [
  'bg-[#C84B31]/12 text-[#A83822] dark:text-[#EE876F] border-[#C84B31]/30',
  'bg-[#2A6F5E]/12 text-[#1F5648] dark:text-[#6EC2A9] border-[#2A6F5E]/30',
  'bg-[#B45309]/12 text-[#92400E] dark:text-[#F3B76B] border-[#B45309]/30',
  'bg-[#3F4A5A]/12 text-[#2F3744] dark:text-[#B8C4D4] border-[#3F4A5A]/30',
  'bg-[#6D4C41]/12 text-[#543A31] dark:text-[#D5B5A9] border-[#6D4C41]/30',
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
      ? 'w-8 h-8 text-[11px]'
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
        className={`${dims} rounded-sm object-cover border border-[#D8D0C4] dark:border-[#352F29] shrink-0`}
      />
    );
  }

  return (
    <div
      className={`${dims} ${palette} rounded-sm border font-mono font-semibold flex items-center justify-center shrink-0 select-none`}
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
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      role="status"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`pointer-events-auto flex items-start gap-3 px-4 py-3 rounded-sm border border-l-[3px] shadow-md text-sm bg-[#FFFDF9] dark:bg-[#1C1916] text-[#171512] dark:text-[#F4EFE6] ${
            t.type === 'error'
              ? 'border-[#D8D0C4] dark:border-[#352F29] border-l-[#B91C1C]'
              : t.type === 'success'
                ? 'border-[#D8D0C4] dark:border-[#352F29] border-l-[#2A6F5E]'
                : 'border-[#D8D0C4] dark:border-[#352F29] border-l-[#C84B31]'
          }`}
        >
          {t.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-[#B91C1C] shrink-0 mt-0.5" />
          ) : t.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-[#2A6F5E] dark:text-[#5BA892] shrink-0 mt-0.5" />
          ) : (
            <Info className="w-4 h-4 text-[#C84B31] dark:text-[#E06348] shrink-0 mt-0.5" />
          )}
          <p className="flex-1 leading-snug text-[13px]">{t.text}</p>
          <button
            type="button"
            onClick={() => onDismiss(t.id)}
            className="text-[#787066] hover:text-[#171512] dark:hover:text-[#F4EFE6] transition-colors p-0.5"
            aria-label="Dismiss notification"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      ))}
    </div>
  );
}
