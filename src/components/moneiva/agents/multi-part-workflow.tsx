"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ChevronsDownUp,
  ChevronsUpDown,
  ExternalLink,
  Info,
  Maximize,
  Minus,
  ScanSearch,
  Bot,
  Check,
  Clock,
  CornerDownRight,
  Loader,
  Pencil,
  Plus,
  Power,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { Deep } from "@/components/moneiva/view-mode";
import { RunSheet, RunsList } from "@/components/moneiva/agents/run-details";
import { PageHeader } from "@/components/moneiva/page-header";
import { ToneBadge } from "@/components/moneiva/status";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PartGraph, StepPanel, findNode, mapList, mapNode, newNode, pathTo, removeNode } from "@/components/moneiva/agents/flow-graph";
import { countNodes, graphOf, type FNode, type NodeType } from "@/lib/moneiva/flow-nodes";
import {
  activityForAgent,
  type FlowRun,
  type MultiFlow,
  type Part,
  type Start,
} from "@/lib/moneiva/workflow-parts-data";

type Step = { id: string; label: string; sub: string };
type Phase = "idle" | "running" | "done";

const SCHEDULES = [
  "Every 15 minutes",
  "Every hour",
  "Every 2 hours",
  "Weekdays at 9 AM",
  "Mondays at 7 AM",
];
const EVENTS = [
  "New email to service@example.test",
  "New load in Acme",
  "New file in the OS&D folder",
  "Voicemail left after hours",
];

/**
 * One workflow made of parts. Each part has its own start (a schedule, an event, or "called by another part")
 * and its own steps. Everything happens on this page: see how the parts connect, edit any part or add one,
 * turn the whole workflow on in the right order, roll it back, and follow its runs.
 */
export function MultiPartWorkflow({
  s,
  focus,
  startEditing,
  startTab,
}: {
  s: MultiFlow;
  focus?: string;
  startEditing?: boolean;
  startTab?: string;
}) {
  const [parts, setParts] = useState<Part[]>(s.parts);
  const [order, setOrder] = useState<string[]>(s.turnOnOrder);
  const [editing, setEditing] = useState(!!startEditing);
  const [dirty, setDirty] = useState(false);
  const [fresh, setFresh] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [tab, setTab] = useState(startTab === "runs" ? "runs" : "canvas");
  const [runId, setRunId] = useState<string | null>(null);
  // The real steps of every part, collapsed by default so the whole workflow fits on screen.
  const initialGraphs = () => Object.fromEntries(s.parts.map((p) => [p.id, graphOf(s.id, p, s.parts)]));
  const [graphs, setGraphs] = useState<Record<string, FNode[]>>(initialGraphs);
  const [expanded, setExpanded] = useState<string[]>(focus && s.parts.some((p) => p.id === focus) ? [focus] : []);
  const [sel, setSel] = useState<{ part: string; node: string } | null>(null);
  const [zoom, setZoom] = useState(1);
  const canvasRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const pan = useRef<{ x: number; y: number; l: number; t: number } | null>(null);
  const graphOfPart = (p: Part) => graphs[p.id] ?? graphOf(s.id, p, parts);
  const toggle = (id: string) => {
    const opening = !expanded.includes(id);
    setExpanded((e) => (e.includes(id) ? e.filter((x) => x !== id) : [...e, id]));
    // Bring the part's first step into view; big parts are wider than the screen.
    if (opening)
      requestAnimationFrame(() => {
        const el = canvasRef.current;
        const frame = el?.querySelector(`[data-part="${id}"]`);
        const trig = frame?.querySelector("[data-trigger]");
        if (!el || !frame || !trig) return;
        const c = el.getBoundingClientRect();
        const f = frame.getBoundingClientRect();
        const t = trig.getBoundingClientRect();
        el.scrollTo({
          top: el.scrollTop + f.top - c.top - 16,
          left: el.scrollLeft + t.left + t.width / 2 - (c.left + c.width / 2),
          behavior: "smooth",
        });
      });
  };
  const setGraph = (pid: string, fn: (g: FNode[]) => FNode[]) => {
    setGraphs((g) => ({ ...g, [pid]: fn(g[pid] ?? []) }));
    setDirty(true);
  };
  const insertStep = (pid: string, list: string, index: number, type: NodeType) => {
    const g = graphs[pid] ?? [];
    let current: FNode[] = [];
    mapList(g, list, (l) => ((current = l), l));
    const rest = current.slice(index);
    const { node, keepRest } = newNode(type, rest, pid);
    setGraph(pid, (gg) => mapList(gg, list, (l) => (keepRest ? [...l.slice(0, index), node, ...l.slice(index)] : [...l.slice(0, index), node])));
    setSel({ part: pid, node: node.id });
  };
  const fit = () => {
    const el = canvasRef.current;
    const inner = innerRef.current;
    if (!el || !inner) return;
    const w = inner.scrollWidth / zoom;
    const h = inner.scrollHeight / zoom;
    setZoom(Math.max(0.3, Math.min(1, (el.clientWidth - 40) / w, (el.clientHeight - 40) / h)));
  };
  // Double-click a part (or its zoom button) to fill the canvas with it.
  const zoomNow = useRef(zoom);
  useEffect(() => {
    zoomNow.current = zoom;
  }, [zoom]);
  const focusPart = (id: string) => {
    setExpanded((e) => (e.includes(id) ? e : [...e, id]));
    const frameOf = () => canvasRef.current?.querySelector<HTMLElement>(`[data-part="${id}"]`);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        const el = canvasRef.current;
        const frame = frameOf();
        if (!el || !frame) return;
        const r = frame.getBoundingClientRect();
        const w = r.width / zoomNow.current;
        const h = r.height / zoomNow.current;
        setZoom(Math.max(0.3, Math.min(1.2, (el.clientWidth - 40) / w, (el.clientHeight - 40) / h)));
        requestAnimationFrame(() => {
          const f = frameOf()?.getBoundingClientRect();
          const c = el.getBoundingClientRect();
          if (!f) return;
          el.scrollTo({
            top: el.scrollTop + f.top - c.top - 20,
            left: el.scrollLeft + f.left - c.left - Math.max(20, (c.width - f.width) / 2),
            behavior: "smooth",
          });
        });
      }),
    );
  };
  const selPart = sel ? parts.find((p) => p.id === sel.part) : undefined;
  const selNode = sel && selPart ? findNode(graphOfPart(selPart), sel.node) : undefined;
  const totalSteps = parts.reduce((t, p) => t + countNodes(graphOfPart(p)), 0);

  const [live, setLive] = useState(s.status === "live");
  const [oldLive, setOldLive] = useState(s.replaces?.status === "live");
  const [phase, setPhase] = useState<Phase>("idle");
  const [doneSteps, setDoneSteps] = useState(0);
  const [steps, setSteps] = useState<Step[]>([]);
  // A linked part opens expanded on the canvas (see `expanded`), not in a sheet.
  const [open, setOpen] = useState<string | null>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const byId = (id: string) => parts.find((p) => p.id === id)!;
  const scheduled = order.map(byId).filter(Boolean);
  const openPart = open ? parts.find((p) => p.id === open) : undefined;

  const onSteps: Step[] = [
    ...(s.replaces && oldLive
      ? [
          {
            id: "old-off",
            label: `Turn off ${s.replaces.name}`,
            sub: "So nothing is sent twice",
          },
        ]
      : []),
    ...scheduled.map((p) => ({
      id: p.id,
      label: `Start part ${p.n}`,
      sub: `${p.name} · ${p.start.text}`,
    })),
  ];
  const backSteps: Step[] = [
    ...scheduled.map((p) => ({
      id: p.id,
      label: `Stop part ${p.n}`,
      sub: `${p.name} · work in progress finishes first`,
    })),
    ...(s.replaces
      ? [
          {
            id: "old-on",
            label: `Turn ${s.replaces.name} back on`,
            sub: "Back to how it worked before",
          },
        ]
      : []),
  ];
  const shownSteps = phase === "idle" ? (live ? backSteps : onSteps) : steps;

  const run = (list: Step[], turningOn: boolean) => {
    setSteps(list);
    setPhase("running");
    setDoneSteps(0);
    setTab("canvas");
    list.forEach((_, i) => {
      timers.current.push(
        setTimeout(
          () => {
            setDoneSteps(i + 1);
            if (i === list.length - 1) {
              setLive(turningOn);
              if (s.replaces) setOldLive(!turningOn);
              setPhase("done");
              toast.success(
                turningOn ? `${s.name} is live` : `${s.name} rolled back`,
                {
                  description: turningOn
                    ? `${list.length} steps done in order.${s.replaces ? ` ${s.replaces.name} is off.` : ""}`
                    : `${s.replaces ? `${s.replaces.name} is back on. ` : ""}Nothing was lost.`,
                },
              );
              timers.current.push(setTimeout(() => setPhase("idle"), 1600));
            }
          },
          750 * (i + 1),
        ),
      );
    });
  };

  // ---------- editing ----------
  const savePart = (next: Part, startedBy: string | null, how: string) => {
    setParts((all) =>
      all.map((p) => {
        if (p.id === next.id) return next;
        // keep the callers' "starts these" lists in step with who starts this part
        let calls = (p.calls ?? []).filter((c) => c.id !== next.id);
        if (p.id === startedBy)
          calls.push({ id: next.id, how: how || "each time" });
        let start = p.start;
        const nowStarted = next.calls?.find((c) => c.id === p.id);
        if (nowStarted) {
          // this part now starts p, so p loses any other caller and its own schedule
          start = { kind: "called", by: next.id, text: `Called by ${next.n}` };
        } else if (p.start.kind === "called" && p.start.by === next.id) {
          start = { kind: "event", text: "Needs a start" };
        }
        if (nowStarted) calls = calls.filter((c) => c.id !== p.id);
        return {
          ...p,
          start,
          ...(p.calls || p.id === startedBy ? { calls } : {}),
        };
      }),
    );
    const callees = (next.calls ?? []).map((c) => c.id);
    setOrder((o) => {
      const kept = o.filter((id) => !callees.includes(id));
      return next.start.kind === "called"
        ? kept.filter((id) => id !== next.id)
        : kept.includes(next.id)
          ? kept
          : [...kept, next.id];
    });
    setDirty(true);
    setOpen(null);
    toast.success(`Part ${next.n} saved`, {
      description: "Saved as a draft. Publish to use it.",
    });
  };
  const deletePart = (p: Part) => {
    const callees = p.calls?.length ?? 0;
    setParts((all) =>
      all
        .filter((x) => x.id !== p.id)
        .map((x) => ({
          ...x,
          calls: x.calls?.filter((c) => c.id !== p.id),
          feeds: x.feeds?.id === p.id ? undefined : x.feeds,
        }))
        // parts it started now have nothing to start them, so they wait for a new start
        .map((x) =>
          x.start.kind === "called" && x.start.by === p.id
            ? { ...x, start: { kind: "event" as const, text: "Needs a start" } }
            : x,
        )
        .map((x, i) => ({ ...x, n: i + 1 })),
    );
    setOrder((o) => o.filter((id) => id !== p.id));
    setDirty(true);
    setOpen(null);
    toast(`Part ${p.n} deleted`, {
      description: callees
        ? `${callees} part${callees > 1 ? "s" : ""} it started now need a new start.`
        : "Saved as a draft.",
    });
  };
  const addPart = (name: string, start: Start, how: string) => {
    const id = `part-${Date.now()}`;
    const n = parts.length + 1;
    const first =
      start.kind === "called"
        ? `Started by part ${byId(start.by).n}`
        : start.text;
    const p: Part = {
      id,
      n,
      name,
      does: "New part. Add its steps.",
      start,
      agents: [],
      steps: [first, "Add a step"],
      last: "Not run yet",
    };
    setParts((all) => [
      ...all.map((x) =>
        start.kind === "called" && x.id === start.by
          ? {
              ...x,
              calls: [...(x.calls ?? []), { id, how: how || "each time" }],
            }
          : x,
      ),
      p,
    ]);
    if (start.kind !== "called") setOrder((o) => [...o, id]);
    setFresh(id);
    setDirty(true);
    setAdding(false);
    toast.success(`Part ${n} added`, {
      description: "Click it to add its steps.",
    });
  };

  const roots = parts.filter((p) => p.start.kind !== "called");
  const lanes = roots.length;

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Workflows", href: "/workflows" }, { label: s.name }]}
        title={s.name}
        description={s.desc}
        actions={
          <>
            <span className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm">
              <i
                className={cn(
                  "size-2 rounded-full",
                  live ? "bg-green-600" : "bg-zinc-400",
                )}
              />
              {live ? "Live" : "Off"} · {parts.length} parts
            </span>
            {editing ? null : (
              <Button variant="outline" onClick={() => setEditing(true)}>
                <Pencil /> Edit canvas
              </Button>
            )}
            {/* One primary action at a time: while editing, Publish in the edit bar is the only one. */}
            {editing ? null : live ? (
              <Button
                variant="outline"
                disabled={phase === "running"}
                onClick={() => run(backSteps, false)}
              >
                <RotateCcw /> Roll back
              </Button>
            ) : (
              <Button
                disabled={phase === "running"}
                onClick={() => run(onSteps, true)}
              >
                <Power /> Turn on
              </Button>
            )}
          </>
        }
      />

      {s.replaces ? (
        <div className="flex flex-wrap items-center gap-2.5 rounded-lg border border-blue-200 bg-blue-50 px-3.5 py-3 text-sm text-blue-900 dark:border-blue-900 dark:bg-blue-950 dark:text-blue-100">
          <span className="font-medium">Replaces {s.replaces.name}</span>
          <ToneBadge tone={oldLive ? "green" : "muted"}>
            {oldLive ? "Still live" : "Off"}
          </ToneBadge>
          <span className="text-[13px]">
            {oldLive
              ? s.replaces.note
              : "Turned off when this went live. Roll back turns it on again."}
          </span>
        </div>
      ) : null}

      <Tabs value={tab} onValueChange={setTab} className="gap-4">
        <TabsList>
          <TabsTrigger value="canvas">Canvas</TabsTrigger>
          <TabsTrigger value="runs">
            Runs{" "}
            <span className="ml-1 rounded-md bg-muted px-1.5 text-xs leading-[18px] text-muted-foreground">
              {s.runs.length}
            </span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="canvas" className="flex flex-col gap-4">
          {editing ? (
            <div className="flex flex-wrap items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
              <Pencil className="size-4 flex-none" />
              <span className="min-w-0 flex-1">
                <b className="font-medium">Editing.</b> Expand a part to see its steps, then
                click any step to change it. Use + between steps to add one. Add a part for
                work that runs on its own schedule or once for each item another part finds.
              </span>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  setParts(s.parts);
                  setOrder(s.turnOnOrder);
                  setGraphs(initialGraphs());
                  setSel(null);
                  setDirty(false);
                  setEditing(false);
                  setFresh(null);
                }}
              >
                Discard
              </Button>
              <Button
                size="sm"
                onClick={() => {
                  setEditing(false);
                  setFresh(null);
                  if (dirty)
                    toast.success(`${s.name} published`, {
                      description: live
                        ? "New runs use the new version."
                        : "It's still off. Turn it on when you're ready.",
                    });
                  setDirty(false);
                }}
              >
                <Check /> {dirty ? "Publish" : "Done"}
              </Button>
            </div>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[13px] text-muted-foreground">
              {parts.length} parts, {totalSteps} steps, in {lanes} {lanes === 1 ? "lane" : "lanes"}.
              Each lane starts on its own; the parts after it only run when
              they&apos;re started.
            </span>
            <div className="flex items-center gap-2" data-tour-id="canvas-tools">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  if (expanded.length === parts.length) {
                    setExpanded([]);
                    setZoom(1);
                  } else {
                    setExpanded(parts.map((p) => p.id));
                    // Show the whole thing on screen once it has grown.
                    requestAnimationFrame(() => requestAnimationFrame(fit));
                  }
                }}
              >
                {expanded.length === parts.length ? <><ChevronsDownUp /> Collapse all</> : <><ChevronsUpDown /> Expand all</>}
              </Button>
              <div className="flex items-center rounded-md border">
                <Button size="icon" variant="ghost" className="size-8" aria-label="Zoom out" onClick={() => setZoom((z) => Math.max(0.3, +(z - 0.1).toFixed(2)))}>
                  <Minus />
                </Button>
                <span className="w-11 text-center text-xs tabular-nums">{Math.round(zoom * 100)}%</span>
                <Button size="icon" variant="ghost" className="size-8" aria-label="Zoom in" onClick={() => setZoom((z) => Math.min(1.5, +(z + 0.1).toFixed(2)))}>
                  <Plus />
                </Button>
              </div>
              <Button size="sm" variant="outline" onClick={fit}>
                <Maximize /> Fit
              </Button>
            </div>
          </div>
          <Legend />

          <div className={cn("grid items-start gap-4", selNode && "lg:grid-cols-[minmax(0,1fr)_380px]")}>
          <div
            ref={canvasRef}
            onPointerDown={(e) => {
              if ((e.target as HTMLElement).closest("button,a,input,textarea,[role=menu]")) return;
              const el = canvasRef.current!;
              pan.current = { x: e.clientX, y: e.clientY, l: el.scrollLeft, t: el.scrollTop };
            }}
            onPointerMove={(e) => {
              const el = canvasRef.current;
              if (!pan.current || !el) return;
              el.scrollLeft = pan.current.l - (e.clientX - pan.current.x);
              el.scrollTop = pan.current.t - (e.clientY - pan.current.y);
            }}
            onPointerUp={() => (pan.current = null)}
            onPointerLeave={() => (pan.current = null)}
            className={cn(
              "max-h-[78vh] min-h-[320px] cursor-grab overflow-auto rounded-xl border bg-zinc-50 bg-[radial-gradient(#e4e4e7_1px,transparent_1px)] bg-size-[16px_16px] p-5 [contain:inline-size] active:cursor-grabbing dark:bg-zinc-900 dark:bg-[radial-gradient(#3f3f46_1px,transparent_1px)]",
              editing && "border-amber-300 dark:border-amber-800",
            )}
          >
            <div ref={innerRef} style={{ zoom }} className="flex w-max min-w-full flex-col">
              {roots.map((root, ri) => {
                // Every part this lane reaches, following "starts" arrows (chains can be several parts long).
                const reach: Part[] = [];
                const walk = (x: Part) => {
                  if (reach.includes(x)) return;
                  reach.push(x);
                  (x.calls ?? []).forEach(
                    (c) => byId(c.id) && walk(byId(c.id)),
                  );
                };
                walk(root);
                const nextRoot = roots[ri + 1];
                const feeder = reach.find((p) => p.feeds?.id === nextRoot?.id);
                const node = (p: Part, compact?: boolean) =>
                  expanded.includes(p.id) ? (
                    <div
                      data-part={p.id}
                      title="Double-click to zoom to this part"
                      onDoubleClick={(e) => {
                        if ((e.target as HTMLElement).closest("button,a,input,textarea")) return;
                        focusPart(p.id);
                      }}
                      className={cn("flex flex-col rounded-2xl border-2 bg-background/95 shadow-sm", editing ? "border-blue-300 dark:border-blue-800" : "border-zinc-300 dark:border-zinc-700")}>
                      <div className="border-b px-3 py-2">
                      {/* Stays in view when a wide part is scrolled sideways. */}
                      <div className="sticky left-3 flex w-max items-center gap-2">
                        <span className="grid size-[22px] flex-none place-items-center rounded-full bg-zinc-800 text-[11px] font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900">{p.n}</span>
                        <span className="text-sm font-semibold">{p.name}</span>
                        <StartChip p={p} />
                        <span className="text-xs text-muted-foreground">{countNodes(graphOfPart(p))} steps</span>
                        <span className="ml-3 flex items-center">
                          <Button size="icon" variant="ghost" className="size-7" aria-label={`Zoom to part ${p.n}`} title="Zoom to this part (or double-click it)" onClick={() => focusPart(p.id)}>
                            <ScanSearch />
                          </Button>
                          <Button size="icon" variant="ghost" className="size-7" aria-label={`About part ${p.n}`} title="About this part" onClick={() => setOpen(p.id)}>
                            <Info />
                          </Button>
                          {s.parts.some((x) => x.id === p.id) ? (
                            <Button asChild size="icon" variant="ghost" className="size-7" aria-label={`Open part ${p.n} full screen`} title="Open this part full screen">
                              <Link href={`/workflows/${s.id}/parts/${p.id}${editing ? "?edit=1" : ""}`}>
                                <ExternalLink />
                              </Link>
                            </Button>
                          ) : null}
                          {/* Editing happens right here on the canvas; this just switches the page into edit mode. */}
                          {editing ? null : (
                            <Button size="sm" variant="ghost" className="h-7" onClick={() => setEditing(true)}>
                              <Pencil /> Edit
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-7" onClick={() => toggle(p.id)}>
                            <ChevronsDownUp /> Collapse
                          </Button>
                        </span>
                      </div>
                      </div>
                      <PartGraph
                        nodes={graphOfPart(p)}
                        parts={parts}
                        editing={editing}
                        selected={sel?.part === p.id ? sel.node : null}
                        onSelect={(id) => setSel({ part: p.id, node: id })}
                        onInsert={(list, i, t) => insertStep(p.id, list, i, t)}
                      />
                    </div>
                  ) : (
                    <Node
                      p={p}
                      compact={compact}
                      live={live}
                      editing={editing}
                      count={countNodes(graphOfPart(p))}
                      fresh={fresh === p.id}
                      active={open === p.id}
                      onOpen={() => toggle(p.id)}
                      onFocusPart={() => focusPart(p.id)}
                    />
                  );
                const seen = new Set<string>();
                // A part, then whatever it starts: one arrow for a single part, a fan for several.
                const chain = (x: Part, compact?: boolean): React.ReactNode => {
                  seen.add(x.id);
                  const callees = (x.calls ?? [])
                    .map((c) => ({ ...c, part: byId(c.id) }))
                    .filter((c) => c.part && !seen.has(c.id));
                  const fan = callees.length > 1;
                  return (
                    <div className="flex items-center">
                      {node(x, compact)}
                      {callees.length ? (
                        fan ? (
                          <div className="flex items-stretch">
                            <span
                              aria-hidden
                              className="w-8 self-center border-t-2 border-zinc-400 dark:border-zinc-500"
                            />
                            <div className="relative flex flex-col gap-2 border-l-2 border-zinc-400 py-1 dark:border-zinc-500">
                              {callees.map((c) => (
                                <div key={c.id} className="flex items-center">
                                  <span className="flex w-36 items-center">
                                    <span className="h-0.5 w-3 bg-zinc-400 dark:bg-zinc-500" />
                                    <span className="rounded-full border bg-background px-2 py-0.5 text-[11px] font-medium whitespace-nowrap">
                                      {c.how}
                                    </span>
                                    <span className="h-0.5 flex-1 bg-zinc-400 dark:bg-zinc-500" />
                                    <ArrowRight className="-ml-1 size-3.5 text-zinc-500" />
                                  </span>
                                  {chain(c.part, true)}
                                </div>
                              ))}
                            </div>
                          </div>
                        ) : (
                          callees.map((c) => (
                            <div key={c.id} className="flex items-center">
                              <span className="flex w-40 flex-col items-center px-2">
                                <span className="max-w-full truncate text-[11px] font-medium whitespace-nowrap text-muted-foreground">
                                  starts it {c.how}
                                </span>
                                <span className="flex w-full items-center">
                                  <span className="h-0.5 flex-1 bg-zinc-400 dark:bg-zinc-500" />
                                  <ArrowRight className="-ml-1 size-4 text-zinc-500" />
                                </span>
                              </span>
                              {chain(c.part, compact)}
                            </div>
                          ))
                        )
                      ) : null}
                    </div>
                  );
                };
                return (
                  <div key={root.id} className="flex flex-col">
                    <div className="flex flex-col gap-2 rounded-xl border border-dashed border-zinc-300 bg-background/60 p-3 dark:border-zinc-700">
                      <span className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                        Lane {ri + 1}
                        <span className="font-normal normal-case">
                          ·{" "}
                          {root.start.kind === "schedule"
                            ? `runs ${root.start.text.toLowerCase()}`
                            : `runs on ${root.start.text.toLowerCase()}`}
                        </span>
                      </span>
                      {chain(root)}
                    </div>
                    {nextRoot ? (
                      <div
                        className={cn(
                          "flex items-center gap-2 py-1.5 pl-[120px] text-[12px] text-muted-foreground",
                          !feeder && "py-2",
                        )}
                      >
                        <span
                          className={cn(
                            "flex flex-col items-center",
                            !feeder && "hidden",
                          )}
                        >
                          <span className="h-3 border-l-2 border-dashed border-zinc-400 dark:border-zinc-500" />
                          <ArrowDown className="-mt-1 size-3.5 text-zinc-500" />
                        </span>
                        {feeder?.feeds ? (
                          <span>
                            Part{" "}
                            <b className="font-medium text-foreground">
                              {feeder.n}
                            </b>{" "}
                            hands {feeder.feeds.what} to part{" "}
                            <b className="font-medium text-foreground">
                              {nextRoot.n}
                            </b>
                            , which picks them up on its next run
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                );
              })}
              {editing ? (
                <button
                  type="button"
                  onClick={() => setAdding(true)}
                  className="mt-3 flex w-[260px] items-center justify-center gap-2 rounded-xl border-2 border-dashed border-blue-300 bg-background/70 py-4 text-sm font-medium text-blue-700 transition hover:border-blue-600 hover:bg-blue-50 dark:border-blue-800 dark:text-blue-300 dark:hover:bg-blue-950"
                >
                  <Plus className="size-4" /> Add a part
                </button>
              ) : null}
            </div>
          </div>
          {selNode && selPart ? (
            <div className="lg:sticky lg:top-4">
              <StepPanel
                key={selNode.id}
                node={selNode}
                before={pathTo(graphOfPart(selPart), selNode.id) ?? []}
                parts={parts}
                readOnly={!editing}
                onChange={(n) => setGraph(selPart.id, (g) => mapNode(g, n.id, () => n))}
                onDelete={() => {
                  setGraph(selPart.id, (g) => removeNode(g, selNode.id));
                  setSel(null);
                  toast(`Step deleted from part ${selPart.n}`, { description: "Saved as a draft. Publish to use it." });
                }}
                onClose={() => setSel(null)}
              />
            </div>
          ) : null}
          </div>

          {/* What Turn on / Roll back will do. The button lives in the header only, so there's one primary action. Hidden while editing. */}
          {editing ? null : (
            <Card className="gap-4 px-6 py-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex flex-col gap-0.5">
                  <span className="font-semibold">
                    {phase === "running"
                      ? live
                        ? "Rolling back"
                        : "Turning on"
                      : live
                        ? "What Roll back does"
                        : "What Turn on does"}
                  </span>
                  <span className="text-[13px] text-muted-foreground">
                    {live && phase === "idle"
                      ? s.replaces
                        ? "If something goes wrong, Roll back (top right) stops each lane and puts the old workflow back. Work already in progress finishes first. New work goes back to the old workflow."
                        : "If something goes wrong, Roll back (top right) stops it. Work already in progress finishes first. No new work starts until you turn it on again."
                      : `Turn on (top right) does ${onSteps.length === 1 ? "this step" : `these ${onSteps.length} steps`} for you${onSteps.length === 1 ? "" : ", in this order"}. The other parts have no start of their own; they run when another part starts them.`}
                  </span>
                </div>
              </div>
              <ol className="grid gap-2 md:grid-flow-col md:auto-cols-fr">
                {shownSteps.map((st, i) => {
                  const done = phase !== "idle" && i < doneSteps;
                  const doing = phase === "running" && i === doneSteps;
                  return (
                    <li
                      key={st.id + i}
                      className={cn(
                        "flex items-start gap-2.5 rounded-lg border px-3 py-2.5 transition-colors duration-300",
                        done &&
                          "border-green-200 bg-green-50 dark:border-green-900 dark:bg-green-950",
                        doing &&
                          "border-blue-300 bg-blue-50 dark:border-blue-800 dark:bg-blue-950",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-6 flex-none place-items-center rounded-full bg-muted text-xs font-semibold transition-colors",
                          done && "bg-green-600 text-white",
                          doing && "bg-blue-600 text-white",
                        )}
                      >
                        {done ? (
                          <Check className="size-3.5" />
                        ) : doing ? (
                          <Loader className="size-3.5 animate-spin" />
                        ) : (
                          i + 1
                        )}
                      </span>
                      <span className="flex min-w-0 flex-col">
                        <span className="text-sm font-medium">{st.label}</span>
                        <span className="text-xs text-muted-foreground">
                          {st.sub}
                        </span>
                      </span>
                    </li>
                  );
                })}
              </ol>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="runs">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
            <RunsList runs={s.runs} onOpen={setRunId} />
            <Deep>
              <AgentsCard parts={parts} runs={s.runs} onOpenRun={setRunId} flow={s.name} />
            </Deep>
          </div>
        </TabsContent>
      </Tabs>

      <RunSheet run={s.runs.find((r) => r.id === runId) ?? null} flowName={s.name} onClose={() => setRunId(null)} />

      <Sheet open={!!openPart} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full gap-0 overflow-y-auto sm:max-w-md">
          {openPart ? (
            editing ? (
              <EditPart
                key={openPart.id}
                p={openPart}
                parts={parts}
                total={parts.length}
                onSave={savePart}
                onDelete={() => deletePart(openPart)}
              />
            ) : (
              <ViewPart
                flowId={s.id}
                p={openPart}
                parts={parts}
                name={s.name}
              />
            )
          ) : null}
        </SheetContent>
      </Sheet>

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="sm:max-w-[560px]">
          {adding ? <AddPart parts={parts} onAdd={addPart} /> : null}
        </DialogContent>
      </Dialog>
    </>
  );
}

function AgentsCard({ parts, runs, onOpenRun, flow }: { parts: Part[]; runs: FlowRun[]; onOpenRun: (id: string) => void; flow: string }) {
  const agents = [...new Set(parts.flatMap((p) => p.agents))];
  // An agent that stopped a run says so here too, with a way into that run.
  const stuck = (a: string) => runs.find((r) => r.result === "Couldn't finish" && r.why?.agent === a);
  return (
    <Card className="gap-3 px-5 py-4">
      <span className="font-semibold">Agents working together</span>
      <span className="-mt-2 text-[13px] text-muted-foreground">
        Each one does its part. Open its activity to follow it.
      </span>
      {agents.length ? (
        <ul className="flex flex-col gap-2">
          {agents.map((a) => (
            <li
              key={a}
              className="flex items-center gap-2.5 rounded-lg border px-3 py-2"
            >
              <Bot className={cn("size-4 text-muted-foreground", stuck(a) && "text-red-600")} />
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-medium">{a}</span>
                {stuck(a) ? (
                  <button type="button" onClick={() => onOpenRun(stuck(a)!.id)} className="text-left text-xs font-medium text-red-700 hover:underline dark:text-red-400">
                    Stopped the {stuck(a)!.when.replace("Today, ", "")} run. See why
                  </button>
                ) : null}
                <span className="text-xs text-muted-foreground">
                  In part{" "}
                  {parts
                    .filter((p) => p.agents.includes(a))
                    .map((p) => p.n)
                    .join(", ")}
                </span>
              </span>
              <Link
                href={activityForAgent(a, undefined, flow)}
                className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                Activity
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <span className="text-sm text-muted-foreground">
          No agents. Every part runs on its own.
        </span>
      )}
    </Card>
  );
}

function StartChip({ p }: { p: Part }) {
  const Icon =
    p.start.kind === "schedule"
      ? Clock
      : p.start.kind === "event"
        ? Zap
        : CornerDownRight;
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1 rounded-md px-1.5 text-[11px] font-medium",
        p.start.kind === "schedule"
          ? "bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200"
          : p.start.kind === "event"
            ? "bg-amber-50 text-amber-800 dark:bg-amber-950 dark:text-amber-200"
            : "bg-muted text-muted-foreground",
      )}
    >
      <Icon className="size-3 flex-none" />
      <span className="max-w-[170px] truncate">
        {p.start.kind === "called" ? `Started by another part` : p.start.text}
      </span>
    </span>
  );
}

function Node({
  p,
  live,
  compact,
  active,
  editing,
  fresh,
  count,
  onOpen,
  onFocusPart,
}: {
  p: Part;
  count?: number;
  onFocusPart?: () => void;
  live: boolean;
  compact?: boolean;
  active?: boolean;
  editing?: boolean;
  fresh?: boolean;
  onOpen: () => void;
}) {
  const failed = p.last.startsWith("Couldn't");
  return (
    <button
      type="button"
      onClick={onOpen}
      onDoubleClick={onFocusPart}
      title="Click to expand. Double-click to zoom to it."
      className={cn(
        "group relative flex flex-col gap-1.5 rounded-xl border bg-card text-left shadow-xs transition hover:shadow-md",
        compact ? "w-[250px] px-3 py-2.5" : "w-[260px] px-3.5 py-3",
        active && "ring-2 ring-blue-600",
        fresh && "ring-2 ring-amber-500",
        failed && "border-red-300 dark:border-red-900",
        editing && "hover:border-blue-500",
      )}
    >
      {editing ? (
        <span className="absolute top-2 right-2 grid size-6 place-items-center rounded-md bg-muted text-muted-foreground group-hover:bg-blue-600 group-hover:text-white">
          <Pencil className="size-3" />
        </span>
      ) : null}
      <span className="flex items-center gap-2">
        <span className="grid size-[22px] flex-none place-items-center rounded-full bg-zinc-800 text-[11px] font-semibold text-white dark:bg-zinc-200 dark:text-zinc-900">
          {p.n}
        </span>
        <StartChip p={p} />
      </span>
      <span className="text-sm leading-snug font-medium">{p.name}</span>
      {!compact ? (
        <span className="text-xs leading-snug text-muted-foreground">
          {p.does}
        </span>
      ) : null}
      <span className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
        <i
          className={cn(
            "size-1.5 rounded-full",
            failed ? "bg-red-600" : live ? "bg-green-600" : "bg-zinc-400",
          )}
        />
        {failed
          ? p.last
          : live
            ? p.last
            : p.start.kind === "called"
              ? "Runs when started"
              : "Off"}
        <span className="ml-auto inline-flex items-center gap-2">
          <span>{count ?? p.steps.length} steps</span>
          {p.agents.length ? (
            <span className="inline-flex items-center gap-1">
              <Bot className="size-3" />
              {p.agents.length}
            </span>
          ) : null}
        </span>
      </span>
    </button>
  );
}

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
      <span className="inline-flex items-center gap-1.5">
        <span className="flex items-center">
          <span className="h-0.5 w-5 bg-zinc-500" />
          <ArrowRight className="-ml-1 size-3 text-zinc-500" />
        </span>
        Starts the next part
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span className="h-0 w-5 border-t-2 border-dashed border-zinc-500" />
        Hands its results on
      </span>
      <span className="inline-flex items-center gap-1">
        <Clock className="size-3" /> On a schedule
      </span>
      <span className="inline-flex items-center gap-1">
        <Zap className="size-3" /> When something happens
      </span>
    </div>
  );
}

function StepsList({ steps }: { steps: string[] }) {
  return (
    <ol className="flex flex-col">
      {steps.map((st, i) => (
        <li key={i} className="flex gap-2.5">
          <span className="flex flex-col items-center">
            <span className="grid size-5 flex-none place-items-center rounded-full border bg-background text-[11px] font-semibold">
              {i + 1}
            </span>
            {i < steps.length - 1 ? (
              <span className="w-px flex-1 bg-border" />
            ) : null}
          </span>
          <span className="pb-2.5 text-sm">{st}</span>
        </li>
      ))}
    </ol>
  );
}

function ViewPart({
  flowId,
  p,
  parts,
  name,
}: {
  flowId: string;
  p: Part;
  parts: Part[];
  name: string;
}) {
  const byId = (id: string) => parts.find((x) => x.id === id);
  const caller = p.start.kind === "called" ? byId(p.start.by) : null;
  return (
    <>
      <SheetHeader className="border-b p-5">
        <span className="text-xs font-medium text-muted-foreground">
          {name} · part {p.n} of {parts.length}
        </span>
        <SheetTitle className="text-lg">{p.name}</SheetTitle>
        <SheetDescription>{p.does}.</SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-4 p-5 text-sm">
        <Row label="Starts">
          {caller ? (
            <>
              When part{" "}
              <b className="font-medium">
                {caller.n}. {caller.name}
              </b>{" "}
              starts it
              {caller.calls?.find((c) => c.id === p.id)?.how
                ? `, ${caller.calls.find((c) => c.id === p.id)!.how.toLowerCase()}`
                : ""}
              .
            </>
          ) : (
            p.start.text
          )}
        </Row>
        <Row label={`Its steps (${p.steps.length})`}>
          <StepsList steps={p.steps} />
        </Row>
        {p.calls?.length ? (
          <Row label="Then starts">
            <ul className="flex flex-col gap-1">
              {p.calls.map((c) => (
                <li key={c.id}>
                  Part {byId(c.id)?.n}. {byId(c.id)?.name}{" "}
                  <span className="text-muted-foreground">· {c.how}</span>
                </li>
              ))}
            </ul>
          </Row>
        ) : null}
        {p.feeds && byId(p.feeds.id) ? (
          <Row label="Hands on">
            {p.feeds.what} to part {byId(p.feeds.id)!.n}.{" "}
            {byId(p.feeds.id)!.name}
          </Row>
        ) : null}
        <Row label="Agents">
          {p.agents.length ? (
            <ul className="flex flex-col gap-1">
              {p.agents.map((a) => (
                <li key={a} className="flex items-center justify-between gap-2">
                  {a}
                  <Link
                    href={activityForAgent(a, undefined, name)}
                    className="text-[13px] font-medium text-blue-600 hover:underline dark:text-blue-400"
                  >
                    See its activity
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <span className="text-muted-foreground">
              None. This part runs on its own.
            </span>
          )}
        </Row>
        <Row label="Last run">{p.last}</Row>
      </div>
      <SheetFooter className="flex-row border-t p-5">
        <Button size="sm" asChild>
          <Link href={`/workflows/${flowId}/parts/${p.id}`}>Open its canvas</Link>
        </Button>
        <Button size="sm" variant="outline" asChild>
          <Link href={`/workflows/${flowId}/parts/${p.id}?edit=1`}>
            <Pencil /> Edit this part
          </Link>
        </Button>
      </SheetFooter>
    </>
  );
}

function EditPart({
  p,
  parts,
  total,
  onSave,
  onDelete,
}: {
  p: Part;
  parts: Part[];
  total: number;
  onSave: (p: Part, startedBy: string | null, how: string) => void;
  onDelete: () => void;
}) {
  const caller =
    p.start.kind === "called"
      ? parts.find((x) => x.id === (p.start as { by: string }).by)
      : undefined;
  const [name, setName] = useState(p.name);
  const [kind, setKind] = useState<Start["kind"]>(p.start.kind);
  const [schedule, setSchedule] = useState(
    p.start.kind === "schedule" ? p.start.text : SCHEDULES[1],
  );
  const [event, setEvent] = useState(
    p.start.kind === "event" ? p.start.text : EVENTS[0],
  );
  const [by, setBy] = useState(
    caller?.id ?? parts.find((x) => x.id !== p.id)?.id ?? "",
  );
  const [how, setHow] = useState(
    caller?.calls?.find((c) => c.id === p.id)?.how ?? "once for each item",
  );
  const [steps, setSteps] = useState(p.steps);
  const starts = parts.filter((x) => x.id !== p.id);
  // What happens when this part is done: it starts other parts, or hands its results to one that runs on its own schedule.
  const [links, setLinks] = useState<Conn[]>([
    ...(p.calls ?? []).map((c) => ({
      type: "starts" as const,
      to: c.id,
      text: c.how,
    })),
    ...(p.feeds
      ? [{ type: "hands" as const, to: p.feeds.id, text: p.feeds.what }]
      : []),
  ]);
  const setLink = (i: number, patch: Partial<Conn>) =>
    setLinks((all) => all.map((l, j) => (j === i ? { ...l, ...patch } : l)));

  const save = () => {
    const start: Start =
      kind === "schedule"
        ? { kind, text: schedule }
        : kind === "event"
          ? { kind, text: event }
          : {
              kind: "called",
              by,
              text: `Called by ${parts.find((x) => x.id === by)?.n}`,
            };
    const calls = links
      .filter((l) => l.type === "starts" && l.to)
      .map((l) => ({ id: l.to, how: l.text.trim() || "each time" }));
    const hand = links.find((l) => l.type === "hands" && l.to);
    onSave(
      {
        ...p,
        name: name.trim() || p.name,
        start,
        steps: steps.filter((s) => s.trim()),
        calls: calls.length ? calls : undefined,
        feeds: hand
          ? { id: hand.to, what: hand.text.trim() || "its results" }
          : undefined,
      },
      kind === "called" ? by : null,
      how,
    );
  };

  return (
    <>
      <SheetHeader className="border-b p-5">
        <span className="text-xs font-medium text-amber-700 dark:text-amber-300">
          Editing part {p.n} of {total}
        </span>
        <SheetTitle className="text-lg">{name || p.name}</SheetTitle>
        <SheetDescription>
          Changes are saved as a draft until you publish.
        </SheetDescription>
      </SheetHeader>
      <div className="flex flex-col gap-5 p-5 text-sm">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="part-name">Name</Label>
          <Input
            id="part-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label>Starts</Label>
          <div role="radiogroup" className="grid grid-cols-3 gap-1.5">
            {(
              [
                ["schedule", "On a schedule", Clock],
                ["called", "Another part starts it", CornerDownRight],
                ["event", "Something happens", Zap],
              ] as const
            ).map(([k, label, Icon]) => (
              <button
                key={k}
                type="button"
                role="radio"
                aria-checked={kind === k}
                onClick={() => setKind(k)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-lg border px-2.5 py-2 text-left text-[12px] leading-tight font-medium",
                  kind === k &&
                    "border-blue-600 bg-blue-50 ring-1 ring-blue-600 dark:bg-blue-950",
                )}
              >
                <Icon className="size-3.5 text-muted-foreground" />
                {label}
              </button>
            ))}
          </div>
          {kind === "schedule" ? (
            <Select value={schedule} onValueChange={setSchedule}>
              <SelectTrigger className="w-full" aria-label="Schedule">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SCHEDULES.map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : kind === "event" ? (
            <Select value={event} onValueChange={setEvent}>
              <SelectTrigger className="w-full" aria-label="When">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {EVENTS.map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <div className="grid grid-cols-[1fr_1fr] gap-1.5">
              <Select value={by} onValueChange={setBy}>
                <SelectTrigger className="w-full" aria-label="Started by">
                  <SelectValue placeholder="Pick a part" />
                </SelectTrigger>
                <SelectContent>
                  {starts.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      Part {x.n}. {x.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Input
                aria-label="How often"
                value={how}
                onChange={(e) => setHow(e.target.value)}
                placeholder="once per carrier"
              />
            </div>
          )}
        </div>

        <div className="flex flex-col gap-2">
          <Label>Steps</Label>
          <ol className="flex flex-col gap-1.5">
            {steps.map((st, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="grid size-5 flex-none place-items-center rounded-full border text-[11px] font-semibold">
                  {i + 1}
                </span>
                <Input
                  value={st}
                  aria-label={`Step ${i + 1}`}
                  onChange={(e) =>
                    setSteps((all) =>
                      all.map((x, j) => (j === i ? e.target.value : x)),
                    )
                  }
                  className="h-8"
                />
                <Button
                  size="icon-sm"
                  variant="ghost"
                  aria-label={`Remove step ${i + 1}`}
                  disabled={steps.length < 2}
                  onClick={() =>
                    setSteps((all) => all.filter((_, j) => j !== i))
                  }
                >
                  <X />
                </Button>
              </li>
            ))}
          </ol>
          <Button
            size="sm"
            variant="outline"
            className="w-fit"
            onClick={() => setSteps((all) => [...all, ""])}
          >
            <Plus /> Add a step
          </Button>
        </div>

        <div className="flex flex-col gap-2">
          <Label>When it&apos;s done</Label>
          <span className="-mt-1 text-xs text-muted-foreground">
            How this part connects to the next.{" "}
            <b className="font-medium">Starts</b> runs the other part right
            away. <b className="font-medium">Hands results to</b> saves them for
            a part that runs on its own schedule.
          </span>
          {links.length ? (
            <ul className="flex flex-col gap-2">
              {links.map((l, i) => {
                const target = parts.find((x) => x.id === l.to);
                return (
                  <li
                    key={i}
                    className="flex flex-col gap-1.5 rounded-lg border bg-muted/30 p-2.5"
                  >
                    <div className="flex items-center gap-1.5">
                      <Select
                        value={l.type}
                        onValueChange={(v) =>
                          setLink(i, {
                            type: v as Conn["type"],
                            text:
                              v === "starts"
                                ? "once for each item"
                                : "its results",
                          })
                        }
                      >
                        <SelectTrigger
                          className="h-8 w-auto flex-none bg-background"
                          aria-label="Connection"
                        >
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="starts">Starts</SelectItem>
                          <SelectItem value="hands">
                            Hands results to
                          </SelectItem>
                        </SelectContent>
                      </Select>
                      <Select
                        value={l.to}
                        onValueChange={(v) => setLink(i, { to: v })}
                      >
                        <SelectTrigger
                          className="h-8 min-w-0 flex-1 bg-background"
                          aria-label="Part"
                        >
                          <SelectValue placeholder="Pick a part" />
                        </SelectTrigger>
                        <SelectContent>
                          {starts.map((x) => (
                            <SelectItem key={x.id} value={x.id}>
                              Part {x.n}. {x.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label="Remove connection"
                        onClick={() =>
                          setLinks((all) => all.filter((_, j) => j !== i))
                        }
                      >
                        <X />
                      </Button>
                    </div>
                    <Input
                      className="h-8 bg-background"
                      aria-label={
                        l.type === "starts" ? "How often" : "What it hands on"
                      }
                      value={l.text}
                      onChange={(e) => setLink(i, { text: e.target.value })}
                      placeholder={
                        l.type === "starts" ? "once per carrier" : "new loads"
                      }
                    />
                    <span className="text-[11px] text-muted-foreground">
                      {l.type === "starts"
                        ? target
                          ? `Part ${target.n} will run ${l.text || "each time"}, started by this part.${target.start.kind !== "called" ? " It loses its own start." : ""}`
                          : "Pick the part it starts."
                        : target
                          ? `Part ${target.n} picks up ${l.text || "the results"} on its next run (${target.start.kind === "schedule" ? target.start.text.toLowerCase() : "when it runs"}).`
                          : "Pick the part that picks them up."}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : (
            <span className="rounded-lg border border-dashed px-3 py-2 text-[13px] text-muted-foreground">
              Nothing. The work ends here.
            </span>
          )}
          <Button
            size="sm"
            variant="outline"
            className="w-fit"
            onClick={() =>
              setLinks((all) => [
                ...all,
                { type: "starts", to: "", text: "once for each item" },
              ])
            }
          >
            <Plus /> Add a connection
          </Button>
        </div>
      </div>
      <SheetFooter className="flex-row items-center border-t p-5">
        <Button size="sm" onClick={save}>
          <Check /> Save part
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="ml-auto text-red-700 hover:text-red-700 dark:text-red-400"
          onClick={onDelete}
        >
          <Trash2 /> Delete part
        </Button>
      </SheetFooter>
    </>
  );
}

type Conn = { type: "starts" | "hands"; to: string; text: string };

function AddPart({
  parts,
  onAdd,
}: {
  parts: Part[];
  onAdd: (name: string, start: Start, how: string) => void;
}) {
  const [kind, setKind] = useState<Start["kind"] | null>(null);
  const [name, setName] = useState("");
  const [schedule, setSchedule] = useState(SCHEDULES[1]);
  const [event, setEvent] = useState(EVENTS[0]);
  const [by, setBy] = useState(parts[0]?.id ?? "");
  const [how, setHow] = useState("once for each item");

  const choices = [
    {
      k: "schedule" as const,
      icon: Clock,
      title: "On its own schedule",
      sub: "Adds a new lane, like 'every 2 hours, find threads waiting for a BOL'.",
    },
    {
      k: "called" as const,
      icon: CornerDownRight,
      title: "Once for each item from another part",
      sub: "Another part starts it, like 'once per carrier' or 'once per thread'.",
    },
    {
      k: "event" as const,
      icon: Zap,
      title: "When something happens",
      sub: "Adds a new lane that starts on an email, a file or a change in Acme.",
    },
  ];

  if (!kind)
    return (
      <>
        <DialogHeader>
          <DialogTitle>Add a part</DialogTitle>
          <DialogDescription>
            A part is a piece of this workflow with its own steps. Pick what
            starts it.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {choices.map((c) => (
            <button
              key={c.k}
              type="button"
              onClick={() => setKind(c.k)}
              className="flex items-start gap-3 rounded-xl border px-4 py-3 text-left transition hover:border-blue-600 hover:shadow-sm"
            >
              <span className="grid size-9 flex-none place-items-center rounded-lg bg-indigo-50 text-blue-800 dark:bg-indigo-950 dark:text-blue-200">
                <c.icon className="size-[18px]" />
              </span>
              <span className="flex flex-col gap-0.5">
                <span className="font-medium">{c.title}</span>
                <span className="text-[13px] text-muted-foreground">
                  {c.sub}
                </span>
              </span>
            </button>
          ))}
        </div>
      </>
    );

  const start: Start =
    kind === "schedule"
      ? { kind, text: schedule }
      : kind === "event"
        ? { kind, text: event }
        : {
            kind: "called",
            by,
            text: `Called by ${parts.find((x) => x.id === by)?.n}`,
          };

  return (
    <>
      <DialogHeader>
        <DialogTitle>{choices.find((c) => c.k === kind)!.title}</DialogTitle>
        <DialogDescription>
          Name it and set its start. You add its steps on the canvas.
        </DialogDescription>
      </DialogHeader>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="new-part">Name</Label>
          <Input
            id="new-part"
            autoFocus
            placeholder={
              kind === "called"
                ? "Check one thread"
                : "Find loads missing a POD"
            }
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>
        {kind === "called" ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <Label>Started by</Label>
              <Select value={by} onValueChange={setBy}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {parts.map((x) => (
                    <SelectItem key={x.id} value={x.id}>
                      Part {x.n}. {x.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-how">How often</Label>
              <Input
                id="new-how"
                value={how}
                onChange={(e) => setHow(e.target.value)}
              />
            </div>
          </div>
        ) : (
          <div className="flex flex-col gap-1.5">
            <Label>{kind === "schedule" ? "Runs" : "Starts when"}</Label>
            <Select
              value={kind === "schedule" ? schedule : event}
              onValueChange={kind === "schedule" ? setSchedule : setEvent}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(kind === "schedule" ? SCHEDULES : EVENTS).map((x) => (
                  <SelectItem key={x} value={x}>
                    {x}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>
      <DialogFooter>
        <Button variant="ghost" onClick={() => setKind(null)}>
          Back
        </Button>
        <Button
          disabled={!name.trim()}
          onClick={() => onAdd(name.trim(), start, how)}
        >
          <Plus /> Add part
        </Button>
      </DialogFooter>
    </>
  );
}

function Row({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div>{children}</div>
    </div>
  );
}
