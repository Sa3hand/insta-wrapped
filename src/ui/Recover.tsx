import type { ComponentChildren } from 'preact';
import { useErrorBoundary } from 'preact/hooks';

/** Shows the fallback in place of children that fail to render, so one odd piece of data never empties the page. */
export function Recover({ fallback, children }: { fallback: ComponentChildren; children: ComponentChildren }) {
  const [error] = useErrorBoundary();
  return <>{error ? fallback : children}</>;
}
