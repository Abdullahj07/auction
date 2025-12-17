<template>
  <div class="container py-4">
    <div class="row justify-content-center">
      <div class="col-lg-8">
        <div class="card">
          <div class="card-header">
            <h2 class="mb-0">Create New Auction</h2>
          </div>
          <div class="card-body">
            <form @submit.prevent="createAuction">
              <div class="mb-3">
                <label for="title" class="form-label">Item Title *</label>
                <input
                  type="text"
                  class="form-control"
                  id="title"
                  v-model="auctionForm.title"
                  required
                  placeholder="Enter item title"
                />
              </div>

              <div class="mb-3">
                <label for="description" class="form-label">Description *</label>
                <textarea
                  class="form-control"
                  id="description"
                  rows="4"
                  v-model="auctionForm.description"
                  required
                  placeholder="Describe your item in detail"
                ></textarea>
              </div>

              <div class="mb-3">
                <label for="startingPrice" class="form-label">Starting Price ($) *</label>
                <input
                  type="number"
                  class="form-control"
                  id="startingPrice"
                  v-model.number="auctionForm.startingPrice"
                  min="0"
                  step="0.01"
                  required
                  placeholder="0.00"
                />
              </div>

              <div class="mb-3">
                <label for="image" class="form-label">Item Image *</label>
                <input
                  type="file"
                  class="form-control"
                  id="image"
                  accept="image/*"
                  @change="handleImageChange"
                  required
                />
                <small class="text-muted">Upload a clear photo of your item</small>
                <div v-if="imagePreview" class="mt-2">
                  <img :src="imagePreview" alt="Preview" class="img-thumbnail" style="max-width: 200px;" />
                </div>
              </div>

              <div class="row">
                <div class="col-md-6 mb-3">
                  <label for="endDate" class="form-label">Auction End Date *</label>
                  <input
                    type="date"
                    class="form-control"
                    id="endDate"
                    v-model="auctionForm.endDate"
                    :min="minDate"
                    required
                  />
                </div>
                <div class="col-md-6 mb-3">
                  <label for="endTime" class="form-label">Auction End Time *</label>
                  <input
                    type="time"
                    class="form-control"
                    id="endTime"
                    v-model="auctionForm.endTime"
                    required
                  />
                </div>
              </div>

              <div class="d-flex gap-2">
                <button type="submit" class="btn btn-success" :disabled="auctionStore.isLoading">
                  <span v-if="auctionStore.isLoading" class="spinner-border spinner-border-sm me-2" role="status"></span>
                  Create Auction
                </button>
                <router-link to="/" class="btn btn-secondary">Cancel</router-link>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { useAuctionStore } from '../stores/auction';

// Define auction form interface
interface AuctionForm {
  title: string;
  description: string;
  startingPrice: number;
  image: File | null;
  endDate: string;
  endTime: string;
}

const router = useRouter();
const auctionStore = useAuctionStore();
const imagePreview = ref<string | null>(null);

const auctionForm = reactive<AuctionForm>({
  title: '',
  description: '',
  startingPrice: 0,
  image: null,
  endDate: '',
  endTime: '',
});

const minDate = computed(() => {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return tomorrow.toISOString().split('T')[0];
});

const handleImageChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) {
    auctionForm.image = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      imagePreview.value = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  } else {
    auctionForm.image = null;
    imagePreview.value = null;
  }
};

const createAuction = async () => {
  if (!auctionForm.image) {
    alert('Please select an image for your auction.');
    return;
  }

  // Combine date and time
  const endDateTime = new Date(`${auctionForm.endDate}T${auctionForm.endTime}`);

  if (endDateTime <= new Date()) {
    alert('Auction end time must be in the future.');
    return;
  }

  const itemId = await auctionStore.createAuction({
    title: auctionForm.title,
    description: auctionForm.description,
    starting_price: auctionForm.startingPrice,
    end_datetime: endDateTime.toISOString(),
    image: auctionForm.image,
  });

  if (itemId) {
    alert('Auction created successfully!');
    router.push('/');
  } else {
    alert(auctionStore.error || 'Failed to create auction');
  }
};

onMounted(() => {
  // Set default end time to 7 days from now
  const defaultEnd = new Date();
  defaultEnd.setDate(defaultEnd.getDate() + 7);
  auctionForm.endDate = defaultEnd.toISOString().split('T')[0];
  auctionForm.endTime = '23:59';
});
</script>

<style scoped>
.card {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.img-thumbnail {
  border: 2px solid #dee2e6;
}
</style>