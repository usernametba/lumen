import * as TT from '@radix-ui/react-tooltip';
import { forwardRef, type ComponentPropsWithoutRef, type ReactNode } from 'react';

interface OwnProps {
  content: ReactNode;
  children: ReactNode;
  side?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number;
}

type Props = OwnProps & Omit<ComponentPropsWithoutRef<typeof TT.Trigger>, keyof OwnProps>;

// This component forwards any incoming props (e.g. from <Dropdown.Trigger asChild>)
// into <TT.Trigger asChild>, which uses Radix Slot to merge them onto the *real*
// element child (the Button). Without this passthrough, a Dropdown's onClick would
// land on Tooltip's rendered root and never reach the button → menu wouldn't open.
export const Tooltip = forwardRef<HTMLButtonElement, Props>(function Tooltip(
  { content, children, side = 'top', delay = 250, ...rest },
  ref,
) {
  return (
    <TT.Provider delayDuration={delay}>
      <TT.Root>
        <TT.Trigger asChild ref={ref} {...rest}>
          {children}
        </TT.Trigger>
        <TT.Portal>
          <TT.Content
            side={side}
            sideOffset={6}
            className="glass-strong z-50 rounded-[var(--radius-sm)] px-2 py-1 text-xs text-[var(--fg)]"
          >
            {content}
          </TT.Content>
        </TT.Portal>
      </TT.Root>
    </TT.Provider>
  );
});
