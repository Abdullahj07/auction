<template>
  <div class="container py-4">
    <div class="row mb-4">
      <div class="col-12">
        <h1 class="text-center mb-4">Active Auctions</h1>
        <div class="input-group mb-3">
          <input
            type="text"
            class="form-control"
            placeholder="Search auctions..."
            v-model="searchQuery"
            @keyup.enter="performSearch"
          />
          <button class="btn btn-outline-secondary" type="button" @click="performSearch" :disabled="auctionStore.isLoading">
            <span v-if="auctionStore.isLoading" class="spinner-border spinner-border-sm me-2" role="status"></span>
            Search
          </button>
        </div>
      </div>
    </div>

    <div class="row">
      <div
        v-for="auction in auctionStore.auctions"
        :key="auction.id"
        class="col-lg-4 col-md-6 mb-4"
      >
        <div class="card h-100">
          <img :src="auction.image" class="card-img-top" :alt="auction.title" />
          <div class="card-body d-flex flex-column">
            <h5 class="card-title">{{ auction.title }}</h5>
            <p class="card-text flex-grow-1">{{ auction.description }}</p>
            <div class="mt-auto">
              <p class="mb-1"><strong>Current Bid:</strong> ${{ auction.currentBid }}</p>
              <p class="mb-1"><strong>Ends:</strong> {{ formatDate(auction.endDate) }}</p>
              <router-link :to="{ name: 'Item Detail', params: { id: auction.id } }" class="btn btn-primary w-100">
                View Details
              </router-link>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="auctionStore.auctions.length === 0 && !auctionStore.isLoading" class="text-center py-5">
      <p class="text-muted">No auctions found matching your search.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue';
import { useAuctionStore } from '../stores/auction';

const auctionStore = useAuctionStore();
const searchQuery = ref('');

// Load auctions on mount
onMounted(() => {
  auctionStore.fetchAuctions();
});

// Perform search
const performSearch = async () => {
  await auctionStore.searchAuctions(searchQuery.value);
};

// Format date for display
const formatDate = (date: Date): string => {
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};
</script>

<style scoped>
.card {
  transition: transform 0.2s;
}

.card:hover {
  transform: translateY(-5px);
}
</style>
