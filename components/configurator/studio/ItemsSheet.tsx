"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { RoomItemsList } from "@/components/configurator/RoomItemsList";
import type { DesignState, RoomPack } from "@/lib/configurator/schema";
import type { RoomTarget } from "@/components/configurator/rooms/ProceduralMaterials";
import { copy } from "@/lib/copy";
import { getStudioGlass } from "./studioGlass";

type ItemsSheetProps = {
  open: boolean;
  room: RoomPack;
  state: DesignState;
  selectedTarget: RoomTarget | null;
  isDark: boolean;
  onSelectTarget: (target: RoomTarget) => void;
  onClose: () => void;
};

/**
 * Accessible slide-over frosted-glass sheet hosting `RoomItemsList`.
 * Keeps the 3D canvas 100% uncluttered while preserving full keyboard/screen-reader
 * parity via both the "Items" toolbar pill and the `#room-items-list` skip-link.
 */
export function ItemsSheet({
  open,
  room,
  state,
  selectedTarget,
  isDark,
  onSelectTarget,
  onClose,
}: ItemsSheetProps) {
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const glass = getStudioGlass(isDark);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(() => {
      closeBtnRef.current?.focus();
    });
    return () => cancelAnimationFrame(raf);
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={copy.viz.panelItems}
      data-surface={isDark ? "dark" : "light"}
      data-lenis-prevent
      onWheel={(e) => e.stopPropagation()}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[rgb(24_4_10_/_0.4)] backdrop-blur-[2px] md:items-stretch md:justify-end md:p-4"
    >
      <div
        className={`glass-surface-strong fixed inset-x-2 bottom-2 flex max-h-[60dvh] flex-col overflow-hidden rounded-3xl md:static md:h-full md:max-h-none md:w-[380px] md:rounded-2xl ${
          isDark ? "text-[var(--ivory-50)]" : "text-[#2A0C16]"
        }`}
      >
        {/* Mobile drag-handle cue */}
        <div className="flex shrink-0 justify-center pt-2.5 pb-1 md:hidden" aria-hidden="true">
          <span
            className={`h-1 w-10 rounded-full ${
              isDark ? "bg-[var(--ivory-50)]/28" : "bg-[#4A0E1E]/22"
            }`}
          />
        </div>

        <div
          className={`flex shrink-0 items-center justify-between gap-3 border-b px-5 py-3 md:py-4 ${glass.divider}`}
        >
          <div className="min-w-0">
            <p className={`font-micro truncate text-[10px] ${glass.muted}`}>{room.name}</p>
            <h2 className={`font-display mt-0.5 truncate text-2xl ${glass.heading}`}>
              {copy.viz.panelItems}
            </h2>
          </div>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close room items"
            className={`inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full border transition-colors ${glass.divider} ${glass.inactivePill}`}
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>

        <div
          data-lenis-prevent
          onWheel={(e) => e.stopPropagation()}
          className="no-scrollbar min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4"
        >
          <RoomItemsList
            room={room}
            state={state}
            selectedTarget={selectedTarget}
            isDark={isDark}
            onSelectTarget={(target) => {
              onSelectTarget(target);
            }}
          />

          <p className={`mt-5 border-t pt-3 text-xs ${glass.divider} ${glass.muted}`}>
            {copy.footer.colourNote}
          </p>
        </div>
      </div>
    </div>
  );
}
