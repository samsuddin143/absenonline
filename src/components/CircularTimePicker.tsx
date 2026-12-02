import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Clock, Keyboard, X } from 'lucide-react';
import { getCurrentTimeHHmm } from '../utils/formatters';

interface CircularTimePickerModalProps {
  isOpen: boolean;
  title: string;
  initialValue: string;
  allowDash?: boolean;
  onClose: () => void;
  onConfirm: (value: string) => void;
}

function parseInitialTime(val: string): { hour: number; minute: number } {
  const match = /^(\d{1,2}):(\d{1,2})$/.exec((val || '').trim());
  if (match) {
    const h = Math.min(23, Math.max(0, Number(match[1])));
    const m = Math.min(59, Math.max(0, Number(match[2])));
    return { hour: h, minute: m };
  }
  const now = getCurrentTimeHHmm();
  const [nh, nm] = now.split(':').map(Number);
  return { hour: nh || 7, minute: nm || 30 };
}

const OUTER_HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const INNER_HOURS = [0, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23];
const MINUTE_MARKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export const CircularTimePickerModal: React.FC<CircularTimePickerModalProps> = ({
  isOpen,
  title,
  initialValue,
  allowDash = false,
  onClose,
  onConfirm,
}) => {
  const [mode, setMode] = useState<'hour' | 'minute'>('hour');
  const [hour, setHour] = useState<number>(7);
  const [minute, setMinute] = useState<number>(30);
  const [keyboardMode, setKeyboardMode] = useState<boolean>(false);
  const [hourInput, setHourInput] = useState<string>('07');
  const [minuteInput, setMinuteInput] = useState<string>('30');
  const [dragging, setDragging] = useState<boolean>(false);

  const dialRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      const parsed = parseInitialTime(initialValue);
      setHour(parsed.hour);
      setMinute(parsed.minute);
      setHourInput(String(parsed.hour).padStart(2, '0'));
      setMinuteInput(String(parsed.minute).padStart(2, '0'));
      setMode('hour');
      setKeyboardMode(false);
      setDragging(false);
    }
  }, [isOpen, initialValue]);

  const updateFromPointer = useCallback(
    (clientX: number, clientY: number) => {
      const el = dialRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = clientX - cx;
      const dy = clientY - cy;

      let deg = (Math.atan2(dx, -dy) * 180) / Math.PI;
      if (deg < 0) deg += 360;

      if (mode === 'hour') {
        const dist = Math.hypot(dx, dy);
        const outerRadiusLimit = rect.width * 0.285; // ~73px on 256px dial
        const step = Math.round(deg / 30) % 12;
        const isInner = dist < outerRadiusLimit;
        const pickedHour = isInner ? INNER_HOURS[step] : OUTER_HOURS[step];
        setHour(pickedHour);
        setHourInput(String(pickedHour).padStart(2, '0'));
      } else {
        const pickedMin = Math.round(deg / 6) % 60;
        setMinute(pickedMin);
        setMinuteInput(String(pickedMin).padStart(2, '0'));
      }
    },
    [mode]
  );

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromPointer(e.clientX, e.clientY);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    updateFromPointer(e.clientX, e.clientY);
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (mode === 'hour') {
      setMode('minute');
    }
  };

  if (!isOpen) return null;

  // Compute hand geometry on 256x256 dial (center 128, 128)
  const DIAL_SIZE = 256;
  const CENTER = DIAL_SIZE / 2;
  const OUTER_R = 98;
  const INNER_R = 64;

  const isInnerHour = hour === 0 || hour >= 13;
  const handAngleDeg =
    mode === 'hour' ? (hour % 12) * 30 : minute * 6;
  const handRadius =
    mode === 'hour' ? (isInnerHour ? INNER_R : OUTER_R) : OUTER_R;

  const handRad = (handAngleDeg * Math.PI) / 180;
  const tipX = CENTER + handRadius * Math.sin(handRad);
  const tipY = CENTER - handRadius * Math.cos(handRad);

  const handleConfirm = () => {
    if (keyboardMode) {
      const h = Math.min(23, Math.max(0, Number(hourInput) || 0));
      const m = Math.min(59, Math.max(0, Number(minuteInput) || 0));
      onConfirm(`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`);
    } else {
      onConfirm(`${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`);
    }
    onClose();
  };

  const handleSetNow = () => {
    const now = getCurrentTimeHHmm();
    const [nh, nm] = now.split(':').map(Number);
    setHour(nh);
    setMinute(nm);
    setHourInput(String(nh).padStart(2, '0'));
    setMinuteInput(String(nm).padStart(2, '0'));
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-[1px] p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[340px] bg-white rounded-3xl border border-sky-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        {/* Top Header + Digital Display */}
        <div className="bg-sky-600 text-white px-6 pt-5 pb-5">
          <div className="flex items-center justify-between gap-2 mb-3">
            <span className="text-xs font-semibold tracking-wide text-sky-100 uppercase">
              {title}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-full text-sky-100 hover:bg-white/15 transition-colors"
              aria-label="Tutup jam"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {keyboardMode ? (
            <div className="flex items-center justify-center gap-2">
              <div className="flex flex-col items-center">
                <input
                  type="number"
                  min={0}
                  max={23}
                  value={hourInput}
                  onChange={(e) => setHourInput(e.target.value)}
                  className="w-24 h-16 rounded-2xl bg-white/15 border border-white/30 text-center text-4xl font-bold font-mono tabular-nums text-white outline-none focus:bg-white/25"
                />
                <span className="text-[11px] text-sky-100 mt-1">Jam (00–23)</span>
              </div>
              <span className="text-4xl font-bold pb-5">:</span>
              <div className="flex flex-col items-center">
                <input
                  type="number"
                  min={0}
                  max={59}
                  value={minuteInput}
                  onChange={(e) => setMinuteInput(e.target.value)}
                  className="w-24 h-16 rounded-2xl bg-white/15 border border-white/30 text-center text-4xl font-bold font-mono tabular-nums text-white outline-none focus:bg-white/25"
                />
                <span className="text-[11px] text-sky-100 mt-1">Menit (00–59)</span>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => setMode('hour')}
                className={`w-24 h-16 rounded-2xl text-4xl font-bold font-mono tabular-nums transition-colors flex items-center justify-center ${
                  mode === 'hour'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'bg-sky-700/50 text-sky-100 hover:bg-sky-700/70'
                }`}
              >
                {String(hour).padStart(2, '0')}
              </button>
              <span className="text-4xl font-bold text-sky-100 select-none">:</span>
              <button
                type="button"
                onClick={() => setMode('minute')}
                className={`w-24 h-16 rounded-2xl text-4xl font-bold font-mono tabular-nums transition-colors flex items-center justify-center ${
                  mode === 'minute'
                    ? 'bg-white text-sky-700 shadow-sm'
                    : 'bg-sky-700/50 text-sky-100 hover:bg-sky-700/70'
                }`}
              >
                {String(minute).padStart(2, '0')}
              </button>
            </div>
          )}
        </div>

        {/* Circular Analog Clock Face */}
        {!keyboardMode && (
          <div className="px-6 pt-5 pb-3 flex flex-col items-center">
            <p className="text-[11px] font-medium text-slate-500 mb-3">
              {mode === 'hour'
                ? 'Sentuh atau geser lingkaran untuk memilih Jam (24 jam)'
                : 'Sentuh atau geser lingkaran untuk memilih Menit'}
            </p>

            <div
              ref={dialRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              style={{ width: DIAL_SIZE, height: DIAL_SIZE }}
              className="relative rounded-full bg-sky-50 border border-sky-100 select-none touch-none cursor-pointer"
            >
              {/* Hand + center + selection circle SVG */}
              <svg
                width={DIAL_SIZE}
                height={DIAL_SIZE}
                className="absolute inset-0 pointer-events-none"
              >
                <line
                  x1={CENTER}
                  y1={CENTER}
                  x2={tipX}
                  y2={tipY}
                  stroke="#0284c7"
                  strokeWidth="2.5"
                />
                <circle cx={CENTER} cy={CENTER} r="4.5" fill="#0284c7" />
                <circle cx={tipX} cy={tipY} r="18" fill="#0284c7" />
                {mode === 'minute' && minute % 5 !== 0 && (
                  <circle cx={tipX} cy={tipY} r="3" fill="#ffffff" />
                )}
              </svg>

              {mode === 'hour' ? (
                <>
                  {/* Outer Ring: 12, 1..11 */}
                  {OUTER_HOURS.map((h, idx) => {
                    const angle = (idx * 30 * Math.PI) / 180;
                    const x = CENTER + OUTER_R * Math.sin(angle);
                    const y = CENTER - OUTER_R * Math.cos(angle);
                    const active = hour === h;
                    return (
                      <span
                        key={h}
                        style={{ left: x, top: y }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full text-sm font-semibold tabular-nums pointer-events-none transition-colors ${
                          active ? 'text-white font-bold' : 'text-slate-800'
                        }`}
                      >
                        {h}
                      </span>
                    );
                  })}

                  {/* Inner Ring: 00, 13..23 */}
                  {INNER_HOURS.map((h, idx) => {
                    const angle = (idx * 30 * Math.PI) / 180;
                    const x = CENTER + INNER_R * Math.sin(angle);
                    const y = CENTER - INNER_R * Math.cos(angle);
                    const active = hour === h;
                    return (
                      <span
                        key={h}
                        style={{ left: x, top: y }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-8 h-8 flex items-center justify-center rounded-full text-xs font-medium tabular-nums pointer-events-none transition-colors ${
                          active ? 'text-white font-bold' : 'text-slate-500'
                        }`}
                      >
                        {String(h).padStart(2, '0')}
                      </span>
                    );
                  })}
                </>
              ) : (
                <>
                  {/* Minutes Ring: 00, 05..55 */}
                  {MINUTE_MARKS.map((m) => {
                    const angle = (m * 6 * Math.PI) / 180;
                    const x = CENTER + OUTER_R * Math.sin(angle);
                    const y = CENTER - OUTER_R * Math.cos(angle);
                    const active = minute === m;
                    return (
                      <span
                        key={m}
                        style={{ left: x, top: y }}
                        className={`absolute -translate-x-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center rounded-full text-sm font-semibold tabular-nums pointer-events-none transition-colors ${
                          active ? 'text-white font-bold' : 'text-slate-800'
                        }`}
                      >
                        {String(m).padStart(2, '0')}
                      </span>
                    );
                  })}
                </>
              )}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="px-5 py-4 flex items-center justify-between gap-2 border-t border-slate-100 mt-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setKeyboardMode((prev) => !prev)}
              title={keyboardMode ? 'Tampilkan Jam Bulat' : 'Ketik Manual'}
              className="p-2 rounded-xl text-slate-500 hover:text-sky-700 hover:bg-sky-50 transition-colors"
            >
              {keyboardMode ? <Clock className="w-4 h-4" /> : <Keyboard className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleSetNow}
              className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-sky-700 hover:bg-sky-50 transition-colors whitespace-nowrap"
            >
              Sekarang
            </button>
            {allowDash && (
              <button
                type="button"
                onClick={() => {
                  onConfirm('-');
                  onClose();
                }}
                className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 transition-colors whitespace-nowrap"
              >
                Kosong (-)
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-4 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold transition-colors shadow-sm"
            >
              OK
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface TimePickerInputProps {
  id?: string;
  value: string;
  placeholder?: string;
  title: string;
  allowDash?: boolean;
  onChange: (nextVal: string) => void;
  className?: string;
}

export const TimePickerInput: React.FC<TimePickerInputProps> = ({
  id,
  value,
  placeholder = '07:30',
  title,
  allowDash = false,
  onChange,
  className = '',
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        id={id}
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:border-sky-400 focus:border-sky-500 focus:ring-2 focus:ring-sky-200 outline-none text-sm font-mono tabular-nums text-left transition-colors ${className}`}
      >
        <span className={value ? 'text-slate-900 font-semibold' : 'text-slate-400'}>
          {value || placeholder}
        </span>
        <Clock className="w-4 h-4 text-sky-600 shrink-0" />
      </button>

      <CircularTimePickerModal
        isOpen={open}
        title={title}
        initialValue={value}
        allowDash={allowDash}
        onClose={() => setOpen(false)}
        onConfirm={onChange}
      />
    </>
  );
};
