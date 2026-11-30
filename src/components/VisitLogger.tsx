import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const VisitLogger = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    if (window.location.hostname.includes("lovableproject.com") || window.location.hostname.includes("id-preview")) return;
    supabase.functions.invoke("log-visit", { body: { path: pathname, referrer: document.referrer } }).catch(() => {});
  }, [pathname]);
  return null;
};
export default VisitLogger;
