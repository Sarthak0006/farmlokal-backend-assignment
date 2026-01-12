import { useState, useEffect } from "react";
import { useInView } from "react-intersection-observer";
import { Link } from "react-router-dom";
import { useProducts } from "../hooks/useProducts";
import { ProductCard } from "../components/ProductCard";
import { ProductSkeleton } from "../components/ProductSkeleton";
import { Input } from "../components/ui/input";
import { Button } from "../components/ui/button";
import { Search, FileText, Activity } from "lucide-react";
import { useDebounce } from "../hooks/useDebounce"; // We'll need to create this

export default function ProductListing() {
    const [search, setSearch] = useState("");
    const [minPrice, setMinPrice] = useState("");
    const [maxPrice, setMaxPrice] = useState("");
    const [category, setCategory] = useState("");

    const debouncedSearch = useDebounce(search, 500);
    const debouncedMinPrice = useDebounce(minPrice, 500);
    const debouncedMaxPrice = useDebounce(maxPrice, 500);

    const {
        data,
        fetchNextPage,
        hasNextPage,
        isFetchingNextPage,
        isLoading,
        isError,
    } = useProducts({
        search: debouncedSearch,
        minPrice: debouncedMinPrice ? Number(debouncedMinPrice) : undefined,
        maxPrice: debouncedMaxPrice ? Number(debouncedMaxPrice) : undefined,
        category: category || undefined,
    });

    const { ref, inView } = useInView();

    useEffect(() => {
        if (inView && hasNextPage) {
            fetchNextPage();
        }
    }, [inView, fetchNextPage, hasNextPage]);

    return (
        <div className="min-h-screen bg-background p-6 md:p-8 space-y-8">
            <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b pb-6">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight text-primary">FarmLokal Market</h1>
                    <p className="text-muted-foreground mt-1">Fresh code, delivered daily.</p>
                </div>
                <div className="flex gap-2 w-full md:w-auto items-center">
                    <a href={import.meta.env.VITE_API_URL + "/api-docs" || "http://localhost:3000/api-docs"} target="_blank" rel="noopener noreferrer">
                        <Button variant="ghost" size="sm" className="gap-2">
                            <FileText className="w-4 h-4" />
                            API Docs
                        </Button>
                    </a>
                    <Link to="/metrics">
                        <Button variant="ghost" size="sm" className="gap-2">
                            <Activity className="w-4 h-4" />
                            Metrics
                        </Button>
                    </Link>
                    {/* Simple Category Filter Buttons for demo */}
                    {['Electronics', 'Clothing', 'Home', 'Tools'].map(cat => (
                        <Button
                            key={cat}
                            variant={category === cat ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCategory(category === cat ? "" : cat)}
                        >
                            {cat}
                        </Button>
                    ))}
                </div>
            </header>

            {/* Filters */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 p-4 bg-card rounded-lg border shadow-sm">
                <div className="md:col-span-2 relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                        placeholder="Search products..."
                        className="pl-9"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
                <Input
                    type="number"
                    placeholder="Min Price"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                />
                <Input
                    type="number"
                    placeholder="Max Price"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                />
            </div>

            {/* Grid */}
            {isLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {[...Array(12)].map((_, i) => (
                        <ProductSkeleton key={i} />
                    ))}
                </div>
            ) : isError ? (
                <div className="text-center py-20 text-destructive font-medium">
                    Failed to load products. Please try again.
                </div>
            ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                    {data?.pages.map((page) => (
                        page.data.map((product) => (
                            <ProductCard key={product.id} product={product} />
                        ))
                    ))}
                </div>
            )}

            {/* Empty State */}
            {data?.pages[0]?.data.length === 0 && !isLoading && (
                <div className="text-center py-20 text-muted-foreground">
                    No products found matching your criteria.
                </div>
            )}

            {/* Loader for infinite scroll */}
            {/* Loader for infinite scroll */}
            <div ref={ref} className="w-full">
                {isFetchingNextPage && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 mt-6">
                        {[...Array(4)].map((_, i) => (
                            <ProductSkeleton key={i} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
