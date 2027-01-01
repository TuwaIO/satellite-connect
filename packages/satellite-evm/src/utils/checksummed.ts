import { type Address, getAddress, isAddress } from 'viem';

/**
 * An address in the letters of EIP-55. The connectors of wagmi give it so. One of another author may hand over the lower
 * case its wallet answered with, which a wallet takes for no account in the text of a sign-in, and a server refuses.
 *
 * @param address - The address a connector gave.
 * @returns The same address by EIP-55; anything that is no address as it came.
 */
export function checksummed(address: Address): Address;
export function checksummed(address: Address | undefined): Address | undefined;
export function checksummed(address: Address | undefined): Address | undefined {
  return address && isAddress(address, { strict: false }) ? getAddress(address) : address;
}
