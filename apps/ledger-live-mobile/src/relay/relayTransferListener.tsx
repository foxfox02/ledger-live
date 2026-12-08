/**
 * RelayTransferListener — React component that keeps the relay WebSocket
 * connected, configures the broadcast interception, and refreshes the injected
 * Bitcoin account when a transfer event arrives (transfer_received /
 * transfer_confirmed), matching the APK behavior.
 */
import React, { useEffect, useRef } from "react";
import { setRelayBroadcastDeps } from "@ledgerhq/coin-bitcoin/bridge/relayBroadcast";
import { RelayClient } from "./relayClient";
import { RelaySocket, RelayEvent } from "./relaySocket";
import { RELAY_CONFIG } from "./relayConfig";

interface Props {
  /** Called when a transfer event should trigger an account refresh. */
  onTransferEvent?: (event: RelayEvent) => void;
  /** Optional override for the relay base URL (e.g. LAN IP on device). */
  baseUrl?: string;
}

export function RelayTransferListener({ onTransferEvent, baseUrl }: Props) {
  const clientRef = useRef<RelayClient | null>(null);
  const socketRef = useRef<RelaySocket | null>(null);

  useEffect(() => {
    const url = baseUrl ?? RELAY_CONFIG.baseUrl;
    const client = new RelayClient({
      baseUrl: url,
      deviceId: RELAY_CONFIG.deviceId,
      devicePublicKey: RELAY_CONFIG.devicePublicKey,
    });
    clientRef.current = client;

    // Configure the coin-bitcoin broadcast interception to route the injected
    // account's broadcasts through the relay (off-chain transfer intents).
    setRelayBroadcastDeps({
      createTransferIntent: params =>
        client.createTransferIntent({
          recipientDeviceId: RELAY_CONFIG.deviceId,
          recipientAddress: params.recipientAddress,
          amountSat: params.amountSat,
          currencyId: params.currencyId,
        }),
      buildOperation: ({ account, signedOperation, intentId }) => ({
        ...signedOperation.operation,
        id: `${account.id}-relay-${intentId}`,
        hash: intentId,
        hasFailed: false,
      }),
    });

    // Register the device so the relay knows it.
    client
      .registerDevice()
      .then(() => console.log("Relay device registered"))
      .catch(e => console.warn("Relay register failed", e));

    // Open the real-time channel.
    const socket = new RelaySocket({
      baseUrl: url,
      deviceId: RELAY_CONFIG.deviceId,
      devicePublicKey: RELAY_CONFIG.devicePublicKey,
      onEvent: event => {
        console.log("Relay event:", event.type, event.intentId);
        onTransferEvent?.(event);
      },
    });
    socket.connect();
    socketRef.current = socket;

    return () => {
      socket.close();
      socketRef.current = null;
      clientRef.current = null;
    };
  }, [baseUrl, onTransferEvent]);

  return null;
}
