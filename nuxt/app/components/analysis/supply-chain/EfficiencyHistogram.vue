<template>
  <section
    class="border border-slate-200 bg-slate-100 shadow-sm"
    aria-disabled="true"
  >
    <header class="border-b border-slate-200 px-5 py-4 opacity-60">
      <p
        class="text-[10px] font-extrabold uppercase tracking-[0.18em] text-slate-500"
      >
        Entry barrier signals
      </p>
      <h2 class="mt-1 text-base font-bold text-slate-600">
        Capital & operating efficiency
      </h2>
    </header>

    <div
      class="flex min-h-48 flex-col items-center justify-center px-6 text-center text-slate-500"
    >
      <span
        class="flex h-12 w-12 items-center justify-center rounded-full bg-slate-200"
      >
        <FontAwesomeIcon :icon="['fas', 'lock']" class="h-4 w-4" />
      </span>
      <strong class="mt-4 text-sm text-slate-600">Coming Soon</strong>
      <p class="mt-2 max-w-xl text-xs leading-5">
        Revenue, margin, employee, and capital metrics
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import { FontAwesomeIcon } from '@fortawesome/vue-fontawesome';
</script>
