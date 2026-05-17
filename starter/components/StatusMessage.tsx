"use client";

import type { UserFacingError } from "@/lib/errors";

type Props = {
  variant: "success" | "error" | "info" | "warning";
  title: string;
  message?: string;
  action?: string;
  onDismiss?: () => void;
};

const STYLES = {
  success: "bg-green-50 border-green-300 text-green-900",
  error: "bg-red-50 border-red-300 text-red-900",
  info: "bg-blue-50 border-blue-300 text-blue-900",
  warning: "bg-amber-50 border-amber-300 text-amber-900",
};

export function StatusMessage({ variant, title, message, action, onDismiss }: Props) {
  return (
    <div role="alert" className={`rounded-lg border-2 p-4 ${STYLES[variant]}`}>
      <div className="flex justify-between gap-2">
        <p className="font-semibold text-lg">{title}</p>
        {onDismiss ? (
          <button
            type="button"
            onClick={onDismiss}
            className="text-sm underline shrink-0 min-h-[44px] min-w-[44px]"
            aria-label="Dismiss"
          >
            Dismiss
          </button>
        ) : null}
      </div>
      {message ? <p className="mt-1 text-base">{message}</p> : null}
      {action ? <p className="mt-2 text-sm opacity-90">{action}</p> : null}
    </div>
  );
}

export function ErrorBanner({ error, onDismiss }: { error: UserFacingError; onDismiss?: () => void }) {
  return (
    <StatusMessage
      variant="error"
      title={error.title}
      message={error.message}
      action={error.action}
      onDismiss={onDismiss}
    />
  );
}

export function SuccessBanner({
  title,
  message,
}: {
  title: string;
  message?: string;
}) {
  return <StatusMessage variant="success" title={title} message={message} />;
}
