"use client";

import type { DesignState, RoomPack } from "@/lib/configurator/schema";
import { copy } from "@/lib/copy";

type RoomItemsListProps = {
  room: RoomPack;
  state: DesignState;
  selectedTarget: { kind: "slot" | "surface"; id: string } | null;
  onSelectTarget: (target: { kind: "slot" | "surface"; id: string }) => void;
  isDark?: boolean;
};

/**
 * Accessible parallel interface driving the exact same DesignState as the 3D canvas
 * (ACCESSIBILITY-PERFORMANCE.md §4.2, COMPONENTS.md §5.3).
 * Reduced-motion behaviour: focus and selection transitions have no motion.
 */
export function RoomItemsList({
  room,
  state,
  selectedTarget,
  onSelectTarget,
  isDark = false,
}: RoomItemsListProps) {
  const isRenter = state.mode === "renter";
  const mutedText = isDark ? "text-[var(--ivory-50)]/68" : "text-[var(--ink-muted)]";
  const dividerClass = isDark
    ? "divide-[color-mix(in_srgb,var(--gold-400)_20%,transparent)] border-[color-mix(in_srgb,var(--gold-400)_20%,transparent)]"
    : "divide-[rgb(74_14_30_/_0.12)] border-[rgb(74_14_30_/_0.12)]";
  const activeRow = isDark
    ? "bg-[var(--burgundy-800)]/70 font-medium text-[var(--ivory-50)]"
    : "bg-[var(--ivory-100)] font-medium text-[var(--burgundy-800)]";
  const idleRow = isDark
    ? "text-[var(--ivory-50)]/90 hover:bg-[var(--ivory-50)]/8"
    : "text-[var(--ink)] hover:bg-[var(--ivory-100)]/60";

  return (
    <section aria-label={copy.viz.panelItems} id="room-items-list" className="space-y-5">
      <div>
        <h2 className={`font-micro ${mutedText}`}>Surfaces</h2>
        <ul className={`mt-2 divide-y border-y ${dividerClass}`}>
          {room.surfaces.map((surface) => {
            const hiddenPermanent = isRenter && surface.reversibility === "permanent";
            const active =
              selectedTarget?.kind === "surface" && selectedTarget.id === surface.id;
            const choice = state.surfaces[surface.id];

            if (hiddenPermanent) {
              return (
                <li
                  key={surface.id}
                  className={`flex min-h-[44px] items-center justify-between py-2.5 text-sm ${mutedText}`}
                >
                  <span>{surface.label}</span>
                  <span className="text-xs">Fixed in rental mode</span>
                </li>
              );
            }

            return (
              <li key={surface.id}>
                <button
                  type="button"
                  onClick={() => onSelectTarget({ kind: "surface", id: surface.id })}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-h-[44px] w-full items-center justify-between px-2 py-2.5 text-left text-sm transition-colors ${
                    active ? activeRow : idleRow
                  }`}
                >
                  <span>
                    {surface.label}
                    {isRenter && surface.reversibility === "landlord-approval" ? (
                      <span className={`ml-2 text-xs ${mutedText}`}>
                        · {copy.viz.landlordTag}
                      </span>
                    ) : null}
                  </span>
                  <span className={`text-xs ${mutedText}`}>
                    {choice?.materialId ?? "Default"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h2 className={`font-micro ${mutedText}`}>Furniture &amp; furnishings</h2>
        <ul className={`mt-2 divide-y border-y ${dividerClass}`}>
          {room.slots.map((slot) => {
            const active = selectedTarget?.kind === "slot" && selectedTarget.id === slot.id;
            const choice = state.slots[slot.id];

            return (
              <li key={slot.id}>
                <button
                  type="button"
                  onClick={() => onSelectTarget({ kind: "slot", id: slot.id })}
                  aria-current={active ? "true" : undefined}
                  className={`flex min-h-[44px] w-full items-center justify-between px-2 py-2.5 text-left text-sm transition-colors ${
                    active ? activeRow : idleRow
                  }`}
                >
                  <span>{slot.label}</span>
                  <span className={`text-xs ${mutedText}`}>
                    {choice?.itemId ?? "Empty"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {isRenter ? <p className={`text-xs ${mutedText}`}>{copy.viz.permanentHidden}</p> : null}
    </section>
  );
}
