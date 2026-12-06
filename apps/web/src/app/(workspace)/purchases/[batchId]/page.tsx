import { PurchaseDetailScreen } from '@/features/purchases/purchase-detail-screen';

export default async function PurchaseDetailPage({
  params,
}: {
  params: Promise<{ batchId: string }>;
}) {
  const { batchId } = await params;
  return <PurchaseDetailScreen batchId={batchId} />;
}
