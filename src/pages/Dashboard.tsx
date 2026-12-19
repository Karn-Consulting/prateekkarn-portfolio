import { useState } from "react";
import { Link } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useQuery } from "@tanstack/react-query";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";
import WeeklyVisits from "@/components/dashboard/WeeklyVisits";

const providerButton = "h-11 w-full justify-center gap-[10px] px-3 text-sm font-medium [&_svg]:size-[18px]";

function GoogleLogo() {
  return (
    <svg aria-hidden="true" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
      <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
      <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
      <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
    </svg>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-md border border-border bg-card p-8 text-center">{children}</div>
    </div>
  );
}

function SignIn() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const signIn = async (provider: "google" | "lovable") => {
    setError(null);
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth(provider, {
      redirect_uri: `${window.location.origin}/auth/callback`,
    });
    if (result.redirected) return;
    setBusy(false);
    if (result.error) setError("Sign-in did not complete. Please try again.");
  };
  return (
    <Shell>
      <p className="mb-3 text-xs uppercase tracking-[0.2em] text-accent">Private</p>
      <h1 className="font-heading text-3xl text-foreground">Visits dashboard</h1>
      <p className="mb-6 mt-2 text-sm text-muted-foreground">Sign in with the owner account to continue.</p>
      <div className="space-y-3">
        <Button
          type="button"
          variant="outline"
          disabled={busy}
          onClick={() => signIn("google")}
          className={`${providerButton} border-[#747775] bg-white text-[#1F1F1F] hover:bg-[#f7f7f7] hover:text-[#1F1F1F]`}
        >
          <GoogleLogo />
          Continue with Google
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => signIn("lovable")} className={providerButton}>
          <LovableMark />
          Continue with Lovable
        </Button>
      </div>
      {error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
      <Link to="/" className="mt-6 inline-block text-sm text-muted-foreground underline-offset-4 hover:underline">
        Back to the website
      </Link>
    </Shell>
  );
}

export default function Dashboard() {
  const { user, loading } = useAuth();
  const admin = useQuery({
    queryKey: ["is-admin", user?.id],
    enabled: !!user,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user!.id, _role: "admin" });
      if (error) throw error;
      return data === true;
    },
  });

  let body: React.ReactNode;
  if (loading || (user && admin.isPending)) {
    body = <Shell><p role="status" className="text-muted-foreground">Loading…</p></Shell>;
  } else if (!user) {
    body = <SignIn />;
  } else if (admin.isError) {
    body = (
      <Shell>
        <p role="alert" className="mb-4 text-sm text-destructive">Your access could not be checked. Please try again.</p>
        <Button variant="outline" onClick={() => admin.refetch()}>Try again</Button>
      </Shell>
    );
  } else if (!admin.data) {
    body = (
      <Shell>
        <h1 className="font-heading text-2xl text-foreground">No access</h1>
        <p className="mb-6 mt-2 text-sm text-muted-foreground">
          {user.email ?? "This account"} cannot open this dashboard.
        </p>
        <Button variant="outline" onClick={() => supabase.auth.signOut()}>Sign out</Button>
      </Shell>
    );
  } else {
    body = <WeeklyVisits email={user.email ?? ""} />;
  }

  return (
    <>
      <Helmet>
        <title>Visits dashboard | Prateek Karn</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      {body}
    </>
  );
}
