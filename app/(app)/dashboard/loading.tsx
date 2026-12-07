import { PageSkeleton } from "@/components/page-skeleton";

export default function DashboardLoading() {
  return <PageSkeleton stats={4} panels={2} showFilter={false} rows={5} />;
}
