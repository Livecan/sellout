"use client";

import { useActionState } from "react";
import { unlockPrivateItems } from "@/app/(public)/access/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface AccessCodeFormProps {
  /** Pre-filled code, e.g. from a shared link "/access?code=123456". */
  defaultCode?: string;
  /** Where to go after unlocking. */
  returnTo?: string;
}

export function AccessCodeForm({ defaultCode, returnTo = "/" }: AccessCodeFormProps) {
  const [state, formAction, isPending] = useActionState(unlockPrivateItems, {});
  return (
    <form action={formAction} className="space-y-3">
      <input type="hidden" name="returnTo" value={returnTo} />
      <div className="space-y-2">
        <Label htmlFor="code">Access code</Label>
        <div className="flex gap-2">
          <Input
            id="code"
            name="code"
            defaultValue={defaultCode}
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="123456"
            maxLength={12}
            required
            className="max-w-40 font-mono text-lg tracking-widest"
          />
          <Button type="submit" disabled={isPending}>
            {isPending ? "Checking…" : "Unlock"}
          </Button>
        </div>
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
    </form>
  );
}
