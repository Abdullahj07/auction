<template>
    <header class="app-header">
        <nav class="navbar navbar-expand-lg navbar-dark bg-dark">
            <div class="container">
                <router-link class="navbar-brand" :to="{ name: 'Main Page' }">
                    <span class="d-flex align-items-center gap-2">
                        <span class="logo-icon" aria-hidden>🔨</span>
                        <span class="logo-text">AuctionHub</span>
                    </span>
                </router-link>
                <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarText"
                    aria-controls="navbarText" aria-expanded="false" aria-label="Toggle navigation">
                    <span class="navbar-toggler-icon"></span>
                </button>
                <div class="collapse navbar-collapse" id="navbarText">
                    <ul class="navbar-nav me-auto mb-2 mb-lg-0">
                        <li class="nav-item">
                            <router-link class="nav-link" :to="{ name: 'Main Page' }"
                                exact-active-class="active">Browse</router-link>
                        </li>
                        <li class="nav-item">
                            <router-link class="nav-link" :to="{ name: 'Sell' }"
                                exact-active-class="active">Sell</router-link>
                        </li>
                    </ul>
                    <div class="navbar-text d-flex align-items-center gap-2">
                        <router-link class="nav-link text-light p-0" :to="{ name: 'Profile' }">Profile</router-link>
                        <button class="btn btn-outline-light btn-sm" @click="handleLogout">Logout</button>
                    </div>
                </div>
            </div>
        </nav>
    </header>
</template>

<script setup lang="ts">
import { useAuthStore } from '../stores/auth';

const authStore = useAuthStore();

const handleLogout = () => {
    authStore.logout();
};
</script>