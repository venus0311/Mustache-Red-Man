<template>
  <slot />
</template>

<script>
import { useUser } from '@/contexts/UserContext';

export default {
  name: 'UserProvider',
  provide() {
    return {
      userService: this.userService,
    };
  },
  data() {
    return {
      userService: useUser(),
    };
  },
  created() {
    if (this.userService?.checkAuth) {
      this.userService.checkAuth();
    }
  },
};
</script>

