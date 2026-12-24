import { memo, useCallback, useMemo, useState, type ReactNode } from "react";

import { EtatBadge, PageHeader, PieceStrip, Segmented } from "@/components/app/primitives";
import { Icons } from "@/components/app/icons";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { toast } from "@/components/ui/use-toast";
import { byPoste, since } from "@/lib/pieces";
import { qrGenerator } from "@/lib/qr-generator";
import { cn } from "@/lib/utils";
import { Equipment } from "@/types/equipment";

interface EquipmentListProps {
  equipment: Equipment[];
  rooms: Record<string, string>;
  selectedId?: string;
  actions?: ReactNode;
  onEdit: (equipment: Equipment) => void;
  onDelete: (id: string) => void;
  onEquipmentClick?: (equipment: Equipment) => void;
}

const ITEMS_PER_PAGE = 25;

export const EquipmentList = memo(({ equipment = [], rooms, selectedId, actions, onEdit, onDelete, onEquipmentClick }: EquipmentListProps) => {
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState<string>("all");
  const [filterRoom, setFilterRoom] = useState<string>("all");
  const [filterStatus, setFilterStatus] = useState<Equipment["etat"] | "all">("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedQR, setSelectedQR] = useState<{ url: string; name: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; name: string } | null>(null);

  const safeEquipment = Array.isArray(equipment) ? equipment : [];

  const categories = useMemo(() => {
    const values = new Set(safeEquipment.map((item) => item.category));
    return Array.from(values).sort();
  }, [safeEquipment]);

  const beforeStatus = useMemo(() => {
    const words = search.toLowerCase().trim().split(/\s+/).filter(Boolean);

    return safeEquipment
      .filter((item) => {
        const text = [item.poste, item.marque, item.modele, item.numeroSerie, item.processeur, item.os, item.adresseMac]
          .join(" ")
          .toLowerCase();

        return (
          words.every((word) => text.includes(word)) &&
          (filterCategory === "all" || item.category === filterCategory) &&
          (filterRoom === "all" || item.locationId === filterRoom)
        );
      })
      .sort(byPoste);
  }, [filterCategory, filterRoom, safeEquipment, search]);

  const filtered = useMemo(
    () => (filterStatus === "all" ? beforeStatus : beforeStatus.filter((item) => item.etat === filterStatus)),
    [beforeStatus, filterStatus],
  );

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filtered.slice(start, start + ITEMS_PER_PAGE);
  }, [currentPage, filtered]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));

  const handleDownloadAllQR = useCallback(async () => {
    try {
      toast({
        title: "Génération en cours",
        description: "Préparation de l'archive ZIP…",
      });

      await qrGenerator.downloadMultipleQR(filtered.map((item) => ({ id: item.id, poste: item.poste })));
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de générer l'archive",
        variant: "destructive",
      });
    }
  }, [filtered]);

  const handleViewQR = useCallback(async (item: Equipment) => {
    try {
      const qrCode = await qrGenerator.generate(item.id);
      setSelectedQR({ url: qrCode, name: item.poste });
    } catch (error) {
      toast({
        title: "Erreur",
        description: "Impossible de générer le QR code",
        variant: "destructive",
      });
    }
  }, []);

  const handleDownloadQR = useCallback(() => {
    if (!selectedQR) return;

    qrGenerator.downloadQR(selectedQR.url, `QR_${selectedQR.name}`);
    toast({
      title: "QR code téléchargé",
      description: `Le QR code pour ${selectedQR.name} a été téléchargé.`,
    });
  }, [selectedQR]);

  const etats = (["OK", "Panne", "HS"] as const).map((etat) => ({
    value: etat,
    label: { OK: "En service", Panne: "En panne", HS: "Hors service" }[etat],
    count: beforeStatus.filter((item) => item.etat === etat).length,
  }));

  const reset = () => {
    setSearch("");
    setFilterCategory("all");
    setFilterRoom("all");
    setFilterStatus("all");
    setCurrentPage(1);
  };

  return (
    <div className="space-y-3">
      <PageHeader
        title="Matériel"
        description={`${filtered.length} sur ${safeEquipment.length}`}
        actions={
          <>
            {actions}
            <Button variant="outline" size="sm" onClick={handleDownloadAllQR} disabled={filtered.length === 0}>
              <Icons.download className="h-4 w-4" />
              QR codes (ZIP)
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Segmented<Equipment["etat"] | "all">
          label="État"
          value={filterStatus}
          onChange={(value) => {
            setFilterStatus(value);
            setCurrentPage(1);
          }}
          options={[{ value: "all", label: "Tous", count: beforeStatus.length }, ...etats]}
        />
        <div className="relative min-w-[180px] flex-1">
          <Icons.search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Poste, modèle, n° de série, adresse MAC"
            aria-label="Rechercher du matériel"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
            className="h-8 pl-8 text-[13px]"
          />
        </div>
        {[
          { label: "Catégorie", all: "Toutes catégories", value: filterCategory, set: setFilterCategory, options: categories.map((name) => [name, name]) },
          { label: "Salle", all: "Toutes les salles", value: filterRoom, set: setFilterRoom, options: Object.entries(rooms) },
        ].map((select) => (
          <Select
            key={select.label}
            value={select.value}
            onValueChange={(value) => {
              select.set(value);
              setCurrentPage(1);
            }}
          >
            <SelectTrigger className="h-8 w-[184px] text-[13px]" aria-label={select.label}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{select.all}</SelectItem>
              {select.options.map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ))}
      </div>

      <div className="overflow-hidden rounded-lg border">
        <Table aria-label="Liste du matériel">
          <TableHeader className="bg-secondary/70">
            <TableRow>
              <TableHead>Poste</TableHead>
              <TableHead className="max-md:hidden">Modèle</TableHead>
              <TableHead className="max-lg:hidden">Salle</TableHead>
              <TableHead className="max-sm:hidden">Pièces</TableHead>
              <TableHead>État</TableHead>
              <TableHead className="text-right max-lg:hidden">Modifié il y a</TableHead>
              <TableHead className="w-[112px]">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedItems.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="py-14 text-center text-[13px] text-muted-foreground">
                  Aucun matériel ne correspond à ces filtres.
                  <Button variant="link" size="sm" onClick={reset}>
                    Tout afficher
                  </Button>
                </TableCell>
              </TableRow>
            ) : (
              paginatedItems.map((item) => (
                <TableRow
                  key={item.id}
                  data-state={item.id === selectedId ? "selected" : undefined}
                  className="group cursor-pointer text-[13px]"
                  onClick={() => onEquipmentClick?.(item)}
                >
                  <TableCell className="whitespace-nowrap py-1.5">
                    <button type="button" className="font-medium tabular-nums">
                      {item.poste}
                    </button>
                  </TableCell>
                  <TableCell className="py-1.5 max-md:hidden">
                    {item.marque ?? "—"} <span className="text-muted-foreground">{item.modele}</span>
                  </TableCell>
                  <TableCell className="py-1.5 text-muted-foreground max-lg:hidden">
                    {(item.locationId && rooms[item.locationId]) || "—"}
                  </TableCell>
                  <TableCell className="py-1.5 max-sm:hidden">
                    <PieceStrip item={item} />
                  </TableCell>
                  <TableCell className="py-1.5">
                    <EtatBadge etat={item.etat} />
                  </TableCell>
                  <TableCell className="py-1.5 text-right tabular-nums text-muted-foreground max-lg:hidden">
                    {since(item.updatedAt)}
                  </TableCell>
                  <TableCell className="py-1" onClick={(event) => event.stopPropagation()}>
                    <div
                      className={cn(
                        "flex justify-end text-muted-foreground lg:opacity-0 lg:transition-opacity",
                        "lg:group-hover:opacity-100 lg:focus-within:opacity-100",
                      )}
                    >
                      <Button size="icon" variant="ghost" aria-label={`QR code de ${item.poste}`} onClick={() => handleViewQR(item)}>
                        <Icons.qr className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="ghost" aria-label={`Modifier ${item.poste}`} onClick={() => onEdit(item)}>
                        <Icons.edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        className="max-lg:hidden"
                        aria-label={`Supprimer ${item.poste}`}
                        onClick={() => setDeleteConfirm({ id: item.id, name: item.poste })}
                      >
                        <Icons.trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 ? (
        <div className="flex items-center justify-between text-[13px] text-muted-foreground">
          <p className="tabular-nums">
            Page {currentPage} sur {totalPages}
          </p>
          <div className="flex gap-1.5">
            <Button size="sm" variant="outline" onClick={() => setCurrentPage((page) => page - 1)} disabled={currentPage === 1}>
              Précédent
            </Button>
            <Button size="sm" variant="outline" onClick={() => setCurrentPage((page) => page + 1)} disabled={currentPage === totalPages}>
              Suivant
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog open={!!selectedQR} onOpenChange={() => setSelectedQR(null)}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>{selectedQR?.name}</DialogTitle>
          </DialogHeader>
          {selectedQR ? (
            <>
              <img src={selectedQR.url} alt={`QR code de ${selectedQR.name}`} className="w-full rounded-lg border" />
              <Button onClick={handleDownloadQR}>
                <Icons.download className="h-4 w-4" />
                Télécharger
              </Button>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!deleteConfirm} onOpenChange={() => setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer {deleteConfirm?.name} ?</AlertDialogTitle>
            <AlertDialogDescription>La fiche et son historique seront effacés définitivement.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (deleteConfirm) onDelete(deleteConfirm.id);
                setDeleteConfirm(null);
              }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
});

EquipmentList.displayName = "EquipmentList";
