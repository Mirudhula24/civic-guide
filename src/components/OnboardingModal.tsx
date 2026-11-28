"use client";

import { useEffect, useId, useState, type FormEvent } from "react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAppContext, type LanguageType } from "@/context/AppContext";
import { APP_LANGUAGES } from "@/lib/languages";
import { ApiService } from "@/services/api";

export interface OnboardingIdentity {
  userId: string;
  userName: string;
  phone: string;
}

interface OnboardingModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: (identity: OnboardingIdentity) => void;
}

/** Normalize Indian phone input to 10 digits, or return null if invalid. */
export function normalizeIndianPhone(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 10) return digits;
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  return null;
}

export function OnboardingModal({ open, onOpenChange, onSuccess }: OnboardingModalProps) {
  const {
    language,
    setLanguage,
    setUserId,
    setUserName,
    setPhone,
  } = useAppContext();

  const formId = useId();
  const nameId = `${formId}-name`;
  const phoneId = `${formId}-phone`;
  const languageId = `${formId}-language`;

  const [name, setName] = useState("");
  const [phoneInput, setPhoneInput] = useState("");
  const [selectedLanguage, setSelectedLanguage] = useState<LanguageType>(language);
  const [fieldErrors, setFieldErrors] = useState<{ name?: string; phone?: string }>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [hasSucceeded, setHasSucceeded] = useState(false);

  useEffect(() => {
    if (open) {
      setSelectedLanguage(language);
      setFieldErrors({});
      setFormError(null);
      setSuccessMessage(null);
      setIsSubmitting(false);
      setHasSucceeded(false);
    }
  }, [open, language]);

  const validate = () => {
    const errors: { name?: string; phone?: string } = {};
    const trimmedName = name.trim();
    if (!trimmedName) {
      errors.name = "Please enter your full name.";
    }
    if (!normalizeIndianPhone(phoneInput)) {
      errors.phone = "Enter a valid 10-digit Indian mobile number (with or without +91).";
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (isSubmitting || hasSucceeded) return;

    setFormError(null);
    setSuccessMessage(null);

    if (!validate()) return;

    const trimmedName = name.trim();
    const normalizedPhone = normalizeIndianPhone(phoneInput);
    if (!normalizedPhone) return;

    setIsSubmitting(true);

    try {
      const existing = await ApiService.lookupUserByPhone(normalizedPhone);

      let identity: OnboardingIdentity;

      if (existing?.userId) {
        identity = {
          userId: existing.userId,
          userName: existing.name || trimmedName,
          phone: existing.phone || normalizedPhone,
        };
        setUserId(identity.userId);
        setUserName(identity.userName);
        setPhone(identity.phone);
        if (existing.language) {
          setLanguage(existing.language as LanguageType);
        } else {
          setLanguage(selectedLanguage);
        }
        setSuccessMessage("Welcome back! Your profile has been restored.");
      } else {
        const registered = await ApiService.registerUser(
          normalizedPhone,
          trimmedName,
          selectedLanguage
        );
        if (!registered?.userId) {
          throw new Error("Registration succeeded but no userId was returned.");
        }
        identity = {
          userId: registered.userId,
          userName: trimmedName,
          phone: normalizedPhone,
        };
        setUserId(identity.userId);
        setUserName(identity.userName);
        setPhone(identity.phone);
        setLanguage(selectedLanguage);
        setSuccessMessage("You're all set. Your Assistance History is ready.");
      }

      setHasSucceeded(true);
      onSuccess?.(identity);
      // Keep isSubmitting true until the modal closes so the button stays disabled.
      window.setTimeout(() => {
        onOpenChange(false);
      }, 700);
    } catch (error) {
      console.error("Onboarding failed:", error);
      setFormError("We couldn't complete onboarding. Please check your connection and try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="max-w-md rounded-3xl border-2 border-border/50 bg-card/95 backdrop-blur-xl shadow-medium sm:rounded-3xl"
        aria-describedby={`${formId}-description`}
      >
        <DialogHeader>
          <DialogTitle className="text-2xl tracking-tight">Get started with Civic Bridge</DialogTitle>
          <DialogDescription id={`${formId}-description`}>
            Save your name and phone so we can show your personal Assistance History.
            This is not a password login — anyone with this phone number can restore the same profile on this device.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div className="space-y-2">
            <Label htmlFor={nameId}>Full name</Label>
            <Input
              id={nameId}
              name="name"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Enter your full name"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.name)}
              aria-describedby={fieldErrors.name ? `${nameId}-error` : undefined}
              className="rounded-xl bg-background/60"
            />
            {fieldErrors.name && (
              <p id={`${nameId}-error`} className="text-sm text-destructive" role="alert">
                {fieldErrors.name}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={phoneId}>Phone number</Label>
            <Input
              id={phoneId}
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phoneInput}
              onChange={(e) => setPhoneInput(e.target.value)}
              placeholder="10-digit mobile or +91…"
              disabled={isSubmitting}
              aria-invalid={Boolean(fieldErrors.phone)}
              aria-describedby={fieldErrors.phone ? `${phoneId}-error` : undefined}
              className="rounded-xl bg-background/60"
            />
            {fieldErrors.phone && (
              <p id={`${phoneId}-error`} className="text-sm text-destructive" role="alert">
                {fieldErrors.phone}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor={languageId}>Preferred language</Label>
            <Select
              value={selectedLanguage}
              onValueChange={(value) => setSelectedLanguage(value as LanguageType)}
              disabled={isSubmitting}
            >
              <SelectTrigger id={languageId} className="rounded-xl bg-background/60">
                <SelectValue placeholder="Select language" />
              </SelectTrigger>
              <SelectContent className="rounded-2xl border-border/50 bg-card max-h-64">
                {APP_LANGUAGES.map((lang) => (
                  <SelectItem key={lang.code} value={lang.code} className="rounded-xl">
                    {lang.nativeName} ({lang.name})
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {formError && (
            <p className="text-sm text-destructive" role="alert">
              {formError}
            </p>
          )}
          {successMessage && (
            <p className="text-sm text-secondary" role="status">
              {successMessage}
            </p>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              className="rounded-full"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Continue as guest
            </Button>
            <Button
              type="submit"
              className="rounded-full"
              disabled={isSubmitting || hasSucceeded}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden />
                  Saving…
                </>
              ) : (
                "Continue"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
