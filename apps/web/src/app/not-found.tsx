import Link from 'next/link';
import { EmptyState, buttonVariants } from '@/components/ui';
export default function NotFound() {
  return (
    <main className="mx-auto max-w-lg px-5 py-24">
      <EmptyState
        title="This page is not in the collection"
        description="The movie, purchase or page you requested could not be found."
        action={
          <Link href="/library" className={buttonVariants({ variant: 'primary' })}>
            Back to library
          </Link>
        }
      />
    </main>
  );
}
