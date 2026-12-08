import { create } from "zustand";
import { persist } from "zustand/middleware";
import { localPersistence } from "./localPersistence";
import { useRoomStore } from "./roomStore";

export type Lighting = "Daylight" | "Evening" | "Night";
export type Chair = "Classic" | "Caramel" | "Sage";
export type Decor = "plant" | "lamp" | "books" | "mug";
export type ClockAppearance = {
  casing: string;
  bezel: string;
  screen: string;
  digits: string;
  buttons: string;
  accent: string;
};

export const DEFAULT_CLOCK: ClockAppearance = {
  casing: "#F2CD83",
  bezel: "#FFF0CB",
  screen: "#39382E",
  digits: "#F8E3A5",
  buttons: "#F2CD83",
  accent: "#A78A62",
};

export const clockPresets = {
  Honey: {
    casing: "#E6C77D", bezel: "#FFF0D1", screen: "#302C21",
    digits: "#FFE5A0", buttons: "#EAD29B", accent: "#B58B4C",
  },
  Sage: {
    casing: "#A8B59A", bezel: "#E8EBDD", screen: "#29372E",
    digits: "#E8F4C9", buttons: "#C5D0B6", accent: "#788A70",
  },
  Rose: {
    casing: "#D6A69C", bezel: "#F8E6DD", screen: "#423032",
    digits: "#FFE4D4", buttons: "#E8BEB0", accent: "#AA766A",
  },
  Midnight: {
    casing: "#51566A", bezel: "#777D91", screen: "#202330",
    digits: "#F6DFA8", buttons: "#9296A6", accent: "#C5A36C",
  },
} satisfies Record<string, ClockAppearance>;

function mergeClock(base: ClockAppearance, patch?: Partial<ClockAppearance>) {
  const clock = { ...base };
  for (const key of Object.keys(DEFAULT_CLOCK) as (keyof ClockAppearance)[]) {
    const color = patch?.[key];
    if (typeof color === "string" && /^#[0-9a-f]{6}$/i.test(color)) {
      clock[key] = color.toUpperCase();
    }
  }
  return clock;
}

export type RoomConfig = {
  wood: string;
  wall: string;
  floor: string;
  chair: Chair;
  chairColorOverride?: string;
  lighting: Lighting;
  decor: Record<Decor, boolean>;
};

export const chairColors: Record<Chair, string> = {
  Classic: "#6F6857",
  Caramel: "#C8A17E",
  Sage: "#9FA88C",
};

export const defaultRoom: RoomConfig = {
  wood: "#C79B60",
  wall: "#F5EACB",
  floor: "#DFCAA0",
  chair: "Classic",
  lighting: "Daylight",
  decor: { plant: false, lamp: true, books: true, mug: false },
};

export const presets = {
  "Honey Haven": defaultRoom,
  "Quiet Forest": {
    ...defaultRoom, wood: "#E3D0AD", wall: "#D6DEC8", floor: "#D8CBB0",
    chair: "Sage", decor: { ...defaultRoom.decor, plant: true },
  },
  Rosewood: {
    ...defaultRoom, wood: "#966B48", wall: "#E9D1C8", floor: "#E4CBB7", chair: "Caramel",
  },
  "Midnight Dev": {
    ...defaultRoom, wood: "#966B48", wall: "#777F9B", floor: "#A39A91", lighting: "Night",
  },
} satisfies Record<string, RoomConfig>;

export type Preset = keyof typeof presets;

export const lightingProfiles = {
  Daylight: { ambient: 0.85, key: 2.2, color: "#FFF4DC", lamp: 0.35, sky: "#CADDE0" },
  Evening: { ambient: 0.48, key: 1.45, color: "#FFD0A0", lamp: 1.1, sky: "#DDB4A0" },
  Night: { ambient: 0.25, key: 0.65, color: "#B9C8FF", lamp: 1.8, sky: "#626D91" },
} as const;

type StudioState = {
  room: RoomConfig;
  clock: ClockAppearance;
  lampOn: boolean;
  update: (patch: Partial<Omit<RoomConfig, "decor" | "chairColorOverride">>) => void;
  toggle: (key: Decor) => void;
  toggleLamp: () => void;
  applyPreset: (name: Preset) => void;
  reset: () => void;
  setClock: (patch: Partial<ClockAppearance>) => void;
  resetClock: () => void;
};

const copyRoom = (room: RoomConfig): RoomConfig => ({ ...room, decor: { ...room.decor } });

function initialRoom() {
  const saved = useRoomStore.getState();
  const original = useRoomStore.getInitialState();
  const room = copyRoom(defaultRoom);

  // Studio takes over room persistence while retaining customized legacy values.
  if (saved.furnitureColor !== original.furnitureColor) room.wood = saved.furnitureColor.toUpperCase();
  if (saved.wallColor !== original.wallColor) room.wall = saved.wallColor.toUpperCase();
  if (saved.floorColor !== original.floorColor) room.floor = saved.floorColor.toUpperCase();
  if (saved.chairColor !== original.chairColor) {
    const color = saved.chairColor.toUpperCase();
    const chair = (Object.keys(chairColors) as Chair[]).find((name) => chairColors[name] === color);
    if (chair) room.chair = chair;
    else room.chairColorOverride = color;
  }

  return { room, lampOn: saved.lampOn };
}

export const useStudioStore = create<StudioState>()(
  persist(
    (set) => ({
      ...initialRoom(),
      clock: { ...DEFAULT_CLOCK },
      setClock: (patch) => set((state) => ({ clock: mergeClock(state.clock, patch) })),
      resetClock: () => set({ clock: { ...clockPresets.Honey } }),
      update: (patch) => set((state) => ({
        room: {
          ...state.room,
          ...patch,
          ...(patch.chair && { chairColorOverride: undefined }),
        },
      })),
      toggle: (key) => set((state) => ({
        room: { ...state.room, decor: { ...state.room.decor, [key]: !state.room.decor[key] } },
      })),
      toggleLamp: () => set((state) => ({ lampOn: !state.lampOn })),
      applyPreset: (name) => set({ room: copyRoom(presets[name]), lampOn: true }),
      reset: () => set({ room: copyRoom(defaultRoom), lampOn: true }),
    }),
    {
      name: "focushaven-studio-v1",
      storage: localPersistence("studio", 1),
      version: 1,
      partialize: ({ room, lampOn, clock }) => ({ room, lampOn, clock }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<Pick<StudioState, "room" | "lampOn" | "clock">> | undefined;
        return { ...current, ...saved, clock: mergeClock(DEFAULT_CLOCK, saved?.clock) };
      },
    }
  )
);
