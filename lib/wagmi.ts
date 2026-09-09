/**
 * wagmi config — read-only public clients for every chain LiquidScout tracks.
 *
 * LiquidScout doesn't need wallet connections for the MVP (it's a view-only
 * analytics dashboard), but we still use wagmi so `useWatchContractEvent`
 * (and its per-chain client lookup via `usePublicClient({ chainId })`) is
 * available for push-driven refreshes.
 *
 * Chains come from `lib/chains.ts` — adding a new one there flows through
 * automatically. Each chain's RPC is overridable via a NEXT_PUBLIC_ env var
 * (see `getRpcUrl`), because public RPCs rate-limit fetchPoolTicks's
 * multicall bursts fairly aggressively.
 */

import { http, createConfig } from 'wagmi';
import { CHAINS, getRpcUrl } from './chains';

// Cast is safe: CHAINS is a static list with at least one entry (Base).
const chains = CHAINS.map((c) => c.viemChain) as unknown as readonly [
  (typeof CHAINS)[number]['viemChain'],
  ...(typeof CHAINS)[number]['viemChain'][],
];

const transports = Object.fromEntries(
  CHAINS.map((c) => [c.id, http(getRpcUrl(c.id), { batch: true })]),
) as Record<number, ReturnType<typeof http>>;

export const wagmiConfig = createConfig({
  chains,
  transports,
  ssr: true,
});

declare module 'wagmi' {
  interface Register {
    config: typeof wagmiConfig;
  }
}
