"use client";

import { Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface ApplyConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  schemeName: string;
  isSubmitting: boolean;
  hasSucceeded: boolean;
  error: string | null;
  onConfirm: () => void;
}

export function ApplyConfirmDialog({
  open,
  onOpenChange,
  schemeName,
  isSubmitting,
  hasSucceeded,
  error,
  onConfirm,
}: ApplyConfirmDialogProps) {
  const actionsLocked = isSubmitting || hasSucceeded;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-w-md rounded-3xl border-2 border-border/50 bg-card/95 backdrop-blur-xl shadow-medium sm:rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-tight">Confirm application record</DialogTitle>
          <DialogDescription className="space-y-3 text-left">
            <span className="block">
              You are about to save a tracking record for{" "}
              <span className="font-semibold text-foreground">{schemeName}</span> inside Civic
              Bridge.
            </span>
            <span className="block">
              This creates an application-tracking entry in your Assistance History so you can
              follow progress in this app.
            </span>
            <span className="block font-medium text-foreground">
              This does not submit an application to any external government portal.
            </span>
          </DialogDescription>
        </DialogHeader>

        {error && (
          <p className="text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        {hasSucceeded && (
          <p className="text-sm text-secondary" role="status">
            Application record created. Taking you to Assistance History…
          </p>
        )}

        <DialogFooter className="gap-2 sm:gap-0">
          <Button
            type="button"
            variant="outline"
            className="rounded-full"
            onClick={() => onOpenChange(false)}
            disabled={actionsLocked}
          >
            Cancel
          </Button>
          <Button
            type="button"
            className="rounded-full"
            onClick={onConfirm}
            disabled={actionsLocked}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                Saving…
              </>
            ) : hasSucceeded ? (
              "Saved"
            ) : (
              "Confirm"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
