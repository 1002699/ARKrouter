import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Car,
  CheckCircle2,
  ExternalLink,
  HeartPulse,
  KeyRound,
  Lock,
  Plus,
  Refrigerator,
  Router,
  ShieldAlert,
  ShieldCheck,
  Thermometer,
  Trash2,
  Unlock,
  Zap,
} from 'lucide-react';
import {
  AuditRecord,
  RouterDeviceCatalogItem,
  RouterDeviceNode,
} from '../data/arkRegistry';
import { useAuth } from '../contexts/AuthContext';
import {
  deleteRouterNodeFromFirestore,
  saveAuditEntryToFirestore,
  saveRouterNodeToFirestore,
  updateRouterNodeInFirestore,
} from '../lib/arkFirestore';

interface RouterDevicesConsoleViewProps {
  devices: RouterDeviceNode[];
  catalog: RouterDeviceCatalogItem[];
  onDevicePaired: (device: RouterDeviceNode, auditRecord: AuditRecord) => void;
  onDeviceUpdated: (device: RouterDeviceNode, auditRecord: AuditRecord) => void;
  onDeviceRemoved: (deviceId: string, auditRecord: AuditRecord) => void;
  onInspectAuditTask: (taskId: string) => void;
}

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

export const RouterDevicesConsoleView: React.FC<RouterDevicesConsoleViewProps> = ({
  devices,
  catalog,
  onDevicePaired,
  onDeviceUpdated,
  onDeviceRemoved,
  onInspectAuditTask,
}) => {
  const { user } = useAuth();
  const [selectedDeviceId, setSelectedDeviceId] = useState<string>(devices[0]?.id ?? '');
  const [operatorActor, setOperatorActor] = useState<string>('Console Operator');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? devices[0] ?? null,
    [devices, selectedDeviceId],
  );

  const uncommissionedCatalog = useMemo(
    () => catalog.filter((item) => !devices.some((d) => d.id === item.id)),
    [catalog, devices],
  );

  const onlineCount = useMemo(
    () => devices.filter((d) => d.status === 'ONLINE').length,
    [devices],
  );

  const handlePair = async (catalogId: string) => {
    setBusyId(catalogId);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ark/router/devices/pair', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ catalogId, actor: operatorActor.trim() || 'Console Operator' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to pair Matter node.');
      }
      if (user && user.emailVerified) {
        try {
          await Promise.all([
            saveRouterNodeToFirestore(user.uid, data.device),
            saveAuditEntryToFirestore(user.uid, data.auditRecord),
          ]);
        } catch (fireErr) {
          console.error('Unable to sync paired device to Firestore:', fireErr);
        }
      }
      onDevicePaired(data.device, data.auditRecord);
      setSelectedDeviceId(data.device.id);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to commission Matter device.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCommand = async (deviceId: string, command: string) => {
    setBusyId(`${deviceId}:${command}`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ark/router/devices/${deviceId}/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ command, actor: operatorActor.trim() || 'Console Operator' }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Command dispatch failed.');
      }
      if (user && user.emailVerified) {
        try {
          const latestSummary = data.device?.commandLog?.[0]?.summary ?? '';
          await Promise.all([
            updateRouterNodeInFirestore(data.device, latestSummary).catch(() =>
              saveRouterNodeToFirestore(user.uid, data.device, latestSummary),
            ),
            saveAuditEntryToFirestore(user.uid, data.auditRecord),
          ]);
        } catch (fireErr) {
          console.error('Unable to sync router command to Firestore:', fireErr);
        }
      }
      onDeviceUpdated(data.device, data.auditRecord);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Router command execution failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDecommission = async (deviceId: string) => {
    setBusyId(`${deviceId}:delete`);
    setErrorMsg(null);
    try {
      const res = await fetch(`/api/ark/router/devices/${deviceId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Decommission failed.');
      }
      if (user && user.emailVerified) {
        try {
          await Promise.all([
            deleteRouterNodeFromFirestore(deviceId),
            saveAuditEntryToFirestore(user.uid, data.auditRecord),
          ]);
        } catch (fireErr) {
          console.error('Unable to remove Matter node in Firestore:', fireErr);
        }
      }
      onDeviceRemoved(deviceId, data.auditRecord);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to decommission device.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Router Core Header */}
      <section className="bg-white border border-black/[0.08] rounded-xl">
        <div className="px-6 py-4 border-b border-black/[0.08] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#111111] text-white flex items-center justify-center shrink-0">
              <Router className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-medium text-[#111111]">
                ARK-Nexus Matter 1.3 Router &amp; Edge Fabric
              </h1>
              <p className="text-xs text-[#555555] mt-0.5">
                Live Matter commissioning, zero-trust VLAN segmentation, and local command execution persisted directly to the SHA-256 Audit Ledger.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums text-[#555555]">
            <span>
              Nodes: <strong className="text-[#111111]">{devices.length}/{catalog.length}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Online: <strong className="text-emerald-700">{onlineCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <div className="flex items-center gap-2">
              <label htmlFor="router-operator-name" className="text-[#555555]">
                Operator:
              </label>
              <input
                id="router-operator-name"
                type="text"
                value={operatorActor}
                onChange={(e) => setOperatorActor(e.target.value)}
                className="w-36 rounded border border-black/15 bg-white px-2 py-1 text-xs font-sans text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>
          </div>
        </div>

        {errorMsg && (
          <div className="px-6 py-3 bg-red-50 border-b border-red-200 flex items-center gap-2 text-xs text-red-800">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{errorMsg}</span>
          </div>
        )}

        <div className="p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Commissioned Nodes + Available Matter Catalog */}
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2.5">
              <div className="text-xs font-semibold text-[#111111]">
                Commissioned Matter Nodes ({devices.length})
              </div>
              {devices.length === 0 ? (
                <div className="p-5 rounded-lg border border-black/[0.08] bg-[#F5F5F7] text-xs text-[#555555]">
                  No Matter nodes commissioned yet. Pair a node from the catalog below to initialize local Thread routing.
                </div>
              ) : (
                <div className="space-y-2">
                  {devices.map((dev) => {
                    const isSelected = selectedDevice?.id === dev.id;
                    return (
                      <button
                        key={dev.id}
                        type="button"
                        onClick={() => setSelectedDeviceId(dev.id)}
                        className={`w-full text-left p-3.5 rounded-lg border transition-colors flex items-center justify-between gap-3 ${
                          isSelected
                            ? 'bg-[#111111] border-[#111111] text-white'
                            : 'bg-white border-black/[0.08] text-[#111111] hover:border-[#111111]/40 hover:bg-[#F5F5F7]/60'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${
                              isSelected ? 'bg-white/15 text-white' : 'bg-[#F5F5F7] text-[#111111]'
                            }`}
                          >
                            {renderDeviceIcon(dev.id)}
                          </div>
                          <div className="min-w-0">
                            <div
                              className={`text-[11px] font-mono tabular-nums truncate ${
                                isSelected ? 'text-white/65' : 'text-[#555555]'
                              }`}
                            >
                              {dev.nodeIdHex} · {dev.vlanZone}
                            </div>
                            <div className="text-xs font-medium truncate">{dev.name}</div>
                          </div>
                        </div>
                        <span
                          className={`text-[11px] font-mono font-semibold whitespace-nowrap shrink-0 ${
                            dev.status === 'ONLINE'
                              ? isSelected
                                ? 'text-emerald-300'
                                : 'text-emerald-700'
                              : isSelected
                                ? 'text-amber-300'
                                : 'text-amber-700'
                          }`}
                        >
                          {dev.status}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Available to Commission */}
            <div className="pt-4 border-t border-black/[0.08] space-y-2.5">
              <div className="text-xs font-semibold text-[#111111]">
                Available Matter 1.3 Hardware Catalog ({uncommissionedCatalog.length})
              </div>
              {uncommissionedCatalog.length === 0 ? (
                <div className="p-4 rounded-lg border border-black/[0.08] bg-[#F5F5F7] text-xs text-[#555555] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                  <span>All 5 hardware catalog endpoints are commissioned onto ARK-Nexus.</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {uncommissionedCatalog.map((tmpl) => {
                    const isPairing = busyId === tmpl.id;
                    return (
                      <div
                        key={tmpl.id}
                        className="p-3 rounded-lg border border-black/[0.08] bg-[#F5F5F7]/70 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-7 h-7 rounded bg-white border border-black/[0.08] text-[#111111] flex items-center justify-center shrink-0">
                            {renderDeviceIcon(tmpl.id)}
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-[#111111] truncate">
                              {tmpl.name}
                            </div>
                            <div className="text-[11px] font-mono text-[#555555] truncate">
                              {tmpl.clusterHex} · {tmpl.assignedAgent}
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={Boolean(busyId)}
                          onClick={() => handlePair(tmpl.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          {isPairing ? 'Pairing...' : 'Pair Node'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Selected Node Control Plane & Command Ledger */}
          <div className="lg:col-span-7">
            {selectedDevice ? (
              <div className="border border-black/[0.08] rounded-xl divide-y divide-black/[0.08]">
                <div className="p-5 flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-xs font-mono tabular-nums text-[#555555]">
                      Node {selectedDevice.nodeIdHex} · {selectedDevice.matterCluster} ({selectedDevice.clusterHex})
                    </div>
                    <h2 className="font-display text-xl font-medium text-[#111111]">
                      {selectedDevice.name}
                    </h2>
                    <div className="text-xs text-[#555555]">
                      Assigned Agents: <strong className="text-[#111111]">{selectedDevice.assignedAgent}</strong> · Zone:{' '}
                      <strong className="text-[#111111]">{selectedDevice.vlanZone}</strong>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => handleCommand(selectedDevice.id, 'toggle_quarantine')}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full border transition-colors whitespace-nowrap shrink-0 ${
                        selectedDevice.status === 'QUARANTINED'
                          ? 'bg-emerald-700 border-emerald-700 text-white hover:bg-emerald-800'
                          : 'bg-white border-black/15 text-[#111111] hover:border-[#111111]'
                      }`}
                    >
                      {selectedDevice.status === 'QUARANTINED' ? (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          Restore Online
                        </>
                      ) : (
                        <>
                          <ShieldAlert className="w-3.5 h-3.5" />
                          Quarantine Node
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => handleDecommission(selectedDevice.id)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-white border border-red-200 hover:bg-red-50 rounded-full transition-colors whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Unpair
                    </button>
                  </div>
                </div>

                {/* Live Telemetry & VLAN Controls */}
                <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-[#F5F5F7]/50">
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono uppercase tracking-wider text-[#555555]">
                      Current Hardware Telemetry
                    </div>
                    <div className="text-sm font-medium text-[#111111]">
                      {selectedDevice.lastTelemetry}
                    </div>
                    <div className="text-xs text-[#555555]">
                      Commissioned: <span className="font-mono tabular-nums">{selectedDevice.commissionedAtUtc}</span>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-mono uppercase tracking-wider text-[#555555]">
                        VLAN Privacy Boundary
                      </span>
                      <button
                        type="button"
                        disabled={Boolean(busyId)}
                        onClick={() => handleCommand(selectedDevice.id, 'toggle_vlan_isolation')}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] hover:underline whitespace-nowrap shrink-0"
                      >
                        {selectedDevice.vlanIsolated ? (
                          <>
                            <Lock className="w-3 h-3" />
                            Strict Isolation On
                          </>
                        ) : (
                          <>
                            <Unlock className="w-3 h-3" />
                            Diagnostic Mirror On
                          </>
                        )}
                      </button>
                    </div>
                    <p className="text-xs text-[#555555] leading-relaxed">
                      {selectedDevice.localPolicy}
                    </p>
                  </div>
                </div>

                {/* Primary Operational Action */}
                <div className="p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="text-xs text-[#555555] max-w-md">
                    Dispatches the Matter cluster instruction directly on ARK-Nexus and logs an immutable verification entry in the Audit Ledger.
                  </div>
                  <button
                    type="button"
                    disabled={Boolean(busyId) || selectedDevice.status === 'QUARANTINED'}
                    onClick={() =>
                      handleCommand(selectedDevice.id, selectedDevice.primaryCommandId)
                    }
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#111111] hover:bg-[#2A2A2A] rounded-full transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
                  >
                    <Zap className="w-3.5 h-3.5" />
                    {busyId === `${selectedDevice.id}:${selectedDevice.primaryCommandId}`
                      ? 'Dispatching...'
                      : selectedDevice.primaryCommandLabel}
                  </button>
                </div>

                {/* Hardware Command & Audit History */}
                <div className="p-5 space-y-3">
                  <div className="text-xs font-semibold text-[#111111]">
                    Edge Command &amp; Audit Trace
                  </div>
                  <div className="divide-y divide-black/[0.06] border border-black/[0.08] rounded-lg">
                    {selectedDevice.commandLog.map((entry) => (
                      <div
                        key={entry.id}
                        className="p-3 flex flex-wrap items-start justify-between gap-3 text-xs"
                      >
                        <div className="space-y-0.5 min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#555555] tabular-nums">
                            <span className="font-semibold text-[#111111]">{entry.command}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.timestampUtc}</span>
                            <span aria-hidden="true">·</span>
                            <span>{entry.actor}</span>
                          </div>
                          <p className="text-[#111111] leading-relaxed">{entry.summary}</p>
                        </div>
                        {entry.auditTaskId && (
                          <button
                            type="button"
                            onClick={() => onInspectAuditTask(entry.auditTaskId!)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#111111] hover:underline whitespace-nowrap shrink-0"
                          >
                            Audit Entry
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-10 border border-black/[0.08] rounded-xl text-center text-sm text-[#555555]">
                Select or commission a Matter node to inspect hardware state.
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
