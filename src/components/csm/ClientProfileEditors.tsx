import { useState } from "react";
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
import { money } from "../../csm/format";
import type { Client, Contract, CsmAllocation, RevenueRow } from "../../csm/types";

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      <Input value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function AreaField({
  label,
  value,
  onChange,
  hint,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  hint?: string;
}) {
  return (
    <div className="space-y-1">
      <Label className="text-xs">{label}</Label>
      {hint ? <p className="text-[11px] text-muted-foreground">{hint}</p> : null}
      <textarea
        className="min-h-[96px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

export function AddClientButton() {
  const csm = useCsm();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Client>>({});

  function openCreate() {
    setDraft({
      Client_ID: csm.nextId("C"),
      Client_Name: "",
      Client_Type: "Commercial",
      Uses_Ministry_Hierarchy: "N",
      Segment: "Enterprise",
      Industry: "",
      Region: "Ontario, CA",
      Account_Owner: "",
      CSM_Coverage_Status: "Unassigned",
      Client_Status: "Active",
      Salesforce_Account_ID: "",
      Client_Since: new Date().toISOString().slice(0, 10),
      Contact_Who: "",
      Contact_Details: "",
      Reference_Notes: "",
    });
    setOpen(true);
  }

  return (
    <>
      <Button type="button" size="sm" onClick={openCreate}>
        <Plus className="h-4 w-4" />
        Add client
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>New client profile</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Client name"
                value={draft.Client_Name || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Client_Name: v }))}
              />
            </div>
            <Field
              label="Type"
              value={draft.Client_Type || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Client_Type: v }))}
            />
            <Field
              label="Segment"
              value={draft.Segment || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Segment: v }))}
            />
            <Field
              label="Industry"
              value={draft.Industry || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Industry: v }))}
            />
            <Field
              label="Region"
              value={draft.Region || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Region: v }))}
            />
            <Field
              label="CSM coverage"
              value={draft.CSM_Coverage_Status || ""}
              onChange={(v) => setDraft((d) => ({ ...d, CSM_Coverage_Status: v }))}
            />
            <Field
              label="Account owner"
              value={draft.Account_Owner || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Account_Owner: v }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                if (!draft.Client_ID || !draft.Client_Name) return;
                csm.upsertClient(draft as Client);
                setOpen(false);
              }}
            >
              Create client
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function EditableClientProfile({ clientId }: { clientId: string }) {
  const csm = useCsm();
  const client = csm.client(clientId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Client>>({});
  if (!client) return null;

  return (
    <>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          setDraft({ ...client });
          setOpen(true);
        }}
      >
        <Pencil className="h-3.5 w-3.5" />
        Edit profile
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit client profile</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Client name"
                value={draft.Client_Name || ""}
                onChange={(v) => setDraft((d) => ({ ...d, Client_Name: v }))}
              />
            </div>
            <Field
              label="Type"
              value={draft.Client_Type || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Client_Type: v }))}
            />
            <Field
              label="Segment"
              value={draft.Segment || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Segment: v }))}
            />
            <Field
              label="Industry"
              value={draft.Industry || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Industry: v }))}
            />
            <Field
              label="Region"
              value={draft.Region || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Region: v }))}
            />
            <Field
              label="CSM coverage"
              value={draft.CSM_Coverage_Status || ""}
              onChange={(v) => setDraft((d) => ({ ...d, CSM_Coverage_Status: v }))}
            />
            <Field
              label="Status"
              value={draft.Client_Status || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Client_Status: v }))}
            />
            <Field
              label="Uses ministry hierarchy (Y/N)"
              value={draft.Uses_Ministry_Hierarchy || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Uses_Ministry_Hierarchy: v }))}
            />
            <Field
              label="Account owner"
              value={draft.Account_Owner || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Account_Owner: v }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                csm.upsertClient(draft as Client);
                setOpen(false);
              }}
            >
              Save profile
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function EditableClientRelatedData({ clientId }: { clientId: string }) {
  const csm = useCsm();
  const client = csm.client(clientId);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Partial<Client>>({});
  if (!client) return null;

  return (
    <div className="space-y-3">
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setDraft({ ...client });
            setOpen(true);
          }}
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit contacts & references
        </Button>
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-lg border bg-background/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Who to contact
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm">
            {client.Contact_Who?.trim() || "No contact names yet."}
          </p>
        </div>
        <div className="rounded-lg border bg-background/70 p-3">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Contact details
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm">
            {client.Contact_Details?.trim() || "No emails / phones / roles yet."}
          </p>
        </div>
        <div className="rounded-lg border bg-background/70 p-3 md:col-span-2">
          <div className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            Reference material
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm text-muted-foreground">
            {client.Reference_Notes?.trim() ||
              "Free text for SharePoint links, decks, runbooks, or pointers to material elsewhere."}
          </p>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Client contacts & references</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <AreaField
              label="Who to contact"
              hint="Names and roles at the client"
              value={draft.Contact_Who || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Contact_Who: v }))}
            />
            <AreaField
              label="Contact details"
              hint="Emails, phones, escalation paths — free text"
              value={draft.Contact_Details || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Contact_Details: v }))}
            />
            <AreaField
              label="Reference material"
              hint="Links or notes pointing to material stored elsewhere"
              value={draft.Reference_Notes || ""}
              onChange={(v) => setDraft((d) => ({ ...d, Reference_Notes: v }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                csm.upsertClient({ ...(client as Client), ...draft } as Client);
                setOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function EditableFinancials({ clientId }: { clientId: string }) {
  const csm = useCsm();
  const contracts = csm.contracts(clientId);
  const allocations = csm.allocations(clientId);
  const revenue = csm.revenue(clientId);
  const [contractOpen, setContractOpen] = useState(false);
  const [allocOpen, setAllocOpen] = useState(false);
  const [revOpen, setRevOpen] = useState(false);
  const [contractDraft, setContractDraft] = useState<Partial<Contract>>({});
  const [allocDraft, setAllocDraft] = useState<Partial<CsmAllocation>>({});
  const [revDraft, setRevDraft] = useState<Partial<RevenueRow>>({});

  return (
    <div className="space-y-4">
      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Contracts
          </h3>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setContractDraft({
                Contract_ID: csm.nextId("CT"),
                Client_ID: clientId,
                Product_Service: "",
                Contract_Start: "",
                Contract_End: "",
                Renewal_Date: "",
                Annual_Contract_Value_CAD: 0,
                CSM_Commitment: "N",
                CSM_Committed_Days_Per_Month: 0,
                Contract_Status: "Active",
                Salesforce_Opportunity_ID: "",
              });
              setContractOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Contract
          </Button>
        </div>
        <div className="space-y-2">
          {contracts.map((c) => (
            <div key={c.Contract_ID} className="flex items-start justify-between gap-2 rounded-lg border p-2 text-sm">
              <div>
                <div className="font-medium">{c.Product_Service}</div>
                <div className="text-xs text-muted-foreground">
                  ACV {money(c.Annual_Contract_Value_CAD)} · renews {c.Renewal_Date || "—"} ·{" "}
                  {c.CSM_Committed_Days_Per_Month} CSM days
                </div>
                <StatusBadge status={c.Contract_Status} />
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setContractDraft({ ...c });
                    setContractOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => csm.deleteContract(c.Contract_ID)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            CSM allocations
          </h3>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setAllocDraft({
                Allocation_ID: csm.nextId("AL"),
                Client_ID: clientId,
                Program_Area_ID: "",
                CSM_ID: "",
                Allocation_Start: "",
                Allocation_End: "",
                Allocated_Days_Per_Month: 0,
                Allocation_Type: "Contracted - Billable",
                Allocation_Status: "Active",
                Notes: "",
              });
              setAllocOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Allocation
          </Button>
        </div>
        <div className="space-y-2">
          {allocations.map((a) => (
            <div key={a.Allocation_ID} className="flex items-start justify-between gap-2 rounded-lg border p-2 text-sm">
              <div>
                <div className="font-medium">
                  {a.CSM_ID} · {a.Allocated_Days_Per_Month} days/mo
                </div>
                <div className="text-xs text-muted-foreground">{a.Allocation_Type}</div>
                <StatusBadge status={a.Allocation_Status} />
              </div>
              <div className="flex gap-1">
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    setAllocDraft({ ...a });
                    setAllocOpen(true);
                  }}
                >
                  <Pencil className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => csm.deleteAllocation(a.Allocation_ID)}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Revenue months (T12 window)
          </h3>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => {
              setRevDraft({
                Revenue_ID: csm.nextId("R"),
                Client_ID: clientId,
                Period_Start: csm.meta.latestMonth,
                Revenue_Category: "Recurring Platform",
                Actual_Revenue_CAD: 0,
                Expected_Revenue_CAD: 0,
                Revenue_Status: "Actual",
                Source_System: "Salesforce",
                Extract_ID: "MANUAL",
              });
              setRevOpen(true);
            }}
          >
            <Plus className="h-3.5 w-3.5" />
            Revenue row
          </Button>
        </div>
        <div className="max-h-48 overflow-y-auto rounded-lg border">
          <table className="w-full text-left text-xs">
            <thead className="sticky top-0 bg-muted/80 text-muted-foreground">
              <tr>
                <th className="px-2 py-1">Period</th>
                <th className="px-2 py-1">Category</th>
                <th className="px-2 py-1">Actual</th>
                <th className="px-2 py-1">Expected</th>
                <th className="px-2 py-1" />
              </tr>
            </thead>
            <tbody>
              {revenue.slice(0, 24).map((r) => (
                <tr key={r.Revenue_ID} className="border-t">
                  <td className="px-2 py-1">{r.Period_Start}</td>
                  <td className="px-2 py-1">{r.Revenue_Category}</td>
                  <td className="px-2 py-1 tabular-nums">{money(r.Actual_Revenue_CAD)}</td>
                  <td className="px-2 py-1 tabular-nums">{money(r.Expected_Revenue_CAD)}</td>
                  <td className="px-2 py-1">
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7"
                        onClick={() => {
                          setRevDraft({ ...r });
                          setRevOpen(true);
                        }}
                      >
                        <Pencil className="h-3 w-3" />
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        className="h-7"
                        onClick={() => csm.deleteRevenue(r.Revenue_ID)}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={contractOpen} onOpenChange={setContractOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Contract</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field
                label="Product / service"
                value={contractDraft.Product_Service || ""}
                onChange={(v) => setContractDraft((d) => ({ ...d, Product_Service: v }))}
              />
            </div>
            <Field
              label="ACV CAD"
              value={String(contractDraft.Annual_Contract_Value_CAD ?? "")}
              onChange={(v) =>
                setContractDraft((d) => ({
                  ...d,
                  Annual_Contract_Value_CAD: Number(v) || 0,
                }))
              }
            />
            <Field
              label="CSM days / month"
              value={String(contractDraft.CSM_Committed_Days_Per_Month ?? "")}
              onChange={(v) =>
                setContractDraft((d) => ({
                  ...d,
                  CSM_Committed_Days_Per_Month: Number(v) || 0,
                }))
              }
            />
            <Field
              label="Renewal date"
              value={contractDraft.Renewal_Date || ""}
              onChange={(v) => setContractDraft((d) => ({ ...d, Renewal_Date: v }))}
            />
            <Field
              label="Status"
              value={contractDraft.Contract_Status || ""}
              onChange={(v) => setContractDraft((d) => ({ ...d, Contract_Status: v }))}
            />
            <Field
              label="CSM commitment (Y/N)"
              value={contractDraft.CSM_Commitment || ""}
              onChange={(v) => setContractDraft((d) => ({ ...d, CSM_Commitment: v }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setContractOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                csm.upsertContract(contractDraft as Contract);
                setContractOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={allocOpen} onOpenChange={setAllocOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>CSM allocation</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            <Field
              label="CSM ID"
              value={allocDraft.CSM_ID || ""}
              onChange={(v) => setAllocDraft((d) => ({ ...d, CSM_ID: v }))}
            />
            <Field
              label="Days / month"
              value={String(allocDraft.Allocated_Days_Per_Month ?? "")}
              onChange={(v) =>
                setAllocDraft((d) => ({
                  ...d,
                  Allocated_Days_Per_Month: Number(v) || 0,
                }))
              }
            />
            <Field
              label="Type"
              value={allocDraft.Allocation_Type || ""}
              onChange={(v) => setAllocDraft((d) => ({ ...d, Allocation_Type: v }))}
            />
            <Field
              label="Status"
              value={allocDraft.Allocation_Status || ""}
              onChange={(v) => setAllocDraft((d) => ({ ...d, Allocation_Status: v }))}
            />
            <Field
              label="Start"
              value={allocDraft.Allocation_Start || ""}
              onChange={(v) => setAllocDraft((d) => ({ ...d, Allocation_Start: v }))}
            />
            <Field
              label="End"
              value={allocDraft.Allocation_End || ""}
              onChange={(v) => setAllocDraft((d) => ({ ...d, Allocation_End: v }))}
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAllocOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                csm.upsertAllocation(allocDraft as CsmAllocation);
                setAllocOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={revOpen} onOpenChange={setRevOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Revenue row</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2 sm:grid-cols-2">
            <Field
              label="Period start (YYYY-MM-DD)"
              value={revDraft.Period_Start || ""}
              onChange={(v) => setRevDraft((d) => ({ ...d, Period_Start: v }))}
            />
            <Field
              label="Category"
              value={revDraft.Revenue_Category || ""}
              onChange={(v) => setRevDraft((d) => ({ ...d, Revenue_Category: v }))}
            />
            <Field
              label="Actual CAD"
              value={String(revDraft.Actual_Revenue_CAD ?? "")}
              onChange={(v) =>
                setRevDraft((d) => ({ ...d, Actual_Revenue_CAD: Number(v) || 0 }))
              }
            />
            <Field
              label="Expected CAD"
              value={String(revDraft.Expected_Revenue_CAD ?? "")}
              onChange={(v) =>
                setRevDraft((d) => ({ ...d, Expected_Revenue_CAD: Number(v) || 0 }))
              }
            />
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setRevOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => {
                csm.upsertRevenue(revDraft as RevenueRow);
                setRevOpen(false);
              }}
            >
              Save
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
