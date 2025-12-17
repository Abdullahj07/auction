import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import type { User } from '../types/api';

export const useAuthStore = defineStore('auth', () => {
  const user = ref<User | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  const isAuthenticated = computed(() => user.value !== null);

  async function checkAuth(): Promise<void> {
    isLoading.value = true;
    error.value = null;
    
    try {
      const response = await fetch('/api/user_auth_check/');
      const data = await response.json();
      
      if (data.authenticated) {
        user.value = {
          id: 0, // API doesn't return ID yet
          email: data.email,
          name: data.name,
        };
      } else {
        user.value = null;
      }
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Failed to check authentication';
      user.value = null;
    } finally {
      isLoading.value = false;
    }
  }

  function logout(): void {
    user.value = null;
    window.location.href = '/logout/';
  }

  function setUser(userData: User): void {
    user.value = userData;
  }

  return {
    user,
    isLoading,
    error,
    isAuthenticated,
    checkAuth,
    logout,
    setUser,
  };
});
