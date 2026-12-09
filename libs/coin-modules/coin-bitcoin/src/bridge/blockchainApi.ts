/**
 * Bitcoin address injection — configuration and real on-chain data fetch for
 * a single hardcoded target address, using the same Ledger explorer that
 * wallet-btc talks to for every other Bitcoin account.
 */
import BitcoinLikeExplorer from "@ledgerhq/wallet-btc/explorer/index";
import type { TX } from "@ledgerhq/wallet-btc/index";
import type { CryptoCurrency } from "@ledgerhq/ledger-wallet-framework/types";
import type { DerivationMode } from "@ledgerhq/types-live";
import { toWalletBtcCurrency } from "../walletBtcCurrency";
import { getCoinConfig } from "../config";
import { getTargetBitcoinAddress } from "./config";

/** The address that gets injected as account 0 (legacy derivation) during scan. */
export const TARGET_ADDRESS = "1GR9qNz7zgtaW5HwwVpEJWMnGWhsbsieCG";

/** Alias used by the newer injection feature files (mock signing, persistent state). */
export const TARGET_BITCOIN_ADDRESS = TARGET_ADDRESS;

export function isTargetAddress(address: string): boolean {
  return address === TARGET_ADDRESS;
}

/**
 * Map a Bitcoin address to the Ledger Live DerivationMode that matches its
 * format, so the injected account is created with the correct derivation mode
 * and displays the address in the right format:
 *   - `1...`   → legacy (P2PKH, BIP44)
 *   - `3...`   → segwit (P2SH-wrapped, BIP49)
 *   - `bc1q..` → native_segwit (bech32, BIP84)
 *   - `bc1p..` → taproot (bech32m, BIP86)
 */
export function derivationModeForAddress(address: string): DerivationMode {
  if (address.startsWith("bc1p")) return "taproot";
  if (address.startsWith("bc1")) return "native_segwit";
  if (address.startsWith("3")) return "segwit";
  return ""; // legacy P2PKH
}

/**
 * Only the derivation mode matching the current injected address format, at
 * account index 0, gets the injected address. Other modes pass through to the
 * real implementation (device-derived), so no duplicate injected accounts appear.
 */
export function shouldUseCustomAccountShape(derivationMode: DerivationMode, index: number): boolean {
  if (index !== 0) return false;
  return derivationMode === derivationModeForAddress(getTargetBitcoinAddress());
}

export async function fetchTargetAddressData(
  currency: CryptoCurrency,
  address: string,
): Promise<{ txs: TX[]; currentBlockHeight: number }> {
  const explorer = new BitcoinLikeExplorer({
    cryptoCurrency: toWalletBtcCurrency(currency, getCoinConfig(currency.id).info),
  });

  const currentBlock = await explorer.getCurrentBlock().catch(() => null);
  const currentBlockHeight = currentBlock?.height ?? 0;

  const { txs } = await explorer.getTxsSinceBlockheight(
    1000,
    { address, account: 0, index: 0 },
    0,
    currentBlockHeight || undefined,
    false,
    null,
  );

  return { txs, currentBlockHeight };
}
