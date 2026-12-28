import { useEffect, useState } from "react";
import { api } from "./api";
import type { Version } from "./twin";
import type { Route } from "./model";
import { validate } from "./validate";
export default function Versions({
  candidate,
  parent,
  trace,
  restore,
  select,
}: {
  candidate: Route;
  parent?: number;
  trace?: string;
  restore: (r: Route, id: number) => void;
  select: (id: number) => void;
}) {
  const [list, L] = useState<Version[]>([]),
    [label, N] = useState(""),
    [message, M] = useState("");
  const path = "v1/architectures";
  useEffect(() => {
    api(path)
      .then(L)
      .catch((e) => M(String(e)));
  }, [parent]);
  async function save() {
    try {
      const issue = validate(candidate);
      if (issue) throw Error(issue);
      const v: Version = await api(path, {
        label: label.trim(),
        parent: parent ?? null,
        trace: trace ?? null,
        route: candidate,
      });
      select(v.id);
      N("");
      M("Saved immutable version #" + v.id);
    } catch (e) {
      M(String(e));
    }
  }
  return (
    <div className="versions">
      <select
        aria-label="Architecture version"
        value=""
        onChange={async (e) => {
          try {
            if (!e.target.value) return;
            const v: Version = await api(path + "/" + e.target.value);
            restore(v.route, v.id);
            M("Restored #" + v.id + " · " + v.label);
          } catch (err) {
            M(String(err));
          }
        }}
      >
        <option value="">
          {parent ? "Fork of #" + parent : "Architecture history"}
        </option>
        {list.map((v) => (
          <option key={v.id} value={v.id}>
            #{v.id} · {v.label} {v.parent ? "← #" + v.parent : ""}
          </option>
        ))}
      </select>
      <input
        aria-label="Version name"
        placeholder="Version name"
        value={label}
        maxLength={80}
        onChange={(e) => N(e.target.value)}
      />
      <button disabled={!label.trim()} onClick={save}>
        Save snapshot
      </button>
      <span aria-live="polite">{message}</span>
    </div>
  );
}
