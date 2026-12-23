'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useState, type ComponentProps } from 'react';

type IntentLinkProps = Pick<ComponentProps<'a'>, 'className' | 'children' | 'aria-current'> & {
  readonly href: Route;
};

/**
 * A link that preloads when somebody reaches for it, not when it appears.
 *
 * `next/link` preloads every link in the viewport, and the shell shows a dozen
 * on every page. Each of those pages is rendered per request, so opening one
 * page cost the server twenty-two more requests, all of them reading the
 * session and the ledger's name, for pages most visitors never open. That is
 * invisible at one visitor and is most of the load when a link to the demo is
 * shared widely.
 *
 * `prefetch={false}` alone would also stop the preload on hover, and every
 * click would then wait for the server before showing anything. Hover and
 * keyboard focus come a moment before a click, which is long enough to fetch
 * the loading state and rarely wrong about where the visitor is going.
 */
export function IntentLink({ href, ...anchor }: IntentLinkProps) {
  const [reachedFor, setReachedFor] = useState(false);
  const preload = () => setReachedFor(true);

  return (
    <Link
      {...anchor}
      href={href}
      // `null` is next/link's own default, as if this prop were never passed.
      prefetch={reachedFor ? null : false}
      onMouseEnter={preload}
      onFocus={preload}
    />
  );
}
