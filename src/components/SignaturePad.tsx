import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenLine } from 'lucide-react';

interface SignaturePadProps {
  label: string;
  value: string;
  disabled?: boolean;
  onChange: (dataUrl: string) => void;
}

const CANVAS_WIDTH = 320;
const CANVAS_HEIGHT = 128;

export const SignaturePad: React.FC<SignaturePadProps> = ({
  label,
  value,
  disabled = false,
  onChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isDrawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const lastLoadedValueRef = useRef<string>('');
  const [hasSignature, setHasSignature] = useState<boolean>(
    Boolean(value && value.startsWith('data:image/'))
  );

  // Sync external value onto canvas when value changes externally (e.g. switching date or loading saved record)
  useEffect(() => {
    const normalized = value && value.startsWith('data:image/') ? value : '';
    if (lastLoadedValueRef.current === normalized) return;
    lastLoadedValueRef.current = normalized;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    if (!normalized) {
      hasInkRef.current = false;
      setHasSignature(false);
      return;
    }

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      ctx.drawImage(img, 0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      hasInkRef.current = true;
      setHasSignature(true);
    };
    img.src = normalized;
  }, [value]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (disabled) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    const { x, y } = getCoords(e);

    ctx.strokeStyle = '#0f172a';
    ctx.fillStyle = '#0f172a';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 0.01, y + 0.01);
    ctx.stroke();

    isDrawingRef.current = true;
    hasInkRef.current = true;
    setHasSignature(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || disabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const finishStroke = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const canvas = canvasRef.current;
    if (!canvas || !hasInkRef.current) return;
    const dataUrl = canvas.toDataURL('image/png');
    lastLoadedValueRef.current = dataUrl;
    onChange(dataUrl);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      ctx?.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    }
    hasInkRef.current = false;
    lastLoadedValueRef.current = '';
    setHasSignature(false);
    onChange('');
  };

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-600 flex items-center gap-1.5">
          <PenLine className="w-3.5 h-3.5 text-sky-600" />
          {label}
        </span>
        {hasSignature && !disabled && (
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:text-rose-800 transition-colors"
          >
            <Eraser className="w-3.5 h-3.5" />
            Hapus Paraf
          </button>
        )}
      </div>

      <div
        className={`relative rounded-xl border bg-white overflow-hidden transition-colors ${
          disabled
            ? 'border-slate-200 bg-slate-50 opacity-60 cursor-not-allowed'
            : 'border-slate-300 hover:border-sky-400 focus-within:border-sky-500'
        }`}
      >
        {!hasSignature && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none select-none">
            <span className="text-xs text-slate-400">
              {disabled ? 'Paraf tidak diperlukan' : 'Goreskan paraf di kotak ini'}
            </span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          width={CANVAS_WIDTH}
          height={CANVAS_HEIGHT}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          className={`w-full h-28 block touch-none ${
            disabled ? 'pointer-events-none' : 'cursor-crosshair'
          }`}
        />
      </div>
    </div>
  );
};
