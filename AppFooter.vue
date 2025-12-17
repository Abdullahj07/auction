<template>
  <footer class="bg-dark text-light py-4 mt-auto">
    <div class="container">
      <div class="d-flex flex-column align-items-center text-center">
        <h3 class="d-flex align-items-center gap-2 mb-3">
          <span class="fs-4">🔨</span>
          AuctionHub
        </h3>
        <p class="text-light small mb-0">
          &copy; {{ currentYear }} AuctionHub. All rights reserved.
        </p>
      </div>
    </div>
  </footer>
</template>

<script setup lang="ts">
import { computed } from 'vue';

const currentYear = computed(() => new Date().getFullYear());
</script>
