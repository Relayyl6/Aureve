import type {
  FloorPlan,
  FloorPlanRoom,
  HouseTypeId,
  RoomKind,
  RoomOpening,
  SceneDocument,
} from "./schema";
import { reconcileRoomObjectsToPolygon, snapPositionToRoomBounds } from "./spatial";

export type LayoutTemplateStyle = "Standard" | "Open Plan" | "Compact" | "Executive";

export type HouseTypeInfo = {
  id: HouseTypeId;
  name: string;
  shortName: string;
  tagline: string;
  typicalAreaSqm: number;
};

export const ALL_HOUSE_TYPES: readonly HouseTypeInfo[] = [
  {
    id: "self-contain",
    name: "Self-Contain Studio",
    shortName: "Self-Contain",
    tagline: "Efficient single-room living combining sleep, lounge, and kitchenette.",
    typicalAreaSqm: 28,
  },
  {
    id: "single-bedroom-parlour",
    name: "Single Bedroom with Parlour",
    shortName: "Room & Parlour",
    tagline: "Welcoming sitting parlour separated from a calm private bedroom and kitchen.",
    typicalAreaSqm: 48,
  },
  {
    id: "1-bedroom-flat",
    name: "1-Bedroom Flat",
    shortName: "1-Bed Flat",
    tagline: "Balanced apartment with living room, dining nook, kitchen, and primary bedroom.",
    typicalAreaSqm: 68,
  },
  {
    id: "2-bedroom-flat",
    name: "2-Bedroom Flat",
    shortName: "2-Bed Flat",
    tagline: "Spacious family apartment featuring lounge, dining, kitchen, and two bedrooms.",
    typicalAreaSqm: 102,
  },
  {
    id: "3-bedroom-flat",
    name: "3-Bedroom Flat",
    shortName: "3-Bed Flat",
    tagline: "Generous three-bedroom residence with formal dining, family kitchen, and study.",
    typicalAreaSqm: 144,
  },
  {
    id: "duplex",
    name: "Executive Duplex",
    shortName: "Duplex",
    tagline: "Two-level Maitama/Guzape residence with grand reception, dining studio, study, and suites.",
    typicalAreaSqm: 230,
  },
] as const;

export type FloorPlanRoomRect = {
  /** Normalized 2D blueprint coordinates in [0, 1] */
  x: number;
  y: number;
  w: number;
  d: number;
  roomId: string;
  label: string;
  roomType: RoomKind;
  /** Real-world metric coordinates & dimensions */
  xM: number;
  zM: number;
  widthM: number;
  depthM: number;
  heightM: number;
  roomPackId: string;
  openings: readonly RoomOpening[];
};

export type FloorPlanTemplate = {
  id: string;
  houseType: HouseTypeId;
  style: LayoutTemplateStyle;
  label: string;
  description: string;
  totalAreaSqm: number;
  activeRoomId: string;
  rooms: readonly FloorPlanRoomRect[];
};

function roundMm(val: number): number {
  return Math.round(val * 1000) / 1000;
}

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function mapRoomKindToPackId(kind: RoomKind): string {
  switch (kind) {
    case "bedroom":
    case "studio":
      return "bedroom-01";
    case "kitchen":
      return "kitchen-01";
    case "dining":
      return "dining-01";
    case "living":
    case "parlour":
    case "office":
    case "bathroom":
    default:
      return "living-01";
  }
}

/**
 * Generates architecturally realistic door & window openings sized to a room's metric footprint.
 */
export function buildDefaultOpeningsForRoom(
  roomId: string,
  kind: RoomKind,
  widthM: number,
  depthM: number,
  openPlan = false,
): RoomOpening[] {
  const halfW = widthM / 2;
  const halfD = depthM / 2;
  const clampW = (offset: number, span: number) => {
    const max = Math.max(0, halfW - span / 2 - 0.18);
    return roundMm(clamp(offset, -max, max));
  };
  const clampD = (offset: number, span: number) => {
    const max = Math.max(0, halfD - span / 2 - 0.18);
    return roundMm(clamp(offset, -max, max));
  };

  if (kind === "bedroom") {
    const winW = roundMm(Math.min(1.6, depthM * 0.45));
    return [
      {
        id: `${roomId}_door_entry`,
        kind: "door",
        wall: "south",
        offsetM: clampW(halfW - 0.62, 0.85),
        widthM: 0.85,
        heightM: 2.1,
        sillHeightM: 0,
        swingDepthM: 0.82,
        variantId: "itm_door_panel_oak",
      },
      {
        id: `${roomId}_window_west`,
        kind: "window",
        wall: "west",
        offsetM: clampD(0.3, winW),
        widthM: winW,
        heightM: 1.75,
        sillHeightM: 0.55,
        swingDepthM: 0,
        variantId: "itm_window_casement",
      },
    ];
  }

  if (kind === "studio") {
    const winW = roundMm(Math.min(2.1, depthM * 0.52));
    return [
      {
        id: `${roomId}_door_entry`,
        kind: "door",
        wall: "south",
        offsetM: clampW(-(halfW - 0.62), 0.88),
        widthM: 0.88,
        heightM: 2.1,
        sillHeightM: 0,
        swingDepthM: 0.82,
        variantId: "itm_door_oak_flush",
      },
      {
        id: `${roomId}_window_east`,
        kind: "window",
        wall: "east",
        offsetM: clampD(0.15, winW),
        widthM: winW,
        heightM: 2.1,
        sillHeightM: 0.35,
        swingDepthM: 0,
        variantId: "itm_window_full",
      },
    ];
  }

  if (kind === "kitchen") {
    const winW = roundMm(Math.min(1.6, depthM * 0.45));
    return [
      {
        id: `${roomId}_door_entry`,
        kind: openPlan ? "archway" : "door",
        wall: "south",
        offsetM: clampW(-(halfW - 0.68), openPlan ? 1.4 : 0.86),
        widthM: openPlan ? 1.4 : 0.86,
        heightM: 2.15,
        sillHeightM: 0,
        swingDepthM: openPlan ? 0 : 0.82,
        variantId: openPlan ? undefined : "itm_door_glass_steel",
      },
      {
        id: `${roomId}_window_east`,
        kind: "window",
        wall: "east",
        offsetM: clampD(0, winW),
        widthM: winW,
        heightM: 1.25,
        sillHeightM: 1.05,
        swingDepthM: 0,
        variantId: "itm_window_casement",
      },
    ];
  }

  if (kind === "dining") {
    const winW = roundMm(Math.min(2.2, depthM * 0.55));
    return [
      {
        id: `${roomId}_door_entry`,
        kind: openPlan ? "archway" : "door",
        wall: "south",
        offsetM: clampW(-(halfW - 0.68), openPlan ? 1.5 : 0.9),
        widthM: openPlan ? 1.5 : 0.9,
        heightM: 2.15,
        sillHeightM: 0,
        swingDepthM: openPlan ? 0 : 0.85,
        variantId: openPlan ? undefined : "itm_door_glass_steel",
      },
      {
        id: `${roomId}_window_east`,
        kind: "window",
        wall: "east",
        offsetM: clampD(0, winW),
        widthM: winW,
        heightM: 2.2,
        sillHeightM: 0.18,
        swingDepthM: 0,
        variantId: "itm_window_arched",
      },
    ];
  }

  if (kind === "office") {
    const winW = roundMm(Math.min(1.65, depthM * 0.48));
    return [
      {
        id: `${roomId}_door_entry`,
        kind: "door",
        wall: "south",
        offsetM: clampW(halfW - 0.62, 0.86),
        widthM: 0.86,
        heightM: 2.1,
        sillHeightM: 0,
        swingDepthM: 0.82,
        variantId: "itm_door_glass_steel",
      },
      {
        id: `${roomId}_window_east`,
        kind: "window",
        wall: "east",
        offsetM: clampD(-0.15, winW),
        widthM: winW,
        heightM: 1.65,
        sillHeightM: 0.8,
        swingDepthM: 0,
        variantId: "itm_window_casement",
      },
    ];
  }

  // Living / Parlour
  const mainWinW = roundMm(Math.min(2.8, depthM * 0.62));
  return [
    {
      id: `${roomId}_door_main`,
      kind: "door",
      wall: "north",
      offsetM: clampW(-(halfW - 0.65), 0.9),
      widthM: 0.9,
      heightM: 2.12,
      sillHeightM: 0,
      swingDepthM: 0.85,
      variantId: "itm_door_oak_flush",
    },
    {
      id: `${roomId}_window_east`,
      kind: "window",
      wall: "east",
      offsetM: clampD(0.05, mainWinW),
      widthM: mainWinW,
      heightM: 2.34,
      sillHeightM: 0.08,
      swingDepthM: 0,
      variantId: "itm_window_full",
    },
  ];
}

type RawPlanRoom = {
  roomId: string;
  label: string;
  roomType: RoomKind;
  xM: number;
  zM: number;
  widthM: number;
  depthM: number;
  heightM: number;
};

/**
 * Normalizes metric room coordinates into 0..1 blueprint rectangles while attaching
 * realistic architectural doors & windows to every room.
 */
function createTemplate(
  id: string,
  houseType: HouseTypeId,
  style: LayoutTemplateStyle,
  label: string,
  description: string,
  activeRoomId: string,
  rawRooms: readonly RawPlanRoom[],
): FloorPlanTemplate {
  const maxX = Math.max(...rawRooms.map((r) => r.xM + r.widthM), 1);
  const maxZ = Math.max(...rawRooms.map((r) => r.zM + r.depthM), 1);
  const totalAreaSqm = Math.round(
    rawRooms.reduce((sum, r) => sum + r.widthM * r.depthM, 0),
  );
  const isOpen = style === "Open Plan";

  const rooms: FloorPlanRoomRect[] = rawRooms.map((r) => ({
    x: roundMm(r.xM / maxX),
    y: roundMm(r.zM / maxZ),
    w: roundMm(r.widthM / maxX),
    d: roundMm(r.depthM / maxZ),
    roomId: r.roomId,
    label: r.label,
    roomType: r.roomType,
    xM: r.xM,
    zM: r.zM,
    widthM: r.widthM,
    depthM: r.depthM,
    heightM: r.heightM,
    roomPackId: mapRoomKindToPackId(r.roomType),
    openings: buildDefaultOpeningsForRoom(r.roomId, r.roomType, r.widthM, r.depthM, isOpen),
  }));

  return {
    id,
    houseType,
    style,
    label,
    description,
    totalAreaSqm,
    activeRoomId,
    rooms,
  };
}

/**
 * Complete 24-template architectural floor plan library:
 * All 6 house types × 4 distinct layout templates (Standard, Open Plan, Compact, Executive).
 */
export const FLOOR_PLAN_TEMPLATES: readonly FloorPlanTemplate[] = [
  // =========================================================================
  // 1. SELF-CONTAIN
  // =========================================================================
  createTemplate(
    "fp_self_contain_standard",
    "self-contain",
    "Standard",
    "Standard Self-Contain",
    "Balanced combined sleeping and lounge studio with an adjacent kitchenette.",
    "studio-01",
    [
      { roomId: "studio-01", label: "Studio Living & Bed", roomType: "studio", xM: 0, zM: 0, widthM: 5.0, depthM: 4.4, heightM: 2.85 },
      { roomId: "kitchen-01", label: "Kitchenette", roomType: "kitchen", xM: 5.0, zM: 0, widthM: 3.0, depthM: 3.0, heightM: 2.85 },
    ],
  ),
  createTemplate(
    "fp_self_contain_open",
    "self-contain",
    "Open Plan",
    "Open Plan Studio",
    "Wide sunlit loft studio flowing smoothly into an open culinary counter.",
    "studio-01",
    [
      { roomId: "studio-01", label: "Open Studio Loft", roomType: "studio", xM: 0, zM: 0, widthM: 5.4, depthM: 4.4, heightM: 2.9 },
      { roomId: "kitchen-01", label: "Open Kitchenette", roomType: "kitchen", xM: 5.4, zM: 0, widthM: 3.2, depthM: 3.0, heightM: 2.9 },
    ],
  ),
  createTemplate(
    "fp_self_contain_compact",
    "self-contain",
    "Compact",
    "Compact Urban Studio",
    "Space-smart studio footprint maximising clear circulation and vertical storage.",
    "studio-01",
    [
      { roomId: "studio-01", label: "Compact Studio", roomType: "studio", xM: 0, zM: 0, widthM: 4.6, depthM: 4.2, heightM: 2.8 },
      { roomId: "kitchen-01", label: "Galley Kitchenette", roomType: "kitchen", xM: 4.6, zM: 0, widthM: 2.8, depthM: 2.8, heightM: 2.8 },
    ],
  ),
  createTemplate(
    "fp_self_contain_executive",
    "self-contain",
    "Executive",
    "Executive Atelier Studio",
    "Generous hotel-suite studio with dedicated work-study alcove and galley kitchen.",
    "studio-01",
    [
      { roomId: "studio-01", label: "Executive Studio Suite", roomType: "studio", xM: 0, zM: 0, widthM: 5.6, depthM: 4.6, heightM: 3.0 },
      { roomId: "office-01", label: "Study Alcove", roomType: "office", xM: 5.6, zM: 0, widthM: 3.4, depthM: 3.0, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Atelier Kitchen", roomType: "kitchen", xM: 0, zM: 4.6, widthM: 3.6, depthM: 3.0, heightM: 3.0 },
    ],
  ),

  // =========================================================================
  // 2. SINGLE BEDROOM WITH PARLOUR
  // =========================================================================
  createTemplate(
    "fp_room_parlour_standard",
    "single-bedroom-parlour",
    "Standard",
    "Standard Room & Parlour",
    "Classic Abuja parlour sitting room separated from a private bedroom and kitchen.",
    "living-01",
    [
      { roomId: "living-01", label: "Parlour", roomType: "parlour", xM: 0, zM: 0, widthM: 5.0, depthM: 4.0, heightM: 2.9 },
      { roomId: "bedroom-01", label: "Single Bedroom", roomType: "bedroom", xM: 5.0, zM: 0, widthM: 4.2, depthM: 3.8, heightM: 2.9 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 0, zM: 4.0, widthM: 3.6, depthM: 3.2, heightM: 2.9 },
    ],
  ),
  createTemplate(
    "fp_room_parlour_open",
    "single-bedroom-parlour",
    "Open Plan",
    "Open-Kitchen Parlour",
    "Expanded parlour opening onto a contemporary social kitchen with breakfast counter.",
    "living-01",
    [
      { roomId: "living-01", label: "Open Parlour", roomType: "parlour", xM: 0, zM: 0, widthM: 5.4, depthM: 4.2, heightM: 2.95 },
      { roomId: "bedroom-01", label: "Private Bedroom", roomType: "bedroom", xM: 5.4, zM: 0, widthM: 4.2, depthM: 3.8, heightM: 2.95 },
      { roomId: "kitchen-01", label: "Open Kitchen", roomType: "kitchen", xM: 0, zM: 4.2, widthM: 4.2, depthM: 3.4, heightM: 2.95 },
    ],
  ),
  createTemplate(
    "fp_room_parlour_compact",
    "single-bedroom-parlour",
    "Compact",
    "Compact Room & Parlour",
    "Cosy, neatly proportioned parlour and calm bedroom tailored for urban living.",
    "living-01",
    [
      { roomId: "living-01", label: "Parlour", roomType: "parlour", xM: 0, zM: 0, widthM: 4.6, depthM: 3.8, heightM: 2.85 },
      { roomId: "bedroom-01", label: "Bedroom", roomType: "bedroom", xM: 4.6, zM: 0, widthM: 3.8, depthM: 3.6, heightM: 2.85 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 0, zM: 3.8, widthM: 3.4, depthM: 3.0, heightM: 2.85 },
    ],
  ),
  createTemplate(
    "fp_room_parlour_executive",
    "single-bedroom-parlour",
    "Executive",
    "Executive Room & Parlour",
    "Elevated parlour layout adding a quiet home study alongside the primary suite.",
    "living-01",
    [
      { roomId: "living-01", label: "Executive Parlour", roomType: "parlour", xM: 0, zM: 0, widthM: 5.6, depthM: 4.4, heightM: 3.0 },
      { roomId: "bedroom-01", label: "Primary Bedroom", roomType: "bedroom", xM: 5.6, zM: 0, widthM: 4.4, depthM: 4.4, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 0, zM: 4.4, widthM: 4.4, depthM: 3.4, heightM: 3.0 },
      { roomId: "office-01", label: "Study Nook", roomType: "office", xM: 4.4, zM: 4.4, widthM: 5.6, depthM: 3.4, heightM: 3.0 },
    ],
  ),

  // =========================================================================
  // 3. 1-BEDROOM FLAT
  // =========================================================================
  createTemplate(
    "fp_1bed_standard",
    "1-bedroom-flat",
    "Standard",
    "Standard 1-Bedroom Flat",
    "Full living room, separate dining nook, kitchen, and generous primary bedroom.",
    "living-01",
    [
      { roomId: "living-01", label: "Living Room", roomType: "living", xM: 0, zM: 0, widthM: 5.4, depthM: 4.2, heightM: 2.9 },
      { roomId: "bedroom-01", label: "Primary Bedroom", roomType: "bedroom", xM: 5.4, zM: 0, widthM: 4.4, depthM: 4.2, heightM: 2.9 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 0, zM: 4.2, widthM: 4.0, depthM: 3.4, heightM: 2.9 },
      { roomId: "dining-01", label: "Dining Nook", roomType: "dining", xM: 4.0, zM: 4.2, widthM: 5.8, depthM: 3.4, heightM: 2.9 },
    ],
  ),
  createTemplate(
    "fp_1bed_open",
    "1-bedroom-flat",
    "Open Plan",
    "Open Plan 1-Bedroom Flat",
    "Seamless lounge-to-dining flow anchored by an open island kitchen.",
    "living-01",
    [
      { roomId: "living-01", label: "Open Lounge", roomType: "living", xM: 0, zM: 0, widthM: 5.8, depthM: 4.4, heightM: 2.95 },
      { roomId: "dining-01", label: "Open Dining", roomType: "dining", xM: 5.8, zM: 0, widthM: 4.4, depthM: 4.0, heightM: 2.95 },
      { roomId: "kitchen-01", label: "Island Kitchen", roomType: "kitchen", xM: 5.8, zM: 4.0, widthM: 4.4, depthM: 3.6, heightM: 2.95 },
      { roomId: "bedroom-01", label: "Primary Bedroom", roomType: "bedroom", xM: 0, zM: 4.4, widthM: 4.4, depthM: 3.8, heightM: 2.95 },
    ],
  ),
  createTemplate(
    "fp_1bed_compact",
    "1-bedroom-flat",
    "Compact",
    "Compact 1-Bedroom Flat",
    "Tailored apartment proportions balancing comfort with zero wasted hallway.",
    "living-01",
    [
      { roomId: "living-01", label: "Living Room", roomType: "living", xM: 0, zM: 0, widthM: 4.8, depthM: 4.0, heightM: 2.85 },
      { roomId: "bedroom-01", label: "Bedroom", roomType: "bedroom", xM: 4.8, zM: 0, widthM: 4.0, depthM: 4.0, heightM: 2.85 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 0, zM: 4.0, widthM: 3.8, depthM: 3.2, heightM: 2.85 },
      { roomId: "dining-01", label: "Dining Corner", roomType: "dining", xM: 3.8, zM: 4.0, widthM: 5.0, depthM: 3.2, heightM: 2.85 },
    ],
  ),
  createTemplate(
    "fp_1bed_executive",
    "1-bedroom-flat",
    "Executive",
    "Executive 1-Bedroom Suite",
    "Wuse II / Maitama executive flat featuring a formal lounge, study, dining, and suite.",
    "living-01",
    [
      { roomId: "living-01", label: "Main Salon", roomType: "living", xM: 0, zM: 0, widthM: 5.8, depthM: 4.4, heightM: 3.0 },
      { roomId: "dining-01", label: "Dining Studio", roomType: "dining", xM: 5.8, zM: 0, widthM: 4.6, depthM: 4.0, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Chef's Kitchen", roomType: "kitchen", xM: 5.8, zM: 4.0, widthM: 4.6, depthM: 3.6, heightM: 3.0 },
      { roomId: "bedroom-01", label: "Primary Suite", roomType: "bedroom", xM: 0, zM: 4.4, widthM: 4.6, depthM: 4.0, heightM: 3.0 },
      { roomId: "office-01", label: "Private Study", roomType: "office", xM: 4.6, zM: 7.6, widthM: 3.8, depthM: 3.4, heightM: 3.0 },
    ],
  ),

  // =========================================================================
  // 4. 2-BEDROOM FLAT
  // =========================================================================
  createTemplate(
    "fp_2bed_standard",
    "2-bedroom-flat",
    "Standard",
    "Standard 2-Bedroom Flat",
    "Abuja two-bedroom apartment with living lounge, dining, kitchen, and dual suites.",
    "living-01",
    [
      { roomId: "living-01", label: "Living Room", roomType: "living", xM: 0, zM: 0, widthM: 5.4, depthM: 4.2, heightM: 2.9 },
      { roomId: "dining-01", label: "Dining Area", roomType: "dining", xM: 5.4, zM: 0, widthM: 4.4, depthM: 3.8, heightM: 2.9 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 5.4, zM: 3.8, widthM: 4.4, depthM: 3.6, heightM: 2.9 },
      { roomId: "bedroom-01", label: "Primary Bedroom", roomType: "bedroom", xM: 0, zM: 4.2, widthM: 4.4, depthM: 3.8, heightM: 2.9 },
      { roomId: "bedroom-02", label: "Guest Bedroom", roomType: "bedroom", xM: 0, zM: 8.0, widthM: 4.2, depthM: 3.6, heightM: 2.9 },
    ],
  ),
  createTemplate(
    "fp_2bed_open",
    "2-bedroom-flat",
    "Open Plan",
    "Open Plan 2-Bedroom Flat",
    "Expansive entertaining wing linking lounge, dining, and island kitchen.",
    "living-01",
    [
      { roomId: "living-01", label: "Great Lounge", roomType: "living", xM: 0, zM: 0, widthM: 5.8, depthM: 4.4, heightM: 2.95 },
      { roomId: "dining-01", label: "Open Dining", roomType: "dining", xM: 5.8, zM: 0, widthM: 4.6, depthM: 4.0, heightM: 2.95 },
      { roomId: "kitchen-01", label: "Open Island Kitchen", roomType: "kitchen", xM: 5.8, zM: 4.0, widthM: 4.6, depthM: 3.6, heightM: 2.95 },
      { roomId: "bedroom-01", label: "Primary Bedroom", roomType: "bedroom", xM: 0, zM: 4.4, widthM: 4.6, depthM: 3.8, heightM: 2.95 },
      { roomId: "bedroom-02", label: "Second Bedroom", roomType: "bedroom", xM: 0, zM: 8.2, widthM: 4.2, depthM: 3.6, heightM: 2.95 },
    ],
  ),
  createTemplate(
    "fp_2bed_compact",
    "2-bedroom-flat",
    "Compact",
    "Compact 2-Bedroom Flat",
    "Smartly zoned two-bedroom apartment maximising usable wall space.",
    "living-01",
    [
      { roomId: "living-01", label: "Living Room", roomType: "living", xM: 0, zM: 0, widthM: 5.0, depthM: 4.0, heightM: 2.85 },
      { roomId: "dining-01", label: "Dining Nook", roomType: "dining", xM: 5.0, zM: 0, widthM: 4.0, depthM: 3.6, heightM: 2.85 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 5.0, zM: 3.6, widthM: 4.0, depthM: 3.4, heightM: 2.85 },
      { roomId: "bedroom-01", label: "Bedroom 1", roomType: "bedroom", xM: 0, zM: 4.0, widthM: 4.2, depthM: 3.6, heightM: 2.85 },
      { roomId: "bedroom-02", label: "Bedroom 2", roomType: "bedroom", xM: 0, zM: 7.6, widthM: 4.0, depthM: 3.6, heightM: 2.85 },
    ],
  ),
  createTemplate(
    "fp_2bed_executive",
    "2-bedroom-flat",
    "Executive",
    "Executive 2-Bedroom Residence",
    "Luxury two-bedroom residence with dedicated home study and spacious dining studio.",
    "living-01",
    [
      { roomId: "living-01", label: "Living Salon", roomType: "living", xM: 0, zM: 0, widthM: 5.8, depthM: 4.5, heightM: 3.0 },
      { roomId: "dining-01", label: "Formal Dining", roomType: "dining", xM: 5.8, zM: 0, widthM: 4.8, depthM: 4.2, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Family Kitchen", roomType: "kitchen", xM: 5.8, zM: 4.2, widthM: 4.8, depthM: 3.8, heightM: 3.0 },
      { roomId: "bedroom-01", label: "Primary Suite", roomType: "bedroom", xM: 0, zM: 4.5, widthM: 4.8, depthM: 4.0, heightM: 3.0 },
      { roomId: "bedroom-02", label: "Guest Suite", roomType: "bedroom", xM: 0, zM: 8.5, widthM: 4.4, depthM: 3.8, heightM: 3.0 },
      { roomId: "office-01", label: "Executive Study", roomType: "office", xM: 4.4, zM: 8.5, widthM: 4.0, depthM: 3.6, heightM: 3.0 },
    ],
  ),

  // =========================================================================
  // 5. 3-BEDROOM FLAT
  // =========================================================================
  createTemplate(
    "fp_3bed_standard",
    "3-bedroom-flat",
    "Standard",
    "Standard 3-Bedroom Flat",
    "Expansive three-bedroom residence with formal dining, family kitchen, and three suites.",
    "living-01",
    [
      { roomId: "living-01", label: "Main Lounge", roomType: "living", xM: 0, zM: 0, widthM: 5.8, depthM: 4.4, heightM: 3.0 },
      { roomId: "dining-01", label: "Formal Dining", roomType: "dining", xM: 5.8, zM: 0, widthM: 4.6, depthM: 4.0, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Family Kitchen", roomType: "kitchen", xM: 5.8, zM: 4.0, widthM: 4.6, depthM: 3.8, heightM: 3.0 },
      { roomId: "bedroom-01", label: "Master Suite", roomType: "bedroom", xM: 0, zM: 4.4, widthM: 4.6, depthM: 4.0, heightM: 3.0 },
      { roomId: "bedroom-02", label: "Bedroom 2", roomType: "bedroom", xM: 0, zM: 8.4, widthM: 4.2, depthM: 3.6, heightM: 3.0 },
      { roomId: "bedroom-03", label: "Bedroom 3", roomType: "bedroom", xM: 4.2, zM: 8.4, widthM: 4.2, depthM: 3.6, heightM: 3.0 },
    ],
  ),
  createTemplate(
    "fp_3bed_open",
    "3-bedroom-flat",
    "Open Plan",
    "Open Plan 3-Bedroom Flat",
    "Wide social gallery connecting lounge, dining studio, and contemporary kitchen.",
    "living-01",
    [
      { roomId: "living-01", label: "Open Family Salon", roomType: "living", xM: 0, zM: 0, widthM: 6.0, depthM: 4.6, heightM: 3.0 },
      { roomId: "dining-01", label: "Open Dining", roomType: "dining", xM: 6.0, zM: 0, widthM: 4.8, depthM: 4.2, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Show Kitchen", roomType: "kitchen", xM: 6.0, zM: 4.2, widthM: 4.8, depthM: 3.8, heightM: 3.0 },
      { roomId: "bedroom-01", label: "Primary Suite", roomType: "bedroom", xM: 0, zM: 4.6, widthM: 4.8, depthM: 4.0, heightM: 3.0 },
      { roomId: "bedroom-02", label: "Bedroom 2", roomType: "bedroom", xM: 0, zM: 8.6, widthM: 4.2, depthM: 3.6, heightM: 3.0 },
      { roomId: "bedroom-03", label: "Bedroom 3", roomType: "bedroom", xM: 4.2, zM: 8.6, widthM: 4.2, depthM: 3.6, heightM: 3.0 },
    ],
  ),
  createTemplate(
    "fp_3bed_compact",
    "3-bedroom-flat",
    "Compact",
    "Compact 3-Bedroom Flat",
    "Efficient three-bedroom family plan keeping every room bright and well-proportioned.",
    "living-01",
    [
      { roomId: "living-01", label: "Living Room", roomType: "living", xM: 0, zM: 0, widthM: 5.2, depthM: 4.0, heightM: 2.9 },
      { roomId: "dining-01", label: "Dining Room", roomType: "dining", xM: 5.2, zM: 0, widthM: 4.2, depthM: 3.8, heightM: 2.9 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 5.2, zM: 3.8, widthM: 4.2, depthM: 3.4, heightM: 2.9 },
      { roomId: "bedroom-01", label: "Master Bedroom", roomType: "bedroom", xM: 0, zM: 4.0, widthM: 4.2, depthM: 3.8, heightM: 2.9 },
      { roomId: "bedroom-02", label: "Bedroom 2", roomType: "bedroom", xM: 0, zM: 7.8, widthM: 4.0, depthM: 3.6, heightM: 2.9 },
      { roomId: "bedroom-03", label: "Bedroom 3", roomType: "bedroom", xM: 4.0, zM: 7.8, widthM: 4.0, depthM: 3.6, heightM: 2.9 },
    ],
  ),
  createTemplate(
    "fp_3bed_executive",
    "3-bedroom-flat",
    "Executive",
    "Executive 3-Bedroom Penthouse",
    "Signature three-bedroom penthouse with grand lounge, study, formal dining, and chef kitchen.",
    "living-01",
    [
      { roomId: "living-01", label: "Penthouse Salon", roomType: "living", xM: 0, zM: 0, widthM: 6.2, depthM: 4.8, heightM: 3.1 },
      { roomId: "dining-01", label: "Formal Dining", roomType: "dining", xM: 6.2, zM: 0, widthM: 5.0, depthM: 4.4, heightM: 3.1 },
      { roomId: "kitchen-01", label: "Chef's Kitchen", roomType: "kitchen", xM: 6.2, zM: 4.4, widthM: 5.0, depthM: 4.0, heightM: 3.1 },
      { roomId: "bedroom-01", label: "Primary Suite", roomType: "bedroom", xM: 0, zM: 4.8, widthM: 5.0, depthM: 4.2, heightM: 3.1 },
      { roomId: "bedroom-02", label: "Guest Suite", roomType: "bedroom", xM: 0, zM: 9.0, widthM: 4.4, depthM: 3.8, heightM: 3.0 },
      { roomId: "office-01", label: "Library Study", roomType: "office", xM: 4.4, zM: 9.0, widthM: 4.2, depthM: 3.8, heightM: 3.0 },
    ],
  ),

  // =========================================================================
  // 6. DUPLEX
  // =========================================================================
  createTemplate(
    "fp_duplex_standard",
    "duplex",
    "Standard",
    "Standard Executive Duplex",
    "Two-level Abuja residence with grand living salon, dining studio, chef kitchen, and upper suites.",
    "living-01",
    [
      { roomId: "living-01", label: "Grand Living Salon", roomType: "living", xM: 0, zM: 0, widthM: 6.2, depthM: 4.8, heightM: 3.1 },
      { roomId: "dining-01", label: "Dining Studio", roomType: "dining", xM: 6.2, zM: 0, widthM: 5.2, depthM: 4.4, heightM: 3.1 },
      { roomId: "kitchen-01", label: "Chef's Kitchen", roomType: "kitchen", xM: 6.2, zM: 4.4, widthM: 5.2, depthM: 4.0, heightM: 3.1 },
      { roomId: "bedroom-01", label: "Upper Primary Suite", roomType: "bedroom", xM: 0, zM: 4.8, widthM: 5.0, depthM: 4.2, heightM: 3.0 },
      { roomId: "office-01", label: "Executive Study", roomType: "office", xM: 0, zM: 9.0, widthM: 4.4, depthM: 3.8, heightM: 3.0 },
    ],
  ),
  createTemplate(
    "fp_duplex_open",
    "duplex",
    "Open Plan",
    "Open Plan Atrium Duplex",
    "Sweeping ground-floor reception opening directly into dining and show kitchen.",
    "living-01",
    [
      { roomId: "living-01", label: "Atrium Reception", roomType: "living", xM: 0, zM: 0, widthM: 6.6, depthM: 5.0, heightM: 3.2 },
      { roomId: "dining-01", label: "Open Banquet Dining", roomType: "dining", xM: 6.6, zM: 0, widthM: 5.4, depthM: 4.6, heightM: 3.2 },
      { roomId: "kitchen-01", label: "Show Kitchen", roomType: "kitchen", xM: 6.6, zM: 4.6, widthM: 5.4, depthM: 4.2, heightM: 3.2 },
      { roomId: "bedroom-01", label: "Master Suite", roomType: "bedroom", xM: 0, zM: 5.0, widthM: 5.2, depthM: 4.4, heightM: 3.0 },
      { roomId: "bedroom-02", label: "Upper Guest Suite", roomType: "bedroom", xM: 0, zM: 9.4, widthM: 4.4, depthM: 3.8, heightM: 3.0 },
    ],
  ),
  createTemplate(
    "fp_duplex_compact",
    "duplex",
    "Compact",
    "Compact Terrace Duplex",
    "Refined terrace-duplex footprint tailored for Guzape and Katampe townhomes.",
    "living-01",
    [
      { roomId: "living-01", label: "Terrace Lounge", roomType: "living", xM: 0, zM: 0, widthM: 5.6, depthM: 4.4, heightM: 3.0 },
      { roomId: "dining-01", label: "Dining Area", roomType: "dining", xM: 5.6, zM: 0, widthM: 4.6, depthM: 4.0, heightM: 3.0 },
      { roomId: "kitchen-01", label: "Kitchen", roomType: "kitchen", xM: 5.6, zM: 4.0, widthM: 4.6, depthM: 3.6, heightM: 3.0 },
      { roomId: "bedroom-01", label: "Primary Suite", roomType: "bedroom", xM: 0, zM: 4.4, widthM: 4.6, depthM: 4.0, heightM: 3.0 },
      { roomId: "office-01", label: "Home Office", roomType: "office", xM: 0, zM: 8.4, widthM: 4.0, depthM: 3.6, heightM: 3.0 },
    ],
  ),
  createTemplate(
    "fp_duplex_executive",
    "duplex",
    "Executive",
    "Maitama Diplomatic Duplex",
    "Flagship multi-wing luxury residence with double salon, private cinema study, and suites.",
    "living-01",
    [
      { roomId: "living-01", label: "Diplomatic Reception", roomType: "living", xM: 0, zM: 0, widthM: 7.0, depthM: 5.2, heightM: 3.4 },
      { roomId: "dining-01", label: "Grand Dining Hall", roomType: "dining", xM: 7.0, zM: 0, widthM: 5.6, depthM: 4.8, heightM: 3.4 },
      { roomId: "kitchen-01", label: "Chef's Kitchen", roomType: "kitchen", xM: 7.0, zM: 4.8, widthM: 5.6, depthM: 4.4, heightM: 3.2 },
      { roomId: "bedroom-01", label: "Owner's Suite", roomType: "bedroom", xM: 0, zM: 5.2, widthM: 5.6, depthM: 4.6, heightM: 3.1 },
      { roomId: "bedroom-02", label: "VIP Guest Suite", roomType: "bedroom", xM: 0, zM: 9.8, widthM: 4.8, depthM: 4.0, heightM: 3.0 },
      { roomId: "office-01", label: "Private Study & Lounge", roomType: "office", xM: 4.8, zM: 9.8, widthM: 4.8, depthM: 4.0, heightM: 3.0 },
    ],
  ),
];

export const FLOOR_PLAN_TEMPLATES_BY_ID = new Map(
  FLOOR_PLAN_TEMPLATES.map((t) => [t.id, t]),
);

/**
 * Returns all layout templates (Standard, Open Plan, Compact, Executive) for a given house type.
 */
export function getHouseTemplates(houseType: HouseTypeId): FloorPlanTemplate[] {
  return FLOOR_PLAN_TEMPLATES.filter((t) => t.houseType === houseType);
}

export function getFloorPlanTemplateById(templateId: string): FloorPlanTemplate | undefined {
  return FLOOR_PLAN_TEMPLATES_BY_ID.get(templateId);
}

export function templateToFloorPlan(
  template: FloorPlanTemplate,
  activeRoomId?: string,
): FloorPlan {
  const rooms: FloorPlanRoom[] = template.rooms.map((r) => ({
    id: r.roomId,
    label: r.label,
    kind: r.roomType,
    xM: r.xM,
    zM: r.zM,
    widthM: r.widthM,
    depthM: r.depthM,
    heightM: r.heightM,
    roomPackId: r.roomPackId,
  }));
  const resolvedActive =
    activeRoomId && rooms.some((r) => r.id === activeRoomId)
      ? activeRoomId
      : template.activeRoomId;
  return {
    templateId: template.id,
    houseType: template.houseType,
    label: template.label,
    rooms,
    activeRoomId: resolvedActive,
  };
}

export function getOpeningsForTemplateRoom(
  template: FloorPlanTemplate,
  roomId: string,
): RoomOpening[] {
  const match = template.rooms.find((r) => r.roomId === roomId) ?? template.rooms[0];
  return match ? match.openings.map((o) => ({ ...o })) : [];
}

/**
 * Applies a floor plan template to an existing SceneDocument, updating house type,
 * floor plan rooms, active room dimensions & openings, and clamping all placed objects inside bounds.
 */
export function applyFloorPlanTemplate(
  doc: SceneDocument,
  templateId: string,
): SceneDocument {
  const template = FLOOR_PLAN_TEMPLATES_BY_ID.get(templateId);
  if (!template) return doc;

  const next = structuredClone(doc);
  const matchingRoom =
    template.rooms.find((r) => r.roomId === doc.room.id) ??
    template.rooms.find((r) => r.roomType === doc.room.kind) ??
    template.rooms.find((r) => r.roomId === template.activeRoomId) ??
    template.rooms[0]!;

  next.houseType = template.houseType;
  next.floorPlan = templateToFloorPlan(template, matchingRoom.roomId);
  next.room.id = matchingRoom.roomId;
  next.room.packId = matchingRoom.roomPackId;
  next.room.name = matchingRoom.label;
  next.room.kind = matchingRoom.roomType;
  next.room.dimsM = {
    widthM: matchingRoom.widthM,
    depthM: matchingRoom.depthM,
    heightM: matchingRoom.heightM,
  };
  next.room.openings = matchingRoom.openings.map((o) => ({ ...o }));
  delete next.room.customPolygon;

  for (const obj of Object.values(next.objects)) {
    obj.transform.position = snapPositionToRoomBounds(
      obj,
      obj.transform.position,
      next.room.dimsM,
      false,
    );
  }

  return next;
}

export type FloorPlanWallResizeMode = "expand" | "partition";

export const ROOM_WIDTH_MIN_M = 1.8;
export const ROOM_WIDTH_MAX_M = 15.0;
export const ROOM_DEPTH_MIN_M = 1.8;
export const ROOM_DEPTH_MAX_M = 15.0;
export const ROOM_HEIGHT_MIN_M = 2.2;
export const ROOM_HEIGHT_MAX_M = 6.0;

const SHARED_WALL_EPS = 0.08;

/**
 * Propagates a single room's width/depth/height change across attached rooms in a floor plan
 * so shared walls remain airtight with zero overlaps and zero detached gaps.
 *
 * - `"expand"` (default): pushes rooms attached to the east/south walls and keeps aligned
 *   column/row neighbours flush along shared exterior & partition walls.
 * - `"partition"`: moves the shared interior partition wall with adjacent neighbours while
 *   preserving the overall outer house footprint (clamping safely so no room drops below min size).
 */
export function propagateFloorPlanRoomResize(
  rooms: FloorPlanRoom[],
  activeRoomId: string,
  nextDims: { widthM?: number; depthM?: number; heightM?: number },
  wallMode: FloorPlanWallResizeMode = "expand",
): { widthM: number; depthM: number; heightM: number } {
  const target = rooms.find((r) => r.id === activeRoomId);
  if (!target) {
    return {
      widthM: roundMm(clamp(nextDims.widthM ?? 5, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M)),
      depthM: roundMm(clamp(nextDims.depthM ?? 4, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M)),
      heightM: roundMm(clamp(nextDims.heightM ?? 2.9, ROOM_HEIGHT_MIN_M, ROOM_HEIGHT_MAX_M)),
    };
  }

  let nextW =
    nextDims.widthM !== undefined
      ? roundMm(clamp(nextDims.widthM, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M))
      : target.widthM;
  let nextD =
    nextDims.depthM !== undefined
      ? roundMm(clamp(nextDims.depthM, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M))
      : target.depthM;
  const nextH =
    nextDims.heightM !== undefined
      ? roundMm(clamp(nextDims.heightM, ROOM_HEIGHT_MIN_M, ROOM_HEIGHT_MAX_M))
      : target.heightM;

  // --- Horizontal (Width / X) propagation ---
  let dw = roundMm(nextW - target.widthM);
  if (Math.abs(dw) > 0.0005) {
    const oldLeft = target.xM;
    const oldRight = roundMm(target.xM + target.widthM);
    const oldTop = target.zM;
    const oldBottom = roundMm(target.zM + target.depthM);

    const overlapsZ = (other: FloorPlanRoom) =>
      other.zM < oldBottom - SHARED_WALL_EPS &&
      other.zM + other.depthM > oldTop + SHARED_WALL_EPS;

    const eastSharing = rooms.filter(
      (r) => r.id !== target.id && overlapsZ(r) && Math.abs(r.xM - oldRight) <= SHARED_WALL_EPS,
    );
    const westSharing = rooms.filter(
      (r) =>
        r.id !== target.id &&
        overlapsZ(r) &&
        Math.abs(r.xM + r.widthM - oldLeft) <= SHARED_WALL_EPS,
    );

    if (wallMode === "partition" && (eastSharing.length > 0 || westSharing.length > 0)) {
      if (eastSharing.length > 0) {
        const maxGrow = Math.min(...eastSharing.map((r) => r.widthM - ROOM_WIDTH_MIN_M));
        const maxShrink = Math.min(...eastSharing.map((r) => ROOM_WIDTH_MAX_M - r.widthM));
        dw = roundMm(clamp(dw, -maxShrink, maxGrow));
        nextW = roundMm(target.widthM + dw);
        target.widthM = nextW;
        for (const nb of eastSharing) {
          nb.xM = roundMm(nb.xM + dw);
          nb.widthM = roundMm(nb.widthM - dw);
        }
      } else {
        const maxGrow = Math.min(...westSharing.map((r) => r.widthM - ROOM_WIDTH_MIN_M));
        const maxShrink = Math.min(...westSharing.map((r) => ROOM_WIDTH_MAX_M - r.widthM));
        dw = roundMm(clamp(dw, -maxShrink, maxGrow));
        nextW = roundMm(target.widthM + dw);
        target.xM = roundMm(target.xM - dw);
        target.widthM = nextW;
        for (const nb of westSharing) {
          nb.widthM = roundMm(nb.widthM - dw);
        }
      }
    } else {
      target.widthM = nextW;
      for (const other of rooms) {
        if (other.id === target.id) continue;
        const otherRight = roundMm(other.xM + other.widthM);
        if (other.xM >= oldRight - SHARED_WALL_EPS) {
          // Attached east of oldRight (or in an east column aligned to oldRight) -> shift cleanly
          other.xM = roundMm(other.xM + dw);
        } else if (
          !overlapsZ(other) &&
          otherRight > oldLeft + SHARED_WALL_EPS &&
          Math.abs(otherRight - oldRight) <= SHARED_WALL_EPS
        ) {
          // Room stacked directly north/south sharing the same east boundary -> stay flush
          other.widthM = roundMm(clamp(other.widthM + dw, ROOM_WIDTH_MIN_M, ROOM_WIDTH_MAX_M));
        }
      }
    }
  }

  // --- Vertical (Depth / Z) propagation ---
  let dd = roundMm(nextD - target.depthM);
  if (Math.abs(dd) > 0.0005) {
    const curLeft = target.xM;
    const curRight = roundMm(target.xM + target.widthM);
    const oldTop = target.zM;
    const oldBottom = roundMm(target.zM + target.depthM);

    const overlapsX = (other: FloorPlanRoom) =>
      other.xM < curRight - SHARED_WALL_EPS &&
      other.xM + other.widthM > curLeft + SHARED_WALL_EPS;

    const southSharing = rooms.filter(
      (r) => r.id !== target.id && overlapsX(r) && Math.abs(r.zM - oldBottom) <= SHARED_WALL_EPS,
    );
    const northSharing = rooms.filter(
      (r) =>
        r.id !== target.id &&
        overlapsX(r) &&
        Math.abs(r.zM + r.depthM - oldTop) <= SHARED_WALL_EPS,
    );

    if (wallMode === "partition" && (southSharing.length > 0 || northSharing.length > 0)) {
      if (southSharing.length > 0) {
        const maxGrow = Math.min(...southSharing.map((r) => r.depthM - ROOM_DEPTH_MIN_M));
        const maxShrink = Math.min(...southSharing.map((r) => ROOM_DEPTH_MAX_M - r.depthM));
        dd = roundMm(clamp(dd, -maxShrink, maxGrow));
        nextD = roundMm(target.depthM + dd);
        target.depthM = nextD;
        for (const nb of southSharing) {
          nb.zM = roundMm(nb.zM + dd);
          nb.depthM = roundMm(nb.depthM - dd);
        }
      } else {
        const maxGrow = Math.min(...northSharing.map((r) => r.depthM - ROOM_DEPTH_MIN_M));
        const maxShrink = Math.min(...northSharing.map((r) => ROOM_DEPTH_MAX_M - r.depthM));
        dd = roundMm(clamp(dd, -maxShrink, maxGrow));
        nextD = roundMm(target.depthM + dd);
        target.zM = roundMm(target.zM - dd);
        target.depthM = nextD;
        for (const nb of northSharing) {
          nb.depthM = roundMm(nb.depthM - dd);
        }
      }
    } else {
      target.depthM = nextD;
      for (const other of rooms) {
        if (other.id === target.id) continue;
        const otherBottom = roundMm(other.zM + other.depthM);
        if (other.zM >= oldBottom - SHARED_WALL_EPS) {
          // Attached south of oldBottom -> shift cleanly downward/upward
          other.zM = roundMm(other.zM + dd);
        } else if (
          !overlapsX(other) &&
          otherBottom > oldTop + SHARED_WALL_EPS &&
          Math.abs(otherBottom - oldBottom) <= SHARED_WALL_EPS
        ) {
          // Room beside target sharing the same horizontal partition wall -> stay flush
          other.depthM = roundMm(clamp(other.depthM + dd, ROOM_DEPTH_MIN_M, ROOM_DEPTH_MAX_M));
        }
      }
    }
  }

  // --- Ceiling Height sync across the same floor level ---
  if (Math.abs(nextH - target.heightM) > 0.0005) {
    for (const room of rooms) {
      room.heightM = nextH;
    }
  }

  return {
    widthM: target.widthM,
    depthM: target.depthM,
    heightM: target.heightM,
  };
}

/**
 * Updates the active room's dimensions (clamped to realistic architectural bounds:
 * width/depth 1.8–15.0 m, ceiling 2.2–6.0 m), propagates shared walls cleanly to attached
 * rooms, keeps wall openings valid, and re-snaps all objects cleanly inside bounds.
 */
export function updateRoomDimensions(
  doc: SceneDocument,
  dims: { widthM?: number; depthM?: number; heightM?: number },
  wallMode: FloorPlanWallResizeMode = "expand",
): SceneDocument {
  const next = structuredClone(doc);
  const prevW = next.room.dimsM.widthM;
  const prevD = next.room.dimsM.depthM;
  const resolved = propagateFloorPlanRoomResize(
    next.floorPlan.rooms,
    next.room.id,
    dims,
    wallMode,
  );
  const { widthM, depthM, heightM } = resolved;

  next.room.dimsM = { widthM, depthM, heightM };

  // Clamp openings so they stay cleanly inside resized wall spans
  for (const opening of next.room.openings) {
    const wallSpan =
      opening.wall === "north" || opening.wall === "south" ? widthM : depthM;
    opening.widthM = roundMm(Math.min(opening.widthM, Math.max(0.6, wallSpan - 0.36)));
    const maxOffset = Math.max(0, wallSpan / 2 - opening.widthM / 2 - 0.15);
    opening.offsetM = roundMm(clamp(opening.offsetM, -maxOffset, maxOffset));
    if (opening.sillHeightM + opening.heightM > heightM - 0.1) {
      opening.heightM = roundMm(Math.max(0.8, heightM - opening.sillHeightM - 0.15));
    }
  }

  // Re-snap all placed objects cleanly inside the updated room envelope
  if (next.room.customPolygon && next.room.customPolygon.length >= 3) {
    const ratioX = prevW > 0 ? widthM / prevW : 1;
    const ratioZ = prevD > 0 ? depthM / prevD : 1;
    reconcileRoomObjectsToPolygon(next, next.room.customPolygon, ratioX, ratioZ);
  } else {
    for (const obj of Object.values(next.objects)) {
      obj.transform.position = snapPositionToRoomBounds(
        obj,
        obj.transform.position,
        next.room.dimsM,
        false,
        next.room.customPolygon,
      );
    }
  }

  return next;
}

/**
 * Moves a door or window along its host wall to an exact metric offset from wall center,
 * clamping safely inside wall corners.
 */
export function moveWallOpening(
  doc: SceneDocument,
  openingId: string,
  offsetM: number,
): SceneDocument {
  const idx = doc.room.openings.findIndex((o) => o.id === openingId);
  if (idx === -1) return doc;

  const next = structuredClone(doc);
  const opening = next.room.openings[idx]!;
  const wallSpan =
    opening.wall === "north" || opening.wall === "south"
      ? next.room.dimsM.widthM
      : next.room.dimsM.depthM;
  const maxOffset = Math.max(0, wallSpan / 2 - opening.widthM / 2 - 0.15);
  opening.offsetM = roundMm(clamp(offsetM, -maxOffset, maxOffset));
  return next;
}
