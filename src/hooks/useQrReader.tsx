import { useCallback, useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";
import { toast } from "sonner";

/** Ouvre la caméra dans #lecteur-qr et rend l'identifiant lu, une fois toutes les trois secondes au plus. */
export const useQrReader = (onRead: (id: string) => void) => {
  const [active, setActive] = useState(false);
  const reader = useRef<Html5Qrcode | null>(null);
  const callback = useRef(onRead);
  const last = useRef({ id: "", at: 0 });
  callback.current = onRead;

  const stop = useCallback(async () => {
    const current = reader.current;
    reader.current = null;
    setActive(false);
    if (current?.isScanning) await current.stop().catch(console.error);
  }, []);

  const start = useCallback(async () => {
    try {
      const current = new Html5Qrcode("lecteur-qr");
      reader.current = current;
      await current.start(
        { facingMode: "environment" },
        { fps: 15 },
        (text) => {
          const id = text.split("/").filter(Boolean).pop() ?? text;
          if (last.current.id === id && Date.now() - last.current.at < 3000) return;
          last.current = { id, at: Date.now() };
          callback.current(id);
        },
        () => {},
      );
      setActive(true);
    } catch {
      reader.current = null;
      toast.error("La caméra n'est pas accessible. Vérifiez l'autorisation du navigateur.");
    }
  }, []);

  useEffect(
    () => () => {
      if (reader.current?.isScanning) reader.current.stop().catch(console.error);
    },
    [],
  );

  return { active, start, stop };
};
