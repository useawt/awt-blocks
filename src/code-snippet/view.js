/**
 * AWT Code snippet — view-side store.
 *
 * Click the copy button → write the snippet text to the clipboard via the
 * async navigator.clipboard API. On success, open Carbon's tooltip beside the
 * button with the "Copied" text and put the same text in the snippet's status
 * message, for 2s (Carbon's feedback timeout). The button keeps its name: it
 * used to swap it to "Copied", which most screen readers do not announce on
 * the button you are on, and nothing showed on screen but a colour (reported
 * by the outside accessibility review, 2026-10-15). Falls back to a hidden
 * textarea select+execCommand("copy") path when navigator.clipboard isn't
 * available (older Safari, non-HTTPS dev pages).
 *
 * It also keeps the snippet's scrolling box a tab stop only while the code
 * overflows. The box arrives with `tabindex="0"`; while the code fits, the
 * stop is taken away, since there is nothing to scroll (reported by the
 * outside accessibility review, 2026-10-15). While it is a stop it is a
 * region named "Code snippet", unless the author named it in the
 * Accessibility panel; a role or name the author set is never touched. The
 * check runs again whenever the box changes size: a narrow screen, zoom, or a
 * font that loads late.
 *
 * Snippets that share the default name are numbered in page order, "Code
 * snippet 1" and "Code snippet 2", so two that scroll are not two regions with
 * one name (axe `landmark-unique`). Every snippet with the default name counts,
 * scrolling or not, so a name stays the same when the width changes.
 *
 * Another design system can draw the block with its own markup: nothing here
 * needs Carbon's classes. After a copy `context.copied` is true until the
 * confirmation ends, for a directive such as `data-wp-class--…` to read, and
 * `copiedFor` in the context sets how long that is, in milliseconds.
 */

import { store, getElement, getContext } from '@wordpress/interactivity';

// How long a copy stays confirmed: Carbon's feedback timeout.
const COPIED_FOR = 2000;

// The pending close of each button's confirmation, so a second copy
// restarts it.
const timers = new WeakMap();

// The boxes that carry the default name, each `{ box, label, name }`.
let regions = [];

/**
 * Give the boxes with the default name their names: the name itself for the
 * only one on the page, numbered in page order when there are more.
 */
function nameRegions() {
	regions = regions
		.filter( ( { box } ) => box.isConnected )
		.sort( ( a, b ) =>
			// eslint-disable-next-line no-bitwise
			a.box.compareDocumentPosition( b.box ) &
			a.box.DOCUMENT_POSITION_FOLLOWING
				? -1
				: 1
		);
	const numbered = state.regionLabelNumbered;
	regions.forEach( ( region, i ) => {
		region.name =
			regions.length > 1 && numbered
				? // A translation may number the placeholder ("%1$d").
				  numbered.replace( /%(1\$)?d/, () => String( i + 1 ) )
				: region.label;
		if ( region.box.hasAttribute( 'tabindex' ) ) {
			region.box.setAttribute( 'aria-label', region.name );
		}
	} );
}

function scrolls( box ) {
	return (
		box.scrollWidth > box.clientWidth + 1 ||
		box.scrollHeight > box.clientHeight + 1
	);
}

function copyText( text ) {
	if ( navigator && navigator.clipboard && navigator.clipboard.writeText ) {
		return navigator.clipboard.writeText( text );
	}
	return new Promise( ( resolve, reject ) => {
		try {
			const ta = document.createElement( 'textarea' );
			ta.value = text;
			ta.style.position = 'fixed';
			ta.style.opacity = '0';
			document.body.appendChild( ta );
			ta.select();
			const ok = document.execCommand( 'copy' );
			document.body.removeChild( ta );
			if ( ok ) {
				resolve();
			} else {
				reject( new Error( 'execCommand failed' ) );
			}
		} catch ( e ) {
			reject( e );
		}
	} );
}

const { state } = store( 'awt/code-snippet', {
	callbacks: {
		watchScroll() {
			const root = getElement().ref;
			const box = root.querySelector( '[tabindex="0"]' );
			if ( ! box ) {
				return;
			}
			const { regionLabel } = getContext();
			const ownRole = ! box.hasAttribute( 'role' );
			const ownName =
				! box.hasAttribute( 'aria-label' ) &&
				! box.hasAttribute( 'aria-labelledby' );
			const region = { box, label: regionLabel, name: regionLabel };
			if ( ownName ) {
				regions.push( region );
				nameRegions();
			}
			const update = () => {
				if ( scrolls( box ) ) {
					box.setAttribute( 'tabindex', '0' );
					if ( ownRole ) {
						box.setAttribute( 'role', 'region' );
					}
					if ( ownName ) {
						box.setAttribute( 'aria-label', region.name );
					}
				} else {
					box.removeAttribute( 'tabindex' );
					if ( ownRole ) {
						box.removeAttribute( 'role' );
					}
					if ( ownName ) {
						box.removeAttribute( 'aria-label' );
					}
				}
			};
			update();
			const view = box.ownerDocument.defaultView;
			if ( view.ResizeObserver ) {
				new view.ResizeObserver( update ).observe( box );
			}
			box.ownerDocument.fonts?.ready.then( update );
		},
	},
	actions: {
		copy() {
			const btn = getElement().ref;
			const root = btn.closest(
				'[data-wp-interactive="awt/code-snippet"]'
			);
			if ( ! root ) {
				return;
			}
			const codeEl = root.querySelector( 'code' );
			const text = codeEl ? codeEl.textContent : '';
			// Read now: getContext() does not work once the copy has finished.
			const context = getContext();
			const { copiedLabel, copiedFor = COPIED_FOR } = context;
			// Carbon's state class goes only on Carbon's button.
			const isCarbon = btn.classList.contains( 'cds--snippet-button' );
			const tip = btn.closest( '.awt-snippet-copy' );
			const status = root.querySelector( '[role="status"]' );
			copyText( text ).then( () => {
				context.copied = true;
				if ( isCarbon ) {
					btn.classList.add( 'cds--snippet-button--copied' );
				}
				tip?.classList.add( 'cds--popover--open' );
				if ( status ) {
					// Emptied first, so a second copy is announced again.
					status.textContent = '';
					requestAnimationFrame( () => {
						status.textContent = copiedLabel;
					} );
				}
				clearTimeout( timers.get( btn ) );
				timers.set(
					btn,
					setTimeout( () => {
						context.copied = false;
						btn.classList.remove( 'cds--snippet-button--copied' );
						tip?.classList.remove( 'cds--popover--open' );
						if ( status ) {
							status.textContent = '';
						}
					}, copiedFor )
				);
			} );
		},
	},
} );
