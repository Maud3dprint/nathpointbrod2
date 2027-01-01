import React, { useEffect, useRef, useState } from "react";
import { X, Undo2, Check, Sparkles, Eraser } from "lucide-react";

interface PhotoEraserModalProps {
  src: string;
  onClose: () => void;
  onSave: (newDataUrl: string) => void;
}

export default function PhotoEraserModal({ src, onClose, onSave }: PhotoEraserModalProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const historyRef = useRef<ImageData[]>([]);
  const drawingRef = useRef(false);

  const [mode, setMode] = useState<"gomme" | "flou">("gomme");
  const [taille, setTaille] = useState(26);
  const [peutAnnuler, setPeutAnnuler] = useState(false);

  useEffect(() => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const maxSide = 900;
      let w = img.naturalWidth || img.width;
      let h = img.naturalHeight || img.height;
      if (w > maxSide || h > maxSide) {
        const k = Math.min(maxSide / w, maxSide / h);
        w = Math.round(w * k);
        h = Math.round(h * k);
      }
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(img, 0, 0, w, h);
      historyRef.current = [ctx.getImageData(0, 0, w, h)];
      setPeutAnnuler(false);
    };
    img.src = src;
  }, [src]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    return { x, y };
  };

  const applyBrushAt = (cx: number, cy: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return;

    const r = Math.max(10, Math.round((taille / 300) * Math.min(canvas.width, canvas.height)));

    if (mode === "flou") {
      // Soft blur stamp inside circular clip
      ctx.save();
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.clip();
      ctx.filter = "blur(8px)";
      ctx.drawImage(canvas, 0, 0);
      ctx.restore();
      return;
    }

    // Soft seamless background-color/texture blend ("gomme douce"):
    // Sample pixels from a ring just outside the brush radius and blend softly
    const outerR = Math.round(r * 1.45);
    const sx = Math.max(0, Math.floor(cx - outerR));
    const sy = Math.max(0, Math.floor(cy - outerR));
    const sw = Math.min(canvas.width - sx, outerR * 2);
    const sh = Math.min(canvas.height - sy, outerR * 2);
    if (sw <= 4 || sh <= 4) return;

    const patch = ctx.getImageData(sx, sy, sw, sh);
    const data = patch.data;

    let sumR = 0;
    let sumG = 0;
    let sumB = 0;
    let count = 0;

    for (let py = 0; py < sh; py++) {
      for (let px = 0; px < sw; px++) {
        const dx = sx + px - cx;
        const dy = sy + py - cy;
        const dist = Math.hypot(dx, dy);
        if (dist >= r * 0.92 && dist <= outerR) {
          const i = (py * sw + px) * 4;
          sumR += data[i];
          sumG += data[i + 1];
          sumB += data[i + 2];
          count++;
        }
      }
    }
    if (count === 0) return;

    const avgR = sumR / count;
    const avgG = sumG / count;
    const avgB = sumB / count;

    for (let py = 0; py < sh; py++) {
      for (let px = 0; px < sw; px++) {
        const dx = sx + px - cx;
        const dy = sy + py - cy;
        const dist = Math.hypot(dx, dy);
        if (dist < r) {
          const strength = Math.pow(1 - dist / r, 1.4) * 0.72;
          const i = (py * sw + px) * 4;
          // Subtle grain so erased area blends naturally with fabric/wood backgrounds
          const grain = (Math.random() - 0.5) * 6;
          data[i] = Math.min(255, Math.max(0, data[i] * (1 - strength) + (avgR + grain) * strength));
          data[i + 1] = Math.min(255, Math.max(0, data[i + 1] * (1 - strength) + (avgG + grain) * strength));
          data[i + 2] = Math.min(255, Math.max(0, data[i + 2] * (1 - strength) + (avgB + grain) * strength));
        }
      }
    }
    ctx.putImageData(patch, sx, sy);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (canvas && ctx) {
      historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
      if (historyRef.current.length > 15) historyRef.current.shift();
      setPeutAnnuler(true);
    }
    drawingRef.current = true;
    const pos = getCoords(e);
    if (pos) applyBrushAt(pos.x, pos.y);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const pos = getCoords(e);
    if (pos) applyBrushAt(pos.x, pos.y);
  };

  const onPointerUp = () => {
    drawingRef.current = false;
  };

  const annulerTrait = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { willReadFrequently: true });
    if (!canvas || !ctx || historyRef.current.length <= 1) return;
    const prev = historyRef.current.pop();
    if (prev) ctx.putImageData(prev, 0, 0);
    setPeutAnnuler(historyRef.current.length > 1);
  };

  const valider = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onSave(canvas.toDataURL("image/png"));
  };

  return (
    <div className="eraser-voile" onClick={onClose} role="dialog" aria-modal="true">
      <div className="eraser-panneau" onClick={(e) => e.stopPropagation()}>
        <div className="assistant-tete">
          <div className="assistant-tete-gauche">
            <div className="assistant-avatar">
              <Eraser size={18} />
            </div>
            <div>
              <div className="assistant-titre">Gomme douce (100 % gratuit)</div>
              <div className="assistant-soustitre">
                Passez le doigt sur le détail à estomper
              </div>
            </div>
          </div>
          <button type="button" className="assistant-fermer" onClick={onClose} aria-label="Fermer">
            <X size={18} />
          </button>
        </div>

        <div className="eraser-outils">
          <button
            type="button"
            className={"assistant-tab" + (mode === "gomme" ? " actif" : "")}
            onClick={() => setMode("gomme")}
          >
            <Eraser size={14} />
            <span>Estomper un détail</span>
          </button>
          <button
            type="button"
            className={"assistant-tab" + (mode === "flou" ? " actif" : "")}
            onClick={() => setMode("flou")}
          >
            <Sparkles size={14} />
            <span>Flouter le fond</span>
          </button>
        </div>

        <div className="eraser-canvas-wrap">
          <canvas
            ref={canvasRef}
            className="eraser-canvas"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
          />
        </div>

        <div className="eraser-taille">
          <span>Taille du pinceau</span>
          <input
            type="range"
            min={12}
            max={55}
            value={taille}
            onChange={(e) => setTaille(Number(e.target.value))}
          />
        </div>

        <div className="eraser-pied">
          <button
            type="button"
            className="assistant-crea-btn"
            onClick={annulerTrait}
            disabled={!peutAnnuler}
          >
            <Undo2 size={14} />
            <span>Annuler</span>
          </button>
          <button type="button" className="assistant-crea-btn principal" onClick={valider}>
            <Check size={15} />
            <span>Valider la retouche</span>
          </button>
        </div>
      </div>
    </div>
  );
}
