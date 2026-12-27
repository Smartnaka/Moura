import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { X } from 'lucide-react';
import { ProDriversLogo } from '../ProDriversLogo';
import { WorkspaceNavList, type WorkspaceNavListProps } from './DashboardSidebar';

export interface MobileNavigationProps extends WorkspaceNavListProps {
  id: string;
  open: boolean;
  onClose: () => void;
  triggerRef?: React.RefObject<HTMLButtonElement | null>;
}

export function MobileNavigation({
  id,
  open,
  onClose,
  triggerRef,
  ...navProps
}: MobileNavigationProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Close drawer on Escape and restore focus to trigger
  useEffect(() => {
    if (!open) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      onClose();
      triggerRef?.current?.focus();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose, triggerRef]);

  // Lock body scroll and focus close button when drawer opens
  useEffect(() => {
    if (!open) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Close mobile drawer when switching to desktop viewport
  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)');
    function handleMediaChange(event: MediaQueryListEvent) {
      if (event.matches) {
        onClose();
      }
    }
    mediaQuery.addEventListener('change', handleMediaChange);
    return () => mediaQuery.removeEventListener('change', handleMediaChange);
  }, [onClose]);

  if (!open) return null;

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="Workspace navigation menu"
      className="fixed inset-0 z-50 flex lg:hidden"
    >
      <div
        aria-hidden="true"
        className="fixed inset-0 bg-[var(--pd-ink)]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <aside className="relative z-10 flex w-72 max-w-[85vw] flex-col border-r border-[var(--pd-border)] bg-[var(--pd-surface)] shadow-xl">
        <div className="flex h-16 items-center justify-between border-b border-[var(--pd-border)] px-4">
          <Link
            to="/"
            aria-label="ProDrivers home"
            onClick={onClose}
            className="inline-flex items-center rounded-lg py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] focus-visible:ring-offset-2"
          >
            <ProDriversLogo />
          </Link>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={() => {
              onClose();
              triggerRef?.current?.focus();
            }}
            className="flex h-11 w-11 items-center justify-center rounded-lg text-[var(--pd-ink-muted)] hover:bg-[var(--pd-surface-muted)] hover:text-[var(--pd-ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--pd-primary)] cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <WorkspaceNavList {...navProps} onItemSelect={onClose} />
      </aside>
    </div>
  );
}
