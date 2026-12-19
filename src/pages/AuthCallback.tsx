import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { useAuth } from "@/hooks/useAuth";

// Public landing point after sign-in; moves on once the session state is known.
export default function AuthCallback() {
  const { loading } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (!loading) navigate("/dashboard", { replace: true });
  }, [loading, navigate]);
  return (
    <div className="flex min-h-screen items-center justify-center bg-background text-muted-foreground">
      <Helmet>
        <title>Signing in | Prateek Karn</title>
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>
      <p role="status">Signing you in…</p>
    </div>
  );
}
