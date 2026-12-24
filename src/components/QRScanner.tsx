import { useState } from "react";
import { toast } from "sonner";

import { Icons } from "@/components/app/icons";
import { EtatBadge, PageHeader, PieceStrip } from "@/components/app/primitives";
import { Viewfinder } from "@/components/app/Viewfinder";
import { Button } from "@/components/ui/button";
import { useQrReader } from "@/hooks/useQrReader";
import type { Equipment } from "@/types/equipment";

interface QRScannerProps {
  equipment: Equipment[];
  onOpen: (item: Equipment) => void;
}

interface Scan {
  code: string;
  at: Date;
  item: Equipment | null;
}

export const QRScanner = ({ equipment, onOpen }: QRScannerProps) => {
  const [scans, setScans] = useState<Scan[]>([]);

  const { active, start, stop } = useQrReader((code) => {
    const item = equipment.find((entry) => entry.id === code) ?? null;
    setScans((previous) => [{ code, at: new Date(), item }, ...previous.filter((scan) => scan.code !== code)]);
    if (!item) toast.error("Ce QR code n'est pas dans l'inventaire");
  });

  const exportResults = () => {
    const cell = (value?: string | null) => `"${(value ?? "").replace(/"/g, '""')}"`;
    const csv = [
      "Poste,Catégorie,Marque,Modèle,N° de série,État,Présent,Code,Heure",
      ...scans.map(({ item, code, at }) =>
        [item?.poste, item?.category, item?.marque, item?.modele, item?.numeroSerie, item?.etat, item ? "Oui" : "Non", code, at.toISOString()]
          .map(cell)
          .join(","),
      ),
    ].join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = `scans_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Scanner un QR code"
        description="Chaque étiquette ouvre la fiche du matériel."
        actions={
          <Button variant="outline" size="sm" onClick={exportResults} disabled={scans.length === 0}>
            <Icons.download className="h-4 w-4" />
            Exporter les scans
          </Button>
        }
      />
      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <Viewfinder
          active={active}
          onStart={start}
          onStop={stop}
          startLabel="Ouvrir la caméra"
          hint="Placez l'étiquette au centre de l'image. La lecture est automatique."
        />
        <section className="rounded-lg border">
          <h2 className="px-3.5 py-3 text-sm font-semibold">
            Scans <span className="ml-1 font-normal tabular-nums text-muted-foreground">{scans.length}</span>
          </h2>
          {scans.length === 0 ? (
            <p className="border-t px-4 py-14 text-center text-[13px] text-muted-foreground">Les postes lus s'affichent ici.</p>
          ) : (
            <ul className="max-h-[60vh] overflow-y-auto">
              {scans.map(({ code, at, item }) => (
                <li key={code} className="border-t text-[13px]">
                  {item ? (
                    <button
                      type="button"
                      onClick={() => onOpen(item)}
                      className="flex w-full items-center gap-3 px-3.5 py-2 text-left hover:bg-secondary/60"
                    >
                      <span className="font-medium tabular-nums">{item.poste}</span>
                      <PieceStrip item={item} className="max-sm:hidden" />
                      <span className="ml-auto flex items-center gap-3">
                        <EtatBadge etat={item.etat} />
                        <time className="tabular-nums text-muted-foreground">{at.toLocaleTimeString("fr-FR")}</time>
                      </span>
                    </button>
                  ) : (
                    <p className="flex justify-between gap-3 px-3.5 py-2.5">
                      <span className="truncate text-destructive">Code inconnu : {code}</span>
                      <time className="tabular-nums text-muted-foreground">{at.toLocaleTimeString("fr-FR")}</time>
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
