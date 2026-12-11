import {
  ContractMetadata,
  ContractRule,
  DEFAULT_METADATA,
  DEFAULT_RULES,
} from '../data/contractData';

export interface VaultPassenger {
  id: string;
  name: string;
  cabinId: string;
  role: string;
  savedAt: string;
}

export interface AuthStatusResult {
  mode: 'server' | 'static';
  configuredByEnv: boolean;
  needsSetup: boolean;
}

export interface VaultDataResult {
  manifest: VaultPassenger[];
  contractSettings: ContractMetadata;
  contractRules: ContractRule[];
}

const STATIC_STORE_KEY = 'proanship_static_vault_v1';

interface StaticVaultStore {
  passwordHash: string | null;
  manifest: VaultPassenger[];
  contractSettings: Partial<ContractMetadata> | null;
  contractRules: ContractRule[] | null;
}

function readStaticStore(): StaticVaultStore {
  try {
    const raw = localStorage.getItem(STATIC_STORE_KEY);
    if (!raw) {
      return {
        passwordHash: null,
        manifest: [],
        contractSettings: null,
        contractRules: null,
      };
    }
    const parsed = JSON.parse(raw) as Partial<StaticVaultStore>;
    return {
      passwordHash:
        typeof parsed.passwordHash === 'string' ? parsed.passwordHash : null,
      manifest: Array.isArray(parsed.manifest) ? parsed.manifest : [],
      contractSettings: parsed.contractSettings ?? null,
      contractRules: Array.isArray(parsed.contractRules)
        ? parsed.contractRules
        : null,
    };
  } catch {
    return {
      passwordHash: null,
      manifest: [],
      contractSettings: null,
      contractRules: null,
    };
  }
}

function writeStaticStore(store: StaticVaultStore): void {
  localStorage.setItem(STATIC_STORE_KEY, JSON.stringify(store));
}

async function hashPasswordStatic(
  password: string,
  saltHex?: string
): Promise<string> {
  const enc = new TextEncoder();
  const saltBytes = saltHex
    ? hexToBytes(saltHex)
    : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: saltBytes.buffer as ArrayBuffer,
      iterations: 100000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return `${bytesToHex(saltBytes)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPasswordStatic(
  password: string,
  stored: string
): Promise<boolean> {
  const [saltHex] = stored.split(':');
  if (!saltHex) return false;
  const candidate = await hashPasswordStatic(password, saltHex);
  if (candidate.length !== stored.length) return false;
  let diff = 0;
  for (let i = 0; i < candidate.length; i++) {
    diff |= candidate.charCodeAt(i) ^ stored.charCodeAt(i);
  }
  return diff === 0;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function hexToBytes(hex: string): Uint8Array {
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return bytes;
}

export async function fetchAuthStatus(): Promise<AuthStatusResult> {
  try {
    const res = await fetch('/api/auth/status');
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        configuredByEnv: boolean;
        needsSetup: boolean;
      };
      return {
        mode: 'server',
        configuredByEnv: Boolean(data.configuredByEnv),
        needsSetup: Boolean(data.needsSetup),
      };
    }
  } catch {
    // Fall through to static hosting mode
  }

  const staticStore = readStaticStore();
  return {
    mode: 'static',
    configuredByEnv: false,
    needsSetup: !staticStore.passwordHash,
  };
}

export async function setupPrivatePassword(
  mode: 'server' | 'static',
  password: string
): Promise<{ token?: string; error?: string }> {
  if (mode === 'static') {
    const store = readStaticStore();
    if (store.passwordHash) {
      return { error: 'Private password has already been set.' };
    }
    store.passwordHash = await hashPasswordStatic(password);
    writeStaticStore(store);
    return { token: `static_${bytesToHex(crypto.getRandomValues(new Uint8Array(16)))}` };
  }

  const res = await fetch('/api/auth/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return (await res.json()) as { token?: string; error?: string };
}

export async function loginPrivatePassword(
  mode: 'server' | 'static',
  password: string
): Promise<{ token?: string; error?: string }> {
  if (mode === 'static') {
    const store = readStaticStore();
    if (!store.passwordHash) {
      return { error: 'Password has not been set up yet.' };
    }
    const ok = await verifyPasswordStatic(password, store.passwordHash);
    if (!ok) {
      return { error: 'Incorrect password.' };
    }
    return { token: `static_${bytesToHex(crypto.getRandomValues(new Uint8Array(16)))}` };
  }

  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ password }),
  });
  return (await res.json()) as { token?: string; error?: string };
}

export async function loadVaultData(
  mode: 'server' | 'static',
  token: string
): Promise<VaultDataResult> {
  if (mode === 'static') {
    const store = readStaticStore();
    return {
      manifest: store.manifest,
      contractSettings: {
        ...DEFAULT_METADATA,
        ...(store.contractSettings ?? {}),
      },
      contractRules:
        store.contractRules && store.contractRules.length > 0
          ? store.contractRules
          : DEFAULT_RULES,
    };
  }

  const res = await fetch('/api/vault', {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
  const data = (await res.json()) as {
    manifest?: VaultPassenger[];
    contractSettings?: Partial<ContractMetadata> | null;
    contractRules?: ContractRule[] | null;
  };
  return {
    manifest: Array.isArray(data.manifest) ? data.manifest : [],
    contractSettings: {
      ...DEFAULT_METADATA,
      ...(data.contractSettings ?? {}),
    },
    contractRules:
      Array.isArray(data.contractRules) && data.contractRules.length > 0
        ? data.contractRules
        : DEFAULT_RULES,
  };
}

export async function saveContractData(
  mode: 'server' | 'static',
  token: string,
  contractSettings: ContractMetadata,
  contractRules: ContractRule[]
): Promise<void> {
  if (mode === 'static') {
    const store = readStaticStore();
    store.contractSettings = contractSettings;
    store.contractRules = contractRules;
    writeStaticStore(store);
    return;
  }

  const res = await fetch('/api/vault/contract', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ contractSettings, contractRules }),
  });
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
}

export async function addManifestPassenger(
  mode: 'server' | 'static',
  token: string,
  passenger: { name: string; cabinId: string; role: string }
): Promise<VaultPassenger | null> {
  if (mode === 'static') {
    const entry: VaultPassenger = {
      id: `${Date.now()}_${bytesToHex(crypto.getRandomValues(new Uint8Array(3)))}`,
      name: passenger.name || 'Unnamed Citizen',
      cabinId: passenger.cabinId || 'Unassigned',
      role: passenger.role || 'Student & Citizen',
      savedAt: new Date().toISOString(),
    };
    const store = readStaticStore();
    store.manifest.unshift(entry);
    writeStaticStore(store);
    return entry;
  }

  const res = await fetch('/api/vault/manifest', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(passenger),
  });
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
  const data = (await res.json()) as { entry?: VaultPassenger };
  return data.entry ?? null;
}

export async function removeManifestPassenger(
  mode: 'server' | 'static',
  token: string,
  id: string
): Promise<void> {
  if (mode === 'static') {
    const store = readStaticStore();
    store.manifest = store.manifest.filter((p) => p.id !== id);
    writeStaticStore(store);
    return;
  }

  const res = await fetch(`/api/vault/manifest/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    throw new Error('UNAUTHORIZED');
  }
}
