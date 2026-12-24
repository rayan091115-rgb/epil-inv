import { memo, useMemo, useState } from "react";

import { Bars, EmptyStatePanel, PageHeader, PieceStrip, Segmented, SplitBar, Stat } from "@/components/app/primitives";
import { Icons } from "@/components/app/icons";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPieces, getTasks, since, type PieceKey, type TaskKind } from "@/lib/pieces";
import { cn } from "@/lib/utils";
import type { Equipment } from "@/types/equipment";

interface DashboardProps {
  equipment: Equipment[];
  rooms: Record<string, string>;
  isLoading?: boolean;
  onOpen: (item: Equipment) => void;
  onAddEquipment: () => void;
}

const kinds: Record<TaskKind, { label: string; className: string }> = {
  hs: { label: "Hors service", className: "status-danger" },
  panne: { label: "En panne", className: "status-warning" },
  piece: { label: "Pièce", className: "status-info" },
  fiche: { label: "Fiche", className: "bg-secondary text-muted-foreground" },
};

const MONTHS = 8;

const DashboardSkeleton = () => (
  <div className="space-y-4" aria-label="Chargement">
    <div className="glass-skeleton h-11 w-64" />
    <div className="grid grid-cols-2 gap-2 lg:grid-cols-6">
      {Array.from({ length: 6 }, (_, index) => (
        <div key={index} className="glass-skeleton h-[92px]" />
      ))}
    </div>
    <div className="glass-skeleton h-96" />
  </div>
);

export const Dashboard = memo(({ equipment, rooms, isLoading, onOpen, onAddEquipment }: DashboardProps) => {
  const [filter, setFilter] = useState<TaskKind | "all">("all");

  const tasks = useMemo(() => getTasks(equipment), [equipment]);

  const stats = useMemo(() => {
    const pcs = equipment.filter((item) => item.category === "PC");
    const without = (key: PieceKey) =>
      pcs.filter((item) => getPieces(item).some((piece) => piece.key === key && piece.state === "absent")).length;
    const now = new Date();
    const months = Array.from({ length: MONTHS }, (_, index) => {
      const start = new Date(now.getFullYear(), now.getMonth() - (MONTHS - 1 - index), 1);
      const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
      return {
        label: start.toLocaleDateString("fr-FR", { month: "long" }),
        count: equipment.filter((item) => {
          const created = new Date(item.createdAt);
          return created >= start && created < end;
        }).length,
      };
    });
    const soon = Date.now() + 90 * 864e5;

    return {
      pcs: pcs.length,
      panne: equipment.filter((item) => item.etat === "Panne").length,
      hs: equipment.filter((item) => item.etat === "HS").length,
      ready: pcs.filter((item) => item.etat === "OK" && getPieces(item).every((piece) => piece.state === "present"))
        .length,
      disque: without("disque"),
      ram: without("ram"),
      alimentation: without("alimentation"),
      systeme: without("systeme"),
      warranty: equipment.filter((item) => {
        const end = item.finGarantie ? new Date(item.finGarantie).getTime() : 0;
        return end > Date.now() && end < soon;
      }).length,
      months,
    };
  }, [equipment]);

  if (isLoading) return <DashboardSkeleton />;

  if (equipment.length === 0) {
    return (
      <EmptyStatePanel
        icon={Icons.computer}
        title="Aucun matériel pour l'instant"
        description="Ajoutez un premier poste, ou importez le tableau des relevés au format CSV."
        action={
          <Button onClick={onAddEquipment}>
            <Icons.plus className="h-4 w-4" />
            Ajouter un matériel
          </Button>
        }
      />
    );
  }

  const count = (kind: TaskKind) => tasks.filter((task) => task.kind === kind).length;
  const shown = filter === "all" ? tasks : tasks.filter((task) => task.kind === filter);
  const readyShare = stats.pcs ? Math.round((stats.ready / stats.pcs) * 100) : 0;
  const month = stats.months[MONTHS - 1];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vue d'ensemble"
        description={`${equipment.length} matériels dans ${Object.keys(rooms).length} salles`}
      />

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-6">
        <Stat
          title="PC prêts à servir"
          value={stats.ready}
          unit={`/ ${stats.pcs}`}
          tone="success"
          detail={`${readyShare} % du parc`}
          chart={
            <SplitBar
              parts={[
                { value: stats.ready, className: "bg-success" },
                { value: stats.pcs - stats.ready, className: "bg-muted" },
              ]}
            />
          }
        />
        <Stat
          title="À réparer"
          value={stats.panne + stats.hs}
          tone="danger"
          detail={`${stats.panne} en panne, ${stats.hs} hors service`}
          chart={
            <SplitBar
              parts={[
                { value: stats.hs, className: "bg-destructive" },
                { value: stats.panne, className: "bg-amber-500" },
                { value: equipment.length - stats.panne - stats.hs, className: "bg-muted" },
              ]}
            />
          }
        />
        <Stat
          className="col-span-2 sm:col-span-1 xl:col-span-2"
          title="Matériel ajouté"
          value={month.count}
          detail={`en ${month.label}`}
          chart={<Bars values={stats.months.map((entry) => entry.count)} labels={stats.months.map((entry) => entry.label)} />}
        />
        <Stat title="Sans disque dur" value={stats.disque} tone={stats.disque ? "info" : "default"} detail={`sur ${stats.pcs} PC`}
          chart={
            <SplitBar
              parts={[
                { value: stats.disque, className: "bg-info" },
                { value: stats.pcs - stats.disque, className: "bg-muted" },
              ]}
            />
          }
        />
        <Stat title="Sans mémoire" value={stats.ram} tone={stats.ram ? "info" : "default"} detail={`sur ${stats.pcs} PC`}
          chart={
            <SplitBar
              parts={[
                { value: stats.ram, className: "bg-info" },
                { value: stats.pcs - stats.ram, className: "bg-muted" },
              ]}
            />
          }
        />
      </div>

      <section className="rounded-lg border">
        <header className="flex flex-col gap-2 px-3.5 py-3 xl:flex-row xl:items-center xl:justify-between">
          <h2 className="text-sm font-semibold">
            À traiter <span className="ml-1 font-normal tabular-nums text-muted-foreground">{tasks.length}</span>
          </h2>
          <Segmented<TaskKind | "all">
            label="Filtrer les tâches"
            value={filter}
            onChange={setFilter}
            options={[
              { value: "all", label: "Tout", count: tasks.length },
              { value: "hs", label: "Hors service", count: count("hs") },
              { value: "panne", label: "En panne", count: count("panne") },
              { value: "piece", label: "Pièce à remonter", count: count("piece") },
              { value: "fiche", label: "Fiche à compléter", count: count("fiche") },
            ]}
          />
        </header>

        {shown.length === 0 ? (
          <p className="border-t px-4 py-10 text-center text-[13px] text-muted-foreground">Rien à traiter ici.</p>
        ) : (
          <ul>
            {shown.map(({ item, kind, title, action }) => (
              <li key={item.id} className="border-t">
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  className="group grid w-full grid-cols-[1fr_auto] items-center gap-x-4 px-3.5 py-2 text-left hover:bg-secondary/60 md:grid-cols-[92px_64px_minmax(0,1fr)_auto] xl:grid-cols-[92px_64px_minmax(0,1fr)_auto_56px_170px]"
                >
                  <Badge variant="outline" className={cn("hidden w-fit py-0.5 font-medium md:inline-flex", kinds[kind].className)}>
                    {kinds[kind].label}
                  </Badge>
                  <span className="hidden text-[13px] tabular-nums md:block">{item.poste}</span>
                  <span className="min-w-0">
                    <span className="block truncate text-[13px] font-medium">
                      <span className="md:hidden">{item.poste} · </span>
                      {title}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {[item.marque && `${item.marque} ${item.modele ?? ""}`, item.locationId && rooms[item.locationId]]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <PieceStrip item={item} className="max-sm:hidden" />
                  <span className="hidden text-right text-xs tabular-nums text-muted-foreground xl:block">
                    {since(item.updatedAt)}
                  </span>
                  <span className="hidden items-center justify-end gap-2 text-[13px] xl:flex">
                    {action}
                    <Icons.arrow className="h-3.5 w-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
});

Dashboard.displayName = "Dashboard";
