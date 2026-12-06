import { UiKit } from '@/features/ui-kit/ui-kit';

// This route is a Server Component; only the interactive gallery needs a client boundary.
export default function UiKitPage() {
  return <UiKit />;
}
