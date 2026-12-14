import { useMemo, useState } from "react";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { StatusBadge } from "./StatusBadge";
import { useCsm } from "../../csm/CsmContext";
import { compactMoney } from "../../csm/format";
import { csmStore } from "../../csm/store";
import type { ActionRow, Outcome } from "../../csm/types";

function Field({
  label,
  value,
  onChange,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {multiline ? (
        <textarea
          className="min-h-[72px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      ) : (
        <Input value={value} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  );
}

function today() {
  return new Date().toISOString().slice(0, 10);
}

export function EditableOutcomes({
  clientId,
  programAreaId,
}: {
  clientId: string;
  programAreaId?: string;
}) {
  const csm = useCsm();
  const outcomes = csm
    .outcomes(clientId)
    .filter((o) => !programAreaId || o.Program_Area_ID === programAreaId || !o.Program_Area_ID);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Outcome>>({});

  function openCreate() {
    const csmId = csm.allocations(clientId)[0]?.CSM_ID || "";
    setDraft({
      Outcome_ID: csm.nextId("O"),
      Client_ID: clientId,
      Program_Area_ID: "",
      Engagement_ID: "",
      Outcome_Name: "",
      Outcome_Description: "",
      Strategic_Priority: "High",
      Customer_Sponsor_Role: "",
      CSM_ID: csmId,
      Agreed_Date: today(),
      Target_Date: "",
      Outcome_Status: "Agreed",
      Est_Financial_Value_CAD: 0,
      Value_Type: "Cost avoidance",
      Customer_Validated: "N",
      Raised_By: csmStore.csmName(csmId) || "",
      Raised_Date: today(),
      Measuring: "",
      Last_Updated: today(),
    });
    setOpen(true);
  }

  function save() {
    if (!draft.Outcome_ID || !draft.Outcome_Name) return;
    csm.upsertOutcome({
      ...(draft as Outcome),
      Est_Financial_Value_CAD: Number(draft.Est_Financial_Value_CAD) || 0,
      Last_Updated: today(),
    });
    setOpen(false);
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Tracker: who raised it, when, what it measures. Actions map many-to-many below.
        </p>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add outcome
        </Button>
      </div>

      <div className="space-y-3">
        {outcomes.map((o) => {
          const kpis = csm.outcomeKpis(o.Outcome_ID);
          const linkedActions = csm.actionsForOutcome(o.Outcome_ID);
          return (
            <div key={o.Outcome_ID} className="rounded-lg border bg-background/70 p-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold">{o.Outcome_Name}</h3>
                    <StatusBadge status={o.Outcome_Status} />
                  </div>
                  <p className="mt-1 text-sm text-muted-foreground">{o.Outcome_Description}</p>
                  <div className="mt-2 grid gap-1 text-[11px] text-muted-foreground sm:grid-cols-2">
                    <div>
                      <span className="font-semibold text-foreground/80">Raised by</span>{" "}
                      {o.Raised_By || "—"}
                    </div>
                    <div>
                      <span className="font-semibold text-foreground/80">Raised</span>{" "}
                      {o.Raised_Date || "—"}
                    </div>
                    <div className="sm:col-span-2">
                      <span className="font-semibold text-foreground/80">Measuring</span>{" "}
                      {o.Measuring || "—"}
                    </div>
                    <div>
                      Target {o.Target_Date || "—"} · {compactMoney(o.Est_Financial_Value_CAD)}
                    </div>
                    <div>Updated {o.Last_Updated || "—"}</div>
                  </div>
                </div>
                <div className="flex gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setDraft({ ...o });
                      setOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => csm.deleteOutcome(o.Outcome_ID)}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {kpis.length ? (
                <ul className="mt-3 space-y-1 border-t pt-2 text-xs text-muted-foreground">
                  {kpis.map((k) => (
                    <li key={k.Outcome_KPI_ID}>
                      KPI {k.KPI_Role}: {csmStore.metric(k.Metric_ID)?.Metric_Name} ·{" "}
                      {k.Desired_Direction} · {k.Status_Flag || "—"}
                    </li>
                  ))}
                </ul>
              ) : null}

              <div className="mt-3 border-t pt-2">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Linked actions ({linkedActions.length})
                </div>
                <ul className="mt-1 space-y-1 text-xs text-muted-foreground">
                  {linkedActions.map((a) => (
                    <li key={a.Action_ID}>
                      <StatusBadge status={a.Action_Status} /> {a.Action_Description}
                    </li>
                  ))}
                  {!linkedActions.length ? <li>No actions linked yet</li> : null}
                </ul>
              </div>
            </div>
          );
        })}
        {!outcomes.length ? (
          <p className="text-sm text-muted-foreground">No outcomes yet. Add the first agreed outcome.</p>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Outcome tracker</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <Field
              label="Outcome name"
              value={draft.Outcome_Name || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Outcome_Name: v }))}
            />
            <Field
              label="Description"
              multiline
              value={draft.Outcome_Description || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Outcome_Description: v }))}
            />
            <Field
              label="What it is measuring"
              multiline
              value={draft.Measuring || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Measuring: v }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Raised by"
                value={draft.Raised_By || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Raised_By: v }))}
              />
              <Field
                label="Raised date"
                value={draft.Raised_Date || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Raised_Date: v }))}
              />
              <Field
                label="Status"
                value={draft.Outcome_Status || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Outcome_Status: v }))}
              />
              <Field
                label="Priority"
                value={draft.Strategic_Priority || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Strategic_Priority: v }))}
              />
              <Field
                label="Target date"
                value={draft.Target_Date || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Target_Date: v }))}
              />
              <Field
                label="Est. value CAD"
                value={String(draft.Est_Financial_Value_CAD ?? "")}
                onChange={(v) =>
                  setDraft((d) => ({ ...d, Est_Financial_Value_CAD: Number(v) || 0 }))
                }
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={save}>
              Save outcome
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ActionTracker({
  clientId,
  programAreaId,
}: {
  clientId: string;
  programAreaId?: string;
}) {
  const csm = useCsm();
  const actions = csm
    .actions(clientId)
    .filter((a) => !programAreaId || a.Program_Area_ID === programAreaId || !a.Program_Area_ID);
  const outcomes = csm
    .outcomes(clientId)
    .filter((o) => !programAreaId || o.Program_Area_ID === programAreaId || !o.Program_Area_ID);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<ActionRow>>({});
  const [selectedOutcomes, setSelectedOutcomes] = useState<string[]>([]);

  const outcomeOptions = useMemo(() => outcomes, [outcomes]);

  function openCreate() {
    setDraft({
      Action_ID: csm.nextId("A"),
      Outcome_ID: outcomes[0]?.Outcome_ID || "",
      Client_ID: clientId,
      Program_Area_ID: "",
      Origin_Engagement_ID: "",
      Action_Description: "",
      Action_Type: "Configure",
      Related_Capability_ID: "",
      Action_Owner: "",
      Owner_Type: "CSM",
      Priority: "Medium",
      Due_Date: "",
      Action_Status: "Not Started",
      Completion_Date: "",
      Evidence_Notes: "",
      Raised_By: "",
      Raised_Date: today(),
      Measuring: "",
      Last_Updated: today(),
    });
    setSelectedOutcomes(outcomes[0]?.Outcome_ID ? [outcomes[0].Outcome_ID] : []);
    setOpen(true);
  }

  function openEdit(a: ActionRow) {
    setDraft({ ...a });
    const linked = csm.outcomesForAction(a.Action_ID).map((o) => o.Outcome_ID);
    setSelectedOutcomes(linked.length ? linked : a.Outcome_ID ? [a.Outcome_ID] : []);
    setOpen(true);
  }

  function save() {
    if (!draft.Action_ID || !draft.Action_Description) return;
    const row: ActionRow = {
      ...(draft as ActionRow),
      Outcome_ID: selectedOutcomes[0] || "",
      Last_Updated: today(),
    };
    csm.upsertAction(row);
    csm.setActionOutcomes(row.Action_ID, clientId, selectedOutcomes);
    setOpen(false);
  }

  function toggleOutcome(id: string) {
    setSelectedOutcomes((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Map one action to many outcomes, or many actions to one outcome.
        </p>
        <Button type="button" size="sm" onClick={openCreate}>
          <Plus className="h-4 w-4" />
          Add action
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[760px] text-left text-sm">
          <thead className="bg-muted/50 text-[10px] uppercase tracking-wide text-muted-foreground">
            <tr>
              <th className="px-3 py-2">Action</th>
              <th className="px-3 py-2">Raised</th>
              <th className="px-3 py-2">Measuring</th>
              <th className="px-3 py-2">Outcomes</th>
              <th className="px-3 py-2">Status</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {actions.map((a) => {
              const linked = csm.outcomesForAction(a.Action_ID);
              return (
                <tr key={a.Action_ID} className="border-t align-top">
                  <td className="px-3 py-2">
                    <div className="font-medium">{a.Action_Description}</div>
                    <div className="text-[11px] text-muted-foreground">
                      {a.Action_Owner} · due {a.Due_Date || "—"}
                    </div>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">
                    {a.Raised_By || "—"}
                    <div>{a.Raised_Date || "—"}</div>
                  </td>
                  <td className="px-3 py-2 text-xs text-muted-foreground">{a.Measuring || "—"}</td>
                  <td className="px-3 py-2">
                    <div className="flex flex-wrap gap-1">
                      {linked.map((o) => (
                        <span
                          key={o.Outcome_ID}
                          className="rounded border bg-slate-50 px-1.5 py-0.5 text-[11px]"
                        >
                          {o.Outcome_Name}
                        </span>
                      ))}
                      {!linked.length ? (
                        <span className="text-xs text-muted-foreground">Unmapped</span>
                      ) : null}
                    </div>
                  </td>
                  <td className="px-3 py-2">
                    <StatusBadge status={a.Action_Status} />
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex gap-1">
                      <Button type="button" size="sm" variant="ghost" onClick={() => openEdit(a)}>
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => csm.deleteAction(a.Action_ID)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!actions.length ? (
          <p className="p-3 text-sm text-muted-foreground">No actions yet.</p>
        ) : null}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Action tracker</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <Field
              label="Action description"
              multiline
              value={draft.Action_Description || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Action_Description: v }))}
            />
            <Field
              label="What it is measuring / delivering"
              multiline
              value={draft.Measuring || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Measuring: v }))}
            />
            <div className="grid grid-cols-2 gap-3">
              <Field
                label="Raised by"
                value={draft.Raised_By || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Raised_By: v }))}
              />
              <Field
                label="Raised date"
                value={draft.Raised_Date || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Raised_Date: v }))}
              />
              <Field
                label="Owner"
                value={draft.Action_Owner || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Action_Owner: v }))}
              />
              <Field
                label="Status"
                value={draft.Action_Status || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Action_Status: v }))}
              />
              <Field
                label="Priority"
                value={draft.Priority || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Priority: v }))}
              />
              <Field
                label="Due date"
                value={draft.Due_Date || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Due_Date: v }))}
              />
            </div>
            <div>
              <Label className="text-xs">Map to outcomes (one or many)</Label>
              <div className="mt-2 max-h-40 space-y-1 overflow-y-auto rounded-md border p-2">
                {outcomeOptions.map((o) => (
                  <label key={o.Outcome_ID} className="flex items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-1"
                      checked={selectedOutcomes.includes(o.Outcome_ID)}
                      onChange={() => toggleOutcome(o.Outcome_ID)}
                    />
                    <span>
                      {o.Outcome_Name}
                      <span className="block text-[11px] text-muted-foreground">
                        {o.Outcome_Status}
                      </span>
                    </span>
                  </label>
                ))}
                {!outcomeOptions.length ? (
                  <p className="text-xs text-muted-foreground">Add an outcome first.</p>
                ) : null}
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={save}>
              Save action
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function EditableInsights({ clientId }: { clientId: string }) {
  const csm = useCsm();
  const rows = csm.insights(clientId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Record<string, string>>({});

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          onClick={() => {
            setDraft({
              Insight_ID: csm.nextId("I"),
              Client_ID: clientId,
              Deployment_ID: csmStore.deployments(clientId)[0]?.Deployment_ID || "",
              Metric_ID: "MET-015",
              Observed_Change: "",
              Interpretation: "Under Review",
              Context_Explanation: "",
              Linked_Outcome_ID: csm.outcomes(clientId)[0]?.Outcome_ID || "",
              Financial_Link: "",
              Recorded_By_CSM_ID: csm.allocations(clientId)[0]?.CSM_ID || "",
              Recorded_Date: today(),
              Observation_Start: "",
              Observation_End: "",
              Linked_Engagement_ID: "",
              Review_Date: "",
            });
            setOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Add insight
        </Button>
      </div>
      {rows.map((i) => (
        <div key={i.Insight_ID} className="rounded-lg border bg-background/70 p-3 text-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={i.Interpretation} />
                <span className="font-medium">{i.Observed_Change}</span>
              </div>
              <p className="mt-1 text-muted-foreground">{i.Context_Explanation}</p>
            </div>
            <div className="flex gap-1">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => {
                  setDraft({
                    Insight_ID: i.Insight_ID,
                    Client_ID: i.Client_ID,
                    Deployment_ID: i.Deployment_ID,
                    Metric_ID: i.Metric_ID,
                    Observed_Change: i.Observed_Change,
                    Interpretation: i.Interpretation,
                    Context_Explanation: i.Context_Explanation,
                    Linked_Outcome_ID: i.Linked_Outcome_ID,
                    Financial_Link: i.Financial_Link,
                    Recorded_By_CSM_ID: i.Recorded_By_CSM_ID,
                    Recorded_Date: i.Recorded_Date,
                    Observation_Start: i.Observation_Start,
                    Observation_End: i.Observation_End,
                    Linked_Engagement_ID: i.Linked_Engagement_ID,
                    Review_Date: i.Review_Date,
                  });
                  setOpen(true);
                }}
              >
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => csm.deleteInsight(i.Insight_ID)}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </div>
      ))}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Insight context</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <Field
              label="Observed change"
              value={draft.Observed_Change || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Observed_Change: v }))}
            />
            <Field
              label="Interpretation"
              value={draft.Interpretation || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Interpretation: v }))}
            />
            <Field
              label="Context explanation"
              multiline
              value={draft.Context_Explanation || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Context_Explanation: v }))}
            />
            <Field
              label="Financial link"
              value={draft.Financial_Link || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Financial_Link: v }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!draft.Insight_ID) return;
                csm.upsertInsight({
                  Insight_ID: draft.Insight_ID,
                  Client_ID: draft.Client_ID || clientId,
                  Deployment_ID: draft.Deployment_ID || "",
                  Metric_ID: draft.Metric_ID || "MET-015",
                  Observation_Start: draft.Observation_Start || "",
                  Observation_End: draft.Observation_End || "",
                  Observed_Change: draft.Observed_Change || "",
                  Interpretation: draft.Interpretation || "",
                  Context_Explanation: draft.Context_Explanation || "",
                  Linked_Outcome_ID: draft.Linked_Outcome_ID || "",
                  Linked_Engagement_ID: draft.Linked_Engagement_ID || "",
                  Financial_Link: draft.Financial_Link || "",
                  Recorded_By_CSM_ID: draft.Recorded_By_CSM_ID || "",
                  Recorded_Date: draft.Recorded_Date || today(),
                  Review_Date: draft.Review_Date || "",
                });
                setOpen(false);
              }}
            >
              Save insight
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
