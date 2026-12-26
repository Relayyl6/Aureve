import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { GalleryOfRoomsHero } from "@/components/gallery/GalleryOfRoomsHero";
import { CollectionLineStage } from "@/components/gallery/CollectionLineStage";
import { Coverflow } from "@/components/gallery/Coverflow";
import { DesignLine } from "@/components/gallery/DesignLine";
import { ViewToggle } from "@/components/ui/ViewToggle";
import { EmptyState } from "@/components/ui/EmptyState";
import { AppearanceToggle } from "@/components/layout/AppearanceToggle";
import { QrHandoff } from "@/components/configurator/QrHandoff";
import { DEFAULT_NEUTRAL_DESIGN_STATE, PHASE_1_THEMES } from "@/lib/rooms/living-01";
import type { SavedDesignSummary } from "@/lib/design-session";

describe("Reference-derived UI patterns R1-R21 (TESTING.md §6, DESIGN.md §10)", () => {
  it("GalleryOfRoomsHero renders curved gallery, Look Closer focus view, and horizontal Collection view", async () => {
    render(<GalleryOfRoomsHero />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "We design the feeling of home.",
    );

    const nextBtn = screen.getByRole("button", { name: /Next theme room/i });
    fireEvent.click(nextBtn);

    // Wait for non-WebGL accessible fallback cards in jsdom and click one to focus
    const bayButtons = await waitFor(
      () => screen.getAllByRole("button", { name: /Look closer/i }),
      { timeout: 6000 },
    );
    fireEvent.click(bayButtons[0]!);
    expect(screen.getByText(/ESC OR CLICK AWAY TO STEP BACK/i)).toBeInTheDocument();

    // Pressing Escape steps back out to curved hall
    fireEvent.keyDown(window, { key: "Escape" });
    expect(screen.getByText(/SCROLL OR DRAG TO WALK ROUND/i)).toBeInTheDocument();

    // Entering the collection links directly into the 3D Room Configurator (bypassing intermediate hanging-clip modal)
    const enterLink = screen.getByRole("link", { name: /ENTER THE COLLECTION/i });
    expect(enterLink).toHaveAttribute("href", expect.stringMatching(/^\/visualise#theme=/));

    const listBtn = screen.getByRole("button", { name: "List" });
    fireEvent.click(listBtn);
    expect(listBtn).toHaveAttribute("aria-pressed", "true");
    expect(screen.getAllByText(/Japandi \/ Wabi-Sabi/i).length).toBeGreaterThan(0);
    expect(await screen.findByRole("list", {}, { timeout: 6000 })).toHaveTextContent(
      /Japandi \/ Wabi-Sabi/i,
    );
  });

  it("CollectionLineStage operates as an in-between studio Switch Space overlay", () => {
    const onBack = vi.fn();
    const onSelectSpace = vi.fn();
    render(
      <CollectionLineStage
        mode="studio-switcher"
        theme={PHASE_1_THEMES[0]!}
        allThemes={PHASE_1_THEMES}
        onBack={onBack}
        onSelectSpace={onSelectSpace}
      />,
    );
    expect(screen.getByRole("button", { name: /RETURN TO ROOM/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Close room switcher/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Wall Art Gallery/i })).toHaveAttribute("href", "/gallery");
    fireEvent.click(screen.getByRole("button", { name: /RETURN TO ROOM/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it("ViewToggle toggles aria-pressed cleanly", () => {
    const onChange = vi.fn();
    render(<ViewToggle view="gallery" onChange={onChange} />);
    expect(screen.getByRole("button", { name: "Gallery" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(onChange).toHaveBeenCalledWith("list");
  });

  it("Coverflow supports arrow navigation across theme rooms", () => {
    const onSelect = vi.fn();
    render(
      <Coverflow
        themes={PHASE_1_THEMES}
        selectedThemeId="japandi"
        onSelectTheme={onSelect}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Next theme/i }));
    expect(onSelect).toHaveBeenCalled();
  });

  it("DesignLine renders empty state when zero saved designs and renders clothesline + list toggle when populated", () => {
    const { rerender } = render(<DesignLine designs={[]} />);
    expect(
      screen.getByRole("heading", { name: /Nothing is on the line just now/i }),
    ).toBeInTheDocument();

    const sample: SavedDesignSummary[] = [
      {
        id: "des_01",
        title: "Japandi Living",
        themeId: "japandi",
        themeName: "Japandi / Wabi-Sabi",
        mode: "renter",
        updatedAt: "6 Dec",
        itemCount: 8,
        accentHex: "#6B7455",
        washHex: "#EFEBE0",
        state: DEFAULT_NEUTRAL_DESIGN_STATE,
      },
    ];
    rerender(<DesignLine designs={sample} />);
    expect(screen.getByText(/DESIGN 01 \/ 01/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "List" }));
    expect(screen.getByRole("link", { name: "Open" })).toBeInTheDocument();
  });

  it("EmptyState renders in-character wireframe and action", () => {
    render(
      <EmptyState
        title="Nothing is up"
        body="Design a room first."
        actionLabel="Visualise"
        actionHref="/visualise"
      />,
    );
    expect(screen.getByRole("link", { name: "Visualise" })).toHaveAttribute("href", "/visualise");
  });

  it("AppearanceToggle switches Ivory/Burgundy night state and QrHandoff displays QR SVG", () => {
    render(
      <>
        <AppearanceToggle />
        <QrHandoff open={true} url="https://aureve.example/d/demo" onClose={() => {}} />
      </>,
    );
    const toggle = screen.getByRole("switch");
    expect(toggle).toHaveAttribute("aria-checked", "false");
    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("img", { name: /QR code/i })).toBeInTheDocument();
  });
});
