import Link from 'next/link';
import {
  Badge,
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui';
import { findMovie, type CopyPreview, formatMoney } from '@/features/catalog/preview-data';
export function CopiesTable({
  rows,
  showPurchase = false,
}: {
  rows: readonly CopyPreview[];
  showPurchase?: boolean;
}) {
  return (
    <Table>
      <caption className="sr-only">Movie copies</caption>
      <TableHeader>
        <TableRow>
          <TableHead>Catalog #</TableHead>
          <TableHead>Movie</TableHead>
          <TableHead>Quality</TableHead>
          <TableHead>Storage</TableHead>
          <TableHead>Price</TableHead>
          {showPurchase && <TableHead>Purchase</TableHead>}
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((copy) => (
          <TableRow key={copy.id}>
            <TableCell className="font-mono font-medium text-accent-foreground">
              {copy.catalogNumber}
            </TableCell>
            <TableCell className="min-w-48">
              <Link
                href={'/library/' + copy.movieId}
                className="font-medium hover:text-accent-foreground"
              >
                {findMovie(copy.movieId)?.title}
              </Link>
              <p className="mt-1 text-xs text-muted">{copy.edition}</p>
            </TableCell>
            <TableCell>
              <Badge
                variant={
                  copy.quality === '4K' ? 'blue' : copy.quality === 'Remux' ? 'brown' : 'cream'
                }
              >
                {copy.quality}
              </Badge>
            </TableCell>
            <TableCell className="whitespace-nowrap text-muted">{copy.location}</TableCell>
            <TableCell className="font-mono text-xs whitespace-nowrap">
              {formatMoney(copy.price)}
            </TableCell>
            {showPurchase && (
              <TableCell>
                <Link
                  href={'/purchases/' + copy.purchaseId}
                  className="text-xs text-accent-foreground underline underline-offset-4"
                >
                  View batch
                </Link>
              </TableCell>
            )}
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
