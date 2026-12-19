import Studio from "@/components/studio";
import { identity, studio } from "@/lib/data";
import { local } from "@/lib/db";
import { notFound } from "next/navigation";
import {
  ClerkProvider,
  OrganizationSwitcher,
  SignInButton,
  UserButton,
} from "@clerk/nextjs";
export const dynamic = "force-dynamic";
export const metadata = { robots: { index: false, follow: false } };
async function data() {
  return JSON.parse(JSON.stringify(await studio(await identity())));
}
export default async function Home() {
  if (
    local &&
    process.env.NODE_ENV !== "production" &&
    !process.env.CLERK_SECRET_KEY
  )
    return <Studio initial={await data()} />;
  if (
    !process.env.CLERK_SECRET_KEY ||
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY
  )
    notFound();
  const { auth } = await import("@clerk/nextjs/server");
  const { orgId, userId, orgRole } = await auth();
  if (orgId && userId && orgRole !== "org:admin") notFound();
  return (
    <ClerkProvider>
      {!orgId || !userId ? (
        <main className="center">
          <h1>Bidapest</h1>
          {userId ? <OrganizationSwitcher hidePersonal /> : <SignInButton />}
        </main>
      ) : (
        <Studio initial={await data()}>
          <OrganizationSwitcher hidePersonal />
          <UserButton />
        </Studio>
      )}
    </ClerkProvider>
  );
}
