import { useMemo, useState } from "react";
import { toast } from "sonner";

import { Icons } from "@/components/app/icons";
import { PageHeader, SplitBar } from "@/components/app/primitives";
import { Viewfinder } from "@/components/app/Viewfinder";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useQrReader } from "@/hooks/useQrReader";
import { byPoste } from "@/lib/pieces";
import { cn } from "@/lib/utils";
import type { Equipment } from "@/types/equipment";

interface RoomAuditScannerProps {
  equipment: Equipment[];
  rooms: Record<string, string>;
}

/** On choisit une salle, on scanne ce qui s'y trouve : la liste dit ce qui manque et ce qui vient d'ailleurs. */
export const RoomAuditScanner = ({ equipment, rooms }: RoomAuditScannerProps) => {
  const [room, setRoom] = useState("");
  const [seen, setSeen] = useState<string[]>([]);
  const [typed, setTyped] = useState("");

  const expected = useMemo(
    () => equipment.filter((item) => room && item.locationId === room).sort(byPoste),
    [equipment, room],
  );
  const present = expected.filter((item) => seen.includes(item.id));
  const missing = expected.filter((item) => !seen.includes(item.id));
  const displaced = equipment.filter((item) => seen.includes(item.id) && item.locationId !== room);

  const mark = (item: Equipment | undefined) => {
    if (!item) {
      toast.error("Ce matériel n'est pas dans l'inventaire");
      return;
    }
    if (seen.includes(item.id)) return;
    setSeen((previous) => [...previous, item.id]);
    if (item.locationId !== room) toast.warning(`${item.poste} devrait être en ${rooms[item.locationId ?? ""] ?? "réserve"}`);
  };

  const { active, start, stop } = useQrReader((id) => mark(equipment.find((item) => item.id === id)));

  const exportAudit = () => {
    const rows = [
      ...present.map((item) => ["Présent", item]),
      ...missing.map((item) => ["Manquant", item]),
      ...displaced.map((item) => ["Déplacé", item]),
    ] as [string, Equipment][];
    const csv = [
      "Résultat,Poste,Catégorie,Salle prévue",
      ...rows.map(([result, item]) => `${result},"${item.poste}","${item.category}","${rooms[item.locationId ?? ""] ?? ""}"`),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `audit_${rooms[room]}_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Audit de salle"
        description="Scannez ce qui est dans la salle, la liste se coche toute seule."
        actions={
          <>
            <Select
              value={room}
              onValueChange={(value) => {
                setRoom(value);
                setSeen([]);
              }}
            >
              <SelectTrigger className="h-8 w-[170px] text-[13px]" aria-label="Salle à contrôler">
                <SelectValue placeholder="Choisir une salle" />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(rooms).map(([id, name]) => (
                  <SelectItem key={id} value={id}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button variant="outline" size="sm" onClick={exportAudit} disabled={seen.length === 0}>
              <Icons.download className="h-4 w-4" />
              Exporter
            </Button>
          </>
        }
      />

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-2">
          <Viewfinder
            active={active}
            onStart={start}
            onStop={stop}
            disabled={!room}
            startLabel="Démarrer l'audit"
            hint={room ? `${expected.length} matériels attendus en ${rooms[room]}.` : "Choisissez d'abord une salle."}
          />
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!typed.trim()) return;
              mark(equipment.find((item) => item.poste.toLowerCase() === typed.trim().toLowerCase()));
              setTyped("");
            }}
          >
            <Input
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              disabled={!room}
              aria-label="Numéro du poste"
              placeholder="Étiquette illisible ? Tapez le numéro du poste"
              className="text-[13px]"
            />
            <Button type="submit" variant="outline" disabled={!room}>
              Cocher
            </Button>
          </form>
        </div>

        <section className="rounded-lg border">
          <header className="space-y-2.5 px-3.5 py-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold">{room ? rooms[room] : "Aucune salle choisie"}</h2>
              {room ? (
                <p className="text-[13px] tabular-nums text-muted-foreground">
                  <span className="font-medium text-foreground">{present.length}</span> sur {expected.length}
                </p>
              ) : null}
            </div>
            <SplitBar
              parts={[
                { value: present.length, className: "bg-success" },
                { value: missing.length || (room ? 0 : 1), className: "bg-muted" },
              ]}
            />
          </header>

          {displaced.length > 0 ? (
            <div className="border-t bg-amber-50 px-3.5 py-2.5 text-[13px] text-amber-900">
              {displaced.map((item) => (
                <p key={item.id} className="flex justify-between">
                  <span className="font-medium tabular-nums">{item.poste}</span>
                  <span>Vient de : {rooms[item.locationId ?? ""] ?? "non rangé"}</span>
                </p>
              ))}
            </div>
          ) : null}

          {room ? (
            <ul className="grid max-h-[56vh] overflow-y-auto border-t sm:grid-cols-2">
              {expected.map((item) => {
                const found = seen.includes(item.id);
                return (
                  <li key={item.id} className="flex items-center gap-2.5 border-b px-3.5 py-2 text-[13px] sm:odd:border-r">
                    <span
                      className={cn(
                        "grid h-4 w-4 place-items-center rounded-full border transition-colors",
                        found ? "border-success bg-success text-white" : "border-input",
                      )}
                    >
                      {found ? <Icons.tick className="h-3 w-3" strokeWidth={2.4} /> : null}
                    </span>
                    <span className={cn("tabular-nums", found ? "font-medium" : "text-muted-foreground")}>{item.poste}</span>
                    <span className="ml-auto truncate text-xs text-muted-foreground">
                      <span className="sr-only">{found ? "Présent" : "Pas encore vu"} </span>
                      {item.modele}
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </section>
      </div>
    </div>
  );
};
