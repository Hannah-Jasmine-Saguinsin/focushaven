import { Suspense, type Ref } from "react";
import { RoundedBox, Text } from "@react-three/drei";
import labelFont from "@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-500-normal.woff?url";
import type { Group } from "three";

import ClockButton from "./ClockButton";
import ClockDisplay, { formatClock } from "./ClockDisplay";
import { DEFAULT_CLOCK, useStudioStore } from "../../stores/useStudioStore";
import { useTimerStore } from "../../stores/timerStore";

const modeLabels = {
  focus: "FOCUS",
  shortBreak: "SHORT BREAK",
  longBreak: "LONG BREAK",
};

export function toggleClockTimer() {
  const { running, start, pause } = useTimerStore.getState();
  if (running) pause();
  else start();
}

export default function Clock({ readOnly = false, modelRef, canActivate }: {
  readOnly?: boolean;
  modelRef?: Ref<Group>;
  canActivate?: () => boolean;
}) {
  const appearance = useStudioStore((state) => state.clock);
  const remaining = useTimerStore(
    (state) => state.remaining
  );

  const running = useTimerStore(
    (state) => state.running
  );

  const mode = useTimerStore(
    (state) => state.mode
  );

  const hasPausedSession = useTimerStore((state) =>
    state.remaining > 0 && state.sessionSnapshot !== null
  );

  const reset = useTimerStore(
    (state) => state.reset
  );

  return (
    <group ref={modelRef} position={[0, 1.3, 0]}>

      {/* Main clock body */}

      <RoundedBox
        args={[3.8, 2.5, 0.95]}
        radius={0.25}
        smoothness={6}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={appearance.casing}
          roughness={0.38}
          metalness={0.03}
        />
      </RoundedBox>

      {/* Front cream panel */}

      <RoundedBox
        args={[3.5, 2.2, 0.15]}
        radius={0.2}
        position={[0, 0, 0.48]}
        castShadow
      >
        <meshStandardMaterial
          color={appearance.bezel}
          roughness={0.52}
        />
      </RoundedBox>

      {/* Display frame */}

      <RoundedBox
        args={[3.05, 1.2, 0.12]}
        radius={0.15}
        position={[0, 0.25, 0.57]}
      >
        <meshStandardMaterial
          color={appearance.accent}
          roughness={0.46}
          metalness={0.08}
        />
      </RoundedBox>

      {/* Dark digital screen */}

      <RoundedBox
        args={[2.85, 1.02, 0.08]}
        radius={0.12}
        position={[0, 0.25, 0.64]}
      >
        <meshStandardMaterial
          color={appearance.screen}
          roughness={0.38}
        />
      </RoundedBox>

      {/* Functional countdown */}

      <ClockDisplay
        display={formatClock(remaining)}
        mode={modeLabels[mode]}
        status={remaining === 0 ? "COMPLETE" : running ? "IN SESSION" : "READY"}
        color={appearance.digits}
      />

      {/* Physical controls */}

      <ClockButton
        label={running ? "PAUSE" : hasPausedSession ? "RESUME" : "START"}
        position={[-0.65, -0.65, 0.65]}
        color={appearance.buttons}
        onClick={readOnly || remaining === 0 ? undefined : toggleClockTimer}
        canActivate={canActivate}
      />

      <ClockButton
        label="RESET"
        position={[0.65, -0.65, 0.65]}
        color={appearance.buttons === DEFAULT_CLOCK.buttons ? "#e9d4b5" : appearance.buttons}
        onClick={readOnly ? undefined : reset}
        canActivate={canActivate}
      />

      {/* Small brand marking */}

      <Suspense fallback={null}>
        <Text
          font={labelFont}
          position={[0, 0.98, 0.57]}
          fontSize={0.11}
          color="#94734e"
          anchorX="center"
        >
          F O C U S H A V E N
        </Text>
      </Suspense>

      {/* Clock feet */}

      {[-1.2, 1.2].map((x) => (
        <RoundedBox
          key={x}
          args={[0.55, 0.2, 0.7]}
          radius={0.07}
          position={[x, -1.2, 0]}
          castShadow
        >
          <meshStandardMaterial color={appearance.accent === DEFAULT_CLOCK.accent ? "#b99b76" : appearance.accent} />
        </RoundedBox>
      ))}

    </group>
  );
}
