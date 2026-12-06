import { HardDrive } from 'lucide-react';
import { PageHeader } from '@/components/layout/page-header';
import { ThemeControls } from '@/components/theme-controls';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui';
import { copies } from '@/features/catalog/preview-data';
export default function SettingsPage() {
  return (
    <>
      <PageHeader
        title="Settings"
        description="Appearance, storage labels and account preferences."
      />
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Appearance</CardTitle>
            <p className="mt-1 text-sm text-muted">
              Changes apply across pages during this session and reset on refresh.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <ThemeControls />
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Storage locations</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {['NAS · Cinema', 'Drive A', 'Drive B'].map((location) => (
              <div
                key={location}
                className="flex items-center justify-between gap-3 border-b border-border pb-4 last:border-0 last:pb-0"
              >
                <p className="flex items-center gap-2 text-sm">
                  <HardDrive className="size-4 text-brand" />
                  {location}
                </p>
                <Badge>{copies.filter((copy) => copy.location === location).length} copies</Badge>
              </div>
            ))}
            <Button disabled>Add storage location</Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="font-semibold">Backup & export</h2>
              <p className="mt-1 text-sm text-muted">
                Excel export and full database backup are separate operations.
              </p>
            </div>
            <Button disabled>Export .xlsx</Button>
          </CardContent>
        </Card>
        <Card>
          <CardContent>
            <h2 className="font-semibold">Owner account</h2>
            <p className="mt-2 text-sm text-muted">
              Authentication and account changes will be implemented in NestJS. No password is
              stored by this UI scaffold.
            </p>
          </CardContent>
        </Card>
      </div>
    </>
  );
}
