import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Layers,
  Maximize2,
  Minimize2,
  RotateCw,
  Sun,
  Moon,
  X,
} from 'lucide-react';
import {
  ArkRouter3DCanvas,
  CameraPresetId,
  InspectedRouterPart,
  StudioBackdropId,
} from './three/ArkRouter3DCanvas';
import { ROUTER_FINISHES, RouterFinishId } from './three/arkRouterModel';

const CAMERA_LABELS: Array<{ id: CameraPresetId; label: string }> = [
  { id: 'hero', label: 'Hero 3/4' },
  { id: 'front', label: 'Front Strip' },
  { id: 'rear', label: 'Rear Ports' },
  { id: 'top', label: 'Top View' },
];

export const Router3DShowcaseSection: React.FC = () => {
  const [finish, setFinish] = useState<RouterFinishId>('obsidian');
  const [explodePercent, setExplodePercent] = useState<number>(0);
  const [cameraPreset, setCameraPreset] = useState<CameraPresetId>('hero');
  const [presetTrigger, setPresetTrigger] = useState<number>(0);
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [backdrop, setBackdrop] = useState<StudioBackdropId>('obsidian');
  const [controlsCollapsed, setControlsCollapsed] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [selectedPart, setSelectedPart] = useState<InspectedRouterPart | null>(null);
  const [contextLost, setContextLost] = useState<boolean>(false);

  // Keyboard shortcut: 'H' toggles HUD drawer cleanly; 'Escape' exits fullscreen
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        return;
      }
      if (e.key === 'h' || e.key === 'H') {
        setControlsCollapsed((prev) => !prev);
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isFullscreen]);

  const handleSelectCamera = (preset: CameraPresetId) => {
    setCameraPreset(preset);
    setPresetTrigger((n) => n + 1);
  };

  const isDarkStage = backdrop === 'obsidian';
  const stageBgClass = isDarkStage ? 'bg-[#0D0E11]' : 'bg-[#EFEFF2]';
  const badgeSurfaceClass = isDarkStage
    ? 'bg-[#17181C]/92 text-white border-white/[0.12]'
    : 'bg-white/95 text-[#111111] border-black/[0.10]';
  const dockSurfaceClass = isDarkStage
    ? 'bg-[#16171C]/95 text-white border-white/[0.14]'
    : 'bg-[#FFFFFF]/96 text-[#111111] border-black/[0.12] shadow-lg';
  const mutedTextClass = isDarkStage ? 'text-white/60' : 'text-[#555555]';

  return (
    <div
      id="router-3d-viewer"
      className={
        isFullscreen
          ? `fixed inset-0 z-50 w-screen h-screen overflow-hidden ${stageBgClass}`
          : `relative w-full h-[540px] sm:h-[620px] rounded-3xl overflow-hidden border border-white/[0.12] ${stageBgClass}`
      }
    >
      {/* Isolated WebGL Canvas Container */}
      <ArkRouter3DCanvas
        finish={finish}
        explodeTarget={explodePercent / 100}
        cameraPreset={cameraPreset}
        presetTrigger={presetTrigger}
        autoRotate={autoRotate}
        backdrop={backdrop}
        selectedPartId={selectedPart?.partId ?? null}
        onSelectPart={setSelectedPart}
        onContextLostChange={setContextLost}
      />

      {/* WebGL Context Lost Fallback */}
      {contextLost && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0D0E11] text-white p-6 text-center space-y-2">
          <div className="text-base font-medium">3D Hardware Viewport Suspended</div>
          <p className="text-xs text-white/65 max-w-md">
            Graphics context was reclaimed by your browser. Reload or scroll back once GPU memory is freed.
          </p>
        </div>
      )}

      {/* Top-Left Static Spec Badge (Single Minimal Overlay, No Pulsating Dots) */}
      <div className="absolute top-4 left-4 z-10 pointer-events-none flex flex-col gap-2 max-w-[calc(100%-2rem)] sm:max-w-md">
        <div
          className={`pointer-events-auto inline-flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3.5 py-2 rounded-xl border text-xs ${badgeSurfaceClass}`}
        >
          <span className="font-display font-medium tracking-tight">ARK-Nexus Hardware Core</span>
          <span aria-hidden="true" className={mutedTextClass}>
            ·
          </span>
          <span className={`font-mono text-[11px] ${mutedTextClass}`}>
            Drag to orbit · Scroll to zoom · Click layer to inspect
          </span>
        </div>
      </div>

      {/* Collapsible Unified Bottom Control Dock */}
      <div
        className="absolute left-1/2 bottom-5 z-20 flex flex-col items-center transition-transform duration-300 ease-out"
        style={{
          width: 'min(900px, 94vw)',
          transform: controlsCollapsed
            ? 'translate(-50%, calc(100% + 12px))'
            : 'translate(-50%, 0)',
        }}
      >
        {/* Pull-up / Collapse Drawer Toggle Tab */}
        <button
          type="button"
          onClick={() => setControlsCollapsed((prev) => !prev)}
          aria-expanded={!controlsCollapsed}
          aria-label={controlsCollapsed ? 'Show 3D viewer controls' : 'Hide 3D viewer controls'}
          className={`mb-2 inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full border text-[11px] font-medium transition-colors whitespace-nowrap ${badgeSurfaceClass}`}
          style={{
            transform: controlsCollapsed ? 'translateY(-38px)' : 'none',
          }}
        >
          {controlsCollapsed ? (
            <>
              <ChevronUp className="w-3.5 h-3.5" />
              <span>Show Controls (H)</span>
            </>
          ) : (
            <>
              <ChevronDown className="w-3.5 h-3.5" />
              <span>Hide Controls (H)</span>
            </>
          )}
        </button>

        {/* Main Horizontal Glass/Solid Control Bar (Zero backdrop-filter over WebGL) */}
        <div className={`w-full rounded-2xl border p-3 sm:p-3.5 space-y-2.5 ${dockSurfaceClass}`}>
          {/* Inspected Component Readout Strip (shown inside dock when a part is clicked) */}
          {selectedPart && (
            <div
              className={`flex items-start justify-between gap-3 pb-2.5 border-b ${
                isDarkStage ? 'border-white/[0.10]' : 'border-black/[0.08]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-xs font-medium">
                  <Layers className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <span className="truncate">{selectedPart.partTitle}</span>
                </div>
                <p className={`text-[11px] mt-0.5 leading-snug ${mutedTextClass}`}>
                  {selectedPart.partSpec}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                aria-label="Clear inspected part"
                className={`p-1 rounded-md transition-colors ${
                  isDarkStage ? 'hover:bg-white/10 text-white/65' : 'hover:bg-black/5 text-[#555555]'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Primary Single-Dock Row */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Finish Swatches */}
            <div className="flex items-center gap-2">
              <span className={`text-[11px] font-medium ${mutedTextClass}`}>Finish</span>
              <div className="flex items-center gap-1.5">
                {(Object.keys(ROUTER_FINISHES) as RouterFinishId[]).map((id) => {
                  const spec = ROUTER_FINISHES[id];
                  const active = finish === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setFinish(id)}
                      title={spec.label}
                      aria-label={`Select ${spec.label} finish`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? isDarkStage
                            ? 'bg-white text-[#111111] border-white'
                            : 'bg-[#111111] text-white border-[#111111]'
                          : isDarkStage
                            ? 'bg-white/[0.05] text-white/80 border-white/[0.12] hover:border-white/30'
                            : 'bg-black/[0.04] text-[#111111] border-black/[0.10] hover:border-black/30'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-black/25 shrink-0"
                        style={{ backgroundColor: spec.swatchHex }}
                      />
                      <span className="hidden sm:inline">{spec.label.split(' ')[0]}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Camera Views */}
            <div className="flex items-center gap-1 flex-wrap">
              {CAMERA_LABELS.map((cam) => {
                const active = cameraPreset === cam.id;
                return (
                  <button
                    key={cam.id}
                    type="button"
                    onClick={() => handleSelectCamera(cam.id)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? isDarkStage
                          ? 'bg-white text-[#111111] border-white'
                          : 'bg-[#111111] text-white border-[#111111]'
                        : isDarkStage
                          ? 'bg-white/[0.04] text-white/75 border-white/[0.10] hover:text-white'
                          : 'bg-black/[0.04] text-[#555555] border-black/[0.08] hover:text-[#111111]'
                    }`}
                  >
                    {cam.label}
                  </button>
                );
              })}
            </div>

            {/* Exploded View Slider */}
            <div className="flex items-center gap-2 min-w-[165px]">
              <label
                htmlFor="ark-router-explode"
                className={`text-[11px] font-medium whitespace-nowrap ${mutedTextClass}`}
              >
                Explode
              </label>
              <input
                id="ark-router-explode"
                type="range"
                min={0}
                max={100}
                step={1}
                value={explodePercent}
                onChange={(e) => setExplodePercent(Number(e.target.value))}
                className="w-24 sm:w-28 accent-emerald-500 cursor-pointer"
              />
              <span className="text-[11px] font-mono tabular-nums w-8 text-right">
                {explodePercent}%
              </span>
            </div>

            {/* Action Icon Toggles (Orbit, Backdrop, Fullscreen) */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAutoRotate((prev) => !prev)}
                title={autoRotate ? 'Pause auto-orbit' : 'Enable auto-orbit'}
                aria-label="Toggle auto-orbit"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  autoRotate
                    ? isDarkStage
                      ? 'bg-white/15 text-white border-white/25'
                      : 'bg-[#111111] text-white border-[#111111]'
                    : isDarkStage
                      ? 'bg-white/[0.04] text-white/70 border-white/[0.10]'
                      : 'bg-black/[0.04] text-[#555555] border-black/[0.08]'
                }`}
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Orbit</span>
              </button>

              <button
                type="button"
                onClick={() => setBackdrop((b) => (b === 'obsidian' ? 'gallery' : 'obsidian'))}
                title={isDarkStage ? 'Switch to Light Gallery Studio' : 'Switch to Obsidian Studio'}
                aria-label="Switch studio lighting backdrop"
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  isDarkStage
                    ? 'bg-white/[0.04] text-white/80 border-white/[0.12] hover:bg-white/10'
                    : 'bg-black/[0.04] text-[#111111] border-black/[0.10] hover:bg-black/10'
                }`}
              >
                {isDarkStage ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span className="hidden md:inline">{isDarkStage ? 'Light' : 'Dark'}</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFullscreen((f) => !f)}
                title={isFullscreen ? 'Exit fullscreen (Esc)' : 'Expand 3D Studio to Full Viewport'}
                aria-label={isFullscreen ? 'Exit fullscreen viewer' : 'Expand 3D viewer to fullscreen'}
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors whitespace-nowrap shrink-0 ${
                  isDarkStage
                    ? 'bg-white/[0.04] text-white/80 border-white/[0.12] hover:bg-white/10'
                    : 'bg-black/[0.04] text-[#111111] border-black/[0.10] hover:bg-black/10'
                }`}
              >
                {isFullscreen ? (
                  <Minimize2 className="w-3.5 h-3.5" />
                ) : (
                  <Maximize2 className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
