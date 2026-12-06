import Link from 'next/link';
import { CineVaultLogo } from '@/components/brand/cine-vault-logo';
import { Button, Card, CardContent, Input, buttonVariants } from '@/components/ui';
export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-7 flex justify-center">
        <CineVaultLogo />
      </div>
      <Card>
        <CardContent className="space-y-5 p-6">
          <div>
            <h1 className="text-xl font-semibold">Sign in to CineVault</h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              Your private collection, all in one place.
            </p>
          </div>
          <Input
            label="Email address"
            type="email"
            autoComplete="username"
            placeholder="you@example.com"
            disabled
          />
          <Input label="Password" type="password" autoComplete="current-password" disabled />
          <Button className="w-full" variant="primary" disabled>
            Sign in
          </Button>
          <p className="text-xs leading-5 text-muted">
            Sign-in page preview. Authentication is not connected yet, so these fields are disabled.
          </p>
          <Link href="/library" className={buttonVariants({ variant: 'soft' })}>
            Explore UI preview
          </Link>
        </CardContent>
      </Card>
    </main>
  );
}
