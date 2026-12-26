<template>
  <section class="border border-slate-200 bg-white shadow-sm">
    <header class="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
      <div>
        <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-600">B2G → B2B flow</p>
        <h2 class="mt-1 text-base font-bold text-[#081b3a]">Award distribution river</h2>
      </div>
      <span class="bg-blue-50 px-2.5 py-1 text-[10px] font-bold text-blue-700">{{ graph.links.length }} relationships</span>
    </header>

    <div v-if="graph.nodes.length" class="max-h-[680px] overflow-auto px-3 py-4">
      <svg
        class="min-w-[760px]"
        :viewBox="`0 0 760 ${chartHeight}`"
        role="img"
        aria-label="Award flow from the federal hub through departments and prime contractors to subcontractors"
      >
        <defs>
          <linearGradient id="river-department" x1="0" x2="1"><stop stop-color="#2563eb" stop-opacity="0.65" /><stop offset="1" stop-color="#38bdf8" stop-opacity="0.45" /></linearGradient>
          <linearGradient id="river-prime" x1="0" x2="1"><stop stop-color="#38bdf8" stop-opacity="0.42" /><stop offset="1" stop-color="#14b8a6" stop-opacity="0.52" /></linearGradient>
          <linearGradient id="river-subcontractor" x1="0" x2="1"><stop stop-color="#14b8a6" stop-opacity="0.42" /><stop offset="1" stop-color="#8b5cf6" stop-opacity="0.52" /></linearGradient>
        </defs>

        <text x="20" y="22" class="column-label">FEDERAL HUB</text>
        <text x="170" y="22" class="column-label">DEPARTMENTS</text>
        <text x="370" y="22" class="column-label">PRIME CONTRACTORS</text>
        <text x="570" y="22" class="column-label">SUBCONTRACTORS</text>

        <path
          v-for="link in departmentLinks"
          :key="link.id"
          :d="flowPath(132, chartHeight / 2, 170, nodeY(link.targetId, 'department'))"
          fill="none"
          stroke="url(#river-department)"
          stroke-linecap="round"
          :stroke-width="flowWidth(link.amount, 28)"
        />
        <path
          v-for="link in primeLinks"
          :key="link.id"
          :d="flowPath(320, nodeY(link.sourceId, 'department'), 370, nodeY(link.targetId, 'prime'))"
          fill="none"
          stroke="url(#river-prime)"
          stroke-linecap="round"
          :stroke-width="flowWidth(link.amount, 20)"
        />
        <path
          v-for="link in subcontractorLinks"
          :key="link.id"
          :d="flowPath(520, nodeY(link.sourceId, 'prime'), 570, nodeY(link.targetId, 'subcontractor'))"
          fill="none"
          stroke="url(#river-subcontractor)"
          stroke-linecap="round"
          :stroke-width="flowWidth(link.amount, 14)"
        />

        <g>
          <rect x="20" :y="chartHeight / 2 - 36" width="112" height="72" rx="2" fill="#0f2b52" />
          <text x="76" :y="chartHeight / 2 - 10" text-anchor="middle" class="node-kicker">TOTAL AWARDED</text>
          <text x="76" :y="chartHeight / 2 + 14" text-anchor="middle" class="buyer-amount">{{ compactCurrency(graph.totalAwarded) }}</text>
        </g>

        <g v-for="node in departmentNodes" :key="node.id">
          <rect x="170" :y="nodeY(node.id, 'department') - 19" width="150" height="38" rx="2" fill="#eff6ff" stroke="#bfdbfe" />
          <text x="180" :y="nodeY(node.id, 'department') - 3" class="flow-node-name">{{ shortName(node.name) }}</text>
          <text x="180" :y="nodeY(node.id, 'department') + 11" class="flow-node-amount">{{ compactCurrency(node.amount) }}</text>
        </g>

        <g v-for="node in primeNodes" :key="node.id">
          <rect x="370" :y="nodeY(node.id, 'prime') - 19" width="150" height="38" rx="2" fill="#f0fdfa" stroke="#99f6e4" />
          <text x="380" :y="nodeY(node.id, 'prime') - 3" class="flow-node-name">{{ shortName(node.name) }}</text>
          <text x="380" :y="nodeY(node.id, 'prime') + 11" class="flow-node-amount prime-amount">{{ compactCurrency(node.amount) }}</text>
        </g>

        <g v-for="node in subcontractorNodes" :key="node.id">
          <rect x="570" :y="nodeY(node.id, 'subcontractor') - 16" width="150" height="32" rx="2" fill="#f5f3ff" stroke="#ddd6fe" />
          <text x="580" :y="nodeY(node.id, 'subcontractor') + 3" class="flow-node-name">{{ shortName(node.name) }}</text>
        </g>

        <g v-if="!subcontractorNodes.length">
          <rect x="570" :y="chartHeight / 2 - 31" width="150" height="62" rx="2" fill="#f8fafc" stroke="#cbd5e1" stroke-dasharray="4 4" />
          <text x="645" :y="chartHeight / 2 - 5" text-anchor="middle" class="empty-node">NO SUBAWARD ROWS</text>
          <text x="645" :y="chartHeight / 2 + 13" text-anchor="middle" class="empty-node-detail">returned for this query</text>
        </g>
      </svg>
    </div>

    <div v-else class="flex h-[330px] items-center justify-center text-sm text-slate-500">No flow data for this query.</div>

    <footer class="grid grid-cols-2 border-t border-slate-100 bg-slate-50/70">
      <div class="border-r border-slate-100 px-5 py-3">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Retained at prime level</p>
        <p class="mt-1 text-sm font-extrabold text-[#081b3a]">{{ compactCurrency(graph.retainedByPrimes) }}</p>
      </div>
      <div class="px-5 py-3">
        <p class="text-[10px] font-bold uppercase tracking-wider text-slate-500">Reported subaward flow</p>
        <p class="mt-1 text-sm font-extrabold text-violet-700">{{ compactCurrency(graph.totalAwarded - graph.retainedByPrimes) }}</p>
      </div>
    </footer>
  </section>
</template>

<script setup lang="ts">
import type {
  SupplyChainGraph,
  SupplyChainTier,
} from '~/types/supplyChain';

const props = defineProps<{ graph: SupplyChainGraph }>();
const departmentNodes = computed(() => props.graph.nodes.filter(node => node.tier === 'department'));
const primeNodes = computed(() => props.graph.nodes.filter(node => node.tier === 'prime'));
const subcontractorNodes = computed(() => props.graph.nodes.filter(node => node.tier === 'subcontractor'));
const departmentLinks = computed(() => props.graph.links.filter(link => link.tier === 1));
const primeLinks = computed(() => props.graph.links.filter(link => link.tier === 2));
const subcontractorLinks = computed(() => props.graph.links.filter(link => link.tier === 3));
const chartHeight = computed(() => Math.max(
  360,
  departmentNodes.value.length * 70 + 60,
  primeNodes.value.length * 48 + 60,
  subcontractorNodes.value.length * 38 + 60,
));

function nodesForTier(tier: SupplyChainTier) {
  return tier === 'department'
    ? departmentNodes.value
    : tier === 'prime'
      ? primeNodes.value
      : subcontractorNodes.value;
}

function nodeY(id: string, tier: SupplyChainTier) {
  const nodes = nodesForTier(tier);
  const index = Math.max(0, nodes.findIndex(node => node.id === id));
  const availableHeight = chartHeight.value - 90;
  return 50 + index * (availableHeight / Math.max(nodes.length - 1, 1));
}

function flowPath(startX: number, startY: number, endX: number, endY: number) {
  const midpoint = (startX + endX) / 2;
  return `M ${startX} ${startY} C ${midpoint} ${startY}, ${midpoint} ${endY}, ${endX} ${endY}`;
}

function flowWidth(amount: number, maximum: number) {
  return Math.max(2, Math.min(maximum, amount / Math.max(props.graph.totalAwarded, 1) * 80));
}

function shortName(name: string) {
  return name.length > 23 ? `${name.slice(0, 21)}…` : name;
}

function compactCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}
</script>

<style scoped>
.column-label { fill: #94a3b8; font-size: 8px; font-weight: 800; letter-spacing: 1.2px; }
.node-kicker { fill: #7dd3fc; font-size: 7px; font-weight: 800; letter-spacing: 0.8px; }
.buyer-amount { fill: #fff; font-size: 16px; font-weight: 800; }
.flow-node-name { fill: #0f172a; font-size: 9px; font-weight: 700; }
.flow-node-amount { fill: #2563eb; font-size: 8px; font-weight: 700; }
.prime-amount { fill: #0f766e; }
.empty-node { fill: #64748b; font-size: 8px; font-weight: 800; letter-spacing: 0.8px; }
.empty-node-detail { fill: #94a3b8; font-size: 8px; font-weight: 600; }
</style>
