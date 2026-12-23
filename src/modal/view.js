/**
 * AWT Modal — view-side store.
 *
 * Open / close mechanics:
 *   - Listens for the `awt:toggle-panel` CustomEvent on document. When the
 *     event's `detail.id` matches this modal's id, the modal opens (or
 *     toggles if already open).
 *   - Escape closes; clicking the backdrop closes; focus returns to the
 *     element that opened the modal (provided via `event.detail.source`).
 *     Escape closes only what is on top: a modal opened from this one, or an
 *     open menu, list or tooltip in it, goes first (see `onKey`). A press
 *     that starts or ends inside the dialog is not a click on the backdrop.
 *   - A page address ending in # and the modal's id opens it when the page
 *     loads, and a link to that # on the page opens it too (the owner's
 *     "Get a demo" and "Get a trial" links, 2026-12-21). Focus then returns
 *     to the page's first button for that modal, and closing drops the # from
 *     the address, so a reload or Back does not open it again.
 *   - A link in the modal to a part of this page closes it, so the visitor
 *     sees where the link went (see `followInPage`).
 *   - Focus trap: Tab from the last focusable wraps to the first, and
 *     Shift+Tab from the first wraps to the last.
 *
 *   - The rest of the page is `inert` while the modal is open, so a screen
 *     reader cannot read it either (see `makeRestInert`). Text the dialog
 *     is named or described by out there is copied in until it closes (see
 *     `borrowOutsideText`).
 *
 * The modal doesn't re-render itself when toggled; it just mutates
 * `aria-hidden`, the inline `display`, body scroll lock, `inert` on the rest
 * of the page, and focus.
 */

import { store, getElement } from '@wordpress/interactivity';

const FOCUSABLE = [
	'a[href]',
	'button:not([disabled])',
	'input:not([disabled]):not([type="hidden"])',
	'select:not([disabled])',
	'textarea:not([disabled])',
	'[tabindex]:not([tabindex="-1"])',
].join( ',' );

const handlers = new WeakMap();

// The open modals, the one on top last. A modal can hold a button that opens
// another one.
const openModals = [];

// The page's own `overflow`, put back when the last modal closes.
let pageOverflow = '';

/**
 * Whether a native dialog is open above the modals, such as one a script
 * opened from inside this one. The browser handles its keys, and Escape
 * closes it after the page has seen the key.
 *
 * @param {Document} doc The page.
 * @return {boolean} True when one is open.
 */
function nativeDialogOnTop( doc ) {
	try {
		return !! doc.querySelector( 'dialog:modal' );
	} catch {
		// A browser without `:modal`.
		return !! doc.activeElement?.closest( 'dialog[open]' );
	}
}

// Where each open modal came from, so it can be put back exactly there.
const origins = new WeakMap();

/**
 * Lift the modal out to the end of <body> while it is open.
 *
 * Tokens are only half of what an ancestor can do to a dialog. The same move
 * into the footer put the forms inside every rule that site writes for its
 * footer: a white heading colour (invisible on the dialog), emptied list
 * markers, and a white focus ring — on a white dialog, which is a focus
 * indicator nobody can see. None of that is reachable by fixing tokens,
 * because those rules name an ancestor.
 *
 * A dialog covers the page, so the page is where it belongs. The overlay is
 * `position: fixed` and out of flow already, so nothing reflows where it left.
 *
 * @param {HTMLElement} modal The modal root.
 */
function liftToBody( modal ) {
	if ( modal.parentElement === document.body ) {
		return;
	}
	origins.set( modal, {
		parent: modal.parentElement,
		next: modal.nextSibling,
	} );
	document.body.appendChild( modal );
}

/**
 * Put it back where the page rendered it.
 *
 * @param {HTMLElement} modal The modal root.
 */
function returnToOrigin( modal ) {
	const origin = origins.get( modal );
	if ( ! origin || ! origin.parent || ! origin.parent.isConnected ) {
		return;
	}
	origin.parent.insertBefore( modal, origin.next );
	origins.delete( modal );
}

// What each open modal made inert, so closing it undoes exactly that.
const inerted = new WeakMap();

const NOT_CONTENT = [ 'SCRIPT', 'STYLE', 'TEMPLATE', 'LINK', 'NOSCRIPT' ];

/**
 * Make everything on the page but the open modal `inert`.
 *
 * `aria-modal` alone left the page behind the dialog readable: VoiceOver in
 * Safari does not honour it, and its reading cursor walked out of the dialog
 * into the page, while Tab, which the trap below holds, stayed in (reported
 * by the outside accessibility review, 2026-10-13). The modal is lifted to
 * the end of <body> first, so its siblings there are the whole page.
 * Anything already inert is left alone, so a modal opened from another one
 * makes the first inert and gives it back on close.
 *
 * @param {HTMLElement} modal The modal root.
 */
function makeRestInert( modal ) {
	const made = [];
	for ( const el of modal.ownerDocument.body.children ) {
		if ( el === modal || el.inert || NOT_CONTENT.includes( el.tagName ) ) {
			continue;
		}
		el.inert = true;
		made.push( el );
	}
	inerted.set( modal, made );
}

/**
 * Give the page back. Before focus returns to the opener, which is in it.
 *
 * @param {HTMLElement} modal The modal root.
 */
function restoreRest( modal ) {
	( inerted.get( modal ) || [] ).forEach( ( el ) => {
		el.inert = false;
	} );
	inerted.delete( modal );
}

// What each open modal copied in, so closing it puts the page back as it was.
const borrowed = new WeakMap();

const REFERENCES = [ 'aria-labelledby', 'aria-describedby' ];

/**
 * Copy into the dialog any text it is named or described by from outside it.
 *
 * An author can point a modal's Labelled by or Described by (Accessibility
 * panel) at text anywhere on the page. While the modal is open that page is
 * inert, and Chrome will not take a name or a description from inert text:
 * the dialog came out with no name at all, since the panel's Labelled by had
 * replaced its heading's (found testing the panel-names fix, 2026-10-14). So
 * each outside reference, on the dialog or on anything in it, is pointed at
 * a hidden copy inside the dialog while it is open. `hidden` keeps the copy
 * off the screen and out of the reading order; a name or description is
 * still taken from it, which is what `hidden` text referenced this way is
 * for. References inside the modal are left alone.
 *
 * @param {HTMLElement} modal The modal root.
 */
function borrowOutsideText( modal ) {
	const doc = modal.ownerDocument;
	const host = modal.querySelector( '[role="dialog"]' ) || modal;
	const made = { attrs: [], copies: [] };
	const copyOf = new Map();
	const holders = [
		modal,
		...modal.querySelectorAll( '[aria-labelledby], [aria-describedby]' ),
	];
	for ( const el of holders ) {
		for ( const attr of REFERENCES ) {
			const value = el.getAttribute( attr );
			if ( ! value ) {
				continue;
			}
			let changed = false;
			const ids = value
				.trim()
				.split( /\s+/ )
				.map( ( id ) => {
					const source = doc.getElementById( id );
					if ( ! source || modal.contains( source ) ) {
						return id;
					}
					if ( ! copyOf.has( id ) ) {
						const copy = doc.createElement( 'span' );
						copy.id = `${ id }--awt-modal-copy`;
						copy.hidden = true;
						copy.textContent = (
							source.getAttribute( 'aria-label' ) ||
							source.textContent ||
							''
						)
							.replace( /\s+/g, ' ' )
							.trim();
						host.appendChild( copy );
						made.copies.push( copy );
						copyOf.set( id, copy.id );
					}
					changed = true;
					return copyOf.get( id );
				} );
			if ( changed ) {
				made.attrs.push( [ el, attr, value ] );
				el.setAttribute( attr, ids.join( ' ' ) );
			}
		}
	}
	borrowed.set( modal, made );
}

/**
 * Point every reference back at the page and remove the copies.
 *
 * @param {HTMLElement} modal The modal root.
 */
function returnOutsideText( modal ) {
	const made = borrowed.get( modal );
	if ( ! made ) {
		return;
	}
	made.attrs.forEach( ( [ el, attr, value ] ) =>
		el.setAttribute( attr, value )
	);
	made.copies.forEach( ( copy ) => copy.remove() );
	borrowed.delete( modal );
}

function focusableIn( modal ) {
	return Array.from( modal.querySelectorAll( FOCUSABLE ) ).filter( ( el ) => {
		if ( el.hasAttribute( 'aria-hidden' ) || el.closest( '[hidden]' ) ) {
			return false;
		}
		// Something the selector matches but Tab never reaches would become a
		// "last" element that focus never lands on, and the wrap back to the
		// first would never fire — the trap silently stops trapping. A form's
		// honeypot field is exactly this: a real input, taken out of the tab
		// order with tabindex="-1".
		if ( el.tabIndex < 0 ) {
			return false;
		}
		// display:none and friends. A visually hidden control that is still
		// reachable by keyboard — a skip link — keeps its rects and stays.
		return el.getClientRects().length > 0;
	} );
}

/**
 * Where a link goes on this page, or null when it does not.
 *
 * @param {HTMLAnchorElement} link The link.
 * @return {HTMLElement|null} The element its # names; the whole page for #top.
 */
function targetOnPage( link ) {
	const { ownerDocument: doc, hash } = link;
	const here = doc.location;
	if (
		! hash ||
		link.origin !== here.origin ||
		link.pathname !== here.pathname ||
		link.search !== here.search
	) {
		return null;
	}
	let id = hash.slice( 1 );
	const exact = doc.getElementById( id );
	if ( exact ) {
		return exact;
	}
	try {
		id = decodeURIComponent( id );
	} catch {
		// Not encoded: the name is used as it is.
	}
	return (
		doc.getElementById( id ) ||
		doc.querySelector( `a[name="${ CSS.escape( id ) }"]` ) ||
		( id.toLowerCase() === 'top' ? doc.documentElement : null )
	);
}

/**
 * Close the modals a link leads out of.
 *
 * The address changed and the page scrolled, but behind the open modal, so for
 * the visitor nothing happened. The browser follows the link as usual, after
 * this: it scrolls, and the next Tab goes on from the target, so focus is not
 * sent back to the opener. A modal the target is in stays open, and a target
 * that is another modal is opened by `openFromAddress`.
 *
 * @param {MouseEvent} event The click, once everything on the page heard it.
 */
function followInPage( event ) {
	const link = event.target.closest?.( 'a[href]' );
	if (
		! link ||
		! openModals.some( ( modal ) => modal.contains( link ) ) ||
		event.defaultPrevented ||
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey ||
		event.altKey ||
		link.hasAttribute( 'download' ) ||
		( link.target && link.target !== '_self' ) ||
		nativeDialogOnTop( link.ownerDocument )
	) {
		return;
	}
	const target = targetOnPage( link );
	const top = () => openModals[ openModals.length - 1 ];
	while ( target && top() && ! top().contains( target ) ) {
		close( top(), false );
	}
}

function open( modal, returnTo ) {
	if ( modal.classList.contains( 'is-visible' ) ) {
		return;
	}
	modal.classList.add( 'is-visible' );
	modal.removeAttribute( 'aria-hidden' );
	if ( openModals.length === 0 ) {
		pageOverflow = document.body.style.overflow;
		document.body.style.overflow = 'hidden';
		window.addEventListener( 'click', followInPage );
	}
	openModals.push( modal );

	liftToBody( modal );
	borrowOutsideText( modal );
	makeRestInert( modal );

	const items = focusableIn( modal );
	if ( items.length > 0 ) {
		queueMicrotask( () => items[ 0 ].focus() );
	}

	const onKey = ( e ) => {
		// Only the modal on top answers, and not under a native dialog.
		if (
			openModals[ openModals.length - 1 ] !== modal ||
			nativeDialogOnTop( modal.ownerDocument )
		) {
			return;
		}
		if ( e.key === 'Escape' ) {
			// Something open in the modal used the key to close itself and
			// said so with preventDefault(). A key held down closes one thing,
			// not one after the other, and while text is being composed Escape
			// belongs to the input method.
			if ( e.defaultPrevented || e.repeat || e.isComposing ) {
				return;
			}
			e.preventDefault();
			close( modal );
			return;
		}
		if ( e.key === 'Tab' ) {
			const list = focusableIn( modal );
			if ( list.length === 0 ) {
				return;
			}
			const first = list[ 0 ];
			const last = list[ list.length - 1 ];
			const active = modal.ownerDocument.activeElement;
			if ( e.shiftKey && active === first ) {
				e.preventDefault();
				last.focus();
			} else if ( ! e.shiftKey && active === last ) {
				e.preventDefault();
				first.focus();
			}
		}
	};
	// On the window, which hears a key last: whatever is open in the modal has
	// had it by then, on its own element or on the document.
	window.addEventListener( 'keydown', onKey );
	handlers.set( modal, { onKey, returnTo } );
}

function close( modal, returnFocus = true ) {
	if ( ! modal.classList.contains( 'is-visible' ) ) {
		return;
	}
	modal.classList.remove( 'is-visible' );
	modal.setAttribute( 'aria-hidden', 'true' );
	const h = handlers.get( modal );
	const place = openModals.indexOf( modal );
	// A script can close a modal while another one is open above it. The page
	// stays as it is for that one, which gives it back when it closes.
	const above = openModals[ place + 1 ];
	openModals.splice( place, 1 );
	if ( openModals.length === 0 ) {
		document.body.style.overflow = pageOverflow;
		window.removeEventListener( 'click', followInPage );
	}
	returnOutsideText( modal );
	if ( above ) {
		inerted.get( above ).push( ...( inerted.get( modal ) || [] ) );
		inerted.delete( modal );
		const next = handlers.get( above );
		if ( h && next.returnTo && modal.contains( next.returnTo ) ) {
			next.returnTo = h.returnTo;
		}
	} else {
		restoreRest( modal );
	}
	returnToOrigin( modal );

	if ( h ) {
		window.removeEventListener( 'keydown', h.onKey );
		if (
			returnFocus &&
			! above &&
			h.returnTo &&
			typeof h.returnTo.focus === 'function'
		) {
			h.returnTo.focus();
		}
		handlers.delete( modal );
	}
	if ( addressNames( modal ) ) {
		window.history.replaceState(
			window.history.state,
			'',
			window.location.pathname + window.location.search
		);
	}
	document.dispatchEvent(
		new CustomEvent( 'awt:panel-state', {
			detail: { id: modal.id, open: false },
		} )
	);
}

function show( modal, returnTo ) {
	open( modal, returnTo );
	document.dispatchEvent(
		new CustomEvent( 'awt:panel-state', {
			detail: { id: modal.id, open: true },
		} )
	);
}

/**
 * Whether the page address ends in # and this modal's id.
 *
 * @param {HTMLElement} modal
 * @return {boolean} True when the address names this modal.
 */
function addressNames( modal ) {
	const hash = window.location.hash.slice( 1 );
	if ( ! hash || ! modal.id ) {
		return false;
	}
	try {
		return decodeURIComponent( hash ) === modal.id;
	} catch {
		return hash === modal.id;
	}
}

function openFromAddress( modal ) {
	if ( ! addressNames( modal ) || modal.classList.contains( 'is-visible' ) ) {
		return;
	}
	const opener = document.querySelector(
		`[aria-controls="${ CSS.escape( modal.id ) }"]`
	);
	show( modal, opener );
}

// Where the last press on each modal began and ended: true for the backdrop.
const presses = new WeakMap();

/**
 * Note where a press begins and ends.
 *
 * The browser sends one click for a press, to the nearest element around both
 * ends. Text selected in a field and dragged out of the dialog ended as a
 * click on the backdrop, which closed the modal over what was typed.
 *
 * @param {HTMLElement} modal The modal root, which is the backdrop.
 */
function watchPresses( modal ) {
	modal.addEventListener( 'pointerdown', ( e ) =>
		presses.set( modal, [ e.target === modal ] )
	);
	modal.addEventListener( 'pointerup', ( e ) =>
		presses.get( modal )?.push( e.target === modal )
	);
}

store( 'awt/modal', {
	callbacks: {
		init() {
			const modal = getElement().ref;
			modal.setAttribute( 'aria-hidden', 'true' );
			watchPresses( modal );
			document.addEventListener( 'awt:toggle-panel', ( e ) => {
				if ( ! e.detail || e.detail.id !== modal.id ) {
					return;
				}
				if ( modal.classList.contains( 'is-visible' ) ) {
					close( modal );
				} else {
					show( modal, e.detail.source || null );
				}
			} );
			window.addEventListener( 'hashchange', () =>
				openFromAddress( modal )
			);
			openFromAddress( modal );
		},
	},
	actions: {
		close() {
			close(
				getElement().ref.closest( '[data-wp-interactive="awt/modal"]' )
			);
		},
		backdropClick( event ) {
			const modal = getElement().ref;
			const press = presses.get( modal ) || [];
			presses.delete( modal );
			if (
				event.target === modal &&
				press.every( ( onBackdrop ) => onBackdrop )
			) {
				close( modal );
			}
		},
	},
} );
