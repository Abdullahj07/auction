import { defineStore } from 'pinia';
import { ref } from 'vue';
import type { Question } from '../types/auction';
import type { QuestionResponse, AskQuestionRequest } from '../types/api';
import { fetchWithCsrf, createFormData } from '../utils/api';

export const useQuestionStore = defineStore('question', () => {
  const questions = ref<Question[]>([]);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  function mapQuestionResponse(q: QuestionResponse): Question {
    return {
      id: q.id,
      question: q.question,
      answer: q.answer || undefined,
      askedBy: q.user,
      askedAt: new Date(q.created_at),
    };
  }

  async function fetchQuestions(auctionId: number): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await fetch(`/api/question-ans/${auctionId}/`);
      const data: any = await response.json();

      if (data.success && Array.isArray(data.questions)) {
        questions.value = data.questions.map(mapQuestionResponse);
      } else {
        throw new Error('Failed to load questions');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to load questions';
      questions.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  async function askQuestion(auctionId: number, request: AskQuestionRequest): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const formData = createFormData({
        question: request.question,
      });

      const response = await fetchWithCsrf(`/api/question-ans/${auctionId}/`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        // Refresh questions after asking a new one
        await fetchQuestions(auctionId);
        return true;
      } else {
        throw new Error(data.message || 'Failed to submit question');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to submit question';
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  async function answerQuestion(auctionId: number, questionId: number, answer: string): Promise<boolean> {
    isLoading.value = true;
    error.value = null;

    try {
      const formData = createFormData({
        q_id: questionId,
        answer: answer,
      });

      const response = await fetchWithCsrf(`/api/question-ans/${auctionId}/`, {
        method: 'POST',
        body: formData,
      });

      const data = await response.json();

      if (data.success) {
        // Refresh questions after answering
        await fetchQuestions(auctionId);
        return true;
      } else {
        throw new Error(data.message || 'Failed to submit answer');
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to submit answer';
      return false;
    } finally {
      isLoading.value = false;
    }
  }

  function clearError(): void {
    error.value = null;
  }

  return {
    questions,
    isLoading,
    error,
    fetchQuestions,
    askQuestion,
    answerQuestion,
    clearError,
  };
});
