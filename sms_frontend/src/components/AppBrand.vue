<template>
  <span class="inline-flex items-center gap-2.5 text-[22px] font-extrabold tracking-tight text-slate-900" lang="en">
    <span class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600 text-white shadow-sm">
      <AcademicCapIcon class="h-7 w-7" aria-hidden="true" />
    </span>
    <span :class="{ 'sr-only': compact }">Edu<span class="text-indigo-600">Core</span></span>
  </span>
</template>

<script setup>
import { AcademicCapIcon } from '@heroicons/vue/24/solid'
defineProps({ compact: Boolean })
</script>
