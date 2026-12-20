/**
 * Relay broadcast interception — when the injected account broadcasts a
 * transaction, route it through the p2p-relay as an off-chain transfer intent
 * instead of broadcasting to the real blockchain (matches the APK behavior).
 *
 * The relay client is injected by the app (mobile/desktop) so the coin package
 * stays dependency-free. If no relay is configured, broadcasts pass through
 * unchanged.
 */
import type { Account, Operation, SignedOperation } from "@ledgerhq/types-live";
import { TARGET_BITCOIN_ADDRESS } from "./blockchainApi";

export interface RelayBroadcastDeps {
  /** Create an off-chain transfer intent for the injected account. */
  createTransferIntent: (params: {
    recipientAddress: string;
    amountSat: number;
    currencyId: string;
  }) => Promise<{ intentId: string }>;
  /** Build a mock operation representing the relay transfer. */
  buildOperation: (params: {
    account: Account;
    signedOperation: SignedOperation;
    intentId: string;
  }) => Operation;
}

let relayDeps: RelayBroadcastDeps | null = null;

/** Configure the relay broadcast interception (called by the app at startup). */
export function setRelayBroadcastDeps(deps: RelayBroadcastDeps | null): void {
  relayDeps = deps;
}

/** True when this account is the injected target address. */
export function isInjectedAccount(account: Account): boolean {
  return account.freshAddress === TARGET_BITCOIN_ADDRESS;
}

/**
 * Intercept a broadcast for the injected account. Returns an Operation when
 * the relay handled it, or null to fall through to the real broadcast.
 */
export async function tryRelayBroadcast(params: {
  account: Account;
  signedOperation: SignedOperation;
}): Promise<Operation | null> {
  if (!relayDeps || !isInjectedAccount(params.account)) return null;

  const { account, signedOperation } = params;
  const recipientAddress = signedOperation.operation.recipients?.[0] ?? "";
  const amountSat = signedOperation.operation.value?.toNumber() ?? 0;

  const { intentId } = await relayDeps.createTransferIntent({
    recipientAddress,
    amountSat,
    currencyId: account.currency.id,
  });

  console.log(`Relay broadcast: intent ${intentId} created for ${amountSat} sat`);
  return relayDeps.buildOperation({ account, signedOperation, intentId });
}
