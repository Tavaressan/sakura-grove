import { Component, Suspense, type ReactNode } from "react";

type Props = {
  /** Names the model in the error log. */
  name: string;
  onError?: () => void;
  children: ReactNode;
};

/**
 * Around everything that loads a model. A missing or broken one leaves the rest
 * of the scene, and the page, running without it.
 */
export class ModelBoundary extends Component<Props, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(`[${this.props.name}] model failed to load`, error);
    this.props.onError?.();
  }

  render() {
    if (this.state.failed) return null;
    return <Suspense fallback={null}>{this.props.children}</Suspense>;
  }
}
