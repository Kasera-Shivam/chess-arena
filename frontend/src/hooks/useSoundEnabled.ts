import { useCallback, useState } from "react";
import { isSoundEnabled, playSound, setSoundEnabled } from "@/lib/sounds";

export function useSoundEnabled() {
  const [soundOn, setSoundOn] = useState(isSoundEnabled);

  const toggleSound = useCallback(() => {
    const next = !isSoundEnabled();
    setSoundEnabled(next);
    setSoundOn(next);
    if (next) playSound("move");
  }, []);

  return { soundOn, toggleSound };
}
