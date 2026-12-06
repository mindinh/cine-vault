import Link from 'next/link';
import { getTranslations } from 'next-intl/server';
import { Film } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { DiscoverNav } from '@/features/discover/discover-nav';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { movies } from '@/features/catalog/preview-data';
const collections = [
  {
    title: 'Beyond the stars',
    description: 'Questions of time, language and distant worlds.',
    ids: ['interstellar', 'dune-part-two', 'arrival'],
  },
  {
    title: 'Stories to return to',
    description: 'A few familiar worlds worth another visit.',
    ids: ['mat-biec', 'spirited-away', 'the-grand-budapest-hotel'],
  },
];
export default async function CollectionsPage() {
  const t = await getTranslations('pages');
  return (
    <>
      <PageHeader
        title={t('collectionsTitle')}
        description={t('collectionsDescription')}
        actions={<Button disabled>New collection</Button>}
      />
      <DiscoverNav />
      <div className="grid gap-5 md:grid-cols-2">
        {collections.map((collection) => (
          <Card key={collection.title}>
            <CardHeader>
              <CardTitle>{collection.title}</CardTitle>
              <p className="mt-2 text-sm text-muted">{collection.description}</p>
            </CardHeader>
            <CardContent>
              <Badge variant="brown">{collection.ids.length} movies</Badge>
              <ul className="mt-4 divide-y divide-border">
                {collection.ids.map((id) => (
                  <li key={id}>
                    <Link
                      href={'/library/' + id}
                      className="flex items-center gap-3 py-3 text-sm hover:text-accent-foreground"
                    >
                      <Film className="size-4 text-brand" />
                      {movies.find((movie) => movie.id === id)?.title}
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  );
}
