import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui';
import { purchases, copies, formatMoney } from '@/features/catalog/preview-data';
export function PurchasesTable() {
  return (
    <Table>
      <caption className="sr-only">Purchase batches</caption>
      <TableHeader>
        <TableRow>
          <TableHead>Purchase date</TableHead>
          <TableHead>Seller</TableHead>
          <TableHead>Copies</TableHead>
          <TableHead>Total</TableHead>
          <TableHead>
            <span className="sr-only">View purchase</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {purchases.map((batch) => (
          <TableRow key={batch.id}>
            <TableCell className="font-mono text-xs">{batch.date}</TableCell>
            <TableCell className="min-w-40 font-medium">
              <Link href={'/purchases/' + batch.id} className="hover:text-accent-foreground">
                {batch.seller}
              </Link>
            </TableCell>
            <TableCell>{copies.filter((copy) => copy.purchaseId === batch.id).length}</TableCell>
            <TableCell className="font-mono text-xs whitespace-nowrap">
              {formatMoney(batch.total)}
            </TableCell>
            <TableCell>
              <Link
                href={'/purchases/' + batch.id}
                aria-label={'View purchase from ' + batch.seller}
                className="inline-flex p-2 text-accent-foreground"
              >
                <ArrowUpRight className="size-4" />
              </Link>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
