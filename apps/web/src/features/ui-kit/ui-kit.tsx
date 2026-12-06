'use client';

import { useState, type ReactNode } from 'react';
import {
  ArrowUpRight,
  Check,
  ChevronDown,
  Film,
  MoreHorizontal,
  Plus,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { CineVaultLogo } from '@/components/brand/cine-vault-logo';
import Link from 'next/link';
import { ThemeControls } from '@/components/theme-controls';
import {
  Avatar,
  Badge,
  BarChart,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  Dialog,
  DatePicker,
  Drawer,
  DropdownMenu,
  EmptyState,
  FileDropzone,
  IconButton,
  Input,
  NumberInput,
  Pagination,
  ProgressBar,
  SearchInput,
  SegmentedControl,
  Select,
  StatCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Textarea,
} from '@/components/ui';

const sectionLinks = ['Foundations', 'Controls', 'Overlays', 'Patterns'];
const examples = [
  { id: '0012', title: 'Interstellar', year: 2014, quality: '4K', variant: 'blue' },
  { id: '0038', title: 'Mắt biếc', year: 2019, quality: '1080p', variant: 'cream' },
  { id: '0104', title: 'Dune: Part Two', year: 2024, quality: 'Remux', variant: 'brown' },
] as const;

function Section({
  id,
  number,
  title,
  description,
  children,
}: {
  id: string;
  number: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 space-y-5">
      <div className="flex gap-3">
        <span className="pt-1 font-mono text-xs text-brand">{number}</span>
        <div>
          <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      {children}
    </section>
  );
}
function Swatch({ label, token, className }: { label: string; token: string; className: string }) {
  return (
    <div className="overflow-hidden rounded-panel border border-border bg-surface">
      <div className={'h-20 border-b border-border ' + className} />
      <div className="p-3">
        <p className="text-xs font-semibold">{label}</p>
        <p className="mt-1 font-mono text-[11px] text-muted">{token}</p>
      </div>
    </div>
  );
}

export function UiKit() {
  const [quality, setQuality] = useState('4k');
  const [purchaseDate, setPurchaseDate] = useState('2026-11-30');
  const [favorite, setFavorite] = useState(false);
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [kitSearch, setKitSearch] = useState('');
  const [kitPrice, setKitPrice] = useState('450000');
  const [kitSegment, setKitSegment] = useState('4k');
  const [kitFile, setKitFile] = useState<{ name: string; size: number } | null>(null);
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-70 focus:rounded-control focus:bg-surface focus:p-3"
      >
        Skip to content
      </a>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-8">
          <CineVaultLogo />
          <div className="flex items-center gap-3">
            <Link href="/library" className="text-xs text-accent-foreground">
              Back to library
            </Link>
            <Badge variant="brown">Foundation 01</Badge>
          </div>
        </div>
      </header>
      <main id="main" className="mx-auto max-w-7xl px-5 pt-9 pb-16 sm:px-8 sm:pt-12">
        <div className="mb-8 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 flex items-center gap-2 text-xs font-medium tracking-[0.16em] text-brand uppercase">
              <span className="size-1.5 rounded-full bg-accent" />
              CineVault foundations
            </p>
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Small pieces. One warm personality.
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-6 text-muted">
              A reusable UI kit for your personal movie library. Explore the colors, controls and
              patterns that bring the collection together.
            </p>
          </div>
          <a
            href="#controls"
            className="inline-flex items-center gap-2 self-start text-sm font-medium text-accent-foreground sm:self-auto"
          >
            Explore components <ArrowUpRight className="size-4" />
          </a>
        </div>
        <nav
          aria-label="UI kit sections"
          className="mb-8 flex gap-1 overflow-x-auto border-b border-border"
        >
          {sectionLinks.map((label, index) => (
            <a
              key={label}
              href={'#' + label.toLowerCase()}
              className={
                'shrink-0 border-b-2 px-4 py-3 text-sm ' +
                (index === 0
                  ? 'border-primary font-medium text-accent-foreground'
                  : 'border-transparent text-muted hover:text-foreground')
              }
            >
              {label}
            </a>
          ))}
        </nav>
        <aside
          aria-label="Theme customizer"
          className="mb-10 grid gap-4 rounded-panel border border-border bg-warm p-4 sm:grid-cols-[1fr_1fr_1fr_1fr] sm:items-center"
        >
          <div>
            <p className="flex items-center gap-2 text-sm font-semibold">
              <SlidersHorizontal className="size-4 text-brand" />
              Make it yours
            </p>
            <p className="mt-1 text-xs leading-5 text-muted">Live preview · resets on refresh</p>
          </div>
          <ThemeControls />
        </aside>
        <div className="space-y-12">
          <Section
            id="foundations"
            number="01"
            title="Foundations"
            description="Cream surfaces, warm typography and a quiet accent. Every component uses the same semantic tokens."
          >
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Swatch label="Canvas" token="--cv-canvas" className="bg-canvas" />
              <Swatch label="Surface" token="--cv-surface" className="bg-surface" />
              <Swatch label="Warm" token="--cv-warm" className="bg-warm" />
              <Swatch label="Brand" token="--cv-brand-mark" className="bg-(--cv-brand-mark)" />
              <Swatch label="Baby accent" token="--cv-accent" className="bg-accent" />
              <Swatch label="Primary action" token="--cv-primary" className="bg-primary" />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardContent>
                  <p className="mb-4 text-xs font-semibold tracking-wide text-muted uppercase">
                    Typography
                  </p>
                  <p className="text-2xl font-semibold tracking-tight">
                    Your collection, considered.
                  </p>
                  <p className="mt-2 text-sm leading-6 text-muted">
                    System fonts support Vietnamese titles without loading an external font.
                  </p>
                  <p className="mt-4 font-mono text-sm tabular-nums">0012 · Mắt biếc · 240.000 ₫</p>
                </CardContent>
              </Card>
              <Card>
                <CardContent>
                  <p className="mb-4 text-xs font-semibold tracking-wide text-muted uppercase">
                    Status & hierarchy
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <Badge variant="cream">1080p</Badge>
                    <Badge variant="brown">Remux</Badge>
                    <Badge variant="blue">4K UHD</Badge>
                    <Badge variant="success">Watched</Badge>
                    <Badge variant="warning">Needs review</Badge>
                    <Badge variant="danger">Invalid row</Badge>
                  </div>
                  <p className="mt-4 text-xs leading-5 text-muted">
                    Baby blue remains the signature accent. A deeper action shade keeps small button
                    labels readable.
                  </p>
                </CardContent>
              </Card>
            </div>
          </Section>
          <Section
            id="controls"
            number="02"
            title="Everyday controls"
            description="Consistent sizes, native form props and clear focus, error and disabled states."
          >
            <Card>
              <CardHeader>
                <CardTitle>Buttons</CardTitle>
                <CardDescription>
                  Five variants, three text sizes and a named icon action.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="primary" onClick={() => setMessage('Primary action selected.')}>
                    <Plus />
                    Add movie
                  </Button>
                  <Button>Secondary</Button>
                  <Button variant="soft">
                    <Film />
                    Soft accent
                  </Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="danger">Remove</Button>
                  <Button disabled>Disabled</Button>
                  <IconButton label="Search library">
                    <Search />
                  </IconButton>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button size="sm">Small</Button>
                  <Button>Medium</Button>
                  <Button size="lg">Large</Button>
                  <Button variant="primary">
                    <Check />
                    Saved
                  </Button>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Form fields</CardTitle>
                <CardDescription>
                  Labels and descriptions stay connected to their inputs.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                <Input
                  label="Movie title"
                  placeholder="Search your collection…"
                  hint="Original or Vietnamese title"
                />
                <Input
                  label="Catalog number"
                  defaultValue="0012"
                  hint="Leading zeros are preserved"
                />
                <Select
                  label="Quality"
                  value={quality}
                  onValueChange={setQuality}
                  options={[
                    { value: '4k', label: '4K UHD' },
                    { value: 'remux', label: 'Blu-ray Remux' },
                    { value: '1080', label: '1080p' },
                  ]}
                />
                <Input
                  label="Required title"
                  placeholder="Enter a title"
                  error="A movie title is required."
                  required
                />
                <DatePicker
                  label="Purchase date"
                  value={purchaseDate}
                  onValueChange={setPurchaseDate}
                />
                <Input label="Unavailable field" defaultValue="Read-only example" disabled />
                <Textarea
                  label="Notes"
                  placeholder="Edition, storage details or a personal note…"
                  wrapperClassName="sm:col-span-2"
                />
                <div className="flex flex-col justify-center gap-4">
                  <Checkbox
                    label="Favorites only"
                    checked={favorite}
                    onCheckedChange={(value) => setFavorite(value === true)}
                  />
                  <Checkbox label="Disabled option" disabled />
                </div>
              </CardContent>
            </Card>
          </Section>
          <Section
            id="overlays"
            number="03"
            title="A little more room"
            description="Dialogs, drawers and menus share focus management and inherit the active theme."
          >
            <Card>
              <CardContent className="flex flex-wrap items-center gap-3">
                <Dialog
                  open={dialogOpen}
                  onOpenChange={setDialogOpen}
                  title="Add a movie copy"
                  description="A preview of the dialog component. No data will be saved."
                  trigger={
                    <Button variant="primary">
                      <Plus />
                      Open dialog
                    </Button>
                  }
                  footer={
                    <>
                      <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
                      <Button
                        variant="primary"
                        onClick={() => {
                          setMessage('Dialog preview confirmed. No data was saved.');
                          setDialogOpen(false);
                        }}
                      >
                        Confirm preview
                      </Button>
                    </>
                  }
                >
                  <div className="space-y-4">
                    <Input label="Movie title" defaultValue="Interstellar" />
                    <Input label="Catalog number" defaultValue="0012" />
                    <Select
                      label="Copy quality"
                      defaultValue="4k"
                      options={[
                        { value: '4k', label: '4K UHD' },
                        { value: 'hd', label: '1080p' },
                      ]}
                    />
                  </div>
                </Dialog>
                <Drawer
                  title="Copy details"
                  description="A reusable side panel for focused tasks."
                  trigger={
                    <Button>
                      Open drawer <ArrowUpRight />
                    </Button>
                  }
                >
                  <div className="space-y-5">
                    <Badge variant="blue">4K UHD</Badge>
                    <h3 className="text-xl font-semibold">Interstellar</h3>
                    <p className="text-sm leading-6 text-muted">
                      This drawer is a component example. Purchase records and movie persistence
                      will be added in a later learning step.
                    </p>
                    <Input label="Storage label" placeholder="Drive or NAS name" />
                    <Textarea label="Notes" />
                  </div>
                </Drawer>
                <DropdownMenu
                  label="Copy actions"
                  trigger={
                    <Button>
                      Actions <ChevronDown />
                    </Button>
                  }
                  items={[
                    {
                      id: 'edit',
                      label: 'Edit details',
                      onSelect: () => setMessage('Edit action selected.'),
                    },
                    { id: 'export', label: 'Export selection', disabled: true, onSelect: () => {} },
                    {
                      id: 'remove',
                      label: 'Remove copy',
                      destructive: true,
                      onSelect: () => setMessage('Remove action selected. No data was changed.'),
                    },
                  ]}
                />
                <p className="text-xs text-muted">Try Tab, arrow keys and Escape.</p>
              </CardContent>
            </Card>
          </Section>
          <Section
            id="patterns"
            number="04"
            title="Patterns for the collection"
            description="Simple table and empty states first. Advanced sorting and virtualization come later."
          >
            <Card>
              <CardHeader>
                <CardTitle>Table foundation</CardTitle>
                <CardDescription>
                  Representative rows for the UI preview; no database connection.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Table>
                  <caption className="sr-only">Example movie copies</caption>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Catalog #</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Year</TableHead>
                      <TableHead>Quality</TableHead>
                      <TableHead>
                        <span className="sr-only">Actions</span>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {examples.map((movie) => (
                      <TableRow key={movie.id}>
                        <TableCell className="font-mono font-medium text-accent-foreground">
                          {movie.id}
                        </TableCell>
                        <TableCell className="min-w-44 font-medium">{movie.title}</TableCell>
                        <TableCell className="font-mono text-muted">{movie.year}</TableCell>
                        <TableCell>
                          <Badge variant={movie.variant}>{movie.quality}</Badge>
                        </TableCell>
                        <TableCell>
                          <IconButton label={'More actions for ' + movie.title} variant="ghost">
                            <MoreHorizontal />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Pagination page={page} pageSize={25} totalItems={58} onPageChange={setPage} />
                <p className="text-xs text-muted">
                  Pagination is a standalone control preview; the example rows stay the same.
                </p>
              </CardContent>
            </Card>
            <Card>
              <EmptyState
                title="Your next discovery starts here"
                description="A calm empty state with a clear next step."
                action={
                  <Button variant="primary" onClick={() => setDialogOpen(true)}>
                    <Plus />
                    Add your first movie
                  </Button>
                }
              />
            </Card>
          </Section>

          <Section
            id="studio"
            number="05"
            title="Studio Primitives"
            description="Custom reusable search, numeric, segmented, analytics, and file upload components with zero raw browser controls."
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <StatCard label="Movies" value="1,240" subtext="+18 this month" icon={<Film />} />
              <StatCard label="4K Copies" value="640" subtext="52% of vault" icon={<Check />} />
            </div>

            <div className="grid gap-6 lg:grid-cols-2">
              <Card>
                <CardContent className="space-y-4">
                  <SearchInput
                    label="Studio search"
                    pill
                    shortcutHint="/"
                    placeholder="Search title or catalog #…"
                    value={kitSearch}
                    onChange={(e) => setKitSearch(e.target.value)}
                    onClear={() => setKitSearch('')}
                  />
                  <NumberInput
                    label="Custom numeric input"
                    unit="VND"
                    value={kitPrice}
                    onValueChange={setKitPrice}
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <SegmentedControl
                      aria-label="Preview quality"
                      value={kitSegment}
                      onValueChange={setKitSegment}
                      options={[
                        { value: 'all', label: 'All' },
                        { value: '4k', label: '4K' },
                        { value: '1080p', label: '1080p' },
                      ]}
                    />
                    <Avatar name="Shuvo Admin" isAdmin />
                  </div>
                  <ProgressBar value={78} max={100} showPercent />
                </CardContent>
              </Card>

              <Card>
                <CardContent className="space-y-4">
                  <BarChart
                    data={[
                      { label: '4K UHD', value: 42 },
                      { label: '1080p', value: 28 },
                      { label: 'Remux', value: 19 },
                      { label: 'WEB-DL', value: 11 },
                    ]}
                  />
                  <FileDropzone
                    prompt="Drop .xlsx file or click to browse"
                    hint="Excel spreadsheet up to 10 MB"
                    fileName={kitFile?.name}
                    fileSizeBytes={kitFile?.size}
                    onFileSelected={(file) => setKitFile({ name: file.name, size: file.size })}
                    onClear={() => setKitFile(null)}
                  />
                </CardContent>
              </Card>
            </div>
          </Section>
        </div>
        <footer className="mt-12 flex flex-wrap justify-between gap-3 border-t border-border pt-5 text-xs text-muted">
          <p>CineVault · Warm cream / brown / baby blue</p>
          <p>Theme → tokens → components → features</p>
        </footer>
        <p role="status" aria-live="polite" className="mt-4 min-h-5 text-sm text-accent-foreground">
          {message}
        </p>
      </main>
    </>
  );
}
