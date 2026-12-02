import SignInPageClient from "./client";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: { message?: string; variant?: string; redirectTo?: string };
}) {
  return (
    <SignInPageClient
      initialMessage={searchParams.message}
      initialVariant={searchParams.variant}
      initialRedirectTo={searchParams.redirectTo}
    />
  );
}
