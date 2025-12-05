import Vue from 'vue';
import { fetchGameListAsync, fetchProviderListAsync } from '@/lib/api';

const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

const state = Vue.observable({
  gameCache: {},
  providerCache: {
    providers: [],
    timestamp: 0,
    loading: false,
  },
});

function isCacheValid(timestamp) {
  return Date.now() - timestamp < CACHE_DURATION;
}

async function fetchProviders() {
  const cache = state.providerCache;

  if (cache.providers.length > 0 && isCacheValid(cache.timestamp) && !cache.loading) {
    return cache.providers;
  }

  if (cache.loading) {
    return cache.providers;
  }

  cache.loading = true;

  try {
    const providers = await fetchProviderListAsync();
    const filteredProviders = Array.isArray(providers)
      ? providers.filter((provider) => provider.code !== 'SPRIBE' && provider.code !== 'INOUT')
      : [];

    cache.providers = filteredProviders;
    cache.timestamp = Date.now();
    cache.loading = false;

    return filteredProviders;
  } catch (error) {
    console.error('Error fetching providers:', error);
    cache.loading = false;
    return [];
  }
}

async function fetchGames(providerCode) {
  const cached = state.gameCache[providerCode];

  if (cached && isCacheValid(cached.timestamp) && !cached.loading) {
    return cached.games;
  }

  if (cached && cached.loading) {
    return cached.games;
  }

  Vue.set(state.gameCache, providerCode, {
    games: (cached && cached.games) || [],
    timestamp: (cached && cached.timestamp) || 0,
    loading: true,
  });

  try {
    const games = await fetchGameListAsync(providerCode);

    Vue.set(state.gameCache, providerCode, {
      games: Array.isArray(games) ? games : [],
      timestamp: Date.now(),
      loading: false,
    });

    return Array.isArray(games) ? games : [];
  } catch (error) {
    console.error(`Error fetching games for ${providerCode}:`, error);
    Vue.set(state.gameCache, providerCode, {
      games: (cached && cached.games) || [],
      timestamp: (cached && cached.timestamp) || 0,
      loading: false,
    });
    return [];
  }
}

async function fetchMultipleGames(providerCodes) {
  const results = {};
  const toFetch = [];

  providerCodes.forEach((providerCode) => {
    const cached = state.gameCache[providerCode];
    if (cached && isCacheValid(cached.timestamp) && !cached.loading) {
      results[providerCode] = cached.games;
    } else if (!cached || !cached.loading) {
      toFetch.push(providerCode);
    }
  });

  if (toFetch.length > 0) {
    try {
      const fetchPromises = toFetch.map(async (providerCode) => {
        const games = await fetchGames(providerCode);
        return { providerCode, games };
      });

      const fetchedResults = await Promise.all(fetchPromises);

      fetchedResults.forEach(({ providerCode, games }) => {
        results[providerCode] = games;
      });
    } catch (error) {
      console.error('Error fetching multiple game lists:', error);
    }
  }

  return results;
}

function clearCache() {
  Object.keys(state.gameCache).forEach((providerCode) => {
    Vue.delete(state.gameCache, providerCode);
  });

  state.providerCache.providers = [];
  state.providerCache.timestamp = 0;
  state.providerCache.loading = false;
}

function isLoading(providerCode) {
  if (providerCode) {
    const cacheEntry = state.gameCache[providerCode];
    return (cacheEntry && cacheEntry.loading) || false;
  }
  return state.providerCache.loading;
}

export function useGameCache() {
  return {
    gameCache: state.gameCache,
    providerCache: state.providerCache,
    fetchProviders,
    fetchGames,
    fetchMultipleGames,
    clearCache,
    isLoading,
  };
}

