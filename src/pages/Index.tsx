import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { toast } from "sonner";

import { AppFrame, VIEWS, type View } from "@/components/app/AppFrame";
import { PageShell } from "@/components/app/primitives";
import { Icons } from "@/components/app/icons";
import { Dashboard } from "@/components/Dashboard";
import { EquipmentDetailModal } from "@/components/EquipmentDetailModal";
import { EquipmentForm } from "@/components/EquipmentForm";
import { EquipmentList } from "@/components/EquipmentList";
import { ImportCSVButton } from "@/components/ImportCSVButton";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useAuth } from "@/hooks/useAuth";
import { useEquipment } from "@/hooks/useEquipment";
import { useLocations } from "@/hooks/useLocations";
import { useUserRole } from "@/hooks/useUserRole";
import { csvUtils } from "@/lib/csv-utils";
import { generateA4QRSheet } from "@/lib/pdf-generator";
import { getTasks } from "@/lib/pieces";
import { Equipment } from "@/types/equipment";

// La caméra et la reconnaissance d'image pèsent lourd : chargées seulement à l'ouverture de leur page.
const AIScanner = lazy(() => import("@/components/AIScanner").then((m) => ({ default: m.AIScanner })));
const QRScanner = lazy(() => import("@/components/QRScanner").then((m) => ({ default: m.QRScanner })));
const RoomAuditScanner = lazy(() =>
  import("@/components/equipment/RoomAuditScanner").then((m) => ({ default: m.RoomAuditScanner })),
);
const AdminPanel = lazy(() => import("@/components/AdminPanel").then((m) => ({ default: m.AdminPanel })));

const LoadingSpinner = () => (
  <PageShell className="grid place-items-center">
    <p className="text-[13px] text-muted-foreground">Chargement…</p>
  </PageShell>
);

const Index = () => {
  const navigate = useNavigate();
  const { user, loading: authLoading, signOut } = useAuth();
  const { equipment, isLoading, addEquipmentAsync, updateEquipment, deleteEquipment } = useEquipment(user);
  const { isAdmin, loading: roleLoading } = useUserRole(user?.id);

  const [editingEquipment, setEditingEquipment] = useState<Equipment | null>(null);
  const [showForm, setShowForm] = useState(false);
  const { locations } = useLocations();
  const { id: selectedId } = useParams();
  const [params] = useSearchParams();
  const { search } = useLocation();

  const asked = params.get("page") as View | null;
  const view: View = asked && asked in VIEWS && (asked !== "admin" || isAdmin) ? asked : selectedId && !asked ? "materiel" : "apercu";
  const rooms = useMemo(() => Object.fromEntries(locations.map((room) => [room.id, room.name])), [locations]);
  const selected = equipment.find((item) => item.id === selectedId) ?? null;
  const tasks = useMemo(() => getTasks(equipment).length, [equipment]);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/auth");
    }
  }, [authLoading, navigate, user]);

  const handleAddEquipment = useCallback(
    async (data: Partial<Equipment>) => {
      try {
        await addEquipmentAsync(data);
        setShowForm(false);
        setEditingEquipment(null);
        toast.success("Matériel ajouté");
      } catch (error) {
        console.error("[Index] Add equipment error:", error);
        toast.error("Ajout impossible");
      }
    },
    [addEquipmentAsync],
  );

  const handleUpdateEquipment = useCallback(
    (data: Partial<Equipment>) => {
      if (!editingEquipment) return;

      try {
        updateEquipment({ id: editingEquipment.id, data });
        toast.success("Fiche mise à jour");
      } catch (error) {
        console.error("[Index] Update equipment error:", error);
        toast.error("Mise à jour impossible");
      }

      setEditingEquipment(null);
      setShowForm(false);
    },
    [editingEquipment, updateEquipment],
  );

  const handleDeleteEquipment = useCallback(
    (id: string) => {
      deleteEquipment(id);
    },
    [deleteEquipment],
  );

  const handleExportCSV = useCallback(() => {
    csvUtils.downloadCSV(equipment);
    toast.success("Inventaire exporté");
  }, [equipment]);

  const handleGenerateQRSheet = useCallback(async () => {
    if (equipment.length === 0) {
      toast.error("Ajoutez du matériel avant de préparer les étiquettes");
      return;
    }

    try {
      await generateA4QRSheet(equipment);
      toast.success("Étiquettes prêtes à imprimer");
    } catch (error) {
      console.error("[Index] QR sheet generation error:", error);
      toast.error("Les étiquettes n'ont pas pu être créées");
    }
  }, [equipment]);

  // Les étiquettes QR mènent à /equip/<id> : la même adresse ouvre la fiche.
  const open = useCallback((item: Equipment) => navigate(`/equip/${item.id}${search}`), [navigate, search]);
  const close = useCallback(() => navigate({ pathname: "/", search: `?page=${view}` }), [navigate, view]);

  const edit = useCallback((item: Equipment) => {
    setEditingEquipment(item);
    setShowForm(true);
  }, []);

  const handleSignOut = useCallback(async () => {
    await signOut();
  }, [signOut]);

  if (authLoading || roleLoading) {
    return <LoadingSpinner />;
  }

  if (!user) {
    navigate("/auth", { replace: true });
    return <LoadingSpinner />;
  }

  return (
    <>
      <AppFrame
        view={view}
        onView={(next) => navigate({ pathname: "/", search: next === "apercu" ? "" : `?page=${next}` })}
        counts={{ apercu: tasks, materiel: equipment.length }}
        equipment={equipment}
        onOpen={open}
        email={user.email || ""}
        isAdmin={isAdmin}
        onSignOut={handleSignOut}
        action={
          <Button size="sm" onClick={() => setShowForm(true)}>
            <Icons.plus className="h-4 w-4" />
            Ajouter
          </Button>
        }
      >
        <Suspense fallback={<p className="text-[13px] text-muted-foreground">Chargement…</p>}>
          {view === "apercu" ? (
            <Dashboard
              equipment={equipment}
              rooms={rooms}
              isLoading={isLoading}
              onOpen={open}
              onAddEquipment={() => setShowForm(true)}
            />
          ) : null}
          {view === "materiel" ? (
            <EquipmentList
              equipment={equipment}
              rooms={rooms}
              selectedId={selectedId}
              onEdit={edit}
              onDelete={handleDeleteEquipment}
              onEquipmentClick={open}
              actions={
                <>
                  <ImportCSVButton />
                  <Button variant="outline" size="sm" onClick={handleExportCSV}>
                    <Icons.download className="h-4 w-4" />
                    Exporter
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleGenerateQRSheet}>
                    <Icons.printer className="h-4 w-4" />
                    Étiquettes
                  </Button>
                </>
              }
            />
          ) : null}
          {view === "audit" ? <RoomAuditScanner equipment={equipment} rooms={rooms} /> : null}
          {view === "scanner" ? <QRScanner equipment={equipment} onOpen={open} /> : null}
          {view === "ia" ? <AIScanner /> : null}
          {view === "admin" ? <AdminPanel /> : null}
        </Suspense>
      </AppFrame>

      <Dialog
        open={showForm}
        onOpenChange={(open) => {
          setShowForm(open);
          if (!open) {
            setEditingEquipment(null);
          }
        }}
      >
        <DialogContent className="max-h-[92vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingEquipment ? "Modifier la fiche" : "Ajouter un matériel"}</DialogTitle>
          </DialogHeader>
          <EquipmentForm
            key={editingEquipment ? editingEquipment.id : "new-equipment"}
            equipment={editingEquipment}
            onSubmit={editingEquipment ? handleUpdateEquipment : handleAddEquipment}
            onCancel={() => {
              setShowForm(false);
              setEditingEquipment(null);
            }}
          />
        </DialogContent>
      </Dialog>

      <EquipmentDetailModal equipment={selected} rooms={rooms} onClose={close} onEdit={edit} />
    </>
  );
};

export default Index;
