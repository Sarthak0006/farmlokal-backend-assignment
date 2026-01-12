import { useInfiniteQuery } from '@tanstack/react-query';
import { api } from '../api/client';

export interface Product {
    id: number;
    name: string;
    description: string;
    price: string; // Decimal comes as string often
    category: string;
    stock: number;
    created_at: string;
}

interface FetchProductsResponse {
    data: Product[];
    nextCursor: string | null;
}

interface UseProductsParams {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    sortBy?: string;
    sortOrder?: string;
}

export const useProducts = (params: UseProductsParams) => {
    return useInfiniteQuery<FetchProductsResponse>({
        queryKey: ['products', params],
        queryFn: async ({ pageParam }) => {
            const queryParams = {
                ...params,
                cursor: pageParam,
                limit: 12,
            };

            // Remove undefined or empty string keys
            const cleanParams = Object.fromEntries(
                Object.entries(queryParams).filter(([_, v]) => v !== undefined && v !== '')
            );

            const { data } = await api.get<FetchProductsResponse>('/products', {
                params: cleanParams,
            });
            return data;
        },
        initialPageParam: undefined as string | undefined,
        getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    });
};
