import type { NurseScope } from "@/lib/nurse/scope";
import Link from "next/link";
import { and, eq, gte, inArray, lte, or } from "drizzle-orm";

import { PlanView } from "@/components/wards/plan/plan-view";
import { db } from "@/db";
import { wardCalendarEvents } from "@/db/schema/ward-desk";
import { CAL_KINDS, standing } from "@/lib/ward-desk/fold";
import { loadBedBoard } from "@/lib/wards/board";
import { wardBuilderLiveFor } from "@/lib/wards/feature";
import { dayWord, hm, k } from "./ui";

const isMissingTable = (e: unknown): boolean =>
  typeof e === "object" &&
  e !== null &&
  (("code" in e && e.code === "42P01") || ("cause" in e && isMissingTable(e.cause)));

/** Prototype v82's "Ward layout" card: the published ward plan with each bed's live state (ADR 0194), read only. */
export async function WardLayoutCard({ scope }: { scope: NurseScope }) {
  const wardId = scope.inChargeWardIds[0];
  if (!wardId || !wardBuilderLiveFor(scope.hospitalId)) return null;
  const data = await loadBedBoard(scope.hospitalId, wardId, { patients: "none", tabs: [] });
  if (!data?.doc) return null;
  return (
    <div className={k("cf-card")}>
      <div className={k("cf-grp")}>
        Ward layout<em>{data.ward.name} · from the ward builder</em>
        <span className={k("grow")} />
        <Link
          href={`/nurse/beds?ward=${wardId}`}
          prefetch={false}
          className={k("btn", "sm", "q")}
          style={{ minHeight: 28 }}
        >
          Bed board
        </Link>
      </div>
      <div style={{ padding: "8px 14px 14px", maxHeight: 380, overflow: "auto" }}>
        <PlanView
          doc={data.doc}
          mode="live"
          label={`${data.ward.name} plan`}
          grid={false}
          states={Object.fromEntries(data.beds.map((b) => [b.key, b.state]))}
        />
      </div>
    </div>
  );
}

/** Prototype v82's "Ward calendar" queue beside Ward overview: the next seven days of the ward's and department's activities. */
export async function WardCalendarSide({ scope }: { scope: NurseScope }) {
  const now = new Date();
  let rows: (typeof wardCalendarEvents.$inferSelect)[] = [];
  try {
    rows = await db
      .select()
      .from(wardCalendarEvents)
      .where(
        and(
          eq(wardCalendarEvents.hospitalId, scope.hospitalId),
          gte(wardCalendarEvents.startsAt, now),
          lte(wardCalendarEvents.startsAt, new Date(now.getTime() + 7 * 86_400_000)),
          or(
            eq(wardCalendarEvents.departmentId, scope.departmentId),
            scope.inChargeWardIds.length
              ? inArray(wardCalendarEvents.wardId, scope.inChargeWardIds)
              : undefined,
          ),
        ),
      );
  } catch (e) {
    if (!isMissingTable(e)) throw e;
  }
  const events = standing(rows)
    .filter((e) => e.state === "active")
    .sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
  return (
    <aside className={k("cf-q")} aria-label="Ward calendar">
      <div className={k("cf-qh")}>
        <b>Ward calendar</b>
        <em>{events.length}</em>
        <span className={k("grow")} />
        <Link href="/nurse/calendar" prefetch={false} className={k("btn", "xs", "k")}>
          + Add
        </Link>
      </div>
      <div className={k("cf-qs")}>
        {events.length ? (
          events.map((e) => (
            <div key={e.id} className={k("cf-qi")}>
              <span style={{ minWidth: 0 }}>
                <b>{e.title}</b>
                <span className={k("cf-mt")}>
                  {dayWord(e.startsAt)} {hm(e.startsAt)}
                  {e.place ? ` · ${e.place}` : ""}
                </span>
              </span>
              <span className={k("cf-tag")}>
                {CAL_KINDS[e.kind as keyof typeof CAL_KINDS] ?? e.kind}
              </span>
            </div>
          ))
        ) : (
          <div className={k("cf-empty")}>Nothing on the calendar this week.</div>
        )}
      </div>
      <div className={k("cf-qf")}>
        The ward&rsquo;s and the department&rsquo;s activities, the next seven days.
      </div>
    </aside>
  );
}
