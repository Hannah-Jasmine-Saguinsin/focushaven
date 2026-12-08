import { createContext, useContext, type ReactNode } from "react";
import type { RoomAction } from "./roomActions";

export const RoomInteractions = createContext<{
  available: RoomAction[];
  onAction: (id: RoomAction) => void;
  onHover: (id: RoomAction | null) => void;
  canClick: () => boolean;
} | null>(null);

export function RoomHotspot({ id, children }: { id: RoomAction; children: ReactNode }) {
  const interaction = useContext(RoomInteractions);
  if (!interaction?.available.includes(id)) return <>{children}</>;

  return (
    <group
      onPointerOver={(event) => {
        event.stopPropagation();
        interaction.onHover(id);
      }}
      onPointerOut={() => interaction.onHover(null)}
      onClick={(event) => {
        event.stopPropagation();
        if (event.delta <= 5 && interaction.canClick()) interaction.onAction(id);
      }}
    >
      {children}
    </group>
  );
}
