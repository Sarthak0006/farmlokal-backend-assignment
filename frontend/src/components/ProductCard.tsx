import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "./ui/card";
import { Button } from "./ui/button";
import { type Product } from "../hooks/useProducts";
import { ShoppingCart } from "lucide-react";

interface ProductCardProps {
    product: Product;
}

export function ProductCard({ product }: ProductCardProps) {

    return (
        <Card className="flex flex-col h-full overflow-hidden transition-all hover:shadow-md hover:border-primary/50 group">
            <div className="aspect-video w-full bg-muted/20 relative overflow-hidden">
                {/* Placeholder image logic */}
                <div className="absolute inset-0 flex items-center justify-center text-muted-foreground/20 text-4xl font-bold uppercase select-none group-hover:scale-105 transition-transform duration-500">
                    {product.category}
                </div>
            </div>
            <CardHeader className="p-4 pb-2">
                <div className="flex justify-between items-start gap-2">
                    <CardTitle className="text-lg line-clamp-1" title={product.name}>
                        {product.name}
                    </CardTitle>
                    <span className="font-bold text-lg text-primary shrink-0">
                        ${Number(product.price).toFixed(2)}
                    </span>
                </div>
                <p className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                    {product.category}
                </p>
            </CardHeader>
            <CardContent className="p-4 pt-2 flex-grow space-y-2">
                <p className="text-sm text-muted-foreground line-clamp-3">
                    {product.description}
                </p>
            </CardContent>
            <CardFooter className="p-4 pt-0 mt-auto flex gap-2">
                <Button className="flex-1 gap-2" size="sm">
                    <ShoppingCart className="w-4 h-4" />
                    Add
                </Button>
            </CardFooter>
        </Card>
    );
}
