import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { AuctionItem } from '../types/auction';
import type { AuctionItemResponse, ApiResponse, CreateAuctionRequest } from '../types/api';
import { fetchWithCsrf, createFormData } from '../utils/api';

export const useAuctionStore = defineStore('auction', () => {
  const auctions = ref<AuctionItem[]>([]);
  const currentAuction = ref<AuctionItem | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  function mapAuctionResponse(item: AuctionItemResponse): AuctionItem {
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      currentBid: parseFloat(item.starting_price),
      startingPrice: parseFloat(item.starting_price),
      image: item.image_url || 'https://via.placeholder.com/300x200?text=No+Image',
      endDate: new Date(item.end_datetime),
      owner: item.owner,
      isActive: item.is_active,
      createdAt: item.created_at ? new Date(item.created_at) : undefined,
    };
  }

  async function fetchAuctions(): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await fetch('/api/auction_list/0/');
      const data: ApiResponse<AuctionItemResponse[]> = await response.json();

      if (data.success && Array.isArray(data.data)) {
        auctions.value = data.data.map(mapAuctionResponse);
      } else {
        throw new Error(data.message || 'Failed to load auctions');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load auctions';
      auctions.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  async function fetchAuctionById(id: number): Promise<AuctionItem | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/auction_list/${id}/`);
      const data: ApiResponse<AuctionItemResponse> = await response.json();

      if (data.success && data.data) {
        currentAuction.value = mapAuctionResponse(data.data);
        return currentAuction.value;
      } else {
        throw new Error(data.message || 'Auction not found');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load auction';
      currentAuction.value = null;
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function createAuction(request: CreateAuctionRequest): Promise<number | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const formData = createFormData({
        title: request.title,
        description: request.description,
        starting_price: request.starting_price.toString(),
        end_datetime: request.end_datetime,
        image: request.image,
      });

      const response = await fetchWithCsrf('/api/create-auction/', {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        return data.item_id;
      } else {
        throw new Error(data.message || 'Failed to create auction');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to create auction';
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  async function searchAuctions(query: string): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const url = query.trim() 
        ? `/api/auction_list/0/?search=${encodeURIComponent(query.trim())}`
        : '/api/auction_list/0/';
      
      const response = await fetch(url);
      const data: ApiResponse<AuctionItemResponse[]> = await response.json();

      if (data.success && Array.isArray(data.data)) {
        auctions.value = data.data.map(mapAuctionResponse);
      } else {
        throw new Error(data.message || 'Failed to search auctions');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to search auctions';
      auctions.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  function clearError(): void {
    error.value = null;
  }

  return {
    auctions,
    currentAuction,
    isLoading,
    error,
    fetchAuctions,
    fetchAuctionById,
    createAuction,
    searchAuctions,
    clearError,
  };
});
