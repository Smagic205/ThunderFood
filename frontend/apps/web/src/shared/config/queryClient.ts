import { CACHE_TIME, createAppQueryClient } from '@thunderfood/config';

export { CACHE_TIME };

export const appQueryClient = createAppQueryClient({
  queries: {
    staleTime: CACHE_TIME.PRODUCTS,
    gcTime: CACHE_TIME.PRODUCTS_GC,
  },
});
