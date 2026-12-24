import { useCallback, useEffect, useRef, useState } from "react";
import Webcam from "react-webcam";
import { AnimatePresence, motion } from "motion/react";

import { EtatBadge, PageHeader } from "@/components/app/primitives";
import { Icons } from "@/components/app/icons";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { aiEngine } from "@/lib/ai-engine";
import { geminiService } from "@/lib/gemini-service";
import { toast } from "sonner";

interface ScanResult {
  brand: string | null;
  model: string | null;
  serialNumber: string | null;
  details: string | null;
}

interface DetectionBox {
  label: string;
  box: { xmin: number; ymin: number; xmax: number; ymax: number };
  score: number;
  isPrecision?: boolean;
}

export const AIScanner = () => {
  const webcamRef = useRef<Webcam>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [matchedEquipment, setMatchedEquipment] = useState<any>(null);
  const [isSearchingDB, setIsSearchingDB] = useState(false);
  const [detections, setDetections] = useState<DetectionBox[]>([]);
  const [isAIEngineReady, setIsAIEngineReady] = useState(false);
  const [engineError, setEngineError] = useState<string | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);

  useEffect(() => {
    aiEngine
      .init()
      .then(() => setIsAIEngineReady(true))
      .catch((error) => setEngineError(error.message || "Erreur d'initialisation"));
  }, []);

  useEffect(() => {
    if (!isAIEngineReady || isAnalyzing) return;

    let animationId = 0;
    let frameCount = 0;

    const runDetection = async () => {
      if (webcamRef.current && webcamRef.current.video?.readyState === 4) {
        const imageSrc = webcamRef.current.getScreenshot();

        if (imageSrc) {
          const usePrecision = frameCount % 30 === 0;
          const results = await aiEngine.detect(imageSrc, usePrecision);
          setDetections(results.map((item: any) => ({ ...item, isPrecision: usePrecision })));
        }
      }

      frameCount += 1;
      animationId = requestAnimationFrame(runDetection);
    };

    runDetection();
    return () => cancelAnimationFrame(animationId);
  }, [isAIEngineReady, isAnalyzing]);

  const captureAndIdentify = useCallback(async () => {
    if (!webcamRef.current) return;

    setIsAnalyzing(true);
    setScanError(null);
    setLastResult(null);
    setMatchedEquipment(null);

    try {
      const imageSrc = webcamRef.current.getScreenshot({ width: 1280, height: 720 });
      if (!imageSrc) throw new Error("Impossible de capturer l'image");

      const result = await geminiService.identifyEquipment(imageSrc);
      setLastResult(result);

      const clauses: string[] = [];
      if (result.serialNumber) clauses.push(`numero_serie.eq.${result.serialNumber}`);
      if (result.model) clauses.push(`modele.ilike.%${result.model}%`);

      if (clauses.length > 0) {
        setIsSearchingDB(true);
        const { data } = await supabase.from("equipment").select("*").or(clauses.join(",")).maybeSingle();

        if (data) {
          setMatchedEquipment(data);
          toast.success("Trouvé dans l'inventaire");
        } else {
          toast.info("Appareil reconnu, mais absent de l'inventaire");
        }

        setIsSearchingDB(false);
      }
    } catch (error: any) {
      console.error("Identification error:", error);
      setScanError(error.message || "Erreur inconnue");
      toast.error(`Analyse impossible: ${error.message || "image trop complexe"}`);
    } finally {
      setIsAnalyzing(false);
    }
  }, []);

  const hasKey = Boolean(import.meta.env.VITE_GEMINI_API_KEY);
  const status = engineError
    ? "La détection n'a pas pu se charger."
    : !isAIEngineReady
      ? "Chargement de la détection…"
      : hasKey
        ? "Cadrez la façade ou l'étiquette, puis lancez la lecture."
        : "Ajoutez une clé Gemini pour lire la marque et le numéro de série.";

  return (
    <div className="space-y-3">
      <PageHeader
        title="Reconnaître un appareil"
        description={status}
        actions={
          <Button onClick={captureAndIdentify} disabled={isAnalyzing || !isAIEngineReady || !hasKey}>
            <Icons.camera className="h-4 w-4" />
            {isAnalyzing ? "Lecture…" : "Lire l'étiquette"}
          </Button>
        }
      />

      <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="relative overflow-hidden rounded-lg bg-[hsl(36_10%_10%)]">
          <Webcam
            audio={false}
            ref={webcamRef}
            screenshotFormat="image/jpeg"
            className="aspect-[4/3] w-full object-cover"
            videoConstraints={{ facingMode: "environment" }}
          />
          <AnimatePresence>
            {detections.map((detection, index) => (
              <motion.div
                key={`${detection.label}-${index}`}
                initial={{ opacity: 0 }}
                animate={{
                  opacity: 1,
                  left: `${detection.box.xmin * 100}%`,
                  top: `${detection.box.ymin * 100}%`,
                  width: `${(detection.box.xmax - detection.box.xmin) * 100}%`,
                  height: `${(detection.box.ymax - detection.box.ymin) * 100}%`,
                }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.15 }}
                className="pointer-events-none absolute border-2 border-white"
              >
                <span className="absolute left-0 top-0 bg-white px-1.5 py-0.5 text-[11px] font-medium text-foreground">
                  {detection.label} {Math.round(detection.score * 100)} %
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        <section className="rounded-lg border">
          <h2 className="px-3.5 py-3 text-sm font-semibold">Lu sur l'appareil</h2>
          {scanError ? (
            <p className="border-t px-3.5 py-3 text-[13px] text-destructive">{scanError}</p>
          ) : (
            <dl className="border-t px-3.5 text-[13px]">
              {[
                ["Marque", lastResult?.brand],
                ["Modèle", lastResult?.model],
                ["N° de série", lastResult?.serialNumber],
                ["Détails", lastResult?.details],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 border-b py-2.5 last:border-0">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="text-right">{isAnalyzing ? "…" : value || "—"}</dd>
                </div>
              ))}
            </dl>
          )}
          {lastResult ? (
            <p className="flex items-center justify-between border-t px-3.5 py-3 text-[13px]">
              {isSearchingDB ? "Recherche dans l'inventaire…" : matchedEquipment ? `Déjà inventorié : ${matchedEquipment.poste}` : "Pas encore dans l'inventaire"}
              {matchedEquipment ? <EtatBadge etat={matchedEquipment.etat} /> : null}
            </p>
          ) : null}
        </section>
      </div>
    </div>
  );
};
