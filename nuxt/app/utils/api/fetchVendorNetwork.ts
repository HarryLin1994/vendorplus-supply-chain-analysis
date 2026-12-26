import type {
  SupplyChainFilters,
  VendorNetworkApiPath,
} from '~/types/supplyChain';
import { parseVendorNetworkResponse } from '~/utils/parseVendorNetworkResponse';

export const VENDOR_NETWORK_ENDPOINT = '/api/vendor-network';

/** Calls the live VendorNetwork endpoint and validates its flat path response. */
export async function fetchVendorNetwork(filters: SupplyChainFilters) {
  const response = await $fetch<VendorNetworkApiPath[]>(VENDOR_NETWORK_ENDPOINT, {
    method: 'POST',
    body: filters,
  });

  return parseVendorNetworkResponse(response);
}
