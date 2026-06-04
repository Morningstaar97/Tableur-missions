/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy, 
  serverTimestamp,
  getDocFromServer,
  setDoc
} from 'firebase/firestore';
import { SinistreMission } from './types';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId); /* CRITICAL: The app will break without this line */
export const auth = getAuth();

// Test the Firebase connection on boot
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error("Please check your Firebase configuration.");
    }
  }
}
testConnection();

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map(provider => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || []
    },
    operationType,
    path
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// 1. Subscribe to missions in real-time
export function subscribeMissions(
  onData: (missions: SinistreMission[]) => void,
  onError: (error: Error) => void
) {
  const path = 'missions';
  const missionsCollection = collection(db, path);
  const q = query(missionsCollection);

  return onSnapshot(
    q,
    (snapshot) => {
      const missions: SinistreMission[] = [];
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        missions.push({
          id: docSnapshot.id,
          reference: data.reference,
          typeMission: data.typeMission,
          raisonNonMiseEnPlace: data.raisonNonMiseEnPlace || '',
          kyc: data.kyc,
          pre: data.pre,
          dateSaisie: data.dateSaisie,
          collaborateurName: data.collaborateurName,
          quiAMissionne: data.quiAMissionne || '',
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        } as SinistreMission);
      });

      // Sort client-side by createdAt descending (most recent first)
      // Fallback first to dateSaisie descending, then by id
      missions.sort((a, b) => {
        const timeA = a.createdAt?.toMillis 
          ? a.createdAt.toMillis() 
          : (a.createdAt?.seconds ? a.createdAt.seconds * 1000 : 0);
        const timeB = b.createdAt?.toMillis 
          ? b.createdAt.toMillis() 
          : (b.createdAt?.seconds ? b.createdAt.seconds * 1000 : 0);

        if (timeB !== timeA) {
          return timeB - timeA;
        }

        const dateCompare = b.dateSaisie.localeCompare(a.dateSaisie);
        if (dateCompare !== 0) {
          return dateCompare;
        }

        return b.id.localeCompare(a.id);
      });

      onData(missions);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
      onError(error as Error);
    }
  );
}

// 2. Add a new mission
export async function createMission(mission: Omit<SinistreMission, 'id'>): Promise<string> {
  const path = 'missions';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...mission,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
    throw error;
  }
}

// 3. Update an existing mission
export async function updateMission(id: string, updates: Partial<SinistreMission>): Promise<void> {
  const path = `missions`;
  try {
    const docRef = doc(db, path, id);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${path}/${id}`);
    throw error;
  }
}

// 4. Delete a mission
export async function deleteMission(id: string): Promise<void> {
  const path = `missions`;
  try {
    const docRef = doc(db, path, id);
    await deleteDoc(docRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${path}/${id}`);
    throw error;
  }
}

// 5. Update/Publish user presence status
export async function publishPresence(sessionId: string, name: string): Promise<void> {
  const path = 'presences';
  try {
    const docRef = doc(db, path, sessionId);
    await setDoc(docRef, {
      sessionId,
      name,
      lastActive: Date.now(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `${path}/${sessionId}`);
  }
}

// 6. Force-remove user presence (e.g. on manual logout or beforeunload)
export async function removePresence(sessionId: string): Promise<void> {
  const path = 'presences';
  try {
    const docRef = doc(db, path, sessionId);
    await deleteDoc(docRef);
  } catch (error) {
    // Fail silently or handle
    console.warn("Could not clean up presence", error);
  }
}

// 7. Subscribe to the presences collection in real-time
export function subscribePresences(
  onData: (presences: Array<{ sessionId: string; name: string; lastActive: number }>) => void,
  onError: (error: Error) => void
) {
  const path = 'presences';
  const presencesCollection = collection(db, path);

  return onSnapshot(
    presencesCollection,
    (snapshot) => {
      const list: Array<{ sessionId: string; name: string; lastActive: number }> = [];
      snapshot.forEach((docSnapshot) => {
        const data = docSnapshot.data();
        if (data.sessionId && data.name) {
          list.push({
            sessionId: data.sessionId,
            name: data.name,
            lastActive: typeof data.lastActive === 'number' ? data.lastActive : 0,
          });
        }
      });
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
      onError(error as Error);
    }
  );
}

