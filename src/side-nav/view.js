/**
 * AWT Side nav — view-side store.
 *
 * One job: keep the side nav's links reachable on a narrow screen.
 *
 * A persistent side nav is a 16rem fixed panel. Below Carbon's `lg` breakpoint
 * (66rem) there is no room for it, so theme.css hides it outright — see the
 * comment there for why `display: none` beats Carbon's own `inline-size: 0`
 * (0-width plus `overflow: hidden` leaves the links focusable and invisible, a
 * WCAG 2.4.7 failure). Hiding it, though, is only half an answer: the links go
 * with it, and on the Documentation preset those links are the site's docs
 * pages. Carbon's guidance is that a persistent side nav collapses into the
 * header's menu button on small screens, so that is what this does — below the
 * breakpoint the nav's `<nav>` element moves into the header's slide-out menu,
 * and moves back when the viewport gets wide enough for the docked panel again.
 *
 * Why move the node rather than mirror Carbon's DOM: Carbon's React UI Shell
 * makes the SIDE NAV the small-screen panel and folds the header's items into it
 * (`HeaderSideNavItems`). Reaching that arrangement here would mean replacing
 * the header drawer `awt/header-nav` already ships — its backdrop, Escape
 * handling, Tab loop and focus restoration — and running two different
 * small-screen mechanisms depending on whether a side nav happens to be present.
 * Moving into the existing drawer keeps one mechanism and inherits all of that
 * behavior for free: `awt/header-nav`'s keyboard handling queries
 * `.cds--header__nav` for focusable children, so the folded-in links join the
 * Tab loop with no extra code. The side nav's own CSS comes along unchanged —
 * Carbon's `__link` / `__item` / `__menu` rules are not scoped to
 * `.cds--side-nav`, so the links look the same inside the drawer.
 *
 * The moved element is the whole `<nav aria-label="…">`, not the bare list, so
 * the links keep their own accessible name instead of being absorbed into the
 * primary navigation's. Two named navigation landmarks nest, which is what a
 * screen-reader user wants here: "Primary" and "Side navigation" both stay in
 * the landmarks list.
 *
 * Which header: the one the side nav sits in, as on the Documentation preset,
 * or else the page's own. A side nav placed in a post or page (an "On this
 * page" menu at the top of an article, say) has no header around it, and until
 * 2026-12-19 this looked only for one, so below the breakpoint its links were
 * hidden with nowhere to go. Wherever the block sits, its links now end up
 * behind the same menu button.
 *
 * Limitation, deliberate: if the page's header has no `awt/header-nav` there is
 * no menu button and no panel to fold into, and the links stay unreachable below
 * the breakpoint. All four shipped header presets pair the two.
 *
 * Nothing here depends on a design system's class names or breakpoints. The
 * nav is the `<aside>`'s own `<nav>` child, and the width it folds at comes
 * from the `--awt-side-nav-fold` CSS custom property on the `<aside>`, so a
 * design system whose header menu button appears at a different width sets its
 * own. theme.css sets Carbon's; it must match the `max-width` of the media query
 * there that hides the docked nav, because CSS cannot use a custom property in
 * a media query.
 */

import { store, getElement } from '@wordpress/interactivity';

// Carbon's `lg` breakpoint, expressed the way Carbon's own compiled media
// queries do (`max-width: 65.98rem`), so the JS flips on exactly the same edge
// the CSS does. Off-by-one here would either double up the nav or drop it.
// Used when `--awt-side-nav-fold` is unset or not a length.
const DEFAULT_FOLD = '65.98rem';

store( 'awt/side-nav', {
	callbacks: {
		foldIntoHeaderMenu() {
			const aside = getElement().ref;
			if ( ! aside ) {
				return;
			}
			const nav = aside.querySelector( ':scope > nav' );
			// The header and its menu are found by what they are, not by a
			// design system's class names: the <header> around the header nav
			// block, and the <nav> in that block's own wrapper. The wrapper is
			// found by WordPress's block class, which every design system's
			// output carries; `awt-header-nav` is only on Carbon's, where it
			// also switches on the header's own fit measuring.
			const header =
				aside.closest( 'header' ) ||
				aside.ownerDocument
					.querySelector( '.wp-block-awt-header-nav' )
					?.closest( 'header' );
			const drawer = header?.querySelector(
				'.wp-block-awt-header-nav > nav'
			);
			if ( ! nav || ! drawer ) {
				return;
			}

			const view = aside.ownerDocument.defaultView;
			const fold =
				view
					.getComputedStyle( aside )
					.getPropertyValue( '--awt-side-nav-fold' )
					.trim() || DEFAULT_FOLD;
			let mq = view.matchMedia( `(max-width: ${ fold })` );
			if ( mq.media === 'not all' ) {
				mq = view.matchMedia( `(max-width: ${ DEFAULT_FOLD })` );
			}
			const sync = () => {
				if ( mq.matches ) {
					if ( nav.parentElement !== drawer ) {
						nav.classList.add( 'awt-side-nav--in-header-menu' );
						drawer.append( nav );
					}
				} else if ( nav.parentElement !== aside ) {
					nav.classList.remove( 'awt-side-nav--in-header-menu' );
					aside.append( nav );
				}
			};

			sync();
			mq.addEventListener( 'change', sync );
		},
	},
} );
