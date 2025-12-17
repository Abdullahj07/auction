import { defineStore } from "pinia";
import { ref } from "vue";
import type { User, UpdateProfileRequest } from "../types/api";
import { fetchWithCsrf, createFormData } from "../utils/api";

export interface Profile extends User {
  dateOfBirth?: string;
  image?: string;
}

export const useProfileStore = defineStore("profile", () => {
  const profile = ref<Profile | null>(null);
  const isLoading = ref(false);
  const error = ref<string | null>(null);

  async function fetchProfile(): Promise<void> {
    isLoading.value = true;
    error.value = null;

    try {
      const response = await fetch("/api/profile/");
      const data: { success: boolean; profile: Profile; message?: string } =
        await response.json();

      if (data.success && data.profile) {
        profile.value = {
          id: 0,
          email: data.profile.email,
          name: data.profile.name,
          dateOfBirth: data.profile.dateOfBirth,
          image: data.profile.image,
        };
      } else {
        throw new Error(data.message || "Failed to load profile");
      }
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : "Failed to load profile";
      profile.value = null;
    } finally {
      isLoading.value = false;
    }
  }

  async function updateProfile(
    request: UpdateProfileRequest
  ): Promise<Profile | null> {
    isLoading.value = true;
    error.value = null;

    try {
      const formData = createFormData(request);

      const response = await fetchWithCsrf("/api/profile/", {
        method: "POST",
        body: formData,
      });

      const data: { success: boolean; profile: Profile; message?: string } =
        await response.json();

      if (data.success && data.profile) {
        const updatedProfile: Profile = {
          id: 0,
          email: data.profile.email,
          name: data.profile.name,
          dateOfBirth: data.profile.dateOfBirth,
          image: data.profile.image,
        };

        profile.value = updatedProfile;
        return updatedProfile;
      } else {
        throw new Error(data.message || "Failed to update profile");
      }
    } catch (err) {
      error.value =
        err instanceof Error ? err.message : "Failed to update profile";
      return null;
    } finally {
      isLoading.value = false;
    }
  }

  function clearError(): void {
    error.value = null;
  }

  return {
    profile,
    isLoading,
    error,
    fetchProfile,
    updateProfile,
    clearError,
  };
});
