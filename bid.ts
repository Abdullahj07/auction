import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { BidResponse, PlaceBidRequest } from '../types/api';
import { fetchWithCsrf, createFormData } from '../utils/api';

export interface Bid {
  user: string;
  amount: number;
  bidTime: Date;
}

export const useBidStore = defineStore('bid', () => {
  const bids = ref<Bid[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  function mapBidResponse(bid: BidResponse): Bid {
    return {
      user: bid.user,
      amount: bid.amount,
      bidTime: new Date(bid.bid_time),
    };
  }

  async function fetchBids(auctionId: number): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/bid_list/${auctionId}/`);
      const data: any = await response.json();

      if (data.success && Array.isArray(data.bids)) {
        bids.value = data.bids.map(mapBidResponse);
      } else {
        throw new Error('Failed to load bids');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load bids';
      bids.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  async function placeBid(auctionId: number, request: PlaceBidRequest): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const formData = createFormData({
        amount: request.amount.toString(),
      });

      const response = await fetchWithCsrf(`/api/bid_list/${auctionId}/`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        // Refresh bids after placing a new one
        await fetchBids(auctionId);
        return true;
      } else {
        throw new Error(data.message || 'Failed to place bid');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to place bid';
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  function getHighestBid(): number {
    if (bids.value.length === 0) return 0;
    return Math.max(...bids.value.map(bid => bid.amount));
  }

  function clearError(): void {
    error.value = null;
  }

  return {
    bids,
    isLoading,
    error,
    fetchBids,
    placeBid,
    getHighestBid,
    clearError,
  };
});
