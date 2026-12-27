import { useEffect, useState } from "react";
import type { Frame } from "./result";
export default function Playback({ frames }: { frames: Frame[] }) {
  const [position, seek] = useState(0),
    [playing, play] = useState(false);
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      if (position + 1 >= frames.length) play(false);
      else seek(position + 1);
    }, 180);
    return () => clearTimeout(t);
  }, [playing, position, frames]);
  const frame = frames[position];
  if (!frame) return null;
  return (
    <div>
      <h3>Virtual clock · first {frames.length} events</h3>
      <button
        onClick={() => {
          if (position + 1 >= frames.length) seek(0);
          play(!playing);
        }}
      >
        {playing ? "Pause" : "Play events"}
      </button>
      <label>
        <input
          type="range"
          aria-label="Simulation event"
          value={position}
          min={0}
          max={frames.length - 1}
          onChange={(e) => {
            seek(+e.target.value);
            play(false);
          }}
        />
        {position + 1}
      </label>
      <output>
        {frame.time.toFixed(3)} ms · Request {frame.request + 1} ·{" "}
        {frame.station} · {frame.event}
      </output>
    </div>
  );
}
