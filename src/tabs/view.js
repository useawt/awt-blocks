/**
 * AWT Tabs — view-side store.
 *
 * Pairs tabs with panels by DOM order: the Nth tab activates the Nth panel.
 * The server renders the first usable tab selected and its panel visible, so
 * the block works without JavaScript; clicking or keyboard-navigating
 * (Left/Right/Home/End) updates the selected tab + reveals the matching
 * panel. Keyboard pattern follows WAI-ARIA's "automatic activation" tabs
 * pattern (arrow keys move + activate immediately). The keys skip disabled
 * tabs and wrap between the first and last tab that is not disabled.
 */

import { store, getElement, withSyncEvent } from '@wordpress/interactivity';
import { isRightToLeft } from '../shared/direction';

function getRoot( ref ) {
	return ref.closest( '.cds--tabs' );
}

function getTabList( root ) {
	// For horizontal tabs, the <ul> is now nested inside `.awt-tabs__strip`.
	// For vertical it remains a direct child. A bare descendant query
	// finds both: the block's own list comes before its panels, which can
	// hold other tabs.
	return root.querySelector( '.cds--tab--list' );
}

function getTabs( root ) {
	// `role="tab"` lives on the inner button, not on the wrapping `<li>`
	// (the LI carries `role="presentation"` to take it out of the
	// accessibility tree). Only the block's own list: a panel can hold other
	// tabs, and counting those too left them with no tab selected and none
	// in the Tab order.
	const list = getTabList( root );
	return list ? Array.from( list.querySelectorAll( '[role="tab"]' ) ) : [];
}

function isEnabled( tab ) {
	return ! tab.disabled && tab.getAttribute( 'aria-disabled' ) !== 'true';
}

function getPanels( root ) {
	return Array.from( root.querySelectorAll( ':scope > [role="tabpanel"]' ) );
}

function activate( root, target ) {
	const tabs = getTabs( root );
	const panels = getPanels( root );
	tabs.forEach( ( t, i ) => {
		const isTarget = t === target;
		t.setAttribute( 'aria-selected', isTarget ? 'true' : 'false' );
		t.setAttribute( 'tabindex', isTarget ? '0' : '-1' );
		t.classList.toggle( 'cds--tabs__nav-item--selected', isTarget );
		if ( panels[ i ] ) {
			panels[ i ].toggleAttribute( 'hidden', ! isTarget );
		}
	} );
}

/**
 * Update the visibility of the prev/next overflow buttons based on the
 * tablist's scroll position. Mirrors Carbon's behavior:
 *
 *   - prev button hidden when scrolled fully to the start
 *   - next button hidden when scrolled fully to the end
 *   - both hidden when content fits without scrolling
 *
 * Carbon's `--hidden` modifier already provides `display: none`, so
 * we just toggle that class. Called from init, on the list's scroll
 * event, and on window resize.
 * @param {HTMLElement} root Tabs block root element.
 */
function updateOverflowButtons( root ) {
	const strip = root.querySelector( ':scope > .awt-tabs__strip' );
	if ( ! strip ) {
		return;
	} // vertical tabs — no strip wrapper
	const list = strip.querySelector( '.cds--tab--list' );
	const prev = strip.querySelector(
		'.cds--tab--overflow-nav-button--previous'
	);
	const next = strip.querySelector( '.cds--tab--overflow-nav-button--next' );
	if ( ! list || ! prev || ! next ) {
		return;
	}

	const overflowing = list.scrollWidth > list.clientWidth + 1;
	if ( ! overflowing ) {
		prev.classList.add( 'cds--tab--overflow-nav-button--hidden' );
		next.classList.add( 'cds--tab--overflow-nav-button--hidden' );
		return;
	}
	// From right to left the list starts at 0 too, and counts down from there.
	const scrolled = isRightToLeft( list ) ? -list.scrollLeft : list.scrollLeft;
	const atStart = scrolled <= 0;
	const atEnd = scrolled + list.clientWidth >= list.scrollWidth - 1;
	prev.classList.toggle( 'cds--tab--overflow-nav-button--hidden', atStart );
	next.classList.toggle( 'cds--tab--overflow-nav-button--hidden', atEnd );
}

/**
 * How the tab list scrolls: at once for a visitor who asked for less motion. A
 * scroll started from a script does not follow that setting by itself.
 *
 * @param {HTMLElement} el Any element of the page.
 * @return {string} The scroll behavior.
 */
function scrollBehavior( el ) {
	return el.ownerDocument.defaultView.matchMedia(
		'(prefers-reduced-motion: reduce)'
	).matches
		? 'instant'
		: 'smooth';
}

/**
 * Scroll the tablist by ~80% of its visible width in the given direction.
 * 80% (not 100%) keeps a sliver of the previous viewport visible so the
 * user retains spatial context across paging — same heuristic Carbon uses.
 * @param {HTMLElement} root      Tabs block root element.
 * @param {number}      direction -1 for back, 1 for forward.
 */
function scrollBy( root, direction ) {
	const list = getTabList( root );
	if ( ! list ) {
		return;
	}
	const towardsEnd = isRightToLeft( list ) ? -1 : 1;
	const delta = list.clientWidth * 0.8 * direction * towardsEnd;
	list.scrollBy( { left: delta, behavior: scrollBehavior( list ) } );
}

/**
 * Carbon renders vertical tabs as horizontal contained tabs on small
 * screens: `TabListVertical` watches `(max-width: 42rem)` — its `md`
 * breakpoint — and returns a plain `TabList` with `contained` and size
 * `lg` when that matches. We do the same swap on the classes Carbon's
 * own CSS keys off, so the collapsed state is styled by Carbon rather
 * than by a layout of our own.
 *
 * `aria-orientation` moves with it, which is what makes the arrow keys
 * follow what's on screen (the keydown handler reads the root class).
 */
const COLLAPSE_QUERY = '(max-width: 42rem)';

function applyOrientation( root, collapsed ) {
	if ( ! root.classList.contains( 'awt-tabs--vertical-source' ) ) {
		return;
	}
	const list = getTabList( root );
	root.classList.toggle( 'cds--tabs--vertical', ! collapsed );
	root.classList.toggle( 'cds--tabs--horizontal', collapsed );
	root.classList.toggle( 'cds--tabs--contained', collapsed );
	root.classList.toggle( 'cds--layout--size-lg', collapsed );
	if ( list ) {
		list.setAttribute(
			'aria-orientation',
			collapsed ? 'horizontal' : 'vertical'
		);
	}
}

store( 'awt/tabs', {
	callbacks: {
		init() {
			const root = getElement().ref;
			const tabs = getTabs( root );
			const panels = getPanels( root );
			// Pair by DOM-ordinal: tab N controls panel N. Wires the
			// aria-controls + aria-labelledby pair + activates the first tab.
			tabs.forEach( ( tab, i ) => {
				const panel = panels[ i ];
				if ( panel ) {
					tab.setAttribute( 'aria-controls', panel.id );
					panel.setAttribute( 'aria-labelledby', tab.id );
				}
			} );
			// The server already renders one tab selected and its panel
			// visible, so honour that rather than resetting to the first
			// tab. Only pick one here when the markup has none selected.
			if ( tabs.length > 0 ) {
				const already = tabs.find(
					( t ) => t.getAttribute( 'aria-selected' ) === 'true'
				);
				const fallback = tabs.find( isEnabled ) || tabs[ 0 ];
				activate( root, already || fallback );
			}

			// Collapse vertical tabs to horizontal on small screens,
			// the way Carbon's TabListVertical does.
			const mq = window.matchMedia( COLLAPSE_QUERY );
			applyOrientation( root, mq.matches );
			mq.addEventListener( 'change', ( event ) => {
				applyOrientation( root, event.matches );
				updateOverflowButtons( root );
			} );

			// Wire overflow-nav state. The tablist may not have its
			// final width yet (fonts, images, late layout), so update
			// once now and once after the next frame to catch settled
			// dimensions. Also re-check on scroll + on resize.
			updateOverflowButtons( root );
			requestAnimationFrame( () => updateOverflowButtons( root ) );
			const list = getTabList( root );
			if ( list ) {
				list.addEventListener(
					'scroll',
					() => updateOverflowButtons( root ),
					{
						passive: true,
					}
				);
			}
			// Resize listener is attached to window — one per tabs
			// instance, that's fine; modern browsers de-dupe identical
			// handler refs and the cost is negligible.
			window.addEventListener( 'resize', () =>
				updateOverflowButtons( root )
			);
		},
	},
	actions: {
		choose() {
			const btn = getElement().ref;
			const root = getRoot( btn );
			if ( root ) {
				activate( root, btn );
				btn.focus();
				// Selected tab might be outside the visible scroll
				// window — pull it into view. `nearest` keeps the
				// selected tab from re-centering on every click.
				btn.scrollIntoView( {
					block: 'nearest',
					inline: 'nearest',
					behavior: scrollBehavior( btn ),
				} );
			}
		},
		scrollPrev() {
			const root = getRoot( getElement().ref );
			if ( root ) {
				scrollBy( root, -1 );
			}
		},
		scrollNext() {
			const root = getRoot( getElement().ref );
			if ( root ) {
				scrollBy( root, 1 );
			}
		},
		keydown: withSyncEvent( ( event ) => {
			if (
				! [
					'ArrowLeft',
					'ArrowRight',
					'ArrowUp',
					'ArrowDown',
					'Home',
					'End',
				].includes( event.key )
			) {
				return;
			}
			event.preventDefault();
			const btn = getElement().ref;
			const root = getRoot( btn );
			if ( ! root ) {
				return;
			}
			// Disabled tabs are left out. A disabled button cannot take
			// focus, so landing on one selected it and showed its panel
			// while focus stayed on the tab before, now marked not
			// selected, and the next Arrow press went nowhere (reported by
			// the outside accessibility review, 2026-10-13).
			const tabs = getTabs( root ).filter( isEnabled );
			if ( tabs.length === 0 ) {
				return;
			}
			let idx = tabs.indexOf( btn );
			const horizontal = root.classList.contains(
				'cds--tabs--horizontal'
			);
			// The arrows follow the screen: from right to left the next tab
			// is the one on the left.
			const [ back, forward ] = isRightToLeft( root )
				? [ 'ArrowRight', 'ArrowLeft' ]
				: [ 'ArrowLeft', 'ArrowRight' ];
			const prev = horizontal ? back : 'ArrowUp';
			const next = horizontal ? forward : 'ArrowDown';
			if ( event.key === prev ) {
				idx = ( idx - 1 + tabs.length ) % tabs.length;
			} else if ( event.key === next ) {
				idx = ( idx + 1 ) % tabs.length;
			} else if ( event.key === 'Home' ) {
				idx = 0;
			} else if ( event.key === 'End' ) {
				idx = tabs.length - 1;
			}
			const target = tabs[ idx ];
			if ( target ) {
				activate( root, target );
				target.focus();
			}
		} ),
	},
} );
