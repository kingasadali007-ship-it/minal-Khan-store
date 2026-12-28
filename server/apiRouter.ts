import express from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

interface StoredCredentials {
  passwordSalt: string;
  passwordHash: string;
  pinSalt: string;
  pinHash: string;
  updatedAt: string;
}

interface SessionRecord {
  createdAt: number;
  expiresAt: number;
  ip: string;
}

interface AttemptRecord {
  count: number;
  lockedUntil: number;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const CREDS_FILE = path.join(DATA_DIR, 'admin-credentials.json');
const SESSION_TTL_MS = 8 * 60 * 60 * 1000; // 8 hours
const MAX_ATTEMPTS = 5;
const LOCKOUT_MS = 15 * 60 * 1000; // 15 minutes

// Server memory stores (ephemeral per server process)
const activeSessions = new Map<string, SessionRecord>();
const loginAttempts = new Map<string, AttemptRecord>();

function scryptHash(value: string, salt: string): string {
  return crypto.scryptSync(value, salt, 64).toString('hex');
}

function safeEqualHex(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'hex');
  const bufB = Buffer.from(b, 'hex');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function safeEqualString(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hasEnvAdminOverride(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD?.trim() && process.env.ADMIN_PIN?.trim());
}

function readStoredCredentials(): StoredCredentials | null {
  try {
    if (!fs.existsSync(CREDS_FILE)) return null;
    const raw = fs.readFileSync(CREDS_FILE, 'utf8');
    const parsed = JSON.parse(raw) as Partial<StoredCredentials>;
    if (parsed.passwordSalt && parsed.passwordHash && parsed.pinSalt && parsed.pinHash) {
      return parsed as StoredCredentials;
    }
    return null;
  } catch {
    return null;
  }
}

function writeStoredCredentials(password: string, pin: string): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true, mode: 0o700 });
  }
  const passwordSalt = crypto.randomBytes(16).toString('hex');
  const pinSalt = crypto.randomBytes(16).toString('hex');
  const payload: StoredCredentials = {
    passwordSalt,
    passwordHash: scryptHash(password, passwordSalt),
    pinSalt,
    pinHash: scryptHash(pin, pinSalt),
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(CREDS_FILE, JSON.stringify(payload, null, 2), { mode: 0o600 });
}

function verifyPasswordAndPin(password: string, pin: string): boolean {
  if (hasEnvAdminOverride()) {
    const envPass = process.env.ADMIN_PASSWORD!.trim();
    const envPin = process.env.ADMIN_PIN!.trim();
    const okPass = safeEqualString(password, envPass);
    const okPin = safeEqualString(pin, envPin);
    return okPass && okPin;
  }
  const creds = readStoredCredentials();
  if (!creds) return false;
  const okPass = safeEqualHex(scryptHash(password, creds.passwordSalt), creds.passwordHash);
  const okPin = safeEqualHex(scryptHash(pin, creds.pinSalt), creds.pinHash);
  return okPass && okPin;
}

function getBearerToken(req: express.Request): string | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  return token.length > 0 ? token : null;
}

function isValidSessionToken(token: string | null): boolean {
  if (!token) return false;
  const record = activeSessions.get(token);
  if (!record) return false;
  if (Date.now() > record.expiresAt) {
    activeSessions.delete(token);
    return false;
  }
  return true;
}

function issueSessionToken(ip: string): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  activeSessions.set(token, {
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
    ip,
  });
  return token;
}

function getClientIp(req: express.Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function isRateLimited(ip: string): { limited: boolean; retryAfterSec: number } {
  const rec = loginAttempts.get(ip);
  if (!rec) return { limited: false, retryAfterSec: 0 };
  if (rec.lockedUntil > Date.now()) {
    return { limited: true, retryAfterSec: Math.ceil((rec.lockedUntil - Date.now()) / 1000) };
  }
  if (rec.lockedUntil > 0 && rec.lockedUntil <= Date.now()) {
    loginAttempts.delete(ip);
  }
  return { limited: false, retryAfterSec: 0 };
}

function recordFailure(ip: string): void {
  const existing = loginAttempts.get(ip) || { count: 0, lockedUntil: 0 };
  existing.count += 1;
  if (existing.count >= MAX_ATTEMPTS) {
    existing.lockedUntil = Date.now() + LOCKOUT_MS;
  }
  loginAttempts.set(ip, existing);
}

function isSafeHttpsUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function getPaymentGatewayStatus() {
  const jazzCashConfigured = Boolean(
    process.env.JAZZCASH_MERCHANT_ID?.trim() &&
      process.env.JAZZCASH_PASSWORD?.trim() &&
      process.env.JAZZCASH_INTEGRITY_SALT?.trim()
  );
  const easypaisaConfigured = Boolean(
    process.env.EASYPAISA_STORE_ID?.trim() && process.env.EASYPAISA_HASH_KEY?.trim()
  );
  const cardConfigured = Boolean(process.env.STRIPE_SECRET_KEY?.trim());

  return {
    jazzcash: {
      configured: jazzCashConfigured,
      environment: process.env.JAZZCASH_ENV === 'production' ? 'production' : 'sandbox',
      missingEnv: jazzCashConfigured
        ? []
        : ['JAZZCASH_MERCHANT_ID', 'JAZZCASH_PASSWORD', 'JAZZCASH_INTEGRITY_SALT'],
    },
    easypaisa: {
      configured: easypaisaConfigured,
      environment: process.env.EASYPAISA_ENV === 'production' ? 'production' : 'sandbox',
      missingEnv: easypaisaConfigured ? [] : ['EASYPAISA_STORE_ID', 'EASYPAISA_HASH_KEY'],
    },
    card: {
      configured: cardConfigured,
      provider: 'Stripe Checkout (Visa / Mastercard)',
      missingEnv: cardConfigured ? [] : ['STRIPE_SECRET_KEY'],
    },
  };
}

export function createApiRouter() {
  const router = express.Router();
  router.use(express.json({ limit: '1mb' }));

  // --- ADMIN TWO-STEP PASSWORD + SEPARATE PIN AUTH ---

  router.get('/admin/auth/status', (req, res) => {
    const envManaged = hasEnvAdminOverride();
    const isConfigured = envManaged || Boolean(readStoredCredentials());
    const token = getBearerToken(req);
    const sessionValid = isValidSessionToken(token);
    res.json({ isConfigured, envManaged, sessionValid });
  });

  router.post('/admin/auth/setup', (req, res) => {
    if (hasEnvAdminOverride() || readStoredCredentials()) {
      res.status(409).json({
        error: 'Admin password and PIN are already configured. Please sign in instead.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

    if (password.length < 8) {
      res.status(400).json({ error: 'Admin password must be at least 8 characters long.' });
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      res.status(400).json({ error: 'Admin PIN must be 4 to 6 digits.' });
      return;
    }

    writeStoredCredentials(password, pin);
    const token = issueSessionToken(getClientIp(req));
    res.status(201).json({
      ok: true,
      token,
      expiresInSeconds: SESSION_TTL_MS / 1000,
    });
  });

  router.post('/admin/auth/login', (req, res) => {
    const ip = getClientIp(req);
    const rate = isRateLimited(ip);
    if (rate.limited) {
      res.status(429).json({
        error: `Too many failed attempts. Try again in ${Math.ceil(rate.retryAfterSec / 60)} minute(s).`,
      });
      return;
    }

    if (!hasEnvAdminOverride() && !readStoredCredentials()) {
      res.status(412).json({
        error: 'Admin credentials have not been configured yet. Complete first-run setup.',
      });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password.trim() : '';
    const pin = typeof req.body?.pin === 'string' ? req.body.pin.trim() : '';

    if (!password || !pin) {
      res.status(400).json({ error: 'Both admin password and separate PIN are required.' });
      return;
    }

    if (!verifyPasswordAndPin(password, pin)) {
      recordFailure(ip);
      res.status(401).json({ error: 'Invalid admin password or PIN.' });
      return;
    }

    loginAttempts.delete(ip);
    const token = issueSessionToken(ip);
    res.json({
      ok: true,
      token,
      expiresInSeconds: SESSION_TTL_MS / 1000,
    });
  });

  router.post('/admin/auth/verify', (req, res) => {
    const token = getBearerToken(req);
    if (!isValidSessionToken(token)) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true });
  });

  router.post('/admin/auth/logout', (req, res) => {
    const token = getBearerToken(req);
    if (token) activeSessions.delete(token);
    res.json({ ok: true });
  });

  router.post('/admin/auth/change-credentials', (req, res) => {
    const token = getBearerToken(req);
    if (!isValidSessionToken(token)) {
      res.status(401).json({ error: 'Unauthorized admin session.' });
      return;
    }
    if (hasEnvAdminOverride()) {
      res.status(403).json({
        error:
          'Credentials are managed via server environment variables (ADMIN_PASSWORD / ADMIN_PIN). Update them in your host settings.',
      });
      return;
    }

    const currentPassword =
      typeof req.body?.currentPassword === 'string' ? req.body.currentPassword.trim() : '';
    const currentPin = typeof req.body?.currentPin === 'string' ? req.body.currentPin.trim() : '';
    const newPassword =
      typeof req.body?.newPassword === 'string' ? req.body.newPassword.trim() : '';
    const newPin = typeof req.body?.newPin === 'string' ? req.body.newPin.trim() : '';

    if (!verifyPasswordAndPin(currentPassword, currentPin)) {
      res.status(401).json({ error: 'Current password or PIN is incorrect.' });
      return;
    }
    if (newPassword.length < 8) {
      res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      return;
    }
    if (!/^\d{4,6}$/.test(newPin)) {
      res.status(400).json({ error: 'New PIN must be 4 to 6 digits.' });
      return;
    }

    writeStoredCredentials(newPassword, newPin);
    res.json({ ok: true, message: 'Admin password and PIN updated securely.' });
  });

  // --- ONLINE PAYMENT GATEWAY ROUTES (No fake success — server verified) ---

  router.get('/payments/status', (_req, res) => {
    res.json(getPaymentGatewayStatus());
  });

  router.post('/payments/create-session', async (req, res) => {
    const provider = req.body?.provider;
    const orderNumber =
      typeof req.body?.orderNumber === 'string' ? req.body.orderNumber.trim() : '';
    const amountPkr = Number(req.body?.amountPkr);
    const customerEmail =
      typeof req.body?.customerEmail === 'string' ? req.body.customerEmail.trim() : undefined;
    const returnUrlRaw =
      typeof req.body?.returnUrl === 'string' ? req.body.returnUrl.trim() : '';

    if (!['jazzcash', 'easypaisa', 'card'].includes(provider)) {
      res.status(400).json({ error: 'Unsupported payment gateway provider.' });
      return;
    }
    if (!orderNumber || !/^MK-[A-Z0-9-]+$/i.test(orderNumber)) {
      res.status(400).json({ error: 'A valid order reference (MK-...) is required.' });
      return;
    }
    if (!Number.isFinite(amountPkr) || amountPkr <= 0 || amountPkr > 5000000) {
      res.status(400).json({ error: 'Order amount must be a valid positive PKR value.' });
      return;
    }

    const baseAppUrl = process.env.APP_URL?.trim() || 'http://localhost:3000';
    const safeReturnUrl = isSafeHttpsUrl(returnUrlRaw) ? returnUrlRaw : `${baseAppUrl}/checkout`;
    const gatewayStatus = getPaymentGatewayStatus();

    if (provider === 'jazzcash') {
      if (!gatewayStatus.jazzcash.configured) {
        res.status(503).json({
          configured: false,
          error:
            'JazzCash merchant credentials are not configured on the server yet. Please use Advance Bank Transfer or configure JAZZCASH_MERCHANT_ID, JAZZCASH_PASSWORD, and JAZZCASH_INTEGRITY_SALT.',
        });
        return;
      }

      const merchantId = process.env.JAZZCASH_MERCHANT_ID!.trim();
      const password = process.env.JAZZCASH_PASSWORD!.trim();
      const salt = process.env.JAZZCASH_INTEGRITY_SALT!.trim();
      const endpoint =
        gatewayStatus.jazzcash.environment === 'production'
          ? 'https://payments.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/'
          : 'https://sandbox.jazzcash.com.pk/CustomerPortal/transactionmanagement/merchantform/';

      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, '0');
      const txnDateTime = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
      const expiryDate = new Date(now.getTime() + 60 * 60 * 1000);
      const txnExpiry = `${expiryDate.getFullYear()}${pad(expiryDate.getMonth() + 1)}${pad(expiryDate.getDate())}${pad(expiryDate.getHours())}${pad(expiryDate.getMinutes())}${pad(expiryDate.getSeconds())}`;
      const txnRefNo = `T${Date.now()}`;
      const amountPaisa = String(Math.round(amountPkr * 100));

      const params: Record<string, string> = {
        pp_Version: '1.1',
        pp_TxnType: 'MWALLET',
        pp_Language: 'EN',
        pp_MerchantID: merchantId,
        pp_Password: password,
        pp_TxnRefNo: txnRefNo,
        pp_Amount: amountPaisa,
        pp_TxnCurrency: 'PKR',
        pp_TxnDateTime: txnDateTime,
        pp_BillReference: orderNumber,
        pp_Description: `MINAL KHAN Order ${orderNumber}`,
        pp_TxnExpiryDateTime: txnExpiry,
        pp_ReturnURL: safeReturnUrl,
      };

      const sortedKeys = Object.keys(params)
        .filter((k) => params[k] !== '')
        .sort();
      const hashInput = `${salt}&${sortedKeys.map((k) => params[k]).join('&')}`;
      params.pp_SecureHash = crypto
        .createHmac('sha256', salt)
        .update(hashInput)
        .digest('hex')
        .toUpperCase();

      res.json({
        configured: true,
        provider: 'jazzcash',
        mode: 'form_post',
        actionUrl: endpoint,
        fields: params,
        reference: txnRefNo,
      });
      return;
    }

    if (provider === 'easypaisa') {
      if (!gatewayStatus.easypaisa.configured) {
        res.status(503).json({
          configured: false,
          error:
            'Easypaisa merchant credentials are not configured on the server yet. Please use Advance Bank Transfer or configure EASYPAISA_STORE_ID and EASYPAISA_HASH_KEY.',
        });
        return;
      }

      const storeId = process.env.EASYPAISA_STORE_ID!.trim();
      const hashKey = process.env.EASYPAISA_HASH_KEY!.trim();
      const endpoint =
        gatewayStatus.easypaisa.environment === 'production'
          ? 'https://easypay.easypaisa.com.pk/easypay/Index.jsf'
          : 'https://easypaystg.easypaisa.com.pk/easypay/Index.jsf';

      const amountFormatted = amountPkr.toFixed(1);
      const mapString = `amount=${amountFormatted}&orderRefNum=${orderNumber}&postBackURL=${safeReturnUrl}&storeId=${storeId}`;
      const signature = crypto
        .createHmac('sha256', hashKey)
        .update(mapString)
        .digest('base64');

      res.json({
        configured: true,
        provider: 'easypaisa',
        mode: 'form_post',
        actionUrl: endpoint,
        fields: {
          storeId,
          orderRefNum: orderNumber,
          amount: amountFormatted,
          postBackURL: safeReturnUrl,
          merchantHashedReq: signature,
        },
        reference: orderNumber,
      });
      return;
    }

    // Visa / Mastercard via Stripe Checkout REST API
    if (!gatewayStatus.card.configured) {
      res.status(503).json({
        configured: false,
        error:
          'Online Visa/Mastercard gateway is not configured on the server yet. Please use Advance Bank Transfer or configure STRIPE_SECRET_KEY.',
      });
      return;
    }

    try {
      const secretKey = process.env.STRIPE_SECRET_KEY!.trim();
      const formBody = new URLSearchParams({
        mode: 'payment',
        success_url: `${safeReturnUrl}?gateway=card&session_id={CHECKOUT_SESSION_ID}&order=${encodeURIComponent(orderNumber)}`,
        cancel_url: `${safeReturnUrl}?gateway=card&cancelled=1&order=${encodeURIComponent(orderNumber)}`,
        client_reference_id: orderNumber,
        'line_items[0][price_data][currency]': 'pkr',
        'line_items[0][price_data][product_data][name]': `MINAL KHAN Order ${orderNumber}`,
        'line_items[0][price_data][unit_amount]': String(Math.round(amountPkr * 100)),
        'line_items[0][quantity]': '1',
      });
      if (customerEmail) {
        formBody.set('customer_email', customerEmail);
      }

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formBody.toString(),
      });

      const stripeJson = (await stripeRes.json()) as { id?: string; url?: string; error?: { message?: string } };
      if (!stripeRes.ok || !stripeJson.url) {
        res.status(502).json({
          error: stripeJson.error?.message || 'Card gateway rejected session creation.',
        });
        return;
      }

      res.json({
        configured: true,
        provider: 'card',
        mode: 'redirect',
        redirectUrl: stripeJson.url,
        reference: stripeJson.id || orderNumber,
      });
    } catch {
      res.status(502).json({ error: 'Unable to reach card payment gateway right now.' });
    }
  });

  router.post('/payments/verify', async (req, res) => {
    const provider = req.body?.provider;
    if (provider === 'card') {
      const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
      const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
      if (!secretKey) {
        res.status(503).json({ verified: false, error: 'Card gateway is not configured.' });
        return;
      }
      if (!sessionId || !/^cs_[a-zA-Z0-9_]+$/.test(sessionId)) {
        res.status(400).json({ verified: false, error: 'Invalid payment session ID.' });
        return;
      }
      try {
        const stripeRes = await fetch(
          `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
          { headers: { Authorization: `Bearer ${secretKey}` } }
        );
        const session = (await stripeRes.json()) as {
          payment_status?: string;
          client_reference_id?: string;
          amount_total?: number;
        };
        const verified = stripeRes.ok && session.payment_status === 'paid';
        res.json({
          verified,
          orderNumber: session.client_reference_id || null,
          reference: sessionId,
          status: session.payment_status || 'unknown',
        });
      } catch {
        res.status(502).json({ verified: false, error: 'Could not verify card session status.' });
      }
      return;
    }

    if (provider === 'jazzcash') {
      const salt = process.env.JAZZCASH_INTEGRITY_SALT?.trim();
      const payload = req.body?.payload;
      if (!salt || !payload || typeof payload !== 'object') {
        res.status(400).json({ verified: false, error: 'JazzCash verification payload missing or unconfigured.' });
        return;
      }
      const incomingHash = String(payload.pp_SecureHash || '').toUpperCase();
      const sortedKeys = Object.keys(payload)
        .filter((k) => k !== 'pp_SecureHash' && k.startsWith('pp_') && String(payload[k]) !== '')
        .sort();
      const hashInput = `${salt}&${sortedKeys.map((k) => String(payload[k])).join('&')}`;
      const computed = crypto.createHmac('sha256', salt).update(hashInput).digest('hex').toUpperCase();
      const hashValid = incomingHash.length > 0 && safeEqualString(incomingHash, computed);
      const codeOk = payload.pp_ResponseCode === '000';
      res.json({
        verified: hashValid && codeOk,
        orderNumber: payload.pp_BillReference || null,
        reference: payload.pp_TxnRefNo || null,
        responseCode: payload.pp_ResponseCode || null,
      });
      return;
    }

    if (provider === 'easypaisa') {
      const hashKey = process.env.EASYPAISA_HASH_KEY?.trim();
      const payload = req.body?.payload;
      if (!hashKey || !payload || typeof payload !== 'object') {
        res.status(400).json({ verified: false, error: 'Easypaisa verification payload missing or unconfigured.' });
        return;
      }
      const status = String(payload.status || '');
      const orderRef = String(payload.orderRefNumber || payload.orderRefNum || '');
      const incomingSig = String(payload.merchantHashedReq || payload.signature || '');
      const checkInput = `orderRefNum=${orderRef}&status=${status}`;
      const computedSig = crypto.createHmac('sha256', hashKey).update(checkInput).digest('base64');
      const sigOk = incomingSig.length > 0 && safeEqualString(incomingSig, computedSig);
      res.json({
        verified: sigOk && status === '0000',
        orderNumber: orderRef || null,
        reference: payload.transactionId || orderRef || null,
        status,
      });
      return;
    }

    res.status(400).json({ verified: false, error: 'Unsupported payment provider.' });
  });

  return router;
}
