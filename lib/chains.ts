/**
 * chains.ts — Chain registry for LiquidScout.
 *
 * LiquidScout started as Base-only. This file is the single source of truth
 * for every chain the app reads pools on: RPC URL, explorer URL builders,
 * viem chain definition, and per-chain quirks. Add a chain by:
 *
 *   1. Defining its viem chain (built-in from `viem/chains` when possible,
 *      otherwise `defineChain`).
 *   2. Adding a ChainInfo entry below.
 *   3. Everything else — wagmi config, chain switcher, useLiquidity — reads
 *      from CHAINS.
 *
 * Both currently-supported chains have Multicall3 deployed at the canonical
 * `0xca11bde05977b3631167028862be2a173976ca11` address (verified live via
 * eth_getCode on 2026-09-09), which is what viem's `multicall` helper looks
 * for by default. If you add a chain where that isn't true, override
 * `contracts.multicall3` in the viem chain definition.
 */

import { defineChain, type Chain } from 'viem';
import { base } from 'viem/chains';

/**
 * Robinhood Chain mainnet (id 4663 / hex 0x1237). Verified live:
 *   curl -s <rpc> -H 'content-type: application/json' \
 *     -d '{"jsonrpc":"2.0","id":1,"method":"eth_chainId","params":[]}'
 * Public RPC is rate-limited; docs suggest Alchemy for anything heavier.
 */
export const robinhoodChain: Chain = defineChain({
  id: 4663,
  name: 'Robinhood Chain',
  nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 },
  rpcUrls: {
    default: { http: ['https://rpc.mainnet.chain.robinhood.com'] },
  },
  blockExplorers: {
    default: {
      name: 'Blockscout',
      url: 'https://robinhoodchain.blockscout.com',
    },
  },
  contracts: {
    multicall3: {
      address: '0xca11bde05977b3631167028862be2a173976ca11',
    },
  },
});

export interface ChainInfo {
  id: number;
  /** Short slug used in URLs (?chain=base). */
  slug: string;
  /** Display name in the chain pill / switcher. */
  label: string;
  /** viem chain definition, threaded through wagmi. */
  viemChain: Chain;
  /** Env var name for a custom RPC override (optional per chain). */
  rpcEnvVar: string;
  /** Default (public) RPC when the env var isn't set. */
  defaultRpc: string;
  /** Explorer origin, no trailing slash. */
  explorerUrl: string;
  /** URL builder for an EOA/contract address. */
  addressUrl: (address: string) => string;
  /** URL builder for an ERC-20 token page. */
  tokenUrl: (address: string) => string;
  /** Short accent color for the chain pill (Tailwind-ish hex). */
  accent: string;
}

const BASE: ChainInfo = {
  id: base.id,
  slug: 'base',
  label: 'Base',
  viemChain: base,
  rpcEnvVar: 'NEXT_PUBLIC_BASE_RPC_URL',
  defaultRpc: 'https://base-rpc.publicnode.com',
  explorerUrl: 'https://basescan.org',
  addressUrl: (a) => `https://basescan.org/address/${a}`,
  tokenUrl: (a) => `https://basescan.org/token/${a}`,
  accent: '#22d3ee',
};

const ROBINHOOD: ChainInfo = {
  id: robinhoodChain.id,
  slug: 'robinhood',
  label: 'Robinhood Chain',
  viemChain: robinhoodChain,
  rpcEnvVar: 'NEXT_PUBLIC_ROBINHOOD_RPC_URL',
  defaultRpc: 'https://rpc.mainnet.chain.robinhood.com',
  explorerUrl: 'https://robinhoodchain.blockscout.com',
  addressUrl: (a) => `https://robinhoodchain.blockscout.com/address/${a}`,
  tokenUrl: (a) => `https://robinhoodchain.blockscout.com/token/${a}`,
  accent: '#a3e635',
};

export const CHAINS: ChainInfo[] = [BASE, ROBINHOOD];

export const DEFAULT_CHAIN_ID = BASE.id;

const BY_ID = new Map(CHAINS.map((c) => [c.id, c]));
const BY_SLUG = new Map(CHAINS.map((c) => [c.slug, c]));

/**
 * Resolve a chain by numeric id, slug, or `undefined` (falls back to the
 * default). Unknown ids/slugs also fall back — an invalid URL param should
 * not brick the page, and Base is always a safe interpretation.
 */
export function getChain(idOrSlug: number | string | undefined | null): ChainInfo {
  if (idOrSlug == null) return BY_ID.get(DEFAULT_CHAIN_ID)!;
  if (typeof idOrSlug === 'number') return BY_ID.get(idOrSlug) ?? BY_ID.get(DEFAULT_CHAIN_ID)!;
  const asNum = Number(idOrSlug);
  if (!Number.isNaN(asNum) && BY_ID.has(asNum)) return BY_ID.get(asNum)!;
  return BY_SLUG.get(idOrSlug) ?? BY_ID.get(DEFAULT_CHAIN_ID)!;
}

export function getRpcUrl(chainId: number): string {
  const c = getChain(chainId);
  // Only read process.env at build/serve time — Next.js inlines NEXT_PUBLIC_*.
  // Using a static object lookup would work at build time but not with the
  // dynamic env var name, so we accept the per-branch spelling.
  if (c.id === BASE.id) return process.env.NEXT_PUBLIC_BASE_RPC_URL ?? c.defaultRpc;
  if (c.id === ROBINHOOD.id) return process.env.NEXT_PUBLIC_ROBINHOOD_RPC_URL ?? c.defaultRpc;
  return c.defaultRpc;
}
