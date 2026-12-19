import Studio from "@/components/studio";
import { identity, studio } from "@/lib/data";
import { local } from "@/lib/db";
import {
  ClerkProvider,
  OrganizationSwitcher,
  SignInButton,
  UserButton,
} from "@clerk/nextjs";
export const dynamic = "force-dynamic";
async function data() {
  return JSON.parse(JSON.stringify(await studio(await identity())));
}
export default async function Home() {
  if (local && !process.env.CLERK_SECRET_KEY)
    return <Studio initial={await data()} />;
  const { auth } = await import("@clerk/nextjs/server");
  const { orgId, userId } = await auth();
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
