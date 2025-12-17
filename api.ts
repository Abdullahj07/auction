// API Response Types

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data?: T;
}

export interface User {
  id: number;
  email: string;
  name: string;
  dateOfBirth?: string;
  image?: string;
}

export interface AuctionItemResponse {
  id: number;
  title: string;
  description: string;
  starting_price: string;
  image_url: string | null;
  end_datetime: string;
  owner: string;
  is_active?: boolean;
  created_at?: string;
}

export interface BidResponse {
  user: string;
  amount: number;
  bid_time: string;
}

export interface QuestionResponse {
  id: number;
  user: string;
  question: string;
  answer: string | null;
  created_at: string;
  answered_at: string | null;
}

export interface CreateAuctionRequest {
  title: string;
  description: string;
  starting_price: number;
  end_datetime: string;
  image: File;
}

export interface PlaceBidRequest {
  amount: number;
}

export interface AskQuestionRequest {
  question: string;
}

export interface UpdateProfileRequest {
  name?: string;
  email?: string;
  dateOfBirth?: string;
  profile_image?: File;
}
