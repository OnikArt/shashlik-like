import { useEffect, useState } from "react";

export function useWinterMode() {
  const [winterEnabled, setWinterEnabled] = useState(() => localStorage.getItem("winter-mode") === "on");
  useEffect(() => {
    document.documentElement.dataset.winter = winterEnabled ? "on" : "off";
    localStorage.setItem("winter-mode", winterEnabled ? "on" : "off");
  }, [winterEnabled]);
  return [winterEnabled, setWinterEnabled] as const;
}
