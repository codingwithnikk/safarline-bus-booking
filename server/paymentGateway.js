import crypto from 'node:crypto';

/**
 * Resolve a dot-separated path (e.g. "data.checkout_url") from an object.
 */
export function getByPath(obj, dotPath) {
  if (!obj || !dotPath) return undefined;
  return dotPath.split('.').reduce((acc, key) => (acc && typeof acc === 'object' ? acc[key] : undefined), obj);
}

/**
 * Returns the effective payment configuration, giving environment variables
 * priority over Admin-saved settings (recommended for production secrets).
 */
export function getEffectivePaymentConfig(storedConfig = {}) {
  return {
    mode: process.env.PAYMENT_MODE || storedConfig.mode || 'sandbox',
    providerName: process.env.PAYMENT_PROVIDER_NAME || storedConfig.providerName || 'Custom Payment Page API',
    apiUrl: process.env.PAYMENT_API_URL || storedConfig.apiUrl || '',
    httpMethod: (process.env.PAYMENT_HTTP_METHOD || storedConfig.httpMethod || 'POST').toUpperCase(),
    authHeaderName: process.env.PAYMENT_AUTH_HEADER || storedConfig.authHeaderName || 'Authorization',
    authScheme: process.env.PAYMENT_AUTH_SCHEME ?? storedConfig.authScheme ?? 'Bearer',
    apiKey: process.env.PAYMENT_API_KEY || storedConfig.apiKey || '',
    webhookSecret: process.env.PAYMENT_WEBHOOK_SECRET || storedConfig.webhookSecret || '',
    checkoutUrlPath: process.env.PAYMENT_URL_PATH || storedConfig.checkoutUrlPath || 'payment_url',
    transactionIdPath: process.env.PAYMENT_TXN_PATH || storedConfig.transactionIdPath || 'transaction_id',
    payloadTemplate: storedConfig.payloadTemplate || '',
    envOverrides: {
      mode: Boolean(process.env.PAYMENT_MODE),
      apiUrl: Boolean(process.env.PAYMENT_API_URL),
      apiKey: Boolean(process.env.PAYMENT_API_KEY),
      webhookSecret: Boolean(process.env.PAYMENT_WEBHOOK_SECRET),
    },
    updatedAt: storedConfig.updatedAt,
  };
}

export function maskSecret(secret) {
  if (!secret) return '';
  if (secret.length <= 6) return '••••••';
  return `${secret.slice(0, 3)}••••••${secret.slice(-3)}`;
}

/**
 * Safely renders a JSON payload template by replacing {{token}} placeholders
 * while keeping numeric amounts as numbers when they occupy the entire value.
 */
export function renderPayloadTemplate(templateString, vars) {
  let raw = templateString;
  if (!raw || !raw.trim()) {
    return {
      order_id: vars.booking_id,
      pnr: vars.pnr,
      amount: Number(vars.amount),
      currency: vars.currency,
      customer: {
        name: vars.customer_name,
        email: vars.customer_email,
        phone: vars.customer_phone,
      },
      seats: vars.seats_array,
      return_url: vars.return_url,
      cancel_url: vars.cancel_url,
      webhook_url: vars.webhook_url,
    };
  }

  for (const [key, value] of Object.entries(vars)) {
    const token = `{{${key}}}`;
    if (key === 'amount') {
      // Replace quoted "{{amount}}" with numeric value so gateways receive a number
      raw = raw.replaceAll(`"${token}"`, String(Number(value)));
      raw = raw.replaceAll(token, String(Number(value)));
    } else if (Array.isArray(value) || (value && typeof value === 'object')) {
      const jsonVal = JSON.stringify(value);
      raw = raw.replaceAll(`"${token}"`, jsonVal);
      raw = raw.replaceAll(token, jsonVal);
    } else if (typeof value === 'string') {
      raw = raw.replaceAll(token, value.replaceAll('\\', '\\\\').replaceAll('"', '\\"'));
    } else {
      raw = raw.replaceAll(token, String(value));
    }
  }

  return JSON.parse(raw);
}

/**
 * Initiates a payment session for a booking.
 * - In "sandbox" mode, redirects to the built-in interactive hosted checkout UI.
 * - In "custom_api" mode, calls the user's configured Payment Page API endpoint.
 */
export async function createPaymentSession({ booking, bus, baseUrl, paymentConfig }) {
  const effective = getEffectivePaymentConfig(paymentConfig);
  const returnUrl = `${baseUrl}/booking/${booking.id}/status?result=return`;
  const cancelUrl = `${baseUrl}/booking/${booking.id}/status?result=cancel`;
  const webhookUrl = `${baseUrl}/api/payments/webhook`;

  if (effective.mode !== 'custom_api' || !effective.apiUrl) {
    return {
      mode: 'sandbox',
      redirectUrl: `/pay/${booking.id}`,
      externalRef: `SBX_${booking.pnr}_${Date.now().toString(36).toUpperCase()}`,
      note:
        effective.mode === 'custom_api' && !effective.apiUrl
          ? 'Custom API URL is empty — fell back to built-in sandbox payment page.'
          : 'Using built-in sandbox payment page for testing.',
    };
  }

  const vars = {
    booking_id: booking.id,
    pnr: booking.pnr,
    amount: booking.totalAmount,
    currency: booking.currency || 'INR',
    bus_name: bus?.name || 'Tour Bus',
    route: bus ? `${bus.origin} to ${bus.destination}` : '',
    seats: booking.seats.join(', '),
    seats_array: booking.seats,
    customer_name: booking.contactName,
    customer_email: booking.contactEmail,
    customer_phone: booking.contactPhone,
    return_url: returnUrl,
    cancel_url: cancelUrl,
    webhook_url: webhookUrl,
  };

  let payload;
  try {
    payload = renderPayloadTemplate(effective.payloadTemplate, vars);
  } catch (err) {
    throw new Error(`Invalid payment JSON payload template: ${err.message}`);
  }

  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };

  if (effective.apiKey && effective.authHeaderName) {
    headers[effective.authHeaderName] = effective.authScheme
      ? `${effective.authScheme} ${effective.apiKey}`.trim()
      : effective.apiKey;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  let response;
  try {
    response = await fetch(effective.apiUrl, {
      method: effective.httpMethod,
      headers,
      body: effective.httpMethod === 'GET' ? undefined : JSON.stringify(payload),
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeout);
    throw new Error(`Could not reach Payment Page API (${effective.apiUrl}): ${err.message}`);
  } finally {
    clearTimeout(timeout);
  }

  const text = await response.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(
      `Payment Page API returned non-JSON response (HTTP ${response.status}): ${text.slice(0, 200)}`
    );
  }

  if (!response.ok) {
    throw new Error(
      `Payment Page API responded with HTTP ${response.status}: ${JSON.stringify(json).slice(0, 240)}`
    );
  }

  const redirectUrl =
    getByPath(json, effective.checkoutUrlPath) ||
    json.payment_url ||
    json.checkout_url ||
    json.url ||
    getByPath(json, 'data.payment_url') ||
    getByPath(json, 'data.checkout_url') ||
    getByPath(json, 'data.url');

  if (!redirectUrl || typeof redirectUrl !== 'string') {
    throw new Error(
      `Payment Page API succeeded, but no checkout URL was found at path "${effective.checkoutUrlPath}". Response keys: ${Object.keys(json).join(', ')}`
    );
  }

  const externalRef =
    getByPath(json, effective.transactionIdPath) ||
    json.transaction_id ||
    json.order_id ||
    json.id ||
    getByPath(json, 'data.id') ||
    `EXT_${booking.pnr}`;

  return {
    mode: 'custom_api',
    redirectUrl,
    externalRef: String(externalRef),
    rawStatus: response.status,
  };
}

/**
 * Verifies an incoming webhook HMAC-SHA256 signature if a webhookSecret is configured.
 * Accepts header formats: raw hex, "sha256=<hex>".
 */
export function verifyWebhookSignature(rawBody, signatureHeader, secret) {
  if (!secret) return { verified: true, skipped: true };
  if (!signatureHeader) return { verified: false, reason: 'Missing signature header' };

  const normalized = signatureHeader.replace(/^sha256=/i, '').trim();
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

  const a = Buffer.from(normalized, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return { verified: false, reason: 'Signature length mismatch' };
  return { verified: crypto.timingSafeEqual(a, b), skipped: false };
}
