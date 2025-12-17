<template>
  <div class="container py-4">
    <!-- Loading State -->
    <div v-if="isLoading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3 text-muted">Loading auction details...</p>
    </div>

    <!-- Auction Details -->
    <div v-else-if="auction" class="row">
      <div class="col-lg-8">
        <div class="card mb-4">
          <img :src="auction.image" class="card-img-top" :alt="auction.title" />
          <div class="card-body">
            <h2 class="card-title">{{ auction.title }}</h2>
            <p class="card-text">{{ auction.description }}</p>
            <div class="row">
              <div class="col-md-6">
                <p><strong>Current Bid:</strong> ${{ auction.currentBid }}</p>
                <p><strong>Starting Price:</strong> ${{ auction.startingPrice }}</p>
              </div>
              <div class="col-md-6">
                <p><strong>Ends:</strong> {{ formatDate(auction.endDate) }}</p>
                <p><strong>Time Remaining:</strong></p>
                <div class="countdown-timer badge bg-dark text-light border p-2"
                  :class="{ 'bg-danger text-white': isEndingSoon }">
                  <span v-if="!auctionEnded">{{ countdownText }}</span>
                  <span v-else class="text-muted">Auction Ended</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Bidding Section -->
        <div v-if="!auctionEnded" class="card mb-4">
          <div class="card-header">
            <h5 class="mb-0">Place Your Bid</h5>
          </div>
          <div class="card-body">
            <div class="input-group mb-3">
              <span class="input-group-text">$</span>
              <input type="number" class="form-control" placeholder="Enter bid amount" v-model="bidAmount"
                :min="auction.currentBid + 1" />
            </div>
            <button class="btn btn-success" @click="placeBid" :disabled="!biddingStatus.canBid">
              Place Bid
            </button>
            <p v-if="!biddingStatus.canBid && biddingStatus.message" class="text-muted mt-2">
              {{ biddingStatus.message }}
            </p>
          </div>
        </div>

        <!-- Auction Ended Message -->
        <div v-else class="card mb-4 border-warning">
          <div class="card-body text-center">
            <h5 class="card-title text-warning">Auction Ended</h5>
            <p class="card-text">This auction has ended. No more bids can be placed.</p>
            <p class="mb-0"><strong>Final Bid:</strong> ${{ auction.currentBid }}</p>
          </div>
        </div>

        <!-- Q&A Section -->
        <div class="card">
          <div class="card-header">
            <h5 class="mb-0">Questions & Answers</h5>
          </div>
          <div class="card-body">
            <div v-if="!auction.questions || auction.questions.length === 0" class="text-muted">
              No questions yet. Be the first to ask!
            </div>
            <div v-else>
              <div v-for="qa in auction.questions" :key="qa.id" class="mb-3">
                <strong>Q: {{ qa.question }}</strong>
                <p class="mb-1">A: {{ qa.answer || 'Awaiting answer...' }}</p>
                <small class="text-muted">Asked by {{ qa.askedBy }} on {{ formatDate(qa.askedAt) }}</small>
                <div v-if="isSeller && !qa.answer" class="mt-2">
                  <textarea class="form-control mb-2" rows="2" :placeholder="'Answer this question...'"
                    v-model="answers[qa.id]"></textarea>
                  <button class="btn btn-sm btn-success" @click="answerQuestion(qa.id)"
                    :disabled="!answers[qa.id]?.trim()">
                    Submit Answer
                  </button>
                </div>
              </div>
            </div>
            <hr />
            <div v-if="!isSeller">
              <h6>Ask a Question</h6>
              <textarea class="form-control mb-2" rows="3" placeholder="Ask the seller a question..."
                v-model="newQuestion"></textarea>
              <button class="btn btn-primary" @click="askQuestion" :disabled="!newQuestion.trim()">
                Ask Question
              </button>
            </div>
          </div>
        </div>
      </div>

      <div class="col-lg-4">
        <!-- Sidebar with seller info -->
        <div class="card">
          <div class="card-header">
            <h6 class="mb-0">Seller Information</h6>
          </div>
          <div class="card-body">
            <p><strong>Seller:</strong> {{ auction.owner }}</p>
          </div>
        </div>
      </div>
    </div>

    <div v-else class="text-center py-5">
      <h3>Auction not found</h3>
      <router-link to="/" class="btn btn-primary">Back to Auctions</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import { useRoute } from 'vue-router';
import { useAuctionStore } from '../stores/auction';
import { useBidStore } from '../stores/bid';
import { useQuestionStore } from '../stores/question';
import { useAuthStore } from '../stores/auth';
import type { AuctionItem } from '../types/auction';

const route = useRoute();
const auctionStore = useAuctionStore();
const bidStore = useBidStore();
const questionStore = useQuestionStore();
const authStore = useAuthStore();

const auction = ref<AuctionItem | null>(null);
const bidAmount = ref<number | null>(null);
const newQuestion = ref('');
const answers = ref<Record<number, string>>({});
const countdownText = ref('');
const auctionEnded = ref(false);
const isEndingSoon = ref(false);
const isLoading = ref(true);

const biddingStatus = computed(() => {
  if (!auction.value) return { canBid: false, message: '' };

  const now = new Date();
  if (now >= auction.value.endDate) {
    return { canBid: false, message: 'This auction has ended.' };
  }

  if (!bidAmount.value) {
    return { canBid: false, message: 'Please enter a bid amount.' };
  }

  if (bidAmount.value <= auction.value.currentBid) {
    return { canBid: false, message: `Your bid must be higher than the current bid of $${auction.value.currentBid}.` };
  }

  return { canBid: true, message: '' };
});

const isSeller = computed(() => {
  return auction.value && authStore.user && auction.value.owner === authStore.user.name;
});


const updateCountdown = () => {
  if (!auction.value) return;
  const now = new Date();
  const timeLeft = auction.value.endDate.getTime() - now.getTime();

  if (timeLeft <= 0) {
    auctionEnded.value = true;
    countdownText.value = '';
    isEndingSoon.value = false;
    return;
  }

  auctionEnded.value = false;
  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
  const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

  countdownText.value = `${days}d ${hours}h ${minutes}m ${seconds}s`;
  isEndingSoon.value = days === 0 && hours < 1; // Less than 1 hour
};

onMounted(async () => {
  const id = parseInt(route.params.id as string);

  try {
    // Fetch auction details
    auction.value = await auctionStore.fetchAuctionById(id);

    if (auction.value) {
      // Fetch bids and update current bid
      await bidStore.fetchBids(id);
      const highestBid = bidStore.getHighestBid();
      if (highestBid > auction.value.currentBid) {
        auction.value.currentBid = highestBid;
      }

      // Fetch questions
      await questionStore.fetchQuestions(id);
      auction.value.questions = questionStore.questions;

      // Start countdown timer
      updateCountdown();
      const interval = setInterval(updateCountdown, 1000);
      onUnmounted(() => clearInterval(interval));
    }
  } finally {
    isLoading.value = false;
  }

  console.log(isSeller);
  
});

const placeBid = async () => {
  if (!biddingStatus.value.canBid || !bidAmount.value || !auction.value) return;

  const success = await bidStore.placeBid(auction.value.id, { amount: bidAmount.value });

  if (success) {
    auction.value.currentBid = bidAmount.value;
    bidAmount.value = null;
    alert('Bid placed successfully!');
  } else {
    alert(bidStore.error || 'Failed to place bid');
  }
};

const askQuestion = async () => {
  if (!newQuestion.value.trim() || !auction.value) return;

  const success = await questionStore.askQuestion(auction.value.id, { question: newQuestion.value });

  if (success) {
    auction.value.questions = questionStore.questions;
    newQuestion.value = '';
    alert('Question submitted successfully!');
  } else {
    alert(questionStore.error || 'Failed to submit question');
  }
};

const answerQuestion = async (questionId: number) => {
  if (!auction.value || !answers.value[questionId]?.trim()) return;

  const success = await questionStore.answerQuestion(auction.value.id, questionId, answers.value[questionId]);

  if (success) {
    auction.value.questions = questionStore.questions;
    answers.value[questionId] = '';
    alert('Answer submitted successfully!');
  } else {
    alert(questionStore.error || 'Failed to submit answer');
  }
};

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
.card-img-top {
  height: 300px;
  object-fit: cover;
}

.countdown-timer {
  font-size: 1.4rem;
  font-weight: bold;
  font-family: monospace;
  display: inline-block;
  min-width: 120px;
  text-align: center;
}
</style>