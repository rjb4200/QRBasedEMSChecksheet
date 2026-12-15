"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveUnitCrew } from "@/app/units/[id]/actions";
import { MonthlyCheckReminderBanner } from "@/components/monthly-check-banner";
import { acknowledgeMonthlyCheck } from "@/components/monthly-check-actions";

export function MonthlyCheckGate({ unitId, unitName, dueDate, overdue, lockedNames }: {
  unitId: string;
  unitName: string;
  dueDate: string;
  overdue: boolean;
  lockedNames: string;
}) {
  const router = useRouter();
  const [names, setNames] = useState(lockedNames);
  const [locked, setLocked] = useState(Boolean(lockedNames));
  const [accepted, setAccepted] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const formattedDueDate = new Intl.DateTimeFormat("en-US", { dateStyle: "long", timeZone: "UTC" })
    .format(new Date(`${dueDate}T00:00:00Z`));

  return (
    <main className="grid min-h-screen place-items-center bg-slate-800 px-4 py-8">
      <section aria-labelledby="monthly-check-title" className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl">
        <h1 id="monthly-check-title" className="mb-4 text-2xl font-black">{unitName}: Monthly Check Required</h1>
        <MonthlyCheckReminderBanner overdueDate={overdue ? formattedDueDate : undefined} />
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          setError("");
          startTransition(async () => {
            try {
              if (!locked) {
                await saveUnitCrew(unitId, names.trim());
                setLocked(true);
                return;
              }
              const result = await acknowledgeMonthlyCheck(unitId, dueDate, accepted);
              if (result.error) {
                setError(result.error);
                router.refresh();
                return;
              }
              router.refresh();
            } catch {
              setError("Could not save. Try again.");
            }
          });
        }}>
          <label className="block font-semibold" htmlFor="monthly-crew">Crew / Providers checking this unit</label>
          <input id="monthly-crew" className="w-full rounded-xl border border-slate-400 p-3"
            value={names} onChange={(event) => setNames(event.target.value)} maxLength={1000}
            readOnly={locked || pending} required />
          <fieldset disabled={!locked || pending} className="disabled:opacity-60">
            <label className="flex items-start gap-3">
              <input className="mt-1 size-5 shrink-0" type="checkbox" checked={accepted}
                onChange={(event) => setAccepted(event.target.checked)} />
              <span>I acknowledge that this unit’s monthly inventory check {overdue ? `was due on ${formattedDueDate}` : "is due today"} and that the crew is responsible for completing it.</span>
            </label>
          </fieldset>
          {error && <p role="alert" className="font-semibold text-red-700">{error}</p>}
          <button type="submit" disabled={pending || (locked ? !accepted : !names.trim())}
            className="w-full rounded-xl bg-red-700 px-4 py-3 font-bold text-white disabled:opacity-50">
            {pending ? "Saving…" : locked ? "Acknowledge and continue" : "Lock crew names"}
          </button>
        </form>
      </section>
    </main>
  );
}
