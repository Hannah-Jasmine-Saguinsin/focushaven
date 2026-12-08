import { lightingProfiles, useStudioStore } from "../stores/useStudioStore";
import { usePreferencesStore } from "../stores/preferencesStore";

export default function Lighting({ studio = false }: { studio?: boolean }) {
  const profile = useStudioStore((state) => studio ? lightingProfiles[state.room.lighting] : undefined);
  const daylight = lightingProfiles.Daylight;
  const ambientScale = profile ? profile.ambient / daylight.ambient : 1;
  const keyScale = profile ? profile.key / daylight.key : 1;
  const shadows = usePreferencesStore((state) => state.shadows);
  const shadowSize = usePreferencesStore((state) => state.quality === "Low" ? 1024 : 2048);

  return (
    <>
      <ambientLight
        intensity={1.1 * ambientScale}
        color={profile?.color ?? "#fff5e5"}
      />

      <hemisphereLight
        args={["#fff9ee", "#c9a982", 1.5]}
        intensity={1.5 * ambientScale}
      />

      <directionalLight
        key={shadowSize}
        position={[-5, 9, 7]}
        intensity={1.8 * keyScale}
        color={profile?.color ?? "#fff2d8"}
        castShadow={shadows}
        shadow-mapSize-width={shadowSize}
        shadow-mapSize-height={shadowSize}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-normalBias={0.025}
        shadow-radius={4}
      />

      <directionalLight
        position={[6, 4, 5]}
        intensity={0.7 * keyScale}
        color={profile?.color ?? "#fff5e4"}
      />
    </>
  );
}
