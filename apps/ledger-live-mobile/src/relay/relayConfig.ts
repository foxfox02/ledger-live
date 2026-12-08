/**
 * Relay configuration — where the p2p-relay server lives and this device's
 * identity. In dev mode the relay runs on localhost:8080; on a real iPhone
 * use the Mac's LAN IP or a VPS (see p2p-relay/README.md "from anywhere").
 */
export const RELAY_CONFIG = {
  // LAN IP of the machine running the p2p-relay server (NOT localhost — a
  // physical phone can't reach the computer via localhost). Same Wi-Fi required.
  baseUrl: "http://10.14.174.13:8080",
  deviceId: "ledger-live-mobile-injected",
  devicePublicKey: "ledger-live-mobile-injected-dev-key",
};

/** Storage keys for persisted relay state. */
export const RELAY_STORAGE_KEYS = {
  deviceId: "relay_device_id",
  devicePublicKey: "relay_device_public_key",
};
