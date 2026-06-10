"use client";

import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface McpHeaderProviderDialogProps {
  open: boolean;
  providerName: string;
  credentialLabel: string;
  credentialPlaceholder: string;
  helpText: string;
  submitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (credentialValue: string) => void;
}

export function McpHeaderProviderDialog({
  open,
  providerName,
  credentialLabel,
  credentialPlaceholder,
  helpText,
  submitting,
  onOpenChange,
  onSubmit,
}: McpHeaderProviderDialogProps) {
  const [credentialValue, setCredentialValue] = useState("");

  useEffect(() => {
    if (!open) {
      setCredentialValue("");
    }
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Connect {providerName}</DialogTitle>
          <DialogDescription>{helpText}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            const trimmedValue = credentialValue.trim();
            if (trimmedValue.length === 0) {
              return;
            }
            onSubmit(trimmedValue);
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="mcp-provider-credential">{credentialLabel}</Label>
            <Input
              id="mcp-provider-credential"
              type="password"
              autoComplete="off"
              value={credentialValue}
              placeholder={credentialPlaceholder}
              onChange={(event) => setCredentialValue(event.target.value)}
              required
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={submitting || credentialValue.trim().length === 0}
            >
              {submitting ? (
                <>
                  <Loader2 className="mr-1 size-3 animate-spin" />
                  Connecting...
                </>
              ) : (
                `Connect ${providerName}`
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
