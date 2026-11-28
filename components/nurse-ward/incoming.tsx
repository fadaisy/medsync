"use client";

import type { myNotices } from "@/lib/notices/read";
import Link from "next/link";
import { useState, useTransition } from "react";

import { dismissNotice } from "@/lib/notices/actions";
import { hm, k } from "./ui";

/**
 * Prototype v82's "Coming to the ward" cards, from the care-request notices sent to the nurse in charge (ADR 0533).
 * The notices name staff and places only, never a patient; Done takes one off the desk.
 */
export function IncomingCards({
  notices,
  ward,
}: {
  notices: Awaited<ReturnType<typeof myNotices>>;
  ward: string;
}) {
  const [gone, setGone] = useState<ReadonlySet<string>>(new Set());
  const [error, setError] = useState<string | null>(null);
  const [busy, start] = useTransition();
  const shown = notices.filter((n) => !gone.has(n.id));
  return (
    <>
      <div className={k("cf-grp")} style={{ padding: "0 2px" }}>
        Coming to {ward}
        <em>give each a bed and a nurse</em>
      </div>
      {shown.length ? (
        shown.map((n) => (
          <div key={n.id} className={k("cf-card", "in-c")}>
            <div className={k("in-h")}>
              <span style={{ minWidth: 0, flex: 1 }}>
                <b>{n.subject}</b>
                <span className={k("cf-mt")}>{n.body}</span>
              </span>
              <span className={k("cf-tag")}>sent {hm(n.at)}</span>
            </div>
            <div className={k("in-a")}>
              <span className={k("grow")} />
              <button
                type="button"
                className={k("btn", "sm")}
                disabled={busy}
                onClick={() =>
                  start(async () => {
                    setError(null);
                    const r = await dismissNotice({ id: n.id });
                    if (r.ok) setGone((g) => new Set(g).add(n.id));
                    else setError(r.error);
                  })
                }
              >
                Done
              </button>
              <Link href="/nurse/beds" prefetch={false} className={k("btn", "k", "sm")}>
                Admit to a bed
              </Link>
            </div>
          </div>
        ))
      ) : (
        <div className={k("cf-card")}>
          <div className={k("cf-empty")}>No one is on the way to the ward.</div>
        </div>
      )}
      {error ? (
        <p role="alert" className={k("cf-note")}>
          {error}
        </p>
      ) : null}
    </>
  );
}
