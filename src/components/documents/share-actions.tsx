"use client";

import { useState } from "react";
import { toast } from "sonner";
import { absoluteAppUrl } from "@/lib/public-url";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ShareActions({
  title,
  href,
  phone,
  email,
  customerFirst,
  brandName,
}: {
  title: string;
  href: string;
  phone?: string;
  email: string | null;
  customerFirst: string;
  brandName: string;
}) {
  const [channel, setChannel] = useState<"sms" | "email" | null>(null);
  const link = absoluteAppUrl(href);
  const sms = `Hi ${customerFirst}, your ${brandName} document ${title} is ready: ${link}`;
  const mail = `Hello ${customerFirst},\n\nYour ${brandName} document ${title} is here:\n${link}\n`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied");
    } catch {
      toast.error("Copy did not succeed. Select the link in the dialog.");
      setChannel("sms");
    }
  }

  return (
    <div className="grid gap-2">
      <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Share</p>
      <Button variant="outline" className="h-10" onClick={copy}>
        Copy link
      </Button>
      <Button variant="outline" className="h-10" onClick={() => setChannel("sms")} disabled={!phone}>
        Text the link
      </Button>
      <Button variant="outline" className="h-10" onClick={() => setChannel("email")} disabled={!email}>
        Email the link
      </Button>
      {!email ? <p className="text-xs text-muted-foreground">No email on file. Text the link, or add an email later.</p> : null}
      <Dialog open={channel != null} onOpenChange={(open) => !open && setChannel(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{channel === "email" ? "Email draft" : "Text draft"}</DialogTitle>
            <DialogDescription>Mock send. The message stays in this browser.</DialogDescription>
          </DialogHeader>
          <p className="rounded-xl bg-muted p-3 text-sm whitespace-pre-wrap">{channel === "email" ? mail : sms}</p>
          <DialogFooter>
            <Button
              className="h-11"
              onClick={() => {
                toast.success(channel === "email" ? "Email marked sent" : "Text marked sent");
                setChannel(null);
              }}
            >
              Mark as sent
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
