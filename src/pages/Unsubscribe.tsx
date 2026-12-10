import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ConfettiField } from "@/components/common/BrandConfetti";
import { LoadingSpinner } from "@/components/loading/LoadingSpinner";

type Status = "loading" | "subscribed" | "unsubscribed" | "already_unsubscribed" | "invalid" | "error";
const ENDPOINT = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/newsletter-unsubscribe`;

/** Newsletter opt-out from the email footer link. Works signed out; nothing changes until the person confirms. */
export default function Unsubscribe() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const [status, setStatus] = useState<Status>("loading");
  const [email, setEmail] = useState("");
  const [busy, setBusy] = useState(false);

  const call = async (method: "GET" | "POST") => {
    try {
      const res = await fetch(`${ENDPOINT}?token=${encodeURIComponent(token)}`, { method });
      const data = await res.json().catch(() => ({}));
      const next = ["subscribed", "unsubscribed", "already_unsubscribed", "invalid"].includes(data.status) ? (data.status as Status) : "error";
      if (typeof data.email === "string") setEmail(data.email);
      setStatus(next);
    } catch {
      setStatus("error");
    }
  };

  useEffect(() => {
    document.title = "Unsubscribe | Lansa";
    if (!token) { setStatus("invalid"); return; }
    void call("GET");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const confirm = async () => { setBusy(true); await call("POST"); setBusy(false); };
  const done = status === "unsubscribed" || status === "already_unsubscribed";

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-white px-4 py-16 text-[#191f71]">
      <ConfettiField count={18} seed={9} />
      <div className="relative w-full max-w-md rounded-3xl border border-[#191f71]/10 bg-white p-8 text-center shadow-[0_18px_50px_-24px_rgba(25,31,113,0.35)]">
        <Link to="/" className="font-urbanist text-2xl font-black tracking-tight">Lansa</Link>
        {status === "loading" && <div className="mt-8 flex justify-center"><LoadingSpinner /></div>}
        {status === "subscribed" && (
          <>
            <h1 className="mt-6 font-urbanist text-2xl font-extrabold">Stop Lansa newsletters?</h1>
            <p className="mt-3 text-sm leading-relaxed text-[#1f2547]">
              <strong>{email}</strong> will no longer receive newsletters from Lansa. Emails about your account, such as sign-in, matches and messages, stay as they are.
            </p>
            <Button className="mt-6 h-12 w-full rounded-full bg-black text-white hover:bg-black/85" onClick={confirm} disabled={busy}>
              {busy ? "One moment…" : "Unsubscribe"}
            </Button>
          </>
        )}
        {done && (
          <div role="status">
            <h1 className="mt-6 font-urbanist text-2xl font-extrabold">
              {status === "unsubscribed" ? "You are unsubscribed" : "You were already unsubscribed"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#1f2547]">
              {email ? <strong>{email}</strong> : "This address"} will not receive Lansa newsletters. You will still get emails about your account, such as sign-in, matches and messages.
            </p>
          </div>
        )}
        {(status === "invalid" || status === "error") && (
          <div role="alert">
            <h1 className="mt-6 font-urbanist text-2xl font-extrabold">
              {status === "invalid" ? "This link is not valid" : "That did not work"}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-[#1f2547]">
              {status === "invalid"
                ? "Nothing was changed. Please use the unsubscribe link at the bottom of a Lansa newsletter."
                : "Nothing was changed. Please try again in a moment."}
            </p>
            {status === "error" && token && (
              <Button variant="pill-white" className="mt-6 h-12 w-full" onClick={() => { setStatus("loading"); void call("GET"); }}>Try again</Button>
            )}
          </div>
        )}
        <Link to="/" className="mt-6 inline-block text-sm font-bold text-[#2d7bef]">Go to lansa.online</Link>
      </div>
    </main>
  );
}
