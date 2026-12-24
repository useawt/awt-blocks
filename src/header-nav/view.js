/**
 * AWT Header navigation — view-side store.
 *
 * Two responsibilities:
 *
 *   1. Mobile drawer. Below Carbon's `lg` breakpoint (66rem) the bundled
 *      Carbon CSS hides `.cds--header__nav` and shows the hamburger
 *      (`.cds--header__menu-trigger`). `toggleNav` flips the shared
 *      `state.navOpen`, which adds `.awt-nav-open` to the <nav> + backdrop →
 *      theme.css turns the nav into a left slide-in panel. Escape closes it
 *      and restores focus to the trigger. A link to a part of the same page
 *      closes it too, and focus goes on from there (see `onWindowClick`).
 *
 *      `navOpen` is shared store STATE (not element context) so the hamburger
 *      trigger can be relocated before the brand (see `relocateTrigger`) and
 *      still control the nav from a different part of the DOM.
 *
 *   2. Multi-level menus (awt/header-menu). Each submenu <li> provides its own
 *      `submenuOpen` CONTEXT. Toggling it flips `aria-expanded` on the title;
 *      Carbon's adjacency rule reveals the submenu (desktop dropdown) and the
 *      drawer CSS makes it an inline accordion on mobile. Closes on outside
 *      click, on Escape, via keyboard (Enter / Space) on the title, and when
 *      one of its links goes to a part of the same page.
 *
 * `relocateTrigger` moves the hamburger to sit right after the skip-link
 * (before the brand) so keyboard focus reaches it before the logo on mobile
 * (WCAG 2.4.3) — mirroring Carbon's DOM order. The trigger is its own
 * Interactivity region, so moving the node doesn't disturb the nav region.
 *
 * Actions that read the event synchronously or call event.preventDefault()
 * are wrapped in `withSyncEvent()` (required by the Interactivity API).
 */

import {
	store,
	getContext,
	getElement,
	withSyncEvent,
} from '@wordpress/interactivity';
import { followedTarget } from '../shared/page-link';

const SPACE_KEYS = [ ' ', 'Spacebar', 'Space' ];

// The element under the latest mouse or touch press, until its click or the
// next key press. Safari does not focus a link when it is clicked, so pressing
// a submenu link blurs the title with no new focus target (for touch, only
// after the finger lifts). `onSubmenuFocusOut` reads this to tell that apart
// from focus really leaving the page.
let pressTarget = null;
if ( typeof window !== 'undefined' ) {
	const clearPress = () => {
		pressTarget = null;
	};
	window.addEventListener(
		'pointerdown',
		( event ) => {
			pressTarget = event.target;
		},
		true
	);
	window.addEventListener( 'click', clearPress, true );
	window.addEventListener( 'keydown', clearPress, true );
}

/**
 * Collapse the header when the menu does not fit, rather than at a width.
 *
 * How wide the row needs to be depends on how many items the menu has and how
 * long their labels are, which no breakpoint can know. Carbon's is 66rem — the
 * width its own short menu needs — and a nine-item menu overflowed it, wrapping
 * the last item and pushing the sign-in button off the edge of the screen.
 *
 * The menu bar never wraps (theme.css), so an overflowing header is a real
 * overflow and can be measured. The class goes on <html> because the drawer,
 * its backdrop and the header itself all react to it.
 */
const COLLAPSED = 'awt-header-collapsed';

// Worn only while the header is being measured. theme.css turns off every
// transition in the header underneath it — see the note there.
const MEASURING = 'awt-header-measuring';

// The header, its nav and a submenu's title are found by what they are, never
// by a design system's class names, so the menu works whichever system draws
// it: the header is the <header> around the nav block, the nav is the <nav> in
// the block's own `awt-header-nav` wrapper, and a submenu's title is the
// control in it that names the submenu list with `aria-controls`.
const headerOf = ( el ) => el?.closest( 'header' );
const navIn = ( header ) => header?.querySelector( '.awt-header-nav > nav' );

function fitHeader() {
	const header = headerOf( document.querySelector( '.awt-header-nav' ) );
	if ( ! header ) {
		return;
	}
	const root = document.documentElement;

	// Measure in the row state, whatever the current state is. Reading a
	// layout property forces the browser to resolve it now, and nothing is
	// painted in between, so this does not flicker.
	//
	// Every call measures, including the height-only resizes a phone fires
	// while the URL bar hides. Skipping those was tried and reverted: width is
	// not the only input — a menu that gains an item has to collapse at the
	// same window size — and measuring rather than assuming a width is the
	// whole point of this header.
	const wasCollapsed = root.classList.contains( COLLAPSED );
	root.classList.add( MEASURING );
	root.classList.remove( COLLAPSED );

	// Measure as a scroll container. On a box that overflows visibly,
	// `scrollWidth` counts only content that escapes the PADDING box — so a
	// header contained to the content width (AWT Settings → Appearance →
	// Header) reported no overflow at all while its menu spilled into the
	// gutter it was supposed to stay out of. Under `overflow: hidden` the
	// padding is part of the scroll area and the row is measured against the
	// width it actually has. Set and undone between two layout reads, so
	// nothing paints in between.
	const previousOverflow = header.style.overflow;
	header.style.overflow = 'hidden';
	// A side nav folded into the menu (side-nav/view.js, below 66rem) always
	// means the menu button. Its links are a vertical list that belongs in the
	// slide-out menu, and they never make the row overflow sideways, so
	// measuring alone kept a short menu as a row and left those links spilling
	// out below the header, over the page (found 2026-12-19 at 800px).
	const overflows =
		!! header.querySelector( '.awt-side-nav--in-header-menu' ) ||
		header.scrollWidth > header.clientWidth + 1;
	header.style.overflow = previousOverflow;

	root.classList.toggle( COLLAPSED, overflows );

	// Settle the header back into its real state while transitions are still
	// suppressed. Without this read the browser never sees that state on its
	// own: it would go straight from the measured one to a header whose
	// transitions are back on, and animate the difference — which is the
	// drawer sliding out, on every scroll of the page.
	void header.offsetWidth;
	root.classList.remove( MEASURING );

	// A drawer left open while the header goes back to a row would strand the
	// panel on screen with nothing to close it.
	if ( wasCollapsed && ! overflows && state.navOpen ) {
		state.navOpen = false;
	}
}

let fitQueued = false;
function scheduleFit() {
	if ( fitQueued ) {
		return;
	}
	fitQueued = true;
	requestAnimationFrame( () => {
		fitQueued = false;
		fitHeader();
	} );
}

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Visible (rendered) focusable items inside the open drawer — excludes links
// in collapsed submenus (display:none).
const isVisible = ( el ) =>
	!! ( el.offsetWidth || el.offsetHeight || el.getClientRects().length );
const menuItems = ( nav ) =>
	[ ...nav.querySelectorAll( FOCUSABLE ) ].filter( isVisible );
const triggerOf = ( el ) =>
	headerOf( el )?.querySelector( '.awt-header-nav__trigger' );

const { state } = store( 'awt/header-nav', {
	state: {
		navOpen: false,
		// `labelOpen` / `labelClose` are seeded server-side (translated).
		get navClosed() {
			return ! state.navOpen;
		},
		get triggerLabel() {
			return state.navOpen ? state.labelClose : state.labelOpen;
		},
	},
	actions: {
		toggleNav() {
			state.navOpen = ! state.navOpen;
		},
		closeNav() {
			state.navOpen = false;
		},
		onWindowKey: withSyncEvent( ( event ) => {
			// Behind an open modal the key is the modal's.
			if (
				event.key !== 'Escape' ||
				! state.navOpen ||
				getElement().ref?.closest( '[inert]' )
			) {
				return;
			}
			// focusManage returns focus to the trigger once navOpen flips false.
			state.navOpen = false;
		} ),
		// A link in the open menu to a part of the same page: its own items, or
		// those of a side nav folded into it. No new page loads, so the menu
		// stayed open over the place the visitor asked for (reported
		// 2026-12-24). The browser follows the link after this, and the next
		// Tab goes on from the target, so focus leaves the menu here: left in
		// it, `focusManage` would send it back to the menu button.
		onWindowClick: withSyncEvent( ( event ) => {
			const nav = getElement().ref?.querySelector( ':scope > nav' );
			if ( ! state.navOpen || ! nav?.contains( event.target ) ) {
				return;
			}
			const target = followedTarget( event );
			if ( ! target || nav.contains( target ) ) {
				return;
			}
			const active = nav.ownerDocument.activeElement;
			if ( nav.contains( active ) ) {
				active.blur();
			}
			state.navOpen = false;
		} ),
		// Focus is NOT moved on open — it stays on the trigger. Pressing Tab
		// then routes INTO the open menu (instead of the brand that follows the
		// trigger in the DOM). Shift+Tab from the trigger is left to default
		// (→ skip-link), so the reverse path is natural.
		onTriggerKey: withSyncEvent( ( event ) => {
			if ( event.key !== 'Tab' || event.shiftKey || ! state.navOpen ) {
				return;
			}
			const nav = navIn( headerOf( getElement().ref ) );
			const items = nav ? menuItems( nav ) : [];
			if ( ! items.length ) {
				return;
			}
			event.preventDefault();
			items[ 0 ].focus();
		} ),
		onMenuKey: withSyncEvent( ( event ) => {
			if ( event.key !== 'Tab' || ! state.navOpen ) {
				return;
			}
			const nav = getElement().ref;
			const items = menuItems( nav );
			if ( ! items.length ) {
				return;
			}
			const active = nav.ownerDocument.activeElement;
			if ( event.shiftKey && active === items[ 0 ] ) {
				// Shift+Tab off the first item → back to the trigger.
				event.preventDefault();
				triggerOf( nav )?.focus();
			}
			// Tab off the last item is left to the browser: focus goes on in
			// page order, to the header controls after the menu, and
			// onMenuFocusOut closes the menu. It used to close the menu and
			// jump to the main content, skipping the color scheme button and
			// the breadcrumb (outside accessibility review, 2026-10-20).
		} ),
		// Close the open drawer once focus has moved to something outside it.
		// Not for the trigger (Shift+Tab off the first item goes there and the
		// menu stays open), and not when nothing takes focus: a press on a
		// link in Safari, or a click on the page, which the backdrop handles.
		onMenuFocusOut: withSyncEvent( ( event ) => {
			if ( ! state.navOpen ) {
				return;
			}
			const nav = getElement().ref;
			const next = event.relatedTarget;
			if ( ! next || nav.contains( next ) || next === triggerOf( nav ) ) {
				return;
			}
			state.navOpen = false;
		} ),

		toggleSubmenu: withSyncEvent( ( event ) => {
			event.preventDefault();
			const ctx = getContext();
			ctx.submenuOpen = ! ctx.submenuOpen;
		} ),
		onSubmenuKey: withSyncEvent( ( event ) => {
			if ( event.key === 'Enter' || SPACE_KEYS.includes( event.key ) ) {
				event.preventDefault();
				const ctx = getContext();
				ctx.submenuOpen = ! ctx.submenuOpen;
			} else if ( event.key === 'Escape' ) {
				getContext().submenuOpen = false;
			}
		} ),
		onSubmenuOutside: withSyncEvent( ( event ) => {
			const ctx = getContext();
			if ( ! ctx.submenuOpen ) {
				return;
			}
			const li = getElement().ref;
			if ( ! li ) {
				return;
			}
			// A press outside it, or a link in it to a part of the same page,
			// which Safari follows without the focus change that closes it.
			const target = li.contains( event.target )
				? followedTarget( event )
				: null;
			if (
				! li.contains( event.target ) ||
				( target && ! li.contains( target ) )
			) {
				ctx.submenuOpen = false;
			}
		} ),
		// Close the open desktop dropdown when keyboard focus leaves the
		// submenu entirely — Tab off the last item, or Shift+Tab off the title
		// (Carbon's HeaderMenu closes as focus moves to an element outside it).
		// Scoped to the desktop layout; on mobile the submenu is an inline
		// accordion inside the drawer, which manages its own focus.
		onSubmenuFocusOut: withSyncEvent( ( event ) => {
			const ctx = getContext();
			if ( ! ctx.submenuOpen ) {
				return;
			}
			const li = getElement().ref;
			if ( ! li ) {
				return;
			}
			// Mobile drawer (below Carbon's lg breakpoint) keeps its accordion
			// behavior — don't auto-close there.
			if (
				! li.ownerDocument.defaultView.matchMedia(
					'(min-width: 66rem)'
				).matches
			) {
				return;
			}
			// `relatedTarget` is the element receiving focus. Null means focus
			// left the page, or, in Safari, that a submenu link is being
			// pressed (see `pressTarget`). Closing in that second case hides
			// the link before its click lands, so the item never navigates.
			const next = event.relatedTarget;
			if ( ! next && pressTarget && li.contains( pressTarget ) ) {
				return;
			}
			if ( ! next || ! li.contains( next ) ) {
				ctx.submenuOpen = false;
			}
		} ),
		onSubmenuWindowKey: withSyncEvent( ( event ) => {
			// Behind an open modal the key is the modal's.
			if (
				event.key !== 'Escape' ||
				getElement().ref?.closest( '[inert]' )
			) {
				return;
			}
			const ctx = getContext();
			if ( ! ctx.submenuOpen ) {
				return;
			}
			ctx.submenuOpen = false;
			getElement()
				.ref?.querySelector( ':scope > [aria-controls]' )
				?.focus();
		} ),
	},
	callbacks: {
		// Focus management for the mobile drawer (Carbon parity):
		//  - On open, move focus to the first focusable item inside the menu.
		//  - On close, if focus is still inside the menu, return it to the
		//    trigger. Runs on init + whenever navOpen changes.
		focusManage() {
			// Focus stays on the trigger when the drawer OPENS (Carbon
			// behavior) — Tab moves into the menu, see onTriggerKey. On CLOSE,
			// if focus is still inside the menu, return it to the trigger.
			const nav = getElement().ref;
			if ( ! nav || state.navOpen ) {
				return;
			}
			if ( nav.contains( nav.ownerDocument.activeElement ) ) {
				triggerOf( nav )?.focus();
			}
		},
		// Move the hamburger to just after the skip-link (before the brand) so
		// it's reached first by keyboard on mobile. Runs once on init.
		// Decide the header's shape on load, and again whenever the space or
		// the text in it changes. Fonts matter: a menu measured before the
		// webfont arrives is measured at the wrong width.
		fitHeader() {
			scheduleFit();
			window.addEventListener( 'resize', scheduleFit );
			if ( document.fonts && document.fonts.ready ) {
				document.fonts.ready.then( scheduleFit );
			}
		},

		relocateTrigger() {
			const el = getElement().ref;
			const header = headerOf( el );
			if ( ! header ) {
				return;
			}
			const skip = header.querySelector(
				'.wp-block-awt-skip-link, .cds--skip-to-content, .awt-skip-link, a[class*="skip"]'
			);
			const anchor =
				skip && skip.parentElement === header
					? skip.nextSibling
					: header.firstChild;
			if ( el !== anchor && el.nextSibling !== anchor ) {
				header.insertBefore( el, anchor );
			}
		},
	},
} );
