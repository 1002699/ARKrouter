import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Car,
  CheckCircle2,
  HeartPulse,
  KeyRound,
  Lock,
  Plus,
  Refrigerator,
  RotateCcw,
  Router,
  ShieldCheck,
  Thermometer,
  Zap,
} from 'lucide-react';
import { APPLE_EASE } from './AppleMotion';

interface SimDeviceTemplate {
  id: string;
  name: string;
  deviceType: string;
  matterCluster: string;
  clusterHex: string;
  assignedAgent: string;
  vlanZone: string;
  localPolicy: string;
  sampleEventLabel: string;
  sampleEventOutcome: string;
}

interface RegisteredDevice extends SimDeviceTemplate {
  nodeIdHex: string;
  registeredAtUtc: string;
  lastEventSummary?: string;
}

const DEVICE_CATALOG: SimDeviceTemplate[] = [
  {
    id: 'sim-lock',
    name: 'Front Entry Smart Lock',
    deviceType: 'Door Lock',
    matterCluster: 'Door Lock Cluster',
    clusterHex: '0x0101',
    assignedAgent: 'ARK-Retail · ARK-Nexus',
    vlanZone: 'VLAN-10 (Entry Access)',
    localPolicy: 'Single-use courier PINs only; biometric homeowner override stays local.',
    sampleEventLabel: 'Simulate Courier Arrival',
    sampleEventOutcome:
      'ARK-Retail matched active order token #RT-4821. AI Router issued a 90-second single-use parcel locker code and re-locked automatically.',
  },
  {
    id: 'sim-thermostat',
    name: 'Main Living Thermostat',
    deviceType: 'Thermostat',
    matterCluster: 'Thermostat & Energy',
    clusterHex: '0x0201',
    assignedAgent: 'ARK-Nexus · ARK-Voyage',
    vlanZone: 'VLAN-20 (Climate)',
    localPolicy: 'Room presence telemetry never leaves the AI Router; tariff syncs locally.',
    sampleEventLabel: 'Simulate Travel Away Mode',
    sampleEventOutcome:
      'ARK-Voyage signaled departure window. AI Router shifted HVAC to 64°F eco-setback locally with zero cloud location tracking.',
  },
  {
    id: 'sim-pantry',
    name: 'Cold-Chain Pantry Sensor',
    deviceType: 'Temperature Sensor',
    matterCluster: 'Temp Measurement',
    clusterHex: '0x0402',
    assignedAgent: 'ARK-Plate · ARK-Stock',
    vlanZone: 'VLAN-30 (Kitchen)',
    localPolicy: 'Anonymizes household food inventory before drafting restock baskets.',
    sampleEventLabel: 'Simulate Freshness Alert',
    sampleEventOutcome:
      'Sensor reported 43°F drift in chiller drawer. ARK-Plate flagged batch #FP-9921 locally and drafted a replacement item inside your budget cap.',
  },
  {
    id: 'sim-evse',
    name: 'Garage EV Wallbox',
    deviceType: 'EV Charger',
    matterCluster: 'EVSE Energy Mgmt',
    clusterHex: '0x0099',
    assignedAgent: 'ARK-Transit · ARK-Nexus',
    vlanZone: 'VLAN-40 (Mobility)',
    localPolicy: 'Balances utility off-peak pricing and breaker load inside the home.',
    sampleEventLabel: 'Simulate Morning Dispatch',
    sampleEventOutcome:
      'ARK-Transit verified 7:30 AM trip schedule. AI Router scheduled 9.6 kW off-peak charging from 1:00 AM–5:00 AM without tripping main panel limits.',
  },
  {
    id: 'sim-vitals',
    name: 'Wellness & Air Bridge',
    deviceType: 'Health & Air Sensor',
    matterCluster: 'Air Quality & Vitals',
    clusterHex: '0x005B',
    assignedAgent: 'ARK-Pulse · ARK-Nexus',
    vlanZone: 'VLAN-50 (HIPAA Enclave)',
    localPolicy: 'Raw vitals encrypted at rest on router; shares minimum-necessary summary only.',
    sampleEventLabel: 'Simulate Telehealth Visit',
    sampleEventOutcome:
      'ARK-Pulse verified clinician NPI & BAA status, then exported a de-identified 7-day trend summary while keeping raw logs inside the router.',
  },
];

const REGISTRATION_STEPS = [
  '01. Verifying Matter QR & device attestation certificate',
  '02. Establishing local Thread / PASE cryptographic session',
  '03. Assigning isolated Sector VLAN & privacy boundary',
  '04. Commissioned and registered with ARK-Nexus Core',
];

function renderDeviceIcon(id: string) {
  switch (id) {
    case 'sim-lock':
      return <KeyRound className="w-4 h-4" />;
    case 'sim-thermostat':
      return <Thermometer className="w-4 h-4" />;
    case 'sim-pantry':
      return <Refrigerator className="w-4 h-4" />;
    case 'sim-evse':
      return <Car className="w-4 h-4" />;
    default:
      return <HeartPulse className="w-4 h-4" />;
  }
}

export const MatterDeviceSimulator: React.FC = () => {
  const [registeredDevices, setRegisteredDevices] = useState<RegisteredDevice[]>([
    {
      ...DEVICE_CATALOG[0],
      nodeIdHex: '0x1A01',
      registeredAtUtc: 'Pre-commissioned',
    },
  ]);
  const [commissioningDeviceId, setCommissioningDeviceId] = useState<string | null>(null);
  const [commissioningStepIdx, setCommissioningStepIdx] = useState<number>(-1);
  const timersRef = useRef<number[]>([]);

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => clearTimers();
  }, []);

  const handleCommissionDevice = (template: SimDeviceTemplate) => {
    if (commissioningDeviceId) return;
    if (registeredDevices.some((d) => d.id === template.id)) return;

    clearTimers();
    setCommissioningDeviceId(template.id);
    setCommissioningStepIdx(0);

    const stepDelays = [420, 860, 1300];
    stepDelays.forEach((delay, idx) => {
      const t = window.setTimeout(() => {
        setCommissioningStepIdx(idx + 1);
      }, delay);
      timersRef.current.push(t);
    });

    const finishTimer = window.setTimeout(() => {
      setRegisteredDevices((prev) => {
        if (prev.some((d) => d.id === template.id)) return prev;
        const nextIndex = prev.length + 1;
        return [
          {
            ...template,
            nodeIdHex: `0x1A0${nextIndex}`,
            registeredAtUtc: new Date().toISOString().slice(11, 19) + ' UTC',
          },
          ...prev,
        ];
      });
      setCommissioningDeviceId(null);
      setCommissioningStepIdx(-1);
    }, 1750);
    timersRef.current.push(finishTimer);
  };

  const handleTriggerEvent = (deviceId: string) => {
    setRegisteredDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId ? { ...d, lastEventSummary: d.sampleEventOutcome } : d,
      ),
    );
  };

  const handleReset = () => {
    clearTimers();
    setCommissioningDeviceId(null);
    setCommissioningStepIdx(-1);
    setRegisteredDevices([
      {
        ...DEVICE_CATALOG[0],
        nodeIdHex: '0x1A01',
        registeredAtUtc: 'Pre-commissioned',
      },
    ]);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: APPLE_EASE }}
      className="rounded-3xl bg-[#1A1A1A] border border-white/15 p-6 sm:p-8 space-y-6"
    >
      {/* Simulator Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.12] pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/10 text-white flex items-center justify-center shrink-0">
            <Router className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[11px] font-mono tracking-wider uppercase text-white/60">
              Interactive Commissioning Sandbox · ARK-Nexus Core
            </div>
            <h3 className="text-lg font-medium text-white">
              Matter Device Auto-Registration Simulator
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="text-xs font-mono tabular-nums text-white/60">
            {registeredDevices.length} / {DEVICE_CATALOG.length} Nodes Registered
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-white/10 hover:bg-white/20 rounded-full transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Mesh
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Available Matter Devices to Pair */}
        <div className="lg:col-span-5 space-y-3">
          <div className="text-xs font-medium text-white/65">
            1. Click a Matter Device to Pair with ARK-Nexus
          </div>
          <div className="space-y-2">
            {DEVICE_CATALOG.map((item) => {
              const isRegistered = registeredDevices.some((d) => d.id === item.id);
              const isCommissioning = commissioningDeviceId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={isRegistered || Boolean(commissioningDeviceId)}
                  onClick={() => handleCommissionDevice(item)}
                  className={`w-full text-left px-4 py-3 rounded-2xl border transition-all duration-150 flex items-center justify-between gap-3 ${
                    isCommissioning
                      ? 'bg-white border-white text-[#111111]'
                      : isRegistered
                        ? 'bg-white/[0.03] border-white/10 text-white/50 cursor-default'
                        : 'bg-[#111111] border-white/[0.12] text-white hover:border-white/40 hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                        isCommissioning ? 'bg-[#111111] text-white' : 'bg-white/10 text-white'
                      }`}
                    >
                      {renderDeviceIcon(item.id)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-medium truncate">{item.name}</div>
                      <div
                        className={`text-[11px] font-mono truncate ${
                          isCommissioning ? 'text-[#555555]' : 'text-white/55'
                        }`}
                      >
                        {item.matterCluster} ({item.clusterHex})
                      </div>
                    </div>
                  </div>
                  <span className="text-xs font-medium shrink-0 flex items-center gap-1">
                    {isRegistered ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Paired</span>
                      </>
                    ) : isCommissioning ? (
                      <span>Pairing...</span>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5 text-white" />
                        <span>Pair</span>
                      </>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Commissioning Sequence + Registered Node Table */}
        <div className="lg:col-span-7 space-y-4">
          {/* Active Commissioning Trace */}
          {commissioningDeviceId && (
            <div className="rounded-2xl bg-[#111111] border border-white/35 p-4 space-y-2.5">
              <div className="text-xs font-semibold text-white">
                Commissioning Sequence Running Locally on ARK-Nexus Core...
              </div>
              <div className="space-y-1.5">
                {REGISTRATION_STEPS.map((label, idx) => {
                  const done = idx <= commissioningStepIdx;
                  return (
                    <div
                      key={label}
                      className={`text-xs font-mono flex items-center gap-2 ${
                        done ? 'text-white' : 'text-white/35'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          done ? 'text-emerald-400' : 'text-white/25'
                        }`}
                      />
                      <span>{label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Live Registered Nodes */}
          <div className="space-y-2.5">
            <div className="text-xs font-medium text-white/65">
              2. Registered Matter Fabric Nodes (Click &ldquo;Simulate&rdquo; to test local routing)
            </div>
            <div className="space-y-2.5">
              {registeredDevices.map((dev) => (
                <div
                  key={dev.id}
                  className="rounded-2xl bg-[#111111] border border-white/[0.12] p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-white/10 text-white flex items-center justify-center shrink-0">
                        {renderDeviceIcon(dev.id)}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 text-xs font-mono text-white/65 tabular-nums">
                          <span>Node {dev.nodeIdHex}</span>
                          <span aria-hidden="true">·</span>
                          <span>{dev.vlanZone}</span>
                        </div>
                        <div className="text-sm font-medium text-white truncate">
                          {dev.name}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleTriggerEvent(dev.id)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-[#111111] bg-white hover:bg-white/90 rounded-full transition-colors whitespace-nowrap shrink-0"
                    >
                      <Zap className="w-3.5 h-3.5" />
                      {dev.sampleEventLabel}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-white/60 pt-2 border-t border-white/[0.1]">
                    <div className="flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>Agent: {dev.assignedAgent}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-white/75 shrink-0" />
                      <span className="truncate">{dev.localPolicy}</span>
                    </div>
                  </div>

                  {dev.lastEventSummary && (
                    <div className="p-3 rounded-xl bg-white/[0.06] border border-white/20 text-xs text-white leading-relaxed">
                      {dev.lastEventSummary}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </motion.div>
  );
};
