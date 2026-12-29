"use client"

import { Suspense } from "react";


import { useRouter } from "next/navigation";
import { ErrorBoundary } from "react-error-boundary";
import { trpc } from "@/trpc/client";
import { FilterCarousel } from "@/components/filter-carousel";

interface CategorySectionProps{
    categoryId?: string;
};

export const CategoriesSection = ({ categoryId }:CategorySectionProps) => {
    return (
        <Suspense fallback={<CategoriesSkeleton/>}>
            <ErrorBoundary fallback={<p>Error...</p>}>
               <CategorySectionSuspense categoryId={categoryId}/> 
            </ErrorBoundary>
        </Suspense>
    )
}

const CategoriesSkeleton = () => {
    return <FilterCarousel isLoading data={[]} onSelect={() => {}}/>
};

 
const CategorySectionSuspense = ({ categoryId }:CategorySectionProps) =>{
    const router = useRouter();
    const [categories] = trpc.categories.getMany.useSuspenseQuery();

    const data = categories.map((category) =>({
        value: category.id,
        label: category.name,
    }));

    const onSelect =  (value: string | null) => {
        const url = new URL(window.location.href);

        if (value) {
            url.searchParams.set('categoryId', value);
        } else {
            url.searchParams.delete('categoryId');
        }

        router.push(url.toString());
    }

    return <FilterCarousel onSelect={onSelect} value={categoryId} data={data}/>
};