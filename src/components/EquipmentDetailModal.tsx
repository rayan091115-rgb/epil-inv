import { useEffect, useState, type ReactNode } from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";

import { Icons } from "@/components/app/icons";
import { EtatBadge } from "@/components/app/primitives";
import { MaintenanceTab } from "@/components/equipment/MaintenanceTab";
import { PhotosTab } from "@/components/equipment/PhotosTab";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useScanHistory } from "@/hooks/useScanHistory";
import { getPieces } from "@/lib/pieces";
import { qrGenerator } from "@/lib/qr-generator";
import { cn } from "@/lib/utils";
import type { Equipment } from "@/types/equipment";

interface EquipmentDetailModalProps {
  equipment: Equipment | null;
  rooms: Record<string, string>;
  onClose: () => void;
  onEdit: (item: Equipment) => void;
}

const day = (value: string) => format(new Date(value), "d MMMM yyyy", { locale: fr });

const Line = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-baseline justify-between gap-4 border-b py-2 text-[13px] last:border-0">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="text-right">{children}</dd>
  </div>
);

export const EquipmentDetailModal = ({ equipment, rooms, onClose, onEdit }: EquipmentDetailModalProps) => {
  const { scanHistory } = useScanHistory(equipment?.id);
  const [qr, setQr] = useState<string | null>(null);
  const id = equipment?.id;

  useEffect(() => {
    if (!id) return;
    let current = true;
    qrGenerator.generate(id).then((url) => current && setQr(url));
    return () => {
      current = false;
      setQr(null);
    };
  }, [id]);

  const pieces = equipment ? getPieces(equipment) : [];

  return (
    <Sheet open={!!equipment} onOpenChange={(open) => !open && onClose()} modal={false}>
      <SheetContent
        overlay={false}
        onOpenAutoFocus={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
        className="w-full overflow-y-auto p-4 shadow-[-24px_0_60px_-30px_hsl(36_20%_10%/0.35)] sm:max-w-[400px] lg:inset-y-2 lg:right-2 lg:h-auto lg:rounded-r-xl"
      >
        {equipment ? (
          <>
            <div className="flex gap-3.5">
              <div className="grid h-[84px] w-[84px] shrink-0 place-items-center overflow-hidden rounded-lg border">
                {qr ? <img src={qr} alt={`QR code de ${equipment.poste}`} className="w-full" /> : null}
              </div>
              <div className="min-w-0 pt-1">
                <SheetTitle className="text-lg leading-tight tracking-tight">{equipment.poste}</SheetTitle>
                <SheetDescription className="mb-2 truncate text-[13px]">
                  {[equipment.marque, equipment.modele].filter(Boolean).join(" ") || equipment.category}
                </SheetDescription>
                <EtatBadge etat={equipment.etat} />
              </div>
            </div>

            {equipment.notes ? (
              <p className="mt-4 rounded-lg bg-secondary px-3 py-2 text-[13px]">{equipment.notes}</p>
            ) : null}

            <Tabs key={equipment.id} defaultValue="fiche" className="mt-4">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="fiche">Fiche</TabsTrigger>
                <TabsTrigger value="maintenance">Pannes</TabsTrigger>
                <TabsTrigger value="scans">Scans</TabsTrigger>
                <TabsTrigger value="photos">Photos</TabsTrigger>
              </TabsList>

              <TabsContent value="fiche" className="mt-3 space-y-4">
                {pieces.length > 0 ? (
                  <ul className="rounded-lg border">
                    {pieces.map((piece) => {
                      const Icon = Icons[piece.key];
                      return (
                        <li key={piece.key} className="flex items-center gap-3 border-b px-3 py-2 text-[13px] last:border-0">
                          <span
                            className={cn(
                              "grid h-6 w-6 place-items-center rounded-[5px]",
                              piece.state === "present" ? "bg-secondary" : "border border-dashed",
                              piece.state === "absent" && "border-destructive/70 text-destructive",
                              piece.state === "inconnu" && "border-input text-muted-foreground",
                            )}
                          >
                            <Icon className="h-3.5 w-3.5" aria-hidden />
                          </span>
                          {piece.label}
                          <span
                            className={cn(
                              "ml-auto truncate text-right",
                              piece.state === "absent" && "font-medium text-destructive",
                              piece.state === "inconnu" && "text-muted-foreground",
                            )}
                          >
                            {piece.value}
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}

                <dl>
                  <Line label="Salle">{(equipment.locationId && rooms[equipment.locationId]) || "Non rangé"}</Line>
                  <Line label="Catégorie">{equipment.category}</Line>
                  <Line label="N° de série">{equipment.numeroSerie || "—"}</Line>
                  {equipment.dateAchat ? <Line label="Acheté le">{day(equipment.dateAchat)}</Line> : null}
                  {equipment.finGarantie ? <Line label="Garantie jusqu'au">{day(equipment.finGarantie)}</Line> : null}
                  <Line label="Ajouté le">{day(equipment.createdAt)}</Line>
                </dl>

                <Button variant="outline" className="w-full" onClick={() => onEdit(equipment)}>
                  <Icons.edit className="h-4 w-4" />
                  Modifier la fiche
                </Button>
              </TabsContent>

              <TabsContent value="maintenance" className="mt-3">
                <MaintenanceTab equipmentId={equipment.id} />
              </TabsContent>

              <TabsContent value="scans" className="mt-3">
                {scanHistory.length === 0 ? (
                  <p className="py-10 text-center text-[13px] text-muted-foreground">Jamais scanné.</p>
                ) : (
                  <dl>
                    {scanHistory.map((scan: { id: string; scanned_at: string; scanner_notes?: string | null }) => (
                      <Line key={scan.id} label={format(new Date(scan.scanned_at), "d MMMM yyyy, HH:mm", { locale: fr })}>
                        {scan.scanner_notes || "Présent"}
                      </Line>
                    ))}
                  </dl>
                )}
              </TabsContent>

              <TabsContent value="photos" className="mt-3">
                <PhotosTab equipmentId={equipment.id} />
              </TabsContent>
            </Tabs>
          </>
        ) : null}
      </SheetContent>
    </Sheet>
  );
};
