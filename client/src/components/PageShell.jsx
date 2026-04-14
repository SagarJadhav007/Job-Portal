import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

export function PageShell({
  title,
  description,
  backTo,
  backLabel,
  children,
  className,
  actions,
}) {
  return (
    <div className={cn("mx-auto max-w-4xl space-y-6 animate-fade-in", className)}>
      {backTo && (
        <Link
          to={backTo}
          className="inline-flex text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          ← {backLabel || "Back"}
        </Link>
      )}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        {(title || description) && (
          <div className="space-y-1">
            {title && (
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                {title}
              </h1>
            )}
            {description && (
              <p className="max-w-2xl text-sm text-muted-foreground">{description}</p>
            )}
          </div>
        )}
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
      {children}
    </div>
  );
}

export function LoadingLine({ message = "Loading…" }) {
  return (
    <p className="text-sm text-muted-foreground animate-pulse">{message}</p>
  );
}
