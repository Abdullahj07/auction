<template>
  <div class="container py-4">
    <div v-if="authStore.isLoading" class="text-center py-5">
      <div class="spinner-border text-primary" role="status">
        <span class="visually-hidden">Loading...</span>
      </div>
      <p class="mt-3 text-muted">Checking authentication...</p>
    </div>

    <div v-else-if="!authStore.isAuthenticated" class="text-center py-5">
      <h3 class="text-danger">Access Denied</h3>
      <p>You must be logged in to view your profile.</p>
      <router-link to="/login" class="btn btn-primary">Login</router-link>
    </div>

    <div v-else class="row justify-content-center">
      <div class="col-lg-8">
        <div class="card">
          <div class="card-header">
            <h2 class="mb-0">My Profile</h2>
          </div>
          <div class="card-body">
            <div v-if="profileStore.isLoading && !profileStore.profile" class="text-center">
              <div class="spinner-border text-primary" role="status">
                <span class="visually-hidden">Loading profile...</span>
              </div>
              <p class="mt-2 text-muted">Loading your profile...</p>
            </div>

            <div v-else-if="profileStore.error" class="alert alert-danger">
              <p><strong>Error:</strong> {{ profileStore.error }}</p>
              <button class="btn btn-sm btn-primary" @click="profileStore.fetchProfile()">
                Try Again
              </button>
            </div>

            <div v-else-if="profile">
              <!-- Profile Display -->
              <div v-if="!isEditing" class="text-center mb-4">
                <img
                  :src="profile.image || 'https://via.placeholder.com/150x150?text=No+Image'"
                  alt="Profile Picture"
                  class="rounded-circle mb-3"
                  style="width: 150px; height: 150px; object-fit: cover;"
                />
                <h4>{{ profile.name || 'No Name' }}</h4>
                <p class="text-muted">{{ profile.email || 'No Email' }}</p>
                <p v-if="profile.dateOfBirth">
                  <strong>Date of Birth:</strong> {{ formatDate(profile.dateOfBirth) }}
                </p>
                <button class="btn btn-primary" @click="startEditing">
                  Edit Profile
                </button>
              </div>

              <!-- Edit Form -->
              <form v-else @submit.prevent="saveProfile">
                <div class="mb-3 text-center">
                  <img
                    :src="imagePreview || editForm.image || 'https://via.placeholder.com/150x150?text=No+Image'"
                    alt="Profile Picture"
                    class="rounded-circle mb-3"
                    style="width: 150px; height: 150px; object-fit: cover;"
                  />
                  <div>
                    <label for="imageFile" class="form-label">Profile Image</label>
                    <input
                      type="file"
                      class="form-control"
                      id="imageFile"
                      accept="image/*"
                      @change="handleImageChange"
                    />
                    <small class="text-muted">Select a new image file</small>
                  </div>
                </div>

                <div class="mb-3">
                  <label for="name" class="form-label">Full Name</label>
                  <input
                    type="text"
                    class="form-control"
                    id="name"
                    v-model="editForm.name"
                    required
                  />
                </div>

                <div class="mb-3">
                  <label for="email" class="form-label">Email Address</label>
                  <input
                    type="email"
                    class="form-control"
                    id="email"
                    v-model="editForm.email"
                    required
                  />
                </div>

                <div class="mb-3">
                  <label for="dateOfBirth" class="form-label">Date of Birth</label>
                  <input
                    type="date"
                    class="form-control"
                    id="dateOfBirth"
                    v-model="editForm.dateOfBirth"
                  />
                </div>

                <div class="d-flex gap-2">
                  <button type="submit" class="btn btn-success" :disabled="profileStore.isLoading">
                    <span v-if="profileStore.isLoading" class="spinner-border spinner-border-sm me-2" role="status"></span>
                    Save Changes
                  </button>
                  <button type="button" class="btn btn-secondary" @click="cancelEditing">
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, onMounted, computed, watch } from 'vue';
import { useProfileStore } from '../stores/profile';
import { useAuthStore } from '../stores/auth';

interface UserProfile {
  name: string;
  email: string;
  dateOfBirth: string;
  image: string;
}

const profileStore = useProfileStore();
const authStore = useAuthStore();

const profile = computed(() => profileStore.profile);

const isEditing = ref(false);
const editForm = reactive<Partial<UserProfile>>({
  name: '',
  email: '',
  dateOfBirth: '',
  image: '',
});
const imagePreview = ref<string | null>(null);
const newImageFile = ref<File | null>(null);

const startEditing = () => {
  if (!profile.value) return;
  editForm.name = profile.value.name;
  editForm.email = profile.value.email;
  editForm.dateOfBirth = profile.value.dateOfBirth || '';
  editForm.image = profile.value.image || '';
  imagePreview.value = null;
  newImageFile.value = null;
  isEditing.value = true;
};

const cancelEditing = () => {
  isEditing.value = false;
  imagePreview.value = null;
  newImageFile.value = null;
};

const saveProfile = async () => {
  const updateData: any = {
    name: editForm.name,
    email: editForm.email,
    dateOfBirth: editForm.dateOfBirth,
  };

  if (newImageFile.value) {
    updateData.profile_image = newImageFile.value;
  }

  const updatedProfile = await profileStore.updateProfile(updateData);

  if (updatedProfile) {
    isEditing.value = false;
    imagePreview.value = null;
    newImageFile.value = null;
    alert('Profile updated successfully!');
  } else {
    alert(profileStore.error || 'Failed to update profile');
  }
};

const handleImageChange = (event: Event) => {
  const file = (event.target as HTMLInputElement).files?.[0];
  if (file) {
    newImageFile.value = file;
    const reader = new FileReader();
    reader.onload = (e) => {
      imagePreview.value = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  } else {
    imagePreview.value = null;
    newImageFile.value = null;
  }
};

const formatDate = (dateString: string): string => {
  if (!dateString) return '';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

onMounted(() => {
  if (authStore.isAuthenticated) {
    profileStore.fetchProfile();
  }
});

watch(() => authStore.isAuthenticated, (isAuthenticated) => {
  if (isAuthenticated && !profileStore.profile) {
    profileStore.fetchProfile();
  }
});
</script>

<style scoped>
.card {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.rounded-circle {
  border: 3px solid #e9ecef;
}
</style>