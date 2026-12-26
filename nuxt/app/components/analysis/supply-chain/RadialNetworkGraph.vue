<template>
  <section class="overflow-hidden border border-slate-200 bg-[#071426] shadow-sm">
    <header class="flex flex-col gap-4 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="flex items-center gap-2">
          <span class="h-2 w-2 rounded-full bg-cyan-400 shadow-[0_0_10px_#22d3ee]" />
          <p class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-cyan-300">Interactive relationship map</p>
        </div>
        <h2 class="mt-1 text-lg font-bold text-white">Department-to-vendor network</h2>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <div class="flex border border-white/15 bg-white/5 p-1" role="group" aria-label="Visible network tiers">
          <button
            v-for="option in tierOptions"
            :key="option.value"
            type="button"
            class="px-3 py-1.5 text-[11px] font-bold transition"
            :class="maxTier === option.value ? 'bg-white text-slate-900' : 'text-slate-300 hover:text-white'"
            :aria-pressed="maxTier === option.value"
            @click="maxTier = option.value"
          >
            {{ option.label }}
          </button>
        </div>
        <button
          v-if="selectedNode"
          type="button"
          class="inline-flex h-9 items-center gap-2 border border-white/15 bg-white/5 px-3 text-[11px] font-bold text-slate-200 transition hover:bg-white/10"
          @click="selectedId = null"
        >
          <FontAwesomeIcon :icon="['fas', 'rotate-left']" class="h-3 w-3" />
          Clear focus
        </button>
      </div>
    </header>

    <div v-if="graph.nodes.length" class="relative">
      <div class="hidden flex-wrap gap-x-5 gap-y-2 border-b border-white/10 px-5 py-3 lg:flex" aria-label="Network legend">
        <span v-for="item in legend" :key="item.label" class="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-wider text-slate-300">
          <span class="h-2.5 w-2.5 rounded-full border" :style="{ backgroundColor: item.color, borderColor: item.border }" />
          {{ item.label }}
        </span>
        <span class="text-[10px] text-slate-500">Line width = dollar flow</span>
      </div>

      <div class="overflow-x-auto">
        <svg
          class="mx-auto block min-w-[800px]"
          viewBox="0 0 1000 720"
          role="img"
          :aria-label="`Vendor network centered on ${graph.centerName}`"
        >
          <defs>
            <radialGradient id="federal-fill">
              <stop offset="0%" stop-color="#16355a" />
              <stop offset="100%" stop-color="#071426" />
            </radialGradient>
            <filter id="node-glow" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <linearGradient id="link-department" x1="0" x2="1"><stop stop-color="#38bdf8" /><stop offset="1" stop-color="#2563eb" /></linearGradient>
            <linearGradient id="link-prime" x1="0" x2="1"><stop stop-color="#2563eb" /><stop offset="1" stop-color="#2dd4bf" /></linearGradient>
            <linearGradient id="link-subcontractor" x1="0" x2="1"><stop stop-color="#2dd4bf" /><stop offset="1" stop-color="#a78bfa" /></linearGradient>
          </defs>

          <circle cx="500" cy="360" r="145" class="tier-ring" />
          <circle v-if="maxTier >= 2" cx="500" cy="360" r="245" class="tier-ring" />
          <circle v-if="maxTier >= 3" cx="500" cy="360" r="335" class="tier-ring" />

          <g class="network-links">
            <path
              v-for="link in visibleLinks"
              :key="link.id"
              :d="linkPath(link)"
              fill="none"
              stroke-linecap="round"
              :stroke="`url(#link-${link.tier === 1 ? 'department' : link.tier === 2 ? 'prime' : 'subcontractor'})`"
              :stroke-width="linkWidth(link.amount, link.tier)"
              :class="linkClass(link)"
            />
          </g>

          <g>
            <circle cx="500" cy="360" r="91" fill="#38bdf8" opacity="0.12" filter="url(#node-glow)" />
            <circle cx="500" cy="360" r="79" fill="url(#federal-fill)" stroke="#e0f2fe" stroke-width="3" />
            <circle cx="500" cy="360" r="67" fill="none" stroke="#38bdf8" stroke-opacity="0.24" />
            <text x="500" y="327" text-anchor="middle" class="center-kicker">FEDERAL HUB</text>
            <text x="500" y="350" text-anchor="middle" class="center-name">
              <tspan x="500">{{ centerLines[0] }}</tspan>
              <tspan v-if="centerLines[1]" x="500" dy="17">{{ centerLines[1] }}</tspan>
            </text>
            <text x="500" y="397" text-anchor="middle" class="center-amount">{{ formatCompactCurrency(graph.totalAwarded) }}</text>
          </g>

          <g
            v-for="node in visibleNodes"
            :key="node.id"
            class="network-node cursor-pointer"
            :class="nodeClass(node)"
            tabindex="0"
            role="button"
            :aria-label="`${tierLabel(node.tier)} ${node.name}, ${formatCompactCurrency(node.amount)}`"
            @mouseenter="hoveredId = node.id"
            @mouseleave="hoveredId = null"
            @focus="hoveredId = node.id"
            @blur="hoveredId = null"
            @click="selectedId = selectedId === node.id ? null : node.id"
            @keydown.enter.prevent="selectedId = node.id"
            @keydown.space.prevent="selectedId = node.id"
          >
            <circle :cx="node.x" :cy="node.y" :r="nodeRadius(node) + 6" :fill="nodeColor(node.tier)" opacity="0.14" />
            <circle
              :cx="node.x"
              :cy="node.y"
              :r="nodeRadius(node)"
              :fill="nodeColor(node.tier)"
              :stroke="nodeStroke(node.tier)"
              stroke-width="2"
            />
            <text :x="nodeLabelX(node)" :y="node.y - 3" :text-anchor="node.x < 500 ? 'end' : 'start'" class="node-label">{{ shortName(node.name) }}</text>
            <text :x="nodeLabelX(node)" :y="node.y + 12" :text-anchor="node.x < 500 ? 'end' : 'start'" class="node-amount">
              {{ formatCompactCurrency(node.amount) }} · {{ node.contracts }} {{ node.contracts === 1 ? 'branch' : 'branches' }}
            </text>
          </g>
        </svg>
      </div>

      <transition name="detail-card">
        <div v-if="selectedNode" class="absolute bottom-5 left-5 z-20 w-[280px] border border-white/15 bg-[#0d2038]/95 p-4 shadow-2xl backdrop-blur">
          <div class="flex items-start justify-between gap-4">
            <div>
              <p class="text-[10px] font-extrabold uppercase tracking-[0.16em] text-cyan-300">{{ tierLabel(selectedNode.tier) }}</p>
              <h3 class="mt-1 text-sm font-bold text-white">{{ selectedNode.name }}</h3>
            </div>
            <button type="button" class="text-slate-400 hover:text-white" aria-label="Close organization details" @click="selectedId = null">
              <FontAwesomeIcon :icon="['fas', 'xmark']" class="h-4 w-4" />
            </button>
          </div>
          <dl class="mt-4 grid grid-cols-2 gap-3 border-t border-white/10 pt-3">
            <div><dt class="detail-label">Visible flow</dt><dd class="detail-value">{{ formatCompactCurrency(selectedNode.amount) }}</dd></div>
            <div><dt class="detail-label">Connections</dt><dd class="detail-value">{{ connectionCount(selectedNode.id) }}</dd></div>
            <div class="col-span-2"><dt class="detail-label">Network level</dt><dd class="detail-value">{{ tierLabel(selectedNode.tier) }}</dd></div>
          </dl>
        </div>
      </transition>
    </div>

    <div v-else class="flex min-h-[520px] flex-col items-center justify-center px-6 text-center">
      <span class="flex h-14 w-14 items-center justify-center rounded-full bg-white/5 text-slate-400">
        <FontAwesomeIcon :icon="['fas', 'diagram-project']" class="h-6 w-6" />
      </span>
      <h3 class="mt-4 text-base font-bold text-white">No relationships match these filters</h3>
      <p class="mt-2 max-w-md text-sm leading-6 text-slate-400">Try another NAICS code or widen the award signed date range.</p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import type {
  SupplyChainGraph,
  SupplyChainLink,
  SupplyChainNode,
  SupplyChainTier,
} from '~/types/supplyChain';

const CENTER_ID = 'federal-government';
const props = defineProps<{ graph: SupplyChainGraph }>();
const maxTier = ref<1 | 2 | 3>(3);
const hoveredId = ref<string | null>(null);
const selectedId = ref<string | null>(null);
const activeId = computed(() => selectedId.value ?? hoveredId.value);

const tierOptions = [
  { label: 'Departments', value: 1 as const },
  { label: '+ Primes', value: 2 as const },
  { label: 'Full network', value: 3 as const },
];
const legend = [
  { label: 'Federal department', color: '#2563eb', border: '#7dd3fc' },
  { label: 'Prime contractor', color: '#0f9f9a', border: '#5eead4' },
  { label: 'Subcontractor', color: '#7c3aed', border: '#c4b5fd' },
];

const visibleNodes = computed(() => props.graph.nodes.filter(node => tierNumber(node.tier) <= maxTier.value));
const visibleIds = computed(() => new Set(visibleNodes.value.map(node => node.id)));
const visibleLinks = computed(() => props.graph.links.filter(link => (
  link.tier <= maxTier.value
  && (link.sourceId === CENTER_ID || visibleIds.value.has(link.sourceId))
  && visibleIds.value.has(link.targetId)
)));
const selectedNode = computed(() => props.graph.nodes.find(node => node.id === selectedId.value) ?? null);
const centerLines = computed(() => splitName(props.graph.centerName));

watch(() => props.graph, () => { selectedId.value = null; }, { deep: true });

function tierNumber(tier: SupplyChainTier) {
  return tier === 'department' ? 1 : tier === 'prime' ? 2 : 3;
}

function tierLabel(tier: SupplyChainTier) {
  return tier === 'department' ? 'Federal department' : tier === 'prime' ? 'Prime contractor' : 'Subcontractor';
}

function nodeColor(tier: SupplyChainTier) {
  return tier === 'department' ? '#2563eb' : tier === 'prime' ? '#0f9f9a' : '#7c3aed';
}

function nodeStroke(tier: SupplyChainTier) {
  return tier === 'department' ? '#7dd3fc' : tier === 'prime' ? '#5eead4' : '#c4b5fd';
}

function nodeRadius(node: SupplyChainNode) {
  const tierBase = node.tier === 'department' ? 12 : node.tier === 'prime' ? 9 : 7;
  return tierBase + Math.min(6, Math.sqrt(node.amount / 10000000));
}

function nodeLabelX(node: SupplyChainNode) {
  return node.x + (node.x < 500 ? -(nodeRadius(node) + 8) : nodeRadius(node) + 8);
}

function pointFor(id: string) {
  if (id === CENTER_ID) return { x: 500, y: 360 };
  return props.graph.nodes.find(node => node.id === id) ?? { x: 500, y: 360 };
}

function linkPath(link: SupplyChainLink) {
  const source = pointFor(link.sourceId);
  const target = pointFor(link.targetId);
  const midpointX = (source.x + target.x) / 2;
  const midpointY = (source.y + target.y) / 2;
  const deltaX = target.x - source.x;
  const deltaY = target.y - source.y;
  const bend = link.tier === 1 ? 0.03 : 0.08;
  return `M ${source.x} ${source.y} Q ${midpointX - deltaY * bend} ${midpointY + deltaX * bend} ${target.x} ${target.y}`;
}

function linkWidth(amount: number, tier: number) {
  const divisor = tier === 1 ? 8000000 : tier === 2 ? 4000000 : 2000000;
  return Math.max(2, Math.min(18, amount / divisor));
}

function isConnected(link: SupplyChainLink, id: string) {
  return link.sourceId === id || link.targetId === id;
}

function linkClass(link: SupplyChainLink) {
  if (!activeId.value) return 'opacity-55';
  return isConnected(link, activeId.value) ? 'opacity-100' : 'opacity-10';
}

function nodeClass(node: SupplyChainNode) {
  if (!activeId.value) return '';
  const directlyConnected = visibleLinks.value.some(link => (
    isConnected(link, activeId.value!) && isConnected(link, node.id)
  ));
  return node.id === activeId.value || directlyConnected ? 'opacity-100' : 'opacity-25';
}

function connectionCount(id: string) {
  return props.graph.links.filter(link => isConnected(link, id)).length;
}

function splitName(name: string) {
  const words = name.split(' ');
  if (words.length <= 3) return [name];
  const splitAt = Math.ceil(words.length / 2);
  return [words.slice(0, splitAt).join(' '), words.slice(splitAt).join(' ')];
}

function shortName(name: string) {
  return name.length > 30 ? `${name.slice(0, 28)}…` : name;
}

function formatCompactCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}
</script>

<style scoped>
.tier-ring { fill: none; stroke: #94a3b8; stroke-width: 1; stroke-opacity: 0.12; stroke-dasharray: 3 8; }
.network-links path, .network-node { transition: opacity 180ms ease; }
.network-node:focus circle:nth-of-type(2) { stroke: #fff; stroke-width: 3; }
.node-label { fill: #f8fafc; font-size: 11px; font-weight: 700; }
.node-amount { fill: #94a3b8; font-size: 9px; font-weight: 600; }
.center-kicker { fill: #7dd3fc; font-size: 8px; font-weight: 800; letter-spacing: 1.6px; }
.center-name { fill: #fff; font-size: 13px; font-weight: 800; }
.center-amount { fill: #67e8f9; font-size: 17px; font-weight: 800; }
.detail-label { font-size: 9px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; color: #64748b; }
.detail-value { margin-top: 0.25rem; font-size: 0.875rem; font-weight: 700; color: #f8fafc; }
.detail-card-enter-active, .detail-card-leave-active { transition: opacity 150ms ease, transform 150ms ease; }
.detail-card-enter-from, .detail-card-leave-to { opacity: 0; transform: translateY(8px); }
</style>
