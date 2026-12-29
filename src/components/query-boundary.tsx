import { Suspense } from "react";
import { ErrorBoundary } from "react-error-boundary";

interface QueryBoundaryProps {
  children: React.ReactNode;
  fallback: React.ReactNode;
  errorMessage?: string;
}

export const QueryBoundary = ({
  children,
  fallback,
  errorMessage = "Something went wrong. Please refresh the page.",
}: QueryBoundaryProps) => (
  <Suspense fallback={fallback}>
    <ErrorBoundary
      fallback={<p className="text-sm text-muted-foreground py-4">{errorMessage}</p>}
    >
      {children}
    </ErrorBoundary>
  </Suspense>
);
