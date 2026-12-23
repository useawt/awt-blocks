/**
 * AWT Menu button — view-side Interactivity store.
 *
 * WAI-ARIA menu-button pattern:
 *   - Trigger: click toggles; Enter / Space / ArrowDown opens and focuses first item.
 *   - Menu: ArrowDown / ArrowUp navigate; Home / End jump; Enter / Space activate;
 *           Escape closes and returns focus to trigger; Tab closes.
 *   - Outside click / focus-out: closes the menu (Stage 0 known limitation fix).
 *
 * Positioning runs through the shared floating-ui helper so the menu flips +
 * shifts at viewport edges (Stage 0 anchor-only workaround replaced).
 *
 * Floating handles and dismissal disposers are kept on a WeakMap keyed by the
 * wrapper so multiple menus on a page don't leak listeners onto each other.
 *
 * Another design system can draw the block with its own markup: the parts are
 * found by the store's region and their ARIA roles, not by Carbon's classes.
 * The side the menu opens on comes from `menuAlignment` in the context when it
 * is there, else from Carbon's class. An item can be a link, `<a
 * role="menuitem" href>`: the browser follows it, so it can be opened in a new
 * tab, and Space opens it too, as it does a button.
 */

import {
	store,
	getContext,
	getElement,
	withSyncEvent,
} from '@wordpress/interactivity';
import { attach, installOutsideDismiss } from '../shared/floating-ui';

const handles = new WeakMap();
const dismissers = new WeakMap();

const PLACEMENT_MAP = {
	bottom: 'bottom-start',
	'bottom-start': 'bottom-start',
	'bottom-end': 'bottom-end',
	top: 'top-start',
	'top-start': 'top-start',
	'top-end': 'top-end',
};

function getParts( ref ) {
	const wrapper = ref.closest( '[data-wp-interactive="awt/menu-button"]' );
	if ( ! wrapper ) {
		return null;
	}
	const trigger = wrapper.querySelector( '[aria-haspopup="menu"]' );
	const menu = wrapper.querySelector( '[role="menu"]' );
	return trigger && menu ? { wrapper, trigger, menu } : null;
}

function getItems( menuEl ) {
	return menuEl.querySelectorAll( '[role="menuitem"]' );
}

// Carbon's open state, only on Carbon's trigger: its chevron-rotation
// animation is keyed off this modifier class.
// `.cds--menu-button__trigger--open svg { transform: rotate(180deg) }`
// + the base trigger's `svg { transition: transform .11s ... }` produces
// the 180° animated flip when the menu opens.
function markOpen( trigger, isOpen ) {
	if ( trigger.classList.contains( 'cds--menu-button__trigger' ) ) {
		trigger.classList.toggle( 'cds--menu-button__trigger--open', isOpen );
	}
}

function resolvePlacement( menuEl, alignment ) {
	if ( PLACEMENT_MAP[ alignment ] ) {
		return PLACEMENT_MAP[ alignment ];
	}
	for ( const cls of menuEl.classList ) {
		if ( cls.startsWith( 'cds--menu--' ) ) {
			const slug = cls.replace( 'cds--menu--', '' );
			return PLACEMENT_MAP[ slug ] || 'bottom-start';
		}
	}
	return 'bottom-start';
}

// The focused item is the menu's one Tab stop: a menu too long for the screen
// scrolls, and a scrolling box needs something in it the keyboard can reach
// (axe `scrollable-region-focusable`).
function focusItem( menuEl, index ) {
	const items = getItems( menuEl );
	if ( index >= 0 && index < items.length ) {
		items.forEach( ( item, i ) =>
			item.setAttribute( 'tabindex', i === index ? '0' : '-1' )
		);
		items[ index ].focus();
	}
}

function openMenu( parts, ctx ) {
	const { wrapper, trigger, menu } = parts;
	menu.removeAttribute( 'hidden' );
	trigger.setAttribute( 'aria-expanded', 'true' );
	markOpen( trigger, true );

	if ( ! handles.has( wrapper ) ) {
		handles.set(
			wrapper,
			attach( trigger, menu, {
				placement: resolvePlacement( menu, ctx.menuAlignment ),
				offsetPx: 4,
				fitHeight: true,
			} )
		);
	}

	if ( ! dismissers.has( wrapper ) ) {
		dismissers.set(
			wrapper,
			installOutsideDismiss( menu, trigger, () => {
				closeMenu( parts, ctx, /* returnFocus */ false );
			} )
		);
	}

	ctx.open = true;
	ctx.activeIndex = 0;
	queueMicrotask( () => focusItem( menu, 0 ) );
}

function closeMenu( parts, ctx, returnFocus = true ) {
	const { wrapper, trigger, menu } = parts;
	menu.setAttribute( 'hidden', '' );
	trigger.setAttribute( 'aria-expanded', 'false' );
	markOpen( trigger, false );

	const handle = handles.get( wrapper );
	if ( handle ) {
		handle.dispose();
		handles.delete( wrapper );
	}
	const disposeDismiss = dismissers.get( wrapper );
	if ( disposeDismiss ) {
		disposeDismiss();
		dismissers.delete( wrapper );
	}

	ctx.open = false;
	ctx.activeIndex = -1;

	if ( returnFocus && trigger ) {
		trigger.focus();
	}
}

store( 'awt/menu-button', {
	actions: {
		toggle() {
			const parts = getParts( getElement().ref );
			if ( ! parts ) {
				return;
			}
			const ctx = getContext();
			if ( ctx.open ) {
				closeMenu( parts, ctx );
			} else {
				openMenu( parts, ctx );
			}
		},
		triggerKeydown: withSyncEvent( ( event ) => {
			const ctx = getContext();
			if (
				event.key === 'ArrowDown' ||
				event.key === 'Enter' ||
				event.key === ' '
			) {
				event.preventDefault();
				if ( ! ctx.open ) {
					const parts = getParts( getElement().ref );
					if ( parts ) {
						openMenu( parts, ctx );
					}
				}
			}
		} ),
		menuKeydown: withSyncEvent( ( event ) => {
			const ctx = getContext();
			const menu = getElement().ref;
			const parts = getParts( menu );

			if ( event.key === 'Escape' ) {
				event.preventDefault();
				if ( parts ) {
					closeMenu( parts, ctx, /* returnFocus */ true );
				}
				return;
			}
			// A link reacts to Enter by itself, but not to Space.
			if ( event.key === ' ' ) {
				const item = event.target.closest( 'a[role="menuitem"]' );
				if ( item ) {
					event.preventDefault();
					if ( item.getAttribute( 'aria-disabled' ) !== 'true' ) {
						item.click();
					}
				}
				return;
			}
			const total = getItems( menu ).length;
			if ( total === 0 ) {
				return;
			}
			if ( event.key === 'ArrowDown' ) {
				event.preventDefault();
				ctx.activeIndex = ( ctx.activeIndex + 1 ) % total;
				focusItem( menu, ctx.activeIndex );
				return;
			}
			if ( event.key === 'ArrowUp' ) {
				event.preventDefault();
				ctx.activeIndex = ( ctx.activeIndex - 1 + total ) % total;
				focusItem( menu, ctx.activeIndex );
				return;
			}
			if ( event.key === 'Home' ) {
				event.preventDefault();
				ctx.activeIndex = 0;
				focusItem( menu, 0 );
				return;
			}
			if ( event.key === 'End' ) {
				event.preventDefault();
				ctx.activeIndex = total - 1;
				focusItem( menu, total - 1 );
				return;
			}
			if ( event.key === 'Tab' && parts ) {
				closeMenu( parts, ctx, /* returnFocus */ false );
			}
		} ),
		selectItem: withSyncEvent( ( event ) => {
			const ctx = getContext();
			const item = getElement().ref;
			const href =
				item.tagName === 'A' ? item.getAttribute( 'href' ) : null;
			const value = item.getAttribute( 'data-value' );
			const link = item.getAttribute( 'data-link' ) || href;
			// Notify app/form consumers (cancelable so they can opt out of the
			// default navigation, e.g. to handle the value in JS instead).
			const ev = new CustomEvent( 'awt:menu-select', {
				detail: { value, link },
				bubbles: true,
				cancelable: true,
			} );
			item.dispatchEvent( ev );
			if ( href && ev.defaultPrevented ) {
				event.preventDefault();
			}
			const parts = getParts( item );
			if ( parts ) {
				// Don't return focus to the trigger when we're navigating
				// away. It does go back when this page stays: for a link
				// opened in a new tab, and for a cancelled one, unless the
				// consumer that cancelled it moved focus itself.
				const opensNewTab =
					!! href &&
					( event.metaKey ||
						event.ctrlKey ||
						event.shiftKey ||
						item.target === '_blank' );
				const leftHere =
					ev.defaultPrevented &&
					parts.menu.contains( item.ownerDocument.activeElement );
				closeMenu(
					parts,
					ctx,
					/* returnFocus */ ! link || opensNewTab || leftHere
				);
			}
			// The browser follows a real link. An item drawn as a button with
			// its address in `data-link`, as this block did before, is sent
			// there unless a consumer cancelled the event.
			if ( link && ! href && ! ev.defaultPrevented ) {
				window.location.assign( link );
			}
		} ),
	},
} );
