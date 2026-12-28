import { recent } from "./preview-data";
import type { Span } from "./graph";
export function subscribe(
  set: (s: Span[]) => void,
  _error: (e: string) => void,
  status: (s: string) => void,
) {
  const read = () => set(recent());
  read();
  status("Demo");
  window.addEventListener("preview:trace", read);
  return () => window.removeEventListener("preview:trace", read);
}
