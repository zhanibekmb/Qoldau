"use client";

import { FieldError, Input, Label } from "@/components/ui";
import { formatNamePart, LATIN_NAME } from "@/lib/auth";
import { useI18n } from "@/lib/i18n";

export interface NameValue { first: string; last: string }

/** Returns the formatted name, or null after marking which field is wrong. */
export function checkName(value: NameValue): NameValue | null {
  const first = formatNamePart(value.first);
  const last = formatNamePart(value.last);
  return LATIN_NAME.test(first) && LATIN_NAME.test(last) ? { first, last } : null;
}

/** First/last name inputs in Latin letters, as on the SDU student card. Case is fixed when a field loses focus. */
export function NameFields({ idPrefix, value, onChange, error }: {
  idPrefix: string;
  value: NameValue;
  onChange: (v: NameValue) => void;
  error?: string;
}) {
  const { t } = useI18n();
  const field = (key: keyof NameValue, label: string, autoComplete: string, placeholder: string) => (
    <div>
      <Label htmlFor={`${idPrefix}-${key}`}>{label}</Label>
      <Input id={`${idPrefix}-${key}`} autoComplete={autoComplete} placeholder={placeholder} lang="en" required
        maxLength={60} invalid={!!error && !LATIN_NAME.test(formatNamePart(value[key]))}
        aria-describedby={`${idPrefix}-hint ${idPrefix}-error`} value={value[key]}
        onBlur={() => onChange({ ...value, [key]: formatNamePart(value[key]) })}
        onChange={(e) => onChange({ ...value, [key]: e.target.value })} />
    </div>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {field("first", t("auth.firstName"), "given-name", "Aigerim")}
      {field("last", t("auth.lastName"), "family-name", "Sultanova")}
      <p id={`${idPrefix}-hint`} className="-mt-2 text-xs text-muted sm:col-span-2">{t("auth.nameHint")}</p>
      {error && <div className="-mt-3 sm:col-span-2"><FieldError id={`${idPrefix}-error`}>{error}</FieldError></div>}
    </div>
  );
}
