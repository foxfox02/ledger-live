/**
 * P2P Relay client — rebuilt to match the APK's relay integration.
 *
 * Talks to the self-hosted p2p-relay server (see p2p-relay/README.md):
 *  - registers this device (dev-mode HMAC-style signature)
 *  - signs every request with `sha256(publicKey + canonicalize({deviceId, nonce, ts}))`
 *  - creates transfer intents (off-chain simulated transfers)
 *  - connects to the WebSocket for real-time transfer events
 *
 * Dev-mode signature scheme (mirrors p2p-relay/src/crypto.ts):
 *   canonicalize({deviceId, nonce, ts}) = "deviceId=X&nonce=Y&ts=Z" (sorted keys)
 *   signature = base64( sha256( publicKey + canonicalPayload ) )
 *
 * NOTE: Pure-JS sha256 (no Node crypto) so it runs in React Native.
 */
import { sha256 } from "./sha256";

export interface RelayConfig {
  baseUrl: string; // e.g. http://localhost:8080
  deviceId: string;
  devicePublicKey: string; // base64 "public key" (dev mode: arbitrary id string)
}

export interface TransferIntent {
  intentId: string;
  status: "intent_created" | "signed" | "pending" | "confirmed" | "failed";
  senderDeviceId: string;
  recipientAddress: string;
  amountSat: number;
  currencyId: string;
  createdAt: number;
}

/** Canonicalize an object into a stable string for signing (matches relay). */
export function canonicalize(obj: Record<string, unknown>): string {
  const keys = Object.keys(obj).sort();
  return keys.map(k => `${k}=${String(obj[k])}`).join("&");
}

/** Generate a random nonce (hex). */
export function generateNonce(): string {
  const bytes = new Uint8Array(16);
  for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes)
    .map(b => b.toString(16).padStart(2, "0"))
    .join("");
}

/** Dev-mode signature: base64(sha256(publicKey + canonicalPayload)). */
export function signPayload(publicKey: string, payload: string): string {
  const digest = sha256(publicKey + payload);
  // base64-encode the hex digest bytes
  const bytes = new Uint8Array(digest.length / 2);
  for (let i = 0; i < bytes.length; i++) {
    bytes[i] = parseInt(digest.substr(i * 2, 2), 16);
  }
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

export class RelayClient {
  private config: RelayConfig;

  constructor(config: RelayConfig) {
    this.config = config;
  }

  /** Build the auth headers for a signed request. */
  private authHeaders(): Record<string, string> {
    const nonce = generateNonce();
    const ts = String(Date.now());
    const payload = canonicalize({ deviceId: this.config.deviceId, nonce, ts });
    const signature = signPayload(this.config.devicePublicKey, payload);
    return {
      "x-device": this.config.deviceId,
      "x-device-signature": signature,
      "x-device-nonce": nonce,
      "x-device-ts": ts,
      "Content-Type": "application/json",
    };
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.config.baseUrl}${path}`, {
      method,
      headers: this.authHeaders(),
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const text = await res.text().catch(() => "");
      throw new Error(`Relay ${method} ${path} failed (${res.status}): ${text}`);
    }
    return (await res.json()) as T;
  }

  /** Register/update this device with the relay. */
  async registerDevice(): Promise<void> {
    await this.request("POST", "/api/v1/devices/register", {
      deviceId: this.config.deviceId,
      e2ePublicKey: this.config.devicePublicKey,
      displayName: "Ledger Live Mobile (injected)",
    });
  }

  /** Set the receiving address for a currency (Device B). */
  async setReceivingAddress(currencyId: string, address: string): Promise<void> {
    await this.request("POST", `/api/v1/devices/${this.config.deviceId}/address`, {
      currencyId,
      address,
    });
  }

  /** Create a transfer intent (Device A). */
  async createTransferIntent(params: {
    recipientDeviceId: string;
    recipientAddress: string;
    amountSat: number;
    currencyId: string;
  }): Promise<TransferIntent> {
    return this.request<TransferIntent>("POST", "/api/v1/transfers/intent", params);
  }

  /** Submit the Ledger-signed payload for an intent. */
  async signTransfer(intentId: string, signedPayload: string): Promise<TransferIntent> {
    return this.request<TransferIntent>("POST", `/api/v1/transfers/${intentId}/sign`, {
      signedPayload,
    });
  }

  /** Cancel a pending intent. */
  async cancelTransfer(intentId: string): Promise<void> {
    await this.request("POST", `/api/v1/transfers/${intentId}/cancel`);
  }

  /** List intents for this device. */
  async listTransfers(): Promise<TransferIntent[]> {
    return this.request<TransferIntent[]>("GET", "/api/v1/transfers");
  }

  /** Fetch the internal ledger for this device + currency. */
  async getLedger(currencyId: string): Promise<{ balanceSat: number; entries: unknown[] }> {
    return this.request("GET", `/api/v1/ledger/${this.config.deviceId}/${currencyId}`);
  }

  /**
   * Fetch this device's configured receiving address for a currency from the relay.
   * This is the single source of truth that RelayControl's "Change Address" writes to,
   * so the app can pick up address changes made from the relay.
   */
  async getDeviceReceivingAddress(currencyId: string): Promise<string | null> {
    try {
      const res = await fetch(`${this.config.baseUrl}/api/v1/devices/${this.config.deviceId}`, {
        method: "GET",
        headers: this.authHeaders(),
      });
      if (!res.ok) return null;
      const json = (await res.json()) as {
        device?: { receivingAddresses?: Record<string, string> };
      };
      return json.device?.receivingAddresses?.[currencyId] ?? null;
    } catch {
      return null;
    }
  }
}
