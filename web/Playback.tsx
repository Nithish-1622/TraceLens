import type { Route } from "./model";
import EventMap from "./EventMap";
import { useEffect, useState } from "react";
import type { Frame } from "./result";
export default function Playback({
  frames,
  route,
}: {
  frames: Frame[];
  route: Route;
}) {
  const [index, I] = useState(0),
    [playing, P] = useState(false),
    [speed, S] = useState(1);
  const f = frames[index];
  useEffect(() => {
    if (!playing) return;
    const timer = setTimeout(() => {
      if (index === frames.length - 1) P(false);
      else I(index + 1);
    }, 240 / speed);
    return () => clearTimeout(timer);
  }, [playing, index, speed, frames]);
  if (!f) return null;
  const max = Math.max(...frames.map((x) => x.peak ?? 0), 1);
  function step(n: number) {
    P(false);
    I(n);
  }
  return (
    <div className="player">
      <h3>
        Virtual time · {f.time.toFixed(2)} / {frames.at(-1)!.time.toFixed(2)} ms
      </h3>
      <p>
        {f.events
          ? "Window totals with final event and replica state · bars show peak queue"
          : "Legacy report · partial event history"}
      </p>
      {f.events && <EventMap frame={f} route={route} />}
      <div className="spark" aria-hidden="true">
        {frames.map((x, i) => (
          <span
            key={i}
            style={{
              height: Math.max(5, ((x.peak ?? 0) * 100) / max) + "%",
              background:
                i === index ? "white" : x.losses ? "#ff8484" : "#75bbff",
              opacity: i > index ? 0.35 : 1,
            }}
          />
        ))}
      </div>
      <input
        aria-label="Simulation event"
        type="range"
        value={index}
        min="0"
        max={frames.length - 1}
        onChange={(e) => step(+e.target.value)}
      />
      <div className="stack">
        <button disabled={!index} onClick={() => step(index - 1)}>
          Previous
        </button>
        <button
          onClick={() => {
            if (index === frames.length - 1) I(0);
            P(!playing);
          }}
        >
          {playing ? "Pause" : "Play events"}
        </button>
        <button
          disabled={index === frames.length - 1}
          onClick={() => step(index + 1)}
        >
          Next
        </button>
        <select
          aria-label="Playback speed"
          value={speed}
          onChange={(e) => S(+e.target.value)}
        >
          {[0.25, 1, 2, 4].map((v) => (
            <option key={v} value={v}>
              {v}×
            </option>
          ))}
        </select>
      </div>
      <output>
        Request {f.request + 1} · {f.station} {f.replica ? "#" + f.replica : ""}{" "}
        · {f.event}
      </output>
      {f.events && (
        <p>
          {f.busy} busy · {f.queued} queued · {f.events} events · {f.completed}{" "}
          completed · {f.losses} lost in window
        </p>
      )}
    </div>
  );
}
