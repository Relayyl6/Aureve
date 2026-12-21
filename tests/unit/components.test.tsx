import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { WhatsAppButton } from "@/components/marketing/WhatsAppButton";
import { SocialLinks } from "@/components/marketing/SocialLinks";
import { ConsultForm } from "@/components/marketing/ConsultForm";
import { RoomItemsList } from "@/components/configurator/RoomItemsList";
import { LiveAnnouncer } from "@/components/configurator/a11y/LiveAnnouncer";
import { OwnerRenterToggle } from "@/components/configurator/panels/OwnerRenterToggle";
import { ThemePicker } from "@/components/configurator/panels/ThemePicker";
import {
  DEFAULT_NEUTRAL_DESIGN_STATE,
  LIVING_01_ROOM_PACK,
  PHASE_1_THEMES,
} from "@/lib/rooms/living-01";

describe("Visibility & accessibility components (TESTING.md §5)", () => {
  it("renders nothing for WhatsAppButton and SocialLinks when config values are null", () => {
    const { container: waContainer } = render(<WhatsAppButton e164={null} />);
    expect(waContainer).toBeEmptyDOMElement();

    const { container: socialContainer } = render(
      <SocialLinks socials={{ instagram: null, tiktok: null }} />,
    );
    expect(socialContainer).toBeEmptyDOMElement();
  });

  it("RoomItemsList enumerates all surfaces and slots and hides permanent surface pickers in renter mode", () => {
    const onSelect = vi.fn();
    const { rerender } = render(
      <RoomItemsList
        room={LIVING_01_ROOM_PACK}
        state={{ ...DEFAULT_NEUTRAL_DESIGN_STATE, mode: "owner" }}
        selectedTarget={null}
        onSelectTarget={onSelect}
      />,
    );

    for (const surface of LIVING_01_ROOM_PACK.surfaces) {
      expect(screen.getByRole("button", { name: new RegExp(surface.label, "i") })).toBeInTheDocument();
    }
    for (const slot of LIVING_01_ROOM_PACK.slots) {
      expect(screen.getByRole("button", { name: new RegExp(slot.label, "i") })).toBeInTheDocument();
    }

    rerender(
      <RoomItemsList
        room={LIVING_01_ROOM_PACK}
        state={{ ...DEFAULT_NEUTRAL_DESIGN_STATE, mode: "renter" }}
        selectedTarget={null}
        onSelectTarget={onSelect}
      />,
    );

    expect(screen.queryByRole("button", { name: /Flooring/i })).not.toBeInTheDocument();
    expect(screen.getAllByText(/Fixed in rental mode/i)).toHaveLength(2);
    expect(screen.getAllByText(/Check with your landlord/i).length).toBeGreaterThan(0);
  });

  it("ThemePicker supports radio semantics and Personalised Lifestyle <= 280 char input", () => {
    const onSelectTheme = vi.fn();
    render(
      <ThemePicker
        themes={PHASE_1_THEMES}
        selectedThemeId="lifestyle-music"
        onSelectTheme={onSelectTheme}
      />,
    );

    expect(screen.getByRole("radiogroup", { name: /Room themes/i })).toBeInTheDocument();
    const input = screen.getByPlaceholderText(/Warm jazz evenings/i);
    expect(input).toHaveAttribute("maxlength", "280");
  });

  it("OwnerRenterToggle shows aria-pressed and rental note when renter is active", () => {
    const onChange = vi.fn();
    render(<OwnerRenterToggle mode="renter" onChange={onChange} />);

    expect(screen.getByRole("button", { name: "I rent" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText(/only show changes that won't need a builder/i)).toBeInTheDocument();
  });

  it("LiveAnnouncer renders a polite live status region", () => {
    render(<LiveAnnouncer message="Sofa changed to Ivory bouclé" />);
    const region = screen.getByRole("status");
    expect(region).toHaveAttribute("aria-live", "polite");
    expect(region).toHaveTextContent("Sofa changed to Ivory bouclé");
  });

  it("ConsultForm displays attached design card and requires consent", () => {
    render(<ConsultForm design={{ id: "0123456789ABCDEFGHJK", themeLabel: "Japandi" }} />);
    expect(screen.getByText(/0123456789ABCDEFGHJK/)).toBeInTheDocument();
    expect(screen.getByRole("checkbox")).toBeRequired();
  });
});
