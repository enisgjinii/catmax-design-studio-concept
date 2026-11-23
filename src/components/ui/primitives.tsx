"use client";

import { Accordion as A, Dialog as D, Slider as S, Switch as Sw, ToggleGroup as T } from "radix-ui";
import { ChevronDown, X } from "lucide-react";
import { type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";

/* ---------------- Dialog ---------------- */
export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
  className,
  variant = "center",
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  children: ReactNode;
  className?: string;
  variant?: "center" | "sheet";
}) {
  return (
    <D.Root open={open} onOpenChange={onOpenChange}>
      <D.Portal>
        <D.Overlay className="anim-fade fixed inset-0 z-50 bg-[rgb(10_16_12/0.55)] backdrop-blur-[2px]" />
        <D.Content
          className={cn(
            "anim-pop fixed z-50 flex max-h-[92dvh] flex-col overflow-hidden border border-border bg-surface shadow-pop outline-none",
            variant === "center"
              ? "left-1/2 top-1/2 w-[min(680px,calc(100vw-24px))] -translate-x-1/2 -translate-y-1/2 rounded-lg"
              : "anim-sheet inset-x-0 bottom-0 rounded-t-lg sm:inset-x-auto sm:left-1/2 sm:top-1/2 sm:w-[min(680px,calc(100vw-24px))] sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-lg",
            className,
          )}
        >
          <div className="flex items-start justify-between gap-4 border-b border-border px-5 py-4">
            <div className="min-w-0">
              <D.Title className="text-lg font-semibold leading-snug">{title}</D.Title>
              {description ? <D.Description className="mt-1 text-sm text-ink-muted">{description}</D.Description> : <D.Description className="sr-only">{title}</D.Description>}
            </div>
            <D.Close className="btn btn-ghost btn-icon -mr-2 -mt-1 shrink-0" aria-label="Close">
              <X className="size-5" aria-hidden />
            </D.Close>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-4 safe-bottom">{children}</div>
        </D.Content>
      </D.Portal>
    </D.Root>
  );
}

/* ---------------- Accordion ---------------- */
export function Accordion({ children, defaultValue }: { children: ReactNode; defaultValue: string[] }) {
  return (
    <A.Root type="multiple" defaultValue={defaultValue} className="divide-y divide-border">
      {children}
    </A.Root>
  );
}

export function Section({ value, title, hint, children }: { value: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <A.Item value={value} className="py-1">
      <A.Header>
        <A.Trigger className="group flex min-h-12 w-full items-center justify-between gap-3 rounded-md py-2 text-left">
          <span>
            <span className="block text-[0.9375rem] font-semibold">{title}</span>
            {hint ? <span className="block text-xs font-normal text-ink-muted">{hint}</span> : null}
          </span>
          <ChevronDown className="size-4 shrink-0 text-ink-muted transition-transform duration-200 group-data-[state=open]:rotate-180" aria-hidden />
        </A.Trigger>
      </A.Header>
      <A.Content className="accordion-content overflow-hidden">
        <div className="pb-4 pt-1">{children}</div>
      </A.Content>
    </A.Item>
  );
}

/* ---------------- Slider with live value ---------------- */
export function SliderField({
  label,
  value,
  min,
  max,
  step,
  format,
  onChange,
  onCommit,
  help,
  testId,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
  onCommit?: () => void;
  help?: string;
  testId?: string;
}) {
  const id = useId();
  return (
    <div className="py-1.5" data-testid={testId}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label id={`${id}-l`} className="text-sm font-medium">
          {label}
        </label>
        <output className="text-sm tabular-nums text-ink" aria-live="off" data-testid={testId ? `${testId}-value` : undefined}>
          {format(value)}
        </output>
      </div>
      <S.Root
        className="relative flex h-6 w-full touch-none select-none items-center"
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={([v]) => onChange(v)}
        onValueCommit={() => onCommit?.()}
        aria-labelledby={`${id}-l`}
      >
        <S.Track className="relative h-1.5 grow rounded-full bg-border">
          <S.Range className="absolute h-full rounded-full bg-accent" />
        </S.Track>
        <S.Thumb
          aria-label={label}
          className="block size-5 rounded-full border-2 border-accent bg-surface shadow-card transition-transform hover:scale-110 focus-visible:scale-110"
        />
      </S.Root>
      <div className="mt-0.5 flex justify-between text-[11px] text-ink-faint">
        <span>{format(min)}</span>
        <span>{help ?? ""}</span>
        <span>{format(max)}</span>
      </div>
    </div>
  );
}

/* ---------------- Segmented (radio-like) ---------------- */
export function Segmented<V extends string>({
  value,
  onChange,
  options,
  label,
  className,
}: {
  value: V;
  onChange: (v: V) => void;
  options: { value: V; label: ReactNode; sr?: string; testId?: string }[];
  label: string;
  className?: string;
}) {
  return (
    <T.Root
      type="single"
      value={value}
      onValueChange={(v) => v && onChange(v as V)}
      aria-label={label}
      className={cn("inline-flex w-full flex-wrap gap-1 rounded-full border border-border bg-surface-2 p-1", className)}
    >
      {options.map((o) => (
        <T.Item
          key={o.value}
          value={o.value}
          aria-label={o.sr}
          data-testid={o.testId}
          className="min-h-9 flex-1 rounded-full px-3 text-[0.8125rem] font-medium text-ink-muted transition-colors hover:text-ink data-[state=on]:bg-surface data-[state=on]:text-ink data-[state=on]:shadow-card"
        >
          {o.label}
        </T.Item>
      ))}
    </T.Root>
  );
}

/* ---------------- Switch ---------------- */
export function SwitchField({ label, checked, onChange, help, testId }: { label: string; checked: boolean; onChange: (c: boolean) => void; help?: string; testId?: string }) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-1.5">
      <label htmlFor={id} className="min-w-0 text-sm">
        <span className="block font-medium">{label}</span>
        {help ? <span className="block text-xs text-ink-muted">{help}</span> : null}
      </label>
      <Sw.Root
        id={id}
        checked={checked}
        onCheckedChange={onChange}
        data-testid={testId}
        className="relative h-6 w-11 shrink-0 rounded-full bg-border-strong transition-colors data-[state=checked]:bg-accent"
      >
        <Sw.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-card transition-transform data-[state=checked]:translate-x-[22px]" />
      </Sw.Root>
    </div>
  );
}

/* ---------------- Misc ---------------- */
export function Chip({ tone, children, title }: { tone?: "verified" | "concept" | "warn"; children: ReactNode; title?: string }) {
  return (
    <span className="chip" data-tone={tone} title={title}>
      {children}
    </span>
  );
}
