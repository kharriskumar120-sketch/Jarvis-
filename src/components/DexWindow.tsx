import React, { useEffect, useRef, useState } from 'react';
import { Minus, Square, Copy, X } from 'lucide-react';
import type { DexWindowState } from '../types';

interface Props {
  win: DexWindowState;
  isFocused: boolean;
  icon: React.ReactNode;
  workspaceBounds: { width: number; height: number };
  onFocus: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onClose: (id: string) => void;
  onGeometryChange: (
    id: string,
    next: Partial<Pick<DexWindowState, 'x' | 'y' | 'width' | 'height'>>
  ) => void;
  children: React.ReactNode;
}

const MIN_WIDTH = 340;
const MIN_HEIGHT = 280;

export const DexWindow: React.FC<Props> = ({
  win,
  isFocused,
  icon,
  workspaceBounds,
  onFocus,
  onMinimize,
  onToggleMaximize,
  onClose,
  onGeometryChange,
  children,
}) => {
  const [isInteracting, setIsInteracting] = useState(false);
  const dragRef = useRef<{
    type: 'move' | 'resize-e' | 'resize-s' | 'resize-se' | 'resize-w';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const isMobileViewport = workspaceBounds.width > 0 && workspaceBounds.width < 768;
  const effectiveMaximized = win.maximized || isMobileViewport;

  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const op = dragRef.current;
      if (!op) return;
      const dx = e.clientX - op.startX;
      const dy = e.clientY - op.startY;
      const maxW = Math.max(MIN_WIDTH, workspaceBounds.width || window.innerWidth);
      const maxH = Math.max(MIN_HEIGHT, workspaceBounds.height || window.innerHeight - 48);

      if (op.type === 'move') {
        const nextX = Math.max(
          -op.origW + 120,
          Math.min(maxW - 120, op.origX + dx)
        );
        const nextY = Math.max(0, Math.min(maxH - 44, op.origY + dy));
        onGeometryChange(win.id, { x: nextX, y: nextY });
      } else if (op.type === 'resize-e') {
        const nextW = Math.max(MIN_WIDTH, Math.min(maxW - op.origX, op.origW + dx));
        onGeometryChange(win.id, { width: nextW });
      } else if (op.type === 'resize-s') {
        const nextH = Math.max(MIN_HEIGHT, Math.min(maxH - op.origY, op.origH + dy));
        onGeometryChange(win.id, { height: nextH });
      } else if (op.type === 'resize-se') {
        const nextW = Math.max(MIN_WIDTH, Math.min(maxW - op.origX, op.origW + dx));
        const nextH = Math.max(MIN_HEIGHT, Math.min(maxH - op.origY, op.origH + dy));
        onGeometryChange(win.id, { width: nextW, height: nextH });
      } else if (op.type === 'resize-w') {
        const clampedDx = Math.min(op.origW - MIN_WIDTH, Math.max(-op.origX, dx));
        onGeometryChange(win.id, {
          x: op.origX + clampedDx,
          width: op.origW - clampedDx,
        });
      }
    };

    const handlePointerUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        setIsInteracting(false);
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [win.id, workspaceBounds.width, workspaceBounds.height, onGeometryChange]);

  const startDrag = (
    e: React.PointerEvent,
    type: 'move' | 'resize-e' | 'resize-s' | 'resize-se' | 'resize-w'
  ) => {
    if (effectiveMaximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    onFocus(win.id);
    setIsInteracting(true);
    dragRef.current = {
      type,
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
      origW: win.width,
      origH: win.height,
    };
  };

  const clampedX = effectiveMaximized
    ? 0
    : Math.max(0, Math.min(win.x, Math.max(0, workspaceBounds.width - 180)));
  const clampedY = effectiveMaximized
    ? 0
    : Math.max(0, Math.min(win.y, Math.max(0, workspaceBounds.height - 60)));
  const clampedW = effectiveMaximized
    ? workspaceBounds.width || undefined
    : Math.min(win.width, Math.max(MIN_WIDTH, workspaceBounds.width));
  const clampedH = effectiveMaximized
    ? workspaceBounds.height || undefined
    : Math.min(win.height, Math.max(MIN_HEIGHT, workspaceBounds.height));

  return (
    <section
      aria-label={win.title}
      onPointerDown={() => onFocus(win.id)}
      style={
        effectiveMaximized
          ? { zIndex: win.zIndex }
          : {
              left: clampedX,
              top: clampedY,
              width: clampedW,
              height: clampedH,
              zIndex: win.zIndex,
            }
      }
      className={`${
        effectiveMaximized
          ? 'absolute inset-0 rounded-none border-0'
          : 'absolute rounded-2xl border'
      } ${
        win.minimized
          ? 'pointer-events-none opacity-0 scale-95'
          : 'opacity-100 scale-100'
      } ${
        isInteracting ? '' : 'transition-[opacity,transform] duration-150 ease-out'
      } flex flex-col overflow-hidden bg-[var(--bg-app)] text-[var(--text-primary)] ${
        isFocused
          ? 'border-[var(--accent)]/60 shadow-2xl'
          : 'border-[var(--border-subtle)] shadow-xl'
      }`}
    >
      {/* Samsung DeX Window Titlebar */}
      <div
        onPointerDown={(e) => startDrag(e, 'move')}
        onDoubleClick={() => {
          if (!isMobileViewport) onToggleMaximize(win.id);
        }}
        className={`h-10 px-3 flex items-center justify-between gap-2 shrink-0 select-none border-b border-[var(--border-subtle)] ${
          effectiveMaximized ? '' : 'cursor-grab active:cursor-grabbing'
        } ${
          isFocused ? 'bg-[var(--bg-sidebar)]' : 'bg-[var(--bg-surface)]'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="shrink-0 flex items-center justify-center">
            {icon}
          </span>
          <span className="text-xs font-semibold tracking-tight text-[var(--text-primary)] truncate">
            {win.title}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onMinimize(win.id);
            }}
            title="Minimize"
            aria-label={`Minimize ${win.title}`}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer transition-colors"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>

          {!isMobileViewport && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleMaximize(win.id);
              }}
              title={win.maximized ? 'Restore' : 'Maximize'}
              aria-label={win.maximized ? `Restore ${win.title}` : `Maximize ${win.title}`}
              className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer transition-colors"
            >
              {win.maximized ? (
                <Copy className="w-3 h-3" />
              ) : (
                <Square className="w-3 h-3" />
              )}
            </button>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose(win.id);
            }}
            title="Close"
            aria-label={`Close ${win.title}`}
            className="w-7 h-7 rounded-lg inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-white hover:bg-rose-600 cursor-pointer transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Window Content Viewport */}
      <div className="flex-1 min-h-0 overflow-hidden relative">{children}</div>

      {/* Desktop Resize Handles */}
      {!effectiveMaximized && (
        <>
          <div
            onPointerDown={(e) => startDrag(e, 'resize-e')}
            aria-hidden="true"
            className="absolute top-10 bottom-3 right-0 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={(e) => startDrag(e, 'resize-w')}
            aria-hidden="true"
            className="absolute top-10 bottom-3 left-0 w-1.5 cursor-ew-resize"
          />
          <div
            onPointerDown={(e) => startDrag(e, 'resize-s')}
            aria-hidden="true"
            className="absolute left-3 right-3 bottom-0 h-1.5 cursor-ns-resize"
          />
          <div
            onPointerDown={(e) => startDrag(e, 'resize-se')}
            aria-hidden="true"
            className="absolute right-0 bottom-0 w-3.5 h-3.5 cursor-nwse-resize"
          />
        </>
      )}
    </section>
  );
};
