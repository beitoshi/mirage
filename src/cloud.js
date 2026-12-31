import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut as fbSignOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  getFirestore,
  collection,
  doc,
  setDoc,
  deleteDoc,
  query,
  where,
  onSnapshot,
  serverTimestamp
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
const auth = getAuth(app);

export const OperationType = {
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write'
};

export function handleFirestoreError(error, operationType, path) {
  const u = auth.currentUser;
  const errInfo = {
    error: error instanceof Error ? error.message : String(error),
    operationType,
    path,
    authInfo: {
      userId: u ? u.uid : null,
      email: u ? u.email : null,
      emailVerified: u ? u.emailVerified : null,
      isAnonymous: u ? u.isAnonymous : null,
      tenantId: u ? u.tenantId : null,
      providerInfo: u && u.providerData
        ? u.providerData.map(p => ({ providerId: p.providerId, email: p.email }))
        : []
    }
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

const VALID_DRUMS = new Set(['off', 'skip', 'glitch', 'hyper']);
const VALID_CHORDS = new Set(['IVmaj7', 'V9', 'iii7', 'vi9', 'Iadd9', 'ii9', 'III7', 'ivm7', 'I7', 'sIVm7b5']);
const PARAM_KEYS = ['chop', 'sparkle', 'air', 'dyn', 'bell', 'bass'];

const slotsByIndex = new Map();
const listeners = new Set();
let currentUser = null;
let unsubLoops = null;
let popupFallbackNeeded = false;

function getStandaloneUrl() {
  const u = new URL(window.location.href);
  if (u.hostname === '127.0.0.1') {
    u.hostname = 'localhost';
  }
  return u.toString();
}

function isEmbeddedFrame() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function emitChange() {
  const snapshot = {
    user: currentUser
      ? {
          uid: currentUser.uid,
          displayName: currentUser.displayName || currentUser.email || 'Signed in',
          email: currentUser.email || ''
        }
      : null,
    slots: [0, 1, 2, 3].map(i => slotsByIndex.get(i) || null),
    needsExternalBrowser: popupFallbackNeeded || isEmbeddedFrame(),
    standaloneUrl: getStandaloneUrl()
  };
  listeners.forEach(fn => {
    try { fn(snapshot); } catch (e) { console.error(e); }
  });
}

onAuthStateChanged(auth, user => {
  if (unsubLoops) {
    unsubLoops();
    unsubLoops = null;
  }
  slotsByIndex.clear();
  currentUser = user;
  if (!user) {
    emitChange();
    return;
  }

  const q = query(collection(db, 'loops'), where('ownerId', '==', user.uid));
  unsubLoops = onSnapshot(
    q,
    snap => {
      slotsByIndex.clear();
      snap.forEach(docSnap => {
        const d = docSnap.data();
        if (typeof d.slotIndex === 'number' && d.slotIndex >= 0 && d.slotIndex <= 3) {
          slotsByIndex.set(d.slotIndex, { id: docSnap.id, ...d });
        }
      });
      emitChange();
    },
    err => handleFirestoreError(err, OperationType.LIST, 'loops')
  );
  emitChange();
});

async function ensureSignedIn() {
  if (auth.currentUser) return auth.currentUser;
  const standaloneUrl = new URL(window.location.href);
  if (standaloneUrl.hostname === '127.0.0.1') {
    standaloneUrl.hostname = 'localhost';
    window.location.replace(standaloneUrl.toString());
    return null;
  }
  try {
    const res = await signInWithPopup(auth, new GoogleAuthProvider());
    popupFallbackNeeded = false;
    emitChange();
    return res.user;
  } catch (err) {
    const code = err && err.code ? String(err.code) : '';
    if (
      code === 'auth/popup-blocked' ||
      code === 'auth/popup-closed-by-user' ||
      code === 'auth/cancelled-popup-request' ||
      code === 'auth/unauthorized-domain'
    ) {
      popupFallbackNeeded = true;
      emitChange();
    }
    throw err;
  }
}

async function saveSlot(slotIndex, payload) {
  const user = await ensureSignedIn();
  if (!user) return null;

  const idx = Math.max(0, Math.min(3, Math.trunc(Number(slotIndex))));
  const bpm = Math.max(85, Math.min(185, Math.round(Number(payload.bpm) || 136)));
  const keyRoot = Math.max(0, Math.min(11, Math.trunc(Number(payload.keyRoot) || 0)));
  const drumMode = VALID_DRUMS.has(payload.drumMode) ? payload.drumMode : 'off';
  const defaultProg = ['IVmaj7', 'V9', 'iii7', 'vi9', 'ii9', 'III7', 'ivm7', 'Iadd9'];
  const prog = Array.isArray(payload.prog) && (payload.prog.length === 8 || payload.prog.length === 4)
    ? payload.prog.map(c => (VALID_CHORDS.has(c) ? c : 'Iadd9'))
    : defaultProg;

  const params = {};
  for (const k of PARAM_KEYS) {
    const v = Number(payload.params && payload.params[k]);
    params[k] = Number.isFinite(v) ? Math.max(0, Math.min(1, Math.round(v * 1000) / 1000)) : 0.3;
  }

  const compactNotes = (Array.isArray(payload.notes) ? payload.notes : []).slice(0, 520).map(n => ({
    tick: Math.max(0, Math.min(255, Math.round(Number(n.tick) || 0))),
    midi: Math.max(33, Math.min(99, Math.round(Number(n.midi) || 60))),
    len: Math.max(1, Math.min(64, Math.round(Number(n.len) || 2))),
    vel: Math.max(0.14, Math.min(1, Math.round((Number(n.vel) || 0.8) * 100) / 100)),
    layer: n.layer === 'chord' || n.layer === 'flourish' || n.layer === 'bass' ? n.layer : 'melody',
    delayMs: Math.max(0, Math.min(60, Math.round(Number(n.delayMs) || 0)))
  }));
  const notesJson = JSON.stringify(compactNotes);
  if (notesJson.length > 60000) {
    throw new Error('Loop has too many notes to save.');
  }

  const rawTitle = String(payload.title || `Loop ${idx + 1}`).trim();
  const title = (rawTitle || `Loop ${idx + 1}`).slice(0, 60);
  const docId = `${user.uid}_slot_${idx}`;
  const docPath = `loops/${docId}`;

  const docData = {
    ownerId: user.uid,
    slotIndex: idx,
    title,
    bpm,
    keyRoot,
    drumMode,
    prog,
    params,
    notesJson,
    updatedAt: serverTimestamp()
  };

  try {
    await setDoc(doc(db, 'loops', docId), docData);
    return { id: docId, ...docData };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, docPath);
  }
}

async function deleteSlot(slotIndex) {
  const user = auth.currentUser;
  if (!user) return;
  const idx = Math.max(0, Math.min(3, Math.trunc(Number(slotIndex))));
  const docId = `${user.uid}_slot_${idx}`;
  try {
    await deleteDoc(doc(db, 'loops', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `loops/${docId}`);
  }
}

async function signOut() {
  await fbSignOut(auth);
}

window.mirageCloud = {
  signIn: ensureSignedIn,
  signOut,
  saveSlot,
  deleteSlot,
  getSlot: idx => slotsByIndex.get(idx) || null,
  onStateChange: fn => {
    listeners.add(fn);
    emitChange();
    return () => listeners.delete(fn);
  }
};
