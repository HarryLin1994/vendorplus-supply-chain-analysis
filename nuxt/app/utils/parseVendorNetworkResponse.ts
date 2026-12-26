import type {
  VendorNetworkApiPath,
  VendorNetworkPath,
} from '~/types/supplyChain';

const NO_SUBCONTRACTOR = 'No Subcontractor Data';

/** Validates and converts the flat VendorNetwork response for graph mapping. */
export function parseVendorNetworkResponse(response: unknown): VendorNetworkPath[] {
  if (!Array.isArray(response)) {
    throw new Error('The vendor-network API returned an invalid response.');
  }

  return response.map((value, index) => parsePath(value, index));
}

function parsePath(value: unknown, index: number): VendorNetworkPath {
  const row = value && typeof value === 'object'
    ? value as Partial<VendorNetworkApiPath>
    : null;
  const primeAmount = Number(row?.prime_amt);
  const subcontractAmount = Number(row?.sub_amt);

  if (!row
    || typeof row.center_hub !== 'string'
    || typeof row.ring1_dept !== 'string'
    || typeof row.ring2_prime !== 'string'
    || typeof row.ring3_sub !== 'string'
    || !Number.isFinite(primeAmount)
    || !Number.isFinite(subcontractAmount)) {
    throw new Error(`The vendor-network API returned an invalid row at index ${index}.`);
  }

  const hasSubcontractor = row.ring3_sub !== NO_SUBCONTRACTOR
    && subcontractAmount > 0;

  return {
    centerHub: row.center_hub,
    departmentName: row.ring1_dept,
    primeName: row.ring2_prime,
    subcontractorName: hasSubcontractor ? row.ring3_sub : null,
    primeAmount,
    subcontractAmount: hasSubcontractor ? subcontractAmount : 0,
  };
}
