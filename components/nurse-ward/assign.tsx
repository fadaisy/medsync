"use client";

import type { WardPatient } from "./screens";
import type { NurseActionState } from "@/app/nurse/actions";
import { useActionState } from "react";

import { assignPatientToNurseAction } from "@/app/nurse/actions";
import { initialsOf, k, Lvl } from "./ui";

/**
 * One row of prototype v82's Assign nurses: the patient, NEWS2, and who has them. Choosing a nurse and Assign records
 * the pairing through the same audited action as before; the previous pairing ends.
 */
export function AssignRow({
  p,
  nurses,
  current,
  wardId,
}: {
  p: WardPatient;
  nurses: { id: string; name: string }[];
  current: string | null;
  wardId: string | null;
}) {
  const [state, action, pending] = useActionState<NurseActionState, FormData>(
    assignPatientToNurseAction,
    {},
  );
  return (
    <form action={action} className={k("cf-row", "three")}>
      <span className={k("cf-who")}>
        <span className={k("pav")}>{initialsOf(p.patientCode.replace(/[-_]/g, " ")) || "P"}</span>
        <span style={{ minWidth: 0 }}>
          <span className={k("nm")}>{p.patientCode}</span>
          <span className={k("cf-mt")}>
            {state.error ?? (state.ok ? "Assigned" : current ? "Assigned now" : "Not assigned")}
          </span>
        </span>
      </span>
      <Lvl total={p.news.total} emergency={p.news.emergency} band={p.news.bandLabel} />
      <span className={k("cf-act")}>
        <input type="hidden" name="patient_user_id" value={p.patientUserId} />
        {wardId ? <input type="hidden" name="ward_id" value={wardId} /> : null}
        <input type="hidden" name="relationship_kind" value="primary" />
        <input type="hidden" name="reason" value="Assigned for today's shift." />
        <select
          className={k("sel")}
          name="nurse_user_id"
          defaultValue={current ?? ""}
          required
          aria-label={`Nurse for ${p.patientCode}`}
        >
          <option value="" disabled>
            Not assigned
          </option>
          {nurses.map((n) => (
            <option key={n.id} value={n.id}>
              {n.name}
            </option>
          ))}
        </select>
        <button type="submit" className={k("btn", "k", "sm")} disabled={pending}>
          {pending ? "Assigning…" : "Assign"}
        </button>
      </span>
    </form>
  );
}
