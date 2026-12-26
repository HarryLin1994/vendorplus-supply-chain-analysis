export type SupplyChainTier = 'department' | 'prime' | 'subcontractor';

export interface VendorNetworkRequest {
  naicsCode: string;
  startDate: string;
  endDate: string;
}

/** Row shape returned by POST /api/vendor-network. */
export interface VendorNetworkApiPath {
  center_hub: string;
  ring1_dept: string;
  ring2_prime: string;
  ring3_sub: string;
  prime_amt: number;
  sub_amt: number;
}

/** Frontend-friendly form of one department -> prime -> sub path. */
export interface VendorNetworkPath {
  centerHub: string;
  departmentName: string;
  primeName: string;
  subcontractorName: string | null;
  primeAmount: number;
  subcontractAmount: number;
}

export type SupplyChainFilters = VendorNetworkRequest;

export interface SupplyChainNode {
  id: string;
  name: string;
  tier: SupplyChainTier;
  amount: number;
  contracts: number;
  x: number;
  y: number;
  angle: number;
}

export interface SupplyChainLink {
  id: string;
  sourceId: string;
  targetId: string;
  amount: number;
  tier: 1 | 2 | 3;
}

export interface SupplyChainGraph {
  centerName: string;
  totalAwarded: number;
  retainedByPrimes: number;
  nodes: SupplyChainNode[];
  links: SupplyChainLink[];
}

export interface SupplyChainMetrics {
  totalAwarded: number;
  organizationCount: number;
  relationshipCount: number;
  concentration: number;
}
