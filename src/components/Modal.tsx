import type { ReactNode } from 'react';

interface ModalProps {
  title: string;
  children: ReactNode;
  footer?: ReactNode;
  onClose: () => void;
  maxWidthClass?: string;
}

export function Modal({ title, children, footer, onClose, maxWidthClass = 'max-w-lg' }: ModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} max-h-[88vh] flex flex-col rounded-2xl border border-white/25 bg-[#12161e]/95 text-white shadow-2xl overflow-hidden`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="px-5 pt-4 pb-3 border-b border-white/10">
          <h2 className="text-[17px] font-bold leading-snug">{title}</h2>
        </div>
        <div className="px-5 py-3 overflow-y-auto pes-scroll flex-1 text-[14px] text-white/90">
          {children}
        </div>
        {footer && (
          <div className="px-5 py-3 border-t border-white/10 flex flex-wrap items-center justify-end gap-2 bg-black/20">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
