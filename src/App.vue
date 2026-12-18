<script setup>
import { RouterLink, RouterView } from 'vue-router'
import { useBootStore } from '@/stores/bootStore'
import BootSequence from '@/components/BootSequence.vue'

const bootStore = useBootStore()
</script>

<template>
  <BootSequence v-if="bootStore.active" :key="bootStore.runId" />
  <div class="container my-4">
    <div class="text-center">
      .....
      <h1 class="header_text">Hades Cyberscreen</h1>
      <p class="lead m-0">[サイバーパンク関連ツールセット v0.1]</p>
    </div>
  </div>
  <RouterView />
</template>