const DB_NAME = 'writer_durable_storage';
const DB_VERSION = 1;
const META_STORE = 'meta';
const REVISION_STORE = 'revisions';
const BACKUP_HANDLE_KEY = 'backupFileHandle';
const LATEST_SIGNATURE_KEY = 'latestRevisionSignature';
const MAX_REVISIONS = 100;
let revisionQueue = Promise.resolve();

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(META_STORE)) {
        db.createObjectStore(META_STORE);
      }
      if (!db.objectStoreNames.contains(REVISION_STORE)) {
        db.createObjectStore(REVISION_STORE, { keyPath: 'id', autoIncrement: true });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runTransaction(storeName, mode, operation) {
  const db = await openDatabase();

  try {
    return await new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, mode);
      const store = transaction.objectStore(storeName);
      const request = operation(store);

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

function getMeta(key) {
  return runTransaction(META_STORE, 'readonly', (store) => store.get(key));
}

function setMeta(key, value) {
  return runTransaction(META_STORE, 'readwrite', (store) => store.put(value, key));
}

function createWorkspaceSignature(documents, activeDocId) {
  return JSON.stringify({
    activeDocId,
    documents: documents.map(({ id, title, content, updatedAt }) => ({
      id,
      title,
      content,
      updatedAt,
    })),
  });
}

async function pruneRevisions() {
  const revisions = await listRevisions();
  const stale = revisions.slice(MAX_REVISIONS);

  if (stale.length === 0) return;

  const db = await openDatabase();
  try {
    await new Promise((resolve, reject) => {
      const transaction = db.transaction(REVISION_STORE, 'readwrite');
      const store = transaction.objectStore(REVISION_STORE);
      stale.forEach((revision) => store.delete(revision.id));
      transaction.oncomplete = resolve;
      transaction.onerror = () => reject(transaction.error);
    });
  } finally {
    db.close();
  }
}

async function commitRevision(documents, activeDocId) {
  const signature = createWorkspaceSignature(documents, activeDocId);
  const latestSignature = await getMeta(LATEST_SIGNATURE_KEY);
  if (signature === latestSignature) return false;

  await runTransaction(REVISION_STORE, 'readwrite', (store) =>
    store.add({
      savedAt: new Date().toISOString(),
      activeDocId,
      documents,
    })
  );
  await setMeta(LATEST_SIGNATURE_KEY, signature);
  await pruneRevisions();
  return true;
}

export function saveRevision(documents, activeDocId) {
  revisionQueue = revisionQueue.then(
    () => commitRevision(documents, activeDocId),
    () => commitRevision(documents, activeDocId)
  );
  return revisionQueue;
}

export async function listRevisions() {
  const revisions = await runTransaction(
    REVISION_STORE,
    'readonly',
    (store) => store.getAll()
  );
  return revisions.sort((a, b) => b.id - a.id);
}

function supportsFileBackups() {
  return typeof window !== 'undefined' && 'showSaveFilePicker' in window;
}

async function getBackupFileHandle() {
  return getMeta(BACKUP_HANDLE_KEY);
}

async function writeBackupFile(handle, documents, activeDocId) {
  const writable = await handle.createWritable();
  await writable.write(JSON.stringify({
    format: 'distraction-free-writer-backup',
    version: 1,
    savedAt: new Date().toISOString(),
    activeDocId,
    documents,
  }, null, 2));
  await writable.close();
}

export async function getBackupStatus() {
  if (!supportsFileBackups()) return 'unsupported';

  const handle = await getBackupFileHandle();
  if (!handle) return 'not-connected';

  const permission = await handle.queryPermission({ mode: 'readwrite' });
  return permission === 'granted' ? 'connected' : 'permission-needed';
}

export async function connectBackupFile(documents, activeDocId, { forceNewPicker = false } = {}) {
  if (!supportsFileBackups()) return 'unsupported';

  let handle = forceNewPicker ? null : await getBackupFileHandle();
  if (handle) {
    const permission = await handle.requestPermission({ mode: 'readwrite' });
    if (permission !== 'granted') handle = null;
  }

  if (!handle) {
    handle = await window.showSaveFilePicker({
      suggestedName: 'writer-backup.json',
      types: [{
        description: 'Writer backup',
        accept: { 'application/json': ['.json'] },
      }],
    });
    await setMeta(BACKUP_HANDLE_KEY, handle);
  }

  await writeBackupFile(handle, documents, activeDocId);
  return 'connected';
}

export async function openBackupFile() {
  if (!supportsFileBackups() || !('showOpenFilePicker' in window)) {
    throw new Error('File restore is not supported in this browser.');
  }

  const [handle] = await window.showOpenFilePicker({
    multiple: false,
    types: [{
      description: 'Writer backup',
      accept: { 'application/json': ['.json'] },
    }],
  });
  const file = await handle.getFile();
  const backup = JSON.parse(await file.text());

  if (
    backup?.format !== 'distraction-free-writer-backup' ||
    !Array.isArray(backup.documents) ||
    backup.documents.length === 0
  ) {
    throw new Error('This is not a valid Writer backup file.');
  }

  await setMeta(BACKUP_HANDLE_KEY, handle);
  return backup;
}

export async function saveDurableWorkspace(documents, activeDocId) {
  await saveRevision(documents, activeDocId);

  const handle = await getBackupFileHandle();
  if (!handle) return { backupStatus: supportsFileBackups() ? 'not-connected' : 'unsupported' };

  const permission = await handle.queryPermission({ mode: 'readwrite' });
  if (permission !== 'granted') return { backupStatus: 'permission-needed' };

  await writeBackupFile(handle, documents, activeDocId);
  return { backupStatus: 'connected' };
}
