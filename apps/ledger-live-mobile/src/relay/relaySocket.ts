/**
 * Relay WebSocket client — connects to the relay's real-time channel
 * (WS /api/v1/ws?deviceId=&signature=&nonce=&ts=) and emits transfer events.
 */
import { canonicalize, generateNonce, signPayload } from "./relayClient";

export type RelayEvent =
  | { type: "transfer_received"; intentId: string; amountSat: number; currencyId: string }
  | { type: "transfer_pending"; intentId: string }
  | { type: "transfer_confirmed"; intentId: string }
  | { type: "transfer_failed"; intentId: string };

export class RelaySocket {
  private ws: WebSocket | null = null;
  private baseUrl: string;
  private deviceId: string;
  private devicePublicKey: string;
  private onEvent: (e: RelayEvent) => void;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(opts: {
    baseUrl: string;
    deviceId: string;
    devicePublicKey: string;
    onEvent: (e: RelayEvent) => void;
  }) {
    this.baseUrl = opts.baseUrl;
    this.deviceId = opts.deviceId;
    this.devicePublicKey = opts.devicePublicKey;
    this.onEvent = opts.onEvent;
  }

  /** Build the authenticated WS URL (dev-mode signature in query params). */
  private buildUrl(): string {
    const nonce = generateNonce();
    const ts = String(Date.now());
    const payload = canonicalize({ deviceId: this.deviceId, nonce, ts });
    const signature = signPayload(this.devicePublicKey, payload);
    const wsBase = this.baseUrl.replace(/^http/, "ws");
    return `${wsBase}/api/v1/ws?deviceId=${encodeURIComponent(this.deviceId)}&signature=${encodeURIComponent(signature)}&nonce=${encodeURIComponent(nonce)}&ts=${encodeURIComponent(ts)}`;
  }

  connect(): void {
    try {
      this.ws = new WebSocket(this.buildUrl());
      this.ws.onopen = () => {
        console.log("Relay socket connected");
      };
      this.ws.onmessage = (msg) => {
        try {
          const data = JSON.parse(String(msg.data));
          this.onEvent(data as RelayEvent);
        } catch (e) {
          console.warn("Relay socket: bad message", e);
        }
      };
      this.ws.onclose = () => {
        console.log("Relay socket closed, reconnecting in 5s");
        this.reconnectTimer = setTimeout(() => this.connect(), 5000);
      };
      this.ws.onerror = (e) => {
        console.warn("Relay socket error", e);
      };
    } catch (e) {
      console.warn("Relay socket connect failed", e);
      this.reconnectTimer = setTimeout(() => this.connect(), 5000);
    }
  }

  close(): void {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
}
