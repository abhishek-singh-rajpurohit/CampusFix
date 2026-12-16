"use client";

import React from "react";
import { AlertTriangle } from "lucide-react";
import { Button, Card } from "@/components/ui/primitives";

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode; fallbackTitle?: string },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode; fallbackTitle?: string }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Card className="mx-auto my-8 max-w-lg p-6 text-center">
          <AlertTriangle className="mx-auto h-8 w-8 text-[var(--error)]" aria-hidden="true" />
          <h2 className="mt-3 text-lg font-bold text-[var(--text)]">
            {this.props.fallbackTitle || "Unable to load this section"}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Please retry or refresh the page.
          </p>
          <Button
            className="mt-4"
            variant="outline"
            onClick={() => this.setState({ hasError: false })}
          >
            Retry
          </Button>
        </Card>
      );
    }
    return this.props.children;
  }
}
