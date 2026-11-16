import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  AuditRecord,
  InquiryRecord,
  InquiryStatus,
  ReviewDecision,
  RouterDeviceNode,
} from '../data/arkRegistry';
import { OperationType, db, handleFirestoreError } from './firebase';

function sanitizeId(raw: string, fallbackPrefix = 'ARK'): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 64);
  return cleaned.length >= 4 ? cleaned : `${fallbackPrefix}_${Date.now()}`;
}

export async function saveInquiryToFirestore(
  ownerUid: string,
  inquiry: InquiryRecord,
): Promise<void> {
  const docId = sanitizeId(inquiry.inquiryId, 'INQ');
  const path = `inquiries/${docId}`;
  try {
    await setDoc(doc(db, 'inquiries', docId), {
      inquiryId: docId,
      ownerUid,
      name: inquiry.name.slice(0, 120),
      email: inquiry.email.slice(0, 180),
      interestType: inquiry.interestType.slice(0, 120),
      sectorFocus: inquiry.sectorFocus.slice(0, 140),
      notes: (inquiry.notes || '').slice(0, 2000),
      status: 'NEW' as InquiryStatus,
      operatorNotes: (inquiry.operatorNotes || '').slice(0, 2000),
      submittedAtUtc: inquiry.submittedAtUtc.slice(0, 40),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInquiryInFirestore(
  inquiryId: string,
  updates: {
    status: InquiryStatus;
    operatorNotes: string;
    updatedAtUtc: string;
  },
): Promise<void> {
  const docId = sanitizeId(inquiryId, 'INQ');
  const path = `inquiries/${docId}`;
  try {
    await updateDoc(doc(db, 'inquiries', docId), {
      status: updates.status,
      operatorNotes: updates.operatorNotes.slice(0, 2000),
      updatedAtUtc: updates.updatedAtUtc.slice(0, 40),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeInquiriesFromFirestore(
  ownerUid: string,
  isAdmin: boolean,
  onData: (items: InquiryRecord[]) => void,
): () => void {
  const path = 'inquiries';
  const colRef = collection(db, path);
  const q = isAdmin
    ? query(colRef, orderBy('submittedAtUtc', 'desc'))
    : query(colRef, where('ownerUid', '==', ownerUid));

  return onSnapshot(
    q,
    (snapshot) => {
      const items: InquiryRecord[] = snapshot.docs.map((d) => {
        const data = d.data();
        return {
          inquiryId: String(data.inquiryId || d.id),
          name: String(data.name || ''),
          email: String(data.email || ''),
          interestType: String(data.interestType || ''),
          sectorFocus: String(data.sectorFocus || ''),
          notes: String(data.notes || ''),
          submittedAtUtc: String(data.submittedAtUtc || ''),
          status: (data.status as InquiryStatus) || 'NEW',
          operatorNotes: data.operatorNotes ? String(data.operatorNotes) : undefined,
          updatedAtUtc: data.updatedAtUtc ? String(data.updatedAtUtc) : undefined,
        };
      });
      items.sort((a, b) => b.submittedAtUtc.localeCompare(a.submittedAtUtc));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    },
  );
}

export async function saveRouterNodeToFirestore(
  ownerUid: string,
  node: RouterDeviceNode,
  lastEventSummary?: string,
): Promise<void> {
  const docId = sanitizeId(node.id, 'NODE');
  const path = `router_nodes/${docId}`;
  try {
    await setDoc(doc(db, 'router_nodes', docId), {
      id: docId,
      ownerUid,
      nodeIdHex: node.nodeIdHex.slice(0, 16),
      name: node.name.slice(0, 120),
      deviceType: node.deviceType.slice(0, 80),
      matterCluster: node.matterCluster.slice(0, 100),
      clusterHex: node.clusterHex.slice(0, 16),
      sectorId: node.sectorId.slice(0, 40),
      assignedAgent: node.assignedAgent.slice(0, 80),
      vlanZone: node.vlanZone.slice(0, 80),
      vlanIsolated: Boolean(node.vlanIsolated),
      status: node.status,
      lastTelemetry: (node.lastTelemetry || node.defaultStateLabel).slice(0, 240),
      localPolicy: node.localPolicy.slice(0, 400),
      commissionedAtUtc: node.commissionedAtUtc.slice(0, 40),
      lastEventSummary: (lastEventSummary || '').slice(0, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function updateRouterNodeInFirestore(
  node: RouterDeviceNode,
  lastEventSummary?: string,
): Promise<void> {
  const docId = sanitizeId(node.id, 'NODE');
  const path = `router_nodes/${docId}`;
  try {
    await updateDoc(doc(db, 'router_nodes', docId), {
      status: node.status,
      vlanIsolated: Boolean(node.vlanIsolated),
      lastTelemetry: node.lastTelemetry.slice(0, 240),
      lastEventSummary: (lastEventSummary || '').slice(0, 600),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRouterNodeFromFirestore(nodeId: string): Promise<void> {
  const docId = sanitizeId(nodeId, 'NODE');
  const path = `router_nodes/${docId}`;
  try {
    await deleteDoc(doc(db, 'router_nodes', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRouterNodeIdsFromFirestore(
  ownerUid: string,
  isAdmin: boolean,
): Promise<
  Array<{
    id: string;
    nodeIdHex: string;
    status: 'ONLINE' | 'QUARANTINED';
    vlanIsolated: boolean;
    lastTelemetry: string;
    lastEventSummary?: string;
    commissionedAtUtc: string;
  }>
> {
  const path = 'router_nodes';
  const colRef = collection(db, path);
  const q = isAdmin ? query(colRef) : query(colRef, where('ownerUid', '==', ownerUid));

  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id || d.id),
        nodeIdHex: String(data.nodeIdHex || '0x1A01'),
        status: data.status === 'QUARANTINED' ? 'QUARANTINED' : 'ONLINE',
        vlanIsolated: Boolean(data.vlanIsolated),
        lastTelemetry: String(data.lastTelemetry || ''),
        lastEventSummary: data.lastEventSummary ? String(data.lastEventSummary) : undefined,
        commissionedAtUtc: String(data.commissionedAtUtc || ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAuditEntryToFirestore(
  ownerUid: string,
  record: AuditRecord,
): Promise<void> {
  const docId = sanitizeId(record.taskId, 'TASK');
  const path = `audit_entries/${docId}`;
  try {
    await setDoc(doc(db, 'audit_entries', docId), {
      taskId: docId,
      ownerUid,
      timestampUtc: record.timestampUtc.slice(0, 40),
      sectorId: record.sectorId.slice(0, 40),
      sectorLabel: record.sectorLabel.slice(0, 120),
      codename: record.codename.slice(0, 40),
      prompt: record.prompt.slice(0, 4000),
      complianceStatus: record.complianceCheck.status,
      operationalSummary: record.operationalSummary.slice(0, 4000),
      reviewDecision: record.reviewDecision,
      reviewedBy: (record.reviewedBy || '').slice(0, 140),
      reviewNotes: (record.reviewNotes || '').slice(0, 2000),
      sha256Hash: record.sha256Hash.slice(0, 128),
      auditLogRef: record.auditLogRef.slice(0, 120),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAuditSignoffInFirestore(
  taskId: string,
  updates: {
    reviewDecision: ReviewDecision;
    reviewedBy: string;
    reviewNotes: string;
  },
): Promise<void> {
  const docId = sanitizeId(taskId, 'TASK');
  const path = `audit_entries/${docId}`;
  try {
    await updateDoc(doc(db, 'audit_entries', docId), {
      reviewDecision: updates.reviewDecision,
      reviewedBy: updates.reviewedBy.slice(0, 140),
      reviewNotes: updates.reviewNotes.slice(0, 2000),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
