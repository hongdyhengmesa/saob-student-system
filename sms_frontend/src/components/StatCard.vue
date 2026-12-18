<template>
  <div class="stat-card group relative overflow-hidden rounded-2xl border border-gray-100 bg-white p-4 md:p-5">
    <!-- Soft accent glow -->
    <div
      class="pointer-events-none absolute -right-8 -top-8 h-24 w-24 rounded-full opacity-[0.08] transition-transform duration-500 group-hover:scale-125"
      :style="{ background: accent }"
    ></div>

    <div class="relative z-10">
      <div class="flex items-start justify-between gap-3">
        <div
          class="stat-icon flex h-10 w-10 items-center justify-center rounded-xl md:h-11 md:w-11"
          :style="{ background: bgLight }"
        >
          <component :is="icon" class="h-5 w-5" :style="{ color: accent }" />
        </div>

        <span
          v-if="badge"
          class="inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide"
          :style="{ background: bgLight, color: accent }"
        >
          {{ badge }}
        </span>
      </div>

      <p class="stat-value mt-3 text-2xl font-extrabold leading-none text-gray-900 md:text-3xl">
        {{ value }}
      </p>

      <p class="stat-label mt-1.5 text-xs font-semibold text-gray-500 md:text-sm">
        {{ label }}
      </p>

      <p v-if="trend" class="stat-trend mt-2.5 flex items-center gap-1.5 text-[10px] font-medium text-gray-400 md:text-xs">
        <span
          class="inline-block h-1.5 w-1.5 flex-shrink-0 rounded-full"
          :style="{ background: accent }"
        ></span>
        <span class="truncate">{{ trend }}</span>
      </p>
    </div>
  </div>
</template>

<script setup>
defineProps({
  icon: Object,
  value: [String, Number],
  label: String,
  trend: String,
  /** Retained for backwards compatibility with existing callers. */
  trendUp: { type: Boolean, default: true },
  /** Optional pill shown in the top-right corner (e.g. "Today"). */
  badge: { type: String, default: '' },
  accent: { type: String, default: '#6366f1' },
  bgLight: { type: String, default: '#eef2ff' },
})
</script>

<style scoped>
.stat-card {
  transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1),
    box-shadow 0.25s cubic-bezier(0.4, 0, 0.2, 1),
    border-color 0.25s ease;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}

.stat-card:hover {
  transform: translateY(-3px);
  border-color: #e5e7eb;
  box-shadow: 0 18px 35px -18px rgba(15, 23, 42, 0.22);
}

.stat-icon {
  transition: transform 0.25s ease;
}

.group:hover .stat-icon {
  transform: scale(1.06);
}

.stat-value {
  letter-spacing: -0.025em;
  font-variant-numeric: tabular-nums;
}
</style>
