"use client";

import type { ComponentProps } from "react";
import { Input } from "@/components/ui/input";
import { formatPhone, formatPhoneInput } from "@/lib/phone";

export function PhoneInput({
  value,
  onChange,
  onBlur,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "type"> & {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Input
      {...props}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      value={value}
      onChange={(event) => onChange(formatPhoneInput(value, event.target.value))}
      onBlur={(event) => {
        onChange(formatPhone(value));
        onBlur?.(event);
      }}
      onPaste={(event) => {
        const text = event.clipboardData.getData("text");
        if (!text) return;
        event.preventDefault();
        onChange(formatPhone(text));
      }}
    />
  );
}
