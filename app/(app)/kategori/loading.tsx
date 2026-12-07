import { PageSkeleton } from "@/components/page-skeleton";

export default function CategoriesLoading() {
  return <PageSkeleton showFilter={false} rows={8} />;
}
