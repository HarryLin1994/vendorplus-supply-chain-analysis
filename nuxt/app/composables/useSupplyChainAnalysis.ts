import type {
  SupplyChainFilters,
  SupplyChainGraph,
  SupplyChainLink,
  SupplyChainMetrics,
  SupplyChainNode,
  SupplyChainTier,
  VendorNetworkPath,
} from '~/types/supplyChain';
import { fetchVendorNetwork } from '~/utils/api/fetchVendorNetwork';

const CENTER_ID = 'federal-government';
const CENTER_X = 500;
const CENTER_Y = 360;
const TIER_RADIUS: Record<SupplyChainTier, number> = {
  department: 145,
  prime: 245,
  subcontractor: 335,
};

const EMPTY_GRAPH: SupplyChainGraph = {
  centerName: 'US Federal Government',
  totalAwarded: 0,
  retainedByPrimes: 0,
  nodes: [],
  links: [],
};

function defaultFilters(): SupplyChainFilters {
  return {
    naicsCode: '541511',
    startDate: '2023-01-01',
    endDate: '2026-12-31',
  };
}

/**
 * Maps the routine's repeated path rows into unique graph branches.
 * prime_amt repeats once per subcontractor, so each department/prime amount
 * is counted once while sub_amt remains one edge per subcontractor path.
 */
function buildGraph(paths: VendorNetworkPath[]): SupplyChainGraph {
  if (!paths.length) return { ...EMPTY_GRAPH };

  const departmentAmounts = new Map<string, number>();
  const primeBranches = new Map<string, {
    departmentName: string;
    primeName: string;
    amount: number;
  }>();
  const subcontractBranches = new Map<string, {
    departmentName: string;
    primeName: string;
    subcontractorName: string;
    amount: number;
  }>();

  for (const path of paths) {
    const primeKey = branchKey(path.departmentName, path.primeName);
    const existingPrime = primeBranches.get(primeKey);

    if (!existingPrime || path.primeAmount > existingPrime.amount) {
      primeBranches.set(primeKey, {
        departmentName: path.departmentName,
        primeName: path.primeName,
        amount: path.primeAmount,
      });
    }

    if (path.subcontractorName) {
      const subcontractKey = branchKey(
        path.departmentName,
        path.primeName,
        path.subcontractorName,
      );
      subcontractBranches.set(subcontractKey, {
        departmentName: path.departmentName,
        primeName: path.primeName,
        subcontractorName: path.subcontractorName,
        amount: path.subcontractAmount,
      });
    }
  }

  for (const prime of primeBranches.values()) {
    departmentAmounts.set(
      prime.departmentName,
      (departmentAmounts.get(prime.departmentName) ?? 0) + prime.amount,
    );
  }

  const links: SupplyChainLink[] = [];
  const nodeDrafts: Array<Omit<SupplyChainNode, 'x' | 'y' | 'angle'>> = [];

  for (const [departmentName, amount] of departmentAmounts) {
    const departmentId = nodeId('department', departmentName);
    nodeDrafts.push({
      id: departmentId,
      name: departmentName,
      tier: 'department',
      amount,
      contracts: [...primeBranches.values()]
        .filter(prime => prime.departmentName === departmentName).length,
    });
    links.push({
      id: `${CENTER_ID}->${departmentId}`,
      sourceId: CENTER_ID,
      targetId: departmentId,
      amount,
      tier: 1,
    });
  }

  for (const [primeKey, prime] of primeBranches) {
    const departmentId = nodeId('department', prime.departmentName);
    const primeId = nodeId('prime', primeKey);
    nodeDrafts.push({
      id: primeId,
      name: prime.primeName,
      tier: 'prime',
      amount: prime.amount,
      contracts: Math.max(1, [...subcontractBranches.values()].filter(sub => (
        sub.departmentName === prime.departmentName
        && sub.primeName === prime.primeName
      )).length),
    });
    links.push({
      id: `${departmentId}->${primeId}`,
      sourceId: departmentId,
      targetId: primeId,
      amount: prime.amount,
      tier: 2,
    });
  }

  for (const [subcontractKey, subcontract] of subcontractBranches) {
    const primeKey = branchKey(
      subcontract.departmentName,
      subcontract.primeName,
    );
    const primeId = nodeId('prime', primeKey);
    const subcontractorId = nodeId('subcontractor', subcontractKey);
    nodeDrafts.push({
      id: subcontractorId,
      name: subcontract.subcontractorName,
      tier: 'subcontractor',
      amount: subcontract.amount,
      contracts: 1,
    });
    links.push({
      id: `${primeId}->${subcontractorId}`,
      sourceId: primeId,
      targetId: subcontractorId,
      amount: subcontract.amount,
      tier: 3,
    });
  }

  const nodes = positionNodes(nodeDrafts, links);
  const totalAwarded = [...departmentAmounts.values()]
    .reduce((sum, amount) => sum + amount, 0);
  const totalSubcontracted = [...subcontractBranches.values()]
    .reduce((sum, branch) => sum + branch.amount, 0);

  return {
    centerName: paths[0]?.centerHub || EMPTY_GRAPH.centerName,
    totalAwarded,
    retainedByPrimes: Math.max(0, totalAwarded - totalSubcontracted),
    nodes,
    links,
  };
}

/** Positions children around their parent branch while keeping three rings. */
function positionNodes(
  drafts: Array<Omit<SupplyChainNode, 'x' | 'y' | 'angle'>>,
  links: SupplyChainLink[],
) {
  const positioned: SupplyChainNode[] = [];
  const angles = new Map<string, number>();
  const tiers: SupplyChainTier[] = ['department', 'prime', 'subcontractor'];

  for (const tier of tiers) {
    const tierDrafts = drafts.filter(draft => draft.tier === tier);

    tierDrafts.forEach((draft, index) => {
      let angle: number;

      if (tier === 'department') {
        angle = -90 + (360 / Math.max(tierDrafts.length, 1)) * index;
      } else {
        const incoming = links.find(link => link.targetId === draft.id);
        const parentAngle = angles.get(incoming?.sourceId ?? '') ?? -90;
        const siblings = links
          .filter(link => link.sourceId === incoming?.sourceId
            && link.tier === (tier === 'prime' ? 2 : 3))
          .map(link => link.targetId);
        const siblingIndex = Math.max(0, siblings.indexOf(draft.id));
        const spread = tier === 'prime' ? 27 : 13;
        angle = parentAngle + (siblingIndex - (siblings.length - 1) / 2) * spread;
      }

      angles.set(draft.id, angle);
      const radians = angle * Math.PI / 180;
      positioned.push({
        ...draft,
        angle,
        x: CENTER_X + Math.cos(radians) * TIER_RADIUS[tier],
        y: CENTER_Y + Math.sin(radians) * TIER_RADIUS[tier],
      });
    });
  }

  return positioned;
}

function calculateMetrics(graph: SupplyChainGraph): SupplyChainMetrics {
  const primeAmounts = graph.nodes
    .filter(node => node.tier === 'prime')
    .map(node => node.amount);
  const totalPrimeAmount = primeAmounts.reduce((sum, amount) => sum + amount, 0);

  return {
    totalAwarded: graph.totalAwarded,
    organizationCount: graph.nodes.length,
    relationshipCount: graph.links.length,
    concentration: totalPrimeAmount
      ? Math.max(...primeAmounts) / totalPrimeAmount * 100
      : 0,
  };
}

/** Owns the live VendorNetwork filters, request state, and graph transformation. */
export function useSupplyChainAnalysis() {
  const filters = ref<SupplyChainFilters>(defaultFilters());
  const appliedFilters = ref<SupplyChainFilters>(defaultFilters());
  const graph = ref<SupplyChainGraph>({ ...EMPTY_GRAPH });
  const isLoading = ref(false);
  const analysisError = ref('');
  const lastUpdated = ref<Date | null>(null);
  let requestId = 0;

  const metrics = computed(() => calculateMetrics(graph.value));
  const activeFilterCount = computed(() => 3);

  async function runAnalysis() {
    const currentRequestId = ++requestId;
    analysisError.value = '';
    isLoading.value = true;

    try {
      const paths = await fetchVendorNetwork({ ...filters.value });
      if (currentRequestId !== requestId) return;

      graph.value = buildGraph(paths);
      appliedFilters.value = { ...filters.value };
      lastUpdated.value = new Date();
    } catch (error) {
      if (currentRequestId !== requestId) return;

      graph.value = { ...EMPTY_GRAPH };
      analysisError.value = error instanceof Error
        ? error.message
        : 'The vendor network could not be loaded.';
    } finally {
      if (currentRequestId === requestId) isLoading.value = false;
    }
  }

  function resetFilters() {
    filters.value = defaultFilters();
    void runAnalysis();
  }

  onMounted(() => void runAnalysis());
  onBeforeUnmount(() => { requestId += 1; });

  return {
    filters,
    appliedFilters,
    graph,
    metrics,
    activeFilterCount,
    isLoading,
    analysisError,
    lastUpdated,
    runAnalysis,
    resetFilters,
  };
}

function branchKey(...parts: string[]) {
  return parts.join('::');
}

function nodeId(tier: SupplyChainTier, branch: string) {
  return `${tier}:${branch}`;
}
