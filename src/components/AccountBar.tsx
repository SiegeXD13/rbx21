import { useEffect, useState } from "react";
import { useRouter } from "@tanstack/react-router";
import { lovable } from "@/integrations/lovable-client";
import { Button } from "./ui/button";

const opts = () => ({ callbackURL: "/", errorCallbackURL: "/", locale: "en" });

export default function AccountBar() {
  const router = useRouter();
  const { data: session } = lovable.auth.useSession();
  const [error, setError] = useState("");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    if (p.get("error")) setError(`Sign-in didn't complete.${p.get("error_description") ? ` ${p.get("error_description")}` : ""}`);
  }, []);

  const done = (r: { error?: unknown } | undefined) => {
    if (r?.error) setError(r.error instanceof Error ? r.error.message : "Something went wrong. Try again.");
    else { setError(""); void router.invalidate(); }
  };

  const user = session?.user;
  return (
    <div className="flex flex-wrap items-center justify-end gap-2 px-4 pt-4 text-sm">
      {user ? <>
        {user.image && <img src={user.image} alt="" className="size-7 rounded-full" />}
        <span className="min-w-0 truncate text-menu-muted">{user.name ?? user.email ?? "Signed in"}</span>
        <Button variant="ghost" size="sm" onClick={() => done(lovable.auth.openAccount({ locale: "en" }) as { error?: unknown })}>Manage account</Button>
        <Button variant="ghost" size="sm" onClick={() => void lovable.auth.signOut({ callbackURL: "/" }).then(done)}>Sign out</Button>
      </> : <>
        <Button variant="ghost" size="sm" onClick={() => void lovable.auth.signIn(opts()).then(done)}>Sign in</Button>
        <Button variant="menu" size="sm" onClick={() => void lovable.auth.signUp(opts()).then(done)}>Create account</Button>
      </>}
      {error && <p role="alert" className="w-full text-right text-primary">{error} <button className="underline" onClick={() => void lovable.auth.signIn(opts()).then(done)}>Try again</button></p>}
    </div>
  );
}
