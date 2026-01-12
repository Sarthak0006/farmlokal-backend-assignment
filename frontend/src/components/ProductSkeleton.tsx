import { Card, CardContent, CardFooter, CardHeader } from "./ui/card";
import { Skeleton } from "./ui/skeleton";

export function ProductSkeleton() {
    return (
        <Card className="flex flex-col h-full overflow-hidden">
            <div className="aspect-video w-full">
                <Skeleton className="h-full w-full" />
            </div>
            <CardHeader className="p-4 pb-2 space-y-2">
                <div className="flex justify-between items-start gap-2">
                    <Skeleton className="h-6 w-3/4" />
                    <Skeleton className="h-6 w-16" />
                </div>
                <Skeleton className="h-4 w-1/3" />
            </CardHeader>
            <CardContent className="p-4 pt-2 flex-grow space-y-2">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
            </CardContent>
            <CardFooter className="p-4 pt-0 mt-auto flex gap-2">
                <Skeleton className="h-9 flex-1" />
                <Skeleton className="h-9 flex-1" />
            </CardFooter>
        </Card>
    );
}
