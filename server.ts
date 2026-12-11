import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response, NextFunction } from 'express';

const PORT = Number(process.env.PORT) || 3000;
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, '.data');
const STORE_PATH = path.resolve(DATA_DIR, 'vault-store.json');

// Verify store path stays strictly confined inside DATA_DIR
if (!STORE_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid store path configuration');
}

const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16
    ? process.env.SESSION_SECRET.trim()
    : crypto.randomBytes(32).toString('hex');

const TOKEN_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours

interface StoredPassenger {
  id: string;
  name: string;
  cabinId: string;
  role: string;
  savedAt: string;
}

interface VaultStore {
  passwordHash: string | null;
  manifest: StoredPassenger[];
  contractSettings: Record<string, unknown> | null;
  contractRules: unknown[] | null;
}

const DEFAULT_STORE: VaultStore = {
  passwordHash: null,
  manifest: [],
  contractSettings: null,
  contractRules: null,
};

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readStore(): VaultStore {
  try {
    if (!fs.existsSync(STORE_PATH)) {
      return { ...DEFAULT_STORE };
    }
    const raw = fs.readFileSync(STORE_PATH, 'utf8');
    const parsed = JSON.parse(raw) as Partial<VaultStore>;
    return {
      passwordHash:
        typeof parsed.passwordHash === 'string' ? parsed.passwordHash : null,
      manifest: Array.isArray(parsed.manifest) ? parsed.manifest : [],
      contractSettings:
        parsed.contractSettings && typeof parsed.contractSettings === 'object'
          ? parsed.contractSettings
          : null,
      contractRules: Array.isArray(parsed.contractRules)
        ? parsed.contractRules
        : null,
    };
  } catch {
    return { ...DEFAULT_STORE };
  }
}

function writeStore(store: VaultStore): void {
  ensureDataDir();
  const tmpPath = path.resolve(DATA_DIR, `vault-store.${Date.now()}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temporary store path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpPath, STORE_PATH);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyScryptPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, keyHex] = parts;
  if (!salt || !keyHex) return false;
  try {
    const keyBuf = Buffer.from(keyHex, 'hex');
    const derivedBuf = crypto.scryptSync(password, salt, 64);
    if (keyBuf.length !== derivedBuf.length) return false;
    return crypto.timingSafeEqual(keyBuf, derivedBuf);
  } catch {
    return false;
  }
}

function verifyEnvPassword(submitted: string, envPassword: string): boolean {
  const submittedDigest = crypto.createHash('sha256').update(submitted).digest();
  const envDigest = crypto.createHash('sha256').update(envPassword).digest();
  return crypto.timingSafeEqual(submittedDigest, envDigest);
}

function getEnvAdminPassword(): string | null {
  const val = process.env.CONTRACT_ADMIN_PASSWORD?.trim();
  return val && val.length > 0 ? val : null;
}

function signSessionToken(): string {
  const payload = JSON.stringify({
    role: 'contract_owner',
    iat: Date.now(),
    exp: Date.now() + TOKEN_TTL_MS,
    nonce: crypto.randomBytes(8).toString('hex'),
  });
  const encoded = Buffer.from(payload, 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): boolean {
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length) return false;
  if (!crypto.timingSafeEqual(sigBuf, expectedBuf)) return false;

  try {
    const decoded = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as { role?: string; exp?: number };
    if (decoded.role !== 'contract_owner') return false;
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

// Lightweight in-memory rate limiter for auth and public boarding submissions
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(
  key: string,
  maxRequests: number,
  windowMs: number
): boolean {
  const now = Date.now();
  const existing = rateLimitBuckets.get(key);
  if (!existing || existing.resetAt <= now) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) {
    return false;
  }
  existing.count += 1;
  return true;
}

function requireAuth(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = authHeader.slice('Bearer '.length).trim();
  if (!verifySessionToken(token)) {
    res.status(401).json({ error: 'Session expired or invalid.' });
    return;
  }
  next();
}

function sanitizeText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Check whether password setup is needed
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const envPass = getEnvAdminPassword();
    if (envPass) {
      res.json({ configuredByEnv: true, needsSetup: false });
      return;
    }
    const store = readStore();
    res.json({
      configuredByEnv: false,
      needsSetup: !store.passwordHash,
    });
  });

  // One-time first-run password creation when CONTRACT_ADMIN_PASSWORD env var is unset
  app.post('/api/auth/setup', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`setup:${ip}`, 10, 5 * 60 * 1000)) {
      res.status(429).json({ error: 'Too many attempts. Please wait a moment.' });
      return;
    }

    if (getEnvAdminPassword()) {
      res.status(409).json({
        error: 'Password is already configured via server secrets.',
      });
      return;
    }

    const store = readStore();
    if (store.passwordHash) {
      res.status(409).json({ error: 'Private password has already been set.' });
      return;
    }

    const body = req.body as { password?: unknown };
    const password = typeof body?.password === 'string' ? body.password : '';
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({
        error: 'Password must be between 6 and 128 characters.',
      });
      return;
    }

    store.passwordHash = hashPassword(password);
    writeStore(store);

    const token = signSessionToken();
    res.status(201).json({ token });
  });

  // Password login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`login:${ip}`, 12, 5 * 60 * 1000)) {
      res.status(429).json({
        error: 'Too many password attempts. Try again in a few minutes.',
      });
      return;
    }

    const body = req.body as { password?: unknown };
    const password = typeof body?.password === 'string' ? body.password : '';
    if (!password) {
      res.status(400).json({ error: 'Please enter your password.' });
      return;
    }

    const envPass = getEnvAdminPassword();
    if (envPass) {
      if (!verifyEnvPassword(password, envPass)) {
        res.status(401).json({ error: 'Incorrect password.' });
        return;
      }
      res.json({ token: signSessionToken() });
      return;
    }

    const store = readStore();
    if (!store.passwordHash) {
      res.status(409).json({ error: 'Password has not been set up yet.' });
      return;
    }

    if (!verifyScryptPassword(password, store.passwordHash)) {
      res.status(401).json({ error: 'Incorrect password.' });
      return;
    }

    res.json({ token: signSessionToken() });
  });

  // Protected Vault API (requires valid Bearer token)
  app.get('/api/vault', requireAuth, (_req: Request, res: Response) => {
    const store = readStore();
    res.json({
      manifest: store.manifest,
      contractSettings: store.contractSettings,
      contractRules: store.contractRules,
    });
  });

  app.put('/api/vault/contract', requireAuth, (req: Request, res: Response) => {
    const body = req.body as {
      contractSettings?: unknown;
      contractRules?: unknown;
    };

    const store = readStore();
    if (
      body?.contractSettings &&
      typeof body.contractSettings === 'object' &&
      !Array.isArray(body.contractSettings)
    ) {
      store.contractSettings = body.contractSettings as Record<string, unknown>;
    } else if (body?.contractSettings === null) {
      store.contractSettings = null;
    }

    if (Array.isArray(body?.contractRules) && body.contractRules.length <= 20) {
      store.contractRules = body.contractRules;
    } else if (body?.contractRules === null) {
      store.contractRules = null;
    }

    writeStore(store);
    res.json({ ok: true });
  });

  app.post('/api/vault/manifest', requireAuth, (req: Request, res: Response) => {
    const body = req.body as {
      name?: unknown;
      cabinId?: unknown;
      role?: unknown;
    };
    const name = sanitizeText(body?.name, 80);
    const cabinId = sanitizeText(body?.cabinId, 48);
    const role = sanitizeText(body?.role, 48) || 'Student & Citizen';

    if (!name && !cabinId) {
      res.status(400).json({ error: 'Please enter a name or Cabin ID.' });
      return;
    }

    const entry: StoredPassenger = {
      id: `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      name: name || 'Unnamed Citizen',
      cabinId: cabinId || 'Unassigned',
      role,
      savedAt: new Date().toISOString(),
    };

    const store = readStore();
    store.manifest.unshift(entry);
    writeStore(store);

    res.status(201).json({ entry });
  });

  app.delete(
    '/api/vault/manifest/:id',
    requireAuth,
    (req: Request, res: Response) => {
      const targetId = sanitizeText(req.params.id, 64);
      const store = readStore();
      store.manifest = store.manifest.filter((item) => item.id !== targetId);
      writeStore(store);
      res.json({ ok: true });
    }
  );

  // Unknown /api routes return JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  } else {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Proanship server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
