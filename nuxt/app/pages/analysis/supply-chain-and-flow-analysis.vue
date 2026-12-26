<template>
  <div class="min-h-[calc(100vh-153px)] bg-[#f6f9fd]">
    <div class="mx-auto max-w-390 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
      <header class="mb-6 border-b border-blue-100 pb-6">
        <div
          class="flex flex-col gap-5 xl:flex-row xl:items-end xl:justify-between"
        >
          <div class="max-w-3xl">
            <div
              class="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-blue-600"
            >
              <NuxtLink to="/analysis" class="transition hover:text-blue-800"
                >Analysis</NuxtLink
              >
              <FontAwesomeIcon
                :icon="['fas', 'chevron-right']"
                class="h-2.5 w-2.5 text-blue-300"
              />
              <span>Partner intelligence</span>
            </div>
            <h1
              class="mt-3 text-3xl font-extrabold tracking-tight text-[#081b3a] sm:text-4xl"
            >
              Supply Chain & Flow Analysis
            </h1>
            <p
              class="mt-3 max-w-2xl text-sm leading-6 text-slate-600 sm:text-base"
            >
              Trace signed federal awards from top-level departments through
              prime contractors and available subcontractor relationships.
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-3">
            <span
              class="inline-flex h-10 items-center gap-2 border border-emerald-200 bg-emerald-50 px-3 text-xs font-bold text-emerald-700"
            >
              <span class="h-2 w-2 rounded-full bg-emerald-500" />
              Live database
            </span>
            <span
              class="inline-flex h-10 items-center gap-2 border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-600"
            >
              <FontAwesomeIcon
                :icon="['fas', 'clock']"
                class="h-3.5 w-3.5 text-slate-400"
              />
              {{
                lastUpdated
                  ? `Updated ${lastUpdatedLabel}`
                  : 'Loading live network'
              }}
            </span>
            <button
              type="button"
              class="inline-flex h-10 items-center gap-2 border border-slate-300 bg-white px-4 text-sm font-semibold text-[#102542] lg:hidden"
              @click="filtersOpen = true"
            >
              <FontAwesomeIcon
                :icon="['fas', 'sliders']"
                class="h-4 w-4 text-blue-600"
              />
              Filters
              <span class="bg-blue-50 px-1.5 py-0.5 text-xs text-blue-700">{{
                activeFilterCount
              }}</span>
            </button>
          </div>
        </div>
      </header>

      <div
        class="grid gap-6 lg:grid-cols-[300px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]"
      >
        <div class="hidden lg:block">
          <div class="sticky top-24">
            <SupplyChainFilters
              v-model="filters"
              :disabled="isLoading"
              @reset="resetFilters"
              @submit="runAnalysis"
            />
            <div class="mt-4 border border-blue-100 bg-blue-50/70 p-4">
              <div class="flex gap-3">
                <FontAwesomeIcon
                  :icon="['fas', 'circle-info']"
                  class="mt-0.5 h-4 w-4 shrink-0 text-blue-600"
                />
                <p class="text-xs leading-5 text-blue-900">
                  Currently supports one NAICS code and an award signed date
                  range. Other planned filters will be updated in the future.
                </p>
              </div>
            </div>
          </div>
        </div>

        <main class="min-w-0">
          <div
            class="mb-4 flex flex-wrap items-center gap-2"
            aria-label="Applied filters"
          >
            <span
              class="mr-1 text-[10px] font-extrabold uppercase tracking-[0.15em] text-slate-400"
              >Showing</span
            >
            <span
              v-for="chip in appliedFilterChips"
              :key="chip"
              class="border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600"
              >{{ chip }}</span
            >
          </div>

          <section class="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <article
              v-for="metric in summaryMetrics"
              :key="metric.label"
              class="border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div class="flex items-center justify-between gap-3">
                <span
                  class="flex h-8 w-8 items-center justify-center"
                  :class="metric.iconClass"
                >
                  <FontAwesomeIcon
                    :icon="['fas', metric.icon]"
                    class="h-3.5 w-3.5"
                  />
                </span>
                <span
                  v-if="metric.note"
                  class="text-[9px] font-bold uppercase tracking-wider text-slate-400"
                  >{{ metric.note }}</span
                >
              </div>
              <p
                class="mt-3 text-2xl font-extrabold tracking-tight text-[#081b3a]"
              >
                {{ metric.value }}
              </p>
              <p
                class="mt-1 text-[10px] font-bold uppercase tracking-[0.12em] text-slate-500"
              >
                {{ metric.label }}
              </p>
            </article>
          </section>

          <div
            v-if="analysisError"
            class="mb-4 border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"
            role="alert"
          >
            {{ analysisError }}
          </div>

          <div class="relative">
            <div
              v-if="isLoading"
              class="absolute inset-0 z-30 flex items-center justify-center bg-[#071426]/70 backdrop-blur-sm"
            >
              <div
                class="flex items-center gap-3 border border-white/15 bg-[#0d2038] px-5 py-4 text-sm font-bold text-white shadow-2xl"
              >
                <FontAwesomeIcon
                  :icon="['fas', 'spinner']"
                  class="h-4 w-4 animate-spin text-cyan-300"
                />
                Loading vendor network…
              </div>
            </div>
            <RadialNetworkGraph :graph="graph" />
          </div>

          <section class="mt-6">
            <div class="mb-3 flex items-end justify-between gap-4">
              <div>
                <p
                  class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-600"
                >
                  Supporting analysis
                </p>
                <h2 class="mt-1 text-xl font-extrabold text-[#081b3a]">
                  Flow, share & entry barriers
                </h2>
              </div>
              <p
                class="hidden max-w-md text-right text-xs leading-5 text-slate-500 md:block"
              >
                Available views use the same live VendorNetwork response.
              </p>
            </div>

            <div
              class="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(290px,0.55fr)]"
            >
              <MoneyFlowChart :graph="graph" />
              <MarketShareDonut />
            </div>
            <div class="mt-4">
              <EfficiencyHistogram />
            </div>
          </section>
        </main>
      </div>
    </div>

    <transition name="drawer-fade">
      <div
        v-if="filtersOpen"
        class="fixed inset-0 z-50 lg:hidden"
        role="dialog"
        aria-modal="true"
        aria-label="Supply chain filters"
      >
        <button
          class="absolute inset-0 bg-slate-950/45"
          aria-label="Close filters"
          @click="filtersOpen = false"
        />
        <div
          class="absolute inset-y-0 right-0 w-full max-w-sm overflow-y-auto bg-[#f6f9fd] p-4 shadow-2xl"
        >
          <div class="mb-3 flex items-center justify-between">
            <strong class="text-sm text-[#081b3a]">Refine network</strong>
            <button
              type="button"
              class="flex h-9 w-9 items-center justify-center border border-slate-200 bg-white text-slate-500"
              aria-label="Close filters"
              @click="filtersOpen = false"
            >
              <FontAwesomeIcon :icon="['fas', 'xmark']" class="h-4 w-4" />
            </button>
          </div>
          <SupplyChainFilters
            v-model="filters"
            :disabled="isLoading"
            @reset="resetFilters"
            @submit="runMobileAnalysis"
          />
        </div>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import EfficiencyHistogram from '~/components/analysis/supply-chain/EfficiencyHistogram.vue';
import MarketShareDonut from '~/components/analysis/supply-chain/MarketShareDonut.vue';
import MoneyFlowChart from '~/components/analysis/supply-chain/MoneyFlowChart.vue';
import RadialNetworkGraph from '~/components/analysis/supply-chain/RadialNetworkGraph.vue';
import SupplyChainFilters from '~/components/analysis/supply-chain/SupplyChainFilters.vue';
import { useSupplyChainAnalysis } from '~/composables/useSupplyChainAnalysis';

useHead({ title: 'Supply Chain & Flow Analysis | Vendor+' });

const filtersOpen = ref(false);
const {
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
} = useSupplyChainAnalysis();

const lastUpdatedLabel = computed(() =>
  lastUpdated.value
    ? lastUpdated.value.toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit',
      })
    : 'just now',
);
const appliedFilterChips = computed(() => [
  `NAICS ${appliedFilters.value.naicsCode}`,
  `Award signed ${formatDate(appliedFilters.value.startDate)}–${formatDate(appliedFilters.value.endDate)}`,
]);

const summaryMetrics = computed(() => [
  {
    label: 'Federal award flow',
    value: compactCurrency(metrics.value.totalAwarded),
    icon: 'sack-dollar',
    iconClass: 'bg-blue-50 text-blue-700',
    note: 'B2G',
  },
  {
    label: 'Organizations mapped',
    value: metrics.value.organizationCount.toLocaleString(),
    icon: 'building',
    iconClass: 'bg-cyan-50 text-cyan-700',
    note: 'Network',
  },
  {
    label: 'Active relationships',
    value: metrics.value.relationshipCount.toLocaleString(),
    icon: 'share-nodes',
    iconClass: 'bg-violet-50 text-violet-700',
    note: 'Edges',
  },
  {
    label: 'Top-prime share',
    value: `${Math.round(metrics.value.concentration)}%`,
    icon: 'chart-pie',
    iconClass: 'bg-amber-50 text-amber-700',
    note: 'Award flow',
  },
]);

async function runMobileAnalysis() {
  await runAnalysis();
  filtersOpen.value = false;
}

function compactCurrency(value: number) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits: 1,
  }).format(value);
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${value}T00:00:00Z`));
}
</script>

<style scoped>
.drawer-fade-enter-active,
.drawer-fade-leave-active {
  transition: opacity 180ms ease;
}
.drawer-fade-enter-from,
.drawer-fade-leave-to {
  opacity: 0;
}
</style>
