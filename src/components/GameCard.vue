<template>
  <div class="game-card relative group" :class="cardSizeClass">
    <div
      class="absolute inset-0 rounded-2xl bg-gradient-to-br from-[#6e4bff] via-[#a87cf7] to-[#ff6ec7] opacity-0 group-hover:opacity-100 blur-md transition-all duration-300"
    />

    <div
      class="relative w-full h-full rounded-2xl overflow-hidden bg-white dark:bg-[#120f1e] border border-gray-200 dark:border-white/10 shadow-md dark:shadow-none flex flex-col"
    >
      <div class="relative flex-1 overflow-hidden">
        <img
          :src="game.banner"
          :alt="game.game_name"
          class="w-full h-full object-fill"
        />

        <div
          class="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-semibold text-white bg-black/50 dark:bg-black/50 backdrop-blur-md border border-white/20 dark:border-white/10"
        >
          {{ game.providerCode }}
        </div>

        <button
          class="absolute top-2 right-2 p-1 rounded-full bg-white/80 dark:bg-black/40 text-gray-700 dark:text-white hover:bg-white dark:hover:bg-black/60 border border-gray-200 dark:border-white/10 transition-colors z-[1] shadow-sm dark:shadow-none"
          @click.stop="handleFavorite"
          type="button"
          aria-label="Favorite"
        >
          <span class="sr-only">Toggle favorite</span>
          <svg
            v-if="favorite"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            class="text-red-500 transition-colors duration-300"
            fill="currentColor"
          >
            <path
              d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 6 4 4 6.5 4 8.04 4 9.54 4.81 10.35 6.09 11.16 4.81 12.66 4 14.2 4 16.7 4 18.7 6 18.7 8.5c0 3.78-3.4 6.86-8.55 11.53L12 21.35z"
            />
          </svg>
          <svg
            v-else
            width="18"
            height="18"
            viewBox="0 0 24 24"
            class="text-gray-700 dark:text-white transition-colors duration-300"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          >
            <path
              d="M12.1 8.64l-.1.1-.11-.11C10.14 6.82 7.4 6.5 5.5 8.28c-1.7 1.56-1.76 4.18-.14 5.83L12 21.35l6.64-7.24c1.62-1.65 1.56-4.27-.14-5.83-1.9-1.78-4.64-1.46-6.4.36z"
            />
          </svg>
        </button>

        <div
          class="absolute inset-0 bg-gradient-to-t from-black/60 dark:from-black/80 via-black/5 dark:via-black/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"
        />

        <div class="absolute inset-0 flex items-center justify-center pointer-events-none">
          <button
            class="pointer-events-auto flex items-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-[#896cef] dark:bg-[#896cef] text-white font-semibold text-xs sm:text-sm shadow-lg hover:bg-[#7d61f0] dark:hover:bg-[#7d61f0] opacity-0 group-hover:opacity-100 transition-opacity duration-300"
            type="button"
            @click.stop="emitPlay"
          >
            <svg class="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
              <path d="M8 5v14l11-7z" />
            </svg>
            <span class="hidden sm:inline">Play</span>
          </button>
        </div>
      </div>

      <div
        class="bg-white/90 dark:bg-black/60 backdrop-blur-sm px-3 py-2 flex items-center justify-between border-t border-gray-200/50 dark:border-white/5"
      >
        <span
          :class="[
            'text-gray-900 dark:text-white font-medium truncate pr-2',
            titleTextClass,
          ]"
        >
          {{ game.game_name }}
        </span>
        <span class="text-gray-600 dark:text-white/70 text-[10px] uppercase tracking-wide flex-shrink-0">
          {{ game.lang || 'EN' }}
        </span>
      </div>
    </div>
  </div>
</template>

<script>
import Vue from 'vue';
import { userFavorites } from '@/lib/api';

export default Vue.extend({
  name: 'GameCard',
  props: {
    game: {
      type: Object,
      required: true,
    },
    onPlay: {
      type: Function,
      required: true,
    },
    size: {
      type: String,
      default: 'default',
    },
  },
  data() {
    return {
      favorite: false,
    };
  },
  computed: {
    user() {
      const authUser = this.$store.getters.authUser;
      if (authUser && authUser.user) {
        return authUser.user;
      }
      return null;
    },
    cardSizeClass() {
      return this.size === 'compact'
        ? 'w-full aspect-[5/4]'
        : 'w-full max-w-[180px] sm:max-w-none aspect-[5/4]';
    },
    titleTextClass() {
      return this.size === 'compact'
        ? 'text-[10px] sm:text-[11px]'
        : 'text-[12px] md:text-sm';
    },
  },
  watch: {
    user: {
      handler() {
        this.syncFavoriteState();
      },
      immediate: true,
    },
    'game.game_code'() {
      this.syncFavoriteState();
    },
  },
  methods: {
    async handleFavorite() {
      if (!this.user) {
        this.$store.dispatch('notificationShow', {
          type: 'error',
          message: 'Please log in to manage favorites.',
        });
        return;
      }

      const token = localStorage.getItem('token');
      if (!token) {
        this.$store.dispatch('notificationShow', {
          type: 'error',
          message: 'Missing session token.',
        });
        return;
      }

      const previous = this.favorite;
      const nextFavorite = !previous;
      this.favorite = nextFavorite;

      let favorites = this.parseFavorites();
      if (nextFavorite) {
        if (!favorites.includes(this.game.game_code)) {
          favorites.push(this.game.game_code);
        }
      } else {
        favorites = favorites.filter((code) => code !== this.game.game_code);
      }

      try {
        await userFavorites(token, JSON.stringify(favorites));
      } catch (error) {
        console.error('Error updating favorites:', error);
        this.favorite = previous;
        this.$store.dispatch('notificationShow', {
          type: 'error',
          message: 'Failed to update favorites. Please try again.',
        });
      }
    },
    parseFavorites() {
      if (!this.user || !this.user.favorites) {
        return [];
      }

      try {
        const parsed = JSON.parse(this.user.favorites);
        return Array.isArray(parsed) ? parsed : [];
      } catch (error) {
        console.error('Error parsing user favorites:', error);
        return [];
      }
    },
    syncFavoriteState() {
      const favorites = this.parseFavorites();
      this.favorite = favorites.includes(this.game.game_code);
    },
    emitPlay() {
      if (this.onPlay) {
        this.onPlay(this.game.game_code, this.game.providerCode, this.game.game_name);
      }
    },
  },
});
</script>

<style scoped>
.game-card {
  transition: transform 0.2s ease;
}

.game-card:hover {
  transform: translateY(-2px);
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>

