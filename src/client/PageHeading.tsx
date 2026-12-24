import { useEffect, useRef, type ReactNode } from 'react';

type Props = { className?: string; children: ReactNode };

/** Takes the focus when its page opens, so keyboards and screen readers start there. */
export function PageHeading({ className, children }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <h1 ref={heading} tabIndex={-1} className={className}>
      {children}
    </h1>
  );
}
