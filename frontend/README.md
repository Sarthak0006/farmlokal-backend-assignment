# FarmLokal - Frontend

Modern, performant React application built with Vite, featuring real-time data streaming, infinite scroll, and advanced UX patterns.

-   **Main Documentation**: [../README.md](../README.md)
-   **Backend Documentation**: [../backend/README.md](../backend/README.md)

## ⚡ Tech Stack

| Technology | Version | Purpose |
|------------|---------|---------|
| **React** | 19.2 | UI library |
| **Vite** | 7.2 | Build tool with HMR |
| **TypeScript** | 5.9 | Type safety |
| **TailwindCSS** | 4.1 | Utility-first styling |
| **shadcn/ui** | Latest | Accessible component primitives |
| **TanStack Query** | 5.90 | Server state management |
| **Axios** | 1.13 | HTTP client |
| **Lucide React** | 0.562 | Icon library |
| **React Router** | 7.12 | Client-side routing |
| **react-intersection-observer** | 10.0 | Scroll detection |

## 🚀 Key Features & Implementation

### 1. Infinite Scroll with Cursor Pagination

**File**: `src/hooks/useProducts.ts`, `src/pages/ProductListing.tsx`

**Implementation**:
```typescript
const { ref, inView } = useInView();

useEffect(() => {
    if (inView && hasNextPage) {
        fetchNextPage(); // TanStack Query loads next page
    }
}, [inView]);
```

**Benefits**:
- Seamlessly navigate 1M+ products
- Loads data only when needed
- Uses `nextCursor` from backend for efficient pagination

### 2. Shimmer Loading (Skeleton Screens)

**File**: `src/components/ProductSkeleton.tsx`

**Pattern**: Shows content shape while loading instead of generic spinners

```tsx
<div className="animate-pulse">
    <div className="h-48 bg-muted rounded-t-lg" />
    <div className="h-4 bg-muted rounded w-3/4 mt-4" />
</div>
```

**Benefits**:
- **Perceived Performance**: Users see layout immediately
- **Reduced Anxiety**: Clear indication that content is loading
- **Modern UX**: Matches patterns from major platforms

### 3. Debounced Search Inputs

**File**: `src/hooks/useDebounce.ts`, `src/pages/ProductListing.tsx`

**Implementation**:
```typescript
const debouncedSearch = useDebounce(search, 500);
```

**Benefits**:
- Reduces API calls (only fires after 500ms of inactivity)
- Better UX (doesn't trigger on every keystroke)
- Lower server load

### 4. Real-Time Metrics with Server-Sent Events

**File**: `src/pages/MetricsDashboard.tsx`

**Pattern**: EventSource API for server push

```typescript
const eventSource = new EventSource('http://localhost:3000/metrics/stream');

eventSource.onmessage = (event) => {
    const data = JSON.parse(event.data);
    setMetrics(data.metrics);
};
```

**Benefits**:
- **Real-Time Updates**: Metrics stream every 2 seconds
- **Efficient**: Single persistent connection vs polling
- **Auto-Reconnect**: Browser handles reconnection on disconnect

**Features**:
- Live memory usage, CPU time, event loop lag
- Connection status indicator (green/red dot)
- Formatted values (bytes → MB, uptime → days/hours)

### 5. Server State Management (TanStack Query)

**File**: `src/hooks/useProducts.ts`

**Configuration**:
```typescript
const queryClient = new QueryClient({
    staleTime: 1000 * 60 * 5, // 5 minutes
    cacheTime: 1000 * 60 * 10, // 10 minutes
    retry: 2,
});
```

**Benefits**:
- Automatic caching and revalidation
- Background refetching
- Optimistic UI updates
- Built-in loading/error states

## 🎨 UI/UX Philosophy

### Design System
-   **Component Library**: shadcn/ui (Radix UI primitives + TailwindCSS)
-   **Styling**: Utility-first with Tailwind 4
-   **Theming**: CSS variables for light/dark mode support
-   **Accessibility**: ARIA attributes, keyboard navigation

### Performance Optimizations
1.  **Code Splitting**: React.lazy for route-based splitting
2.  **Asset Optimization**: Vite bundles and tree-shakes
3.  **Debouncing**: Search & filter inputs debounced to 500ms
4.  **Virtual Rendering**: Infinite scroll only renders visible items

### User Experience
-   **Responsive Design**: Mobile-first approach
-   **Loading States**: Shimmer screens, not spinners
-   **Error Handling**: Graceful degradation with user-friendly messages
-   **Real-Time Feedback**: Instant validation on forms

## 🛠️ Setup & Installation

### Prerequisites
-   Node.js 18+
-   pnpm (recommended) or npm

### 1. Install Dependencies
```bash
cd frontend
pnpm install
```

### 2. Environment Configuration
Create `.env`:
```env
VITE_API_URL=http://localhost:3000
```

### 3. Run Development Server
```bash
pnpm dev
```
Access at `http://localhost:5173`

### 4. Build for Production
```bash
pnpm build    # Outputs to dist/
pnpm preview  # Preview production build locally
```

## 📦 Project Structure

```
src/
├── api/              # Axios client configuration
├── components/       # Reusable UI components
│   ├── ui/           # shadcn/ui primitives (Button, Card, Input)
│   ├── ProductCard.tsx
│   └── ProductSkeleton.tsx
├── hooks/            # Custom React hooks
│   ├── useProducts.ts     # TanStack Query hook
│   └── useDebounce.ts     # Debounce utility
├── pages/            # Route components
│   ├── ProductListing.tsx
│   └── MetricsDashboard.tsx
├── lib/              # Utilities (cn, helpers)
├── types/            # TypeScript definitions
├── App.tsx           # Router setup
└── main.tsx          # Entry point
```

## 🎯 Component Highlights

### ProductCard
-   Displays product info (name, price, category)
-   Hover effects for interactivity
-   "Add to Cart" button (demo placeholder)

### ProductListing
-   **Filters**: Search, category, price range
-   **Infinite Scroll**: Intersection Observer triggers pagination
-   **Empty States**: User-friendly "No products found" message
-   **Header**: Quick links to API Docs and Metrics

### MetricsDashboard
-   **Cards**: Memory, Process, Event Loop metrics
-   **Table**: All Prometheus metrics in scrollable view
-   **Live Updates**: Green/red connection indicator
-   **Formatted Values**: Bytes → MB, seconds → days/hours

## 🌐 API Integration

### Base Client (`src/api/client.ts`)
```typescript
export const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL+"/api",
});
```

### Query Hook (`src/hooks/useProducts.ts`)
```typescript
export const useProducts = (filters) => {
    return useInfiniteQuery({
        queryKey: ['products', filters],
        queryFn: ({ pageParam }) => fetchProducts({ ...filters, cursor: pageParam }),
        getNextPageParam: (lastPage) => lastPage.nextCursor,
    });
};
```

## 🔍 Advanced Patterns

### Custom Debounce Hook
```typescript
export function useDebounce<T>(value: T, delay: number): T {
    const [debouncedValue, setDebouncedValue] = useState(value);

    useEffect(() => {
        const handler = setTimeout(() => setDebouncedValue(value), delay);
        return () => clearTimeout(handler);
    }, [value, delay]);

    return debouncedValue;
}
```

### SSE Connection Management
-   Auto-reconnect on disconnect
-   Cleanup on component unmount
-   Error boundary for stream failures

## 📱 Responsive Breakpoints

| Breakpoint | Width | Columns |
|------------|-------|---------|
| Mobile | <640px | 1 |
| Tablet | 640px-1024px | 2-3 |
| Desktop | >1024px | 4 |

## ⚡ Vite Configuration Highlights

-   **HMR**: Instant updates without full reload
-   **Tree Shaking**: Removes unused code
-   **Code Splitting**: Lazy loads routes
-   **Asset Optimization**: Compresses images, fonts

---

**Built to showcase modern frontend best practices.**
