<template>
  <aside class="border border-slate-200 bg-white shadow-sm">
    <div
      class="flex items-start justify-between border-b border-slate-200 px-5 py-4"
    >
      <div>
        <p
          class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-blue-600"
        >
          Query controls
        </p>
        <h2 class="mt-1 text-lg font-bold text-[#081b3a]">
          Vendor network filters
        </h2>
      </div>
      <button
        type="button"
        class="mt-1 text-xs font-semibold text-slate-500 transition hover:text-blue-700 disabled:cursor-wait"
        :disabled="disabled"
        @click="$emit('reset')"
      >
        Reset
      </button>
    </div>

    <form class="space-y-5 p-5" @submit.prevent="$emit('submit')">
      <div>
        <label class="filter-label" for="supply-naics">NAICS code</label>
        <input
          id="supply-naics"
          v-model.trim="filters.naicsCode"
          class="filter-control"
          :disabled="disabled"
          inputmode="numeric"
          maxlength="6"
          pattern="[0-9]{6}"
          placeholder="e.g. 541511"
          required
        />
        <p class="mt-2 text-[11px] leading-4 text-slate-500">
          Enter one six-digit NAICS code.
        </p>
      </div>

      <fieldset>
        <legend class="filter-label">Award signed date range</legend>
        <div class="grid grid-cols-2 gap-2">
          <label>
            <span class="mb-1 block text-[10px] font-semibold text-slate-500"
              >Start date</span
            >
            <input
              v-model="filters.startDate"
              class="filter-control"
              :disabled="disabled"
              type="date"
              :max="filters.endDate"
              required
            />
          </label>
          <label>
            <span class="mb-1 block text-[10px] font-semibold text-slate-500"
              >End date</span
            >
            <input
              v-model="filters.endDate"
              class="filter-control"
              :disabled="disabled"
              type="date"
              :min="filters.startDate"
              required
            />
          </label>
        </div>
      </fieldset>

      <div class="border border-slate-200 bg-slate-50 p-3">
        <div class="flex items-start gap-2">
          <FontAwesomeIcon
            :icon="['fas', 'lock']"
            class="mt-0.5 h-3 w-3 shrink-0 text-slate-400"
          />
          <p class="text-[11px] leading-4 text-slate-500">Coming Soon.</p>
        </div>

        <div class="mt-4 space-y-4 opacity-70" aria-label="Unavailable filters">
          <div>
            <label class="filter-label" for="supply-year">Fiscal year</label>
            <select id="supply-year" class="filter-control" disabled>
              <option>Not available</option>
            </select>
          </div>

          <div>
            <label class="filter-label" for="supply-agency"
              >Federal agency</label
            >
            <select id="supply-agency" class="filter-control" disabled>
              <option>All federal agencies</option>
            </select>
          </div>

          <div>
            <p class="filter-label">Prime award amount</p>
            <div class="grid grid-cols-2 gap-2">
              <input
                class="filter-control"
                disabled
                placeholder="Minimum"
                aria-label="Minimum award amount unavailable"
              />
              <input
                class="filter-control"
                disabled
                placeholder="Maximum"
                aria-label="Maximum award amount unavailable"
              />
            </div>
          </div>

          <div>
            <label class="filter-label" for="supply-company"
              >Company name or UEI</label
            >
            <input
              id="supply-company"
              class="filter-control"
              disabled
              placeholder="Not available"
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        class="inline-flex h-12 w-full items-center justify-center gap-2 bg-[#2563eb] px-4 text-sm font-bold text-white shadow-[0_12px_20px_rgba(37,99,235,0.2)] transition hover:bg-[#1d4ed8] disabled:cursor-wait disabled:bg-slate-400 disabled:shadow-none"
        :disabled="disabled"
      >
        <FontAwesomeIcon
          :icon="['fas', disabled ? 'spinner' : 'diagram-project']"
          class="h-4 w-4"
          :class="{ 'animate-spin': disabled }"
        />
        {{ disabled ? 'Loading network…' : 'Map relationships' }}
      </button>
    </form>
  </aside>
</template>

<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
import type { SupplyChainFilters } from '~/types/supplyChain';

defineProps<{ disabled: boolean }>();
defineEmits<{ reset: []; submit: [] }>();
const filters = defineModel<SupplyChainFilters>({ required: true });
</script>

<style scoped>
.filter-label {
  margin-bottom: 0.5rem;
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #64748b;
}

.filter-control {
  height: 2.75rem;
  width: 100%;
  border: 1px solid #cbd5e1;
  background: #fff;
  padding-left: 0.75rem;
  padding-right: 0.75rem;
  font-size: 0.8125rem;
  color: #0f172a;
  outline: none;
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease;
}

.filter-control:focus {
  border-color: #2563eb;
  box-shadow: 0 0 0 3px #dbeafe;
}

.filter-control:disabled {
  cursor: not-allowed;
  border-color: #e2e8f0;
  background: #f1f5f9;
  color: #94a3b8;
}
</style>
