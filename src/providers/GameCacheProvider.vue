<template>
  <slot />
</template>

<script>
import { useGameCache } from '@/contexts/GameCacheContext';

export default {
  name: 'GameCacheProvider',
  provide() {
    return {
      gameCacheService: this.gameCacheService,
    };
  },
  data() {
    return {
      gameCacheService: useGameCache(),
    };
  },
};
</script>

