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
import { followedTarget } from '../shared/page-link';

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

// WordPress's enlarged image, for an Image block with "Enlarge on click". It
// is printed once at the end of the page and opens above everything.
const ENLARGED_IMAGE = '.wp-lightbox-overlay';

/**
 * Whether something else is open above the modals: an enlarged image, or a
 * native dialog, such as one a script opened from inside a modal. Each
 * handles its own keys.
 *
 * @param {Document} doc The page.
 * @return {boolean} True when there is.
 */
function coveredByOther( doc ) {
	if ( doc.querySelector( `${ ENLARGED_IMAGE }.active` ) ) {
		return true;
	}
	try {
		return !! doc.querySelector( 'dialog:modal' );
	} catch {
		// A browser without `:modal`.
		return !! doc.activeElement?.closest( 'dialog[open]' );
	}
}

// Where each open modal came from, so it can be put back exactly there.
const origins = new WeakMap();

// Whether that was so when the last key went down. By the time the modal hears
// the key, what was open may have closed on it.
let coveredAtKey = false;

function noteCover() {
	coveredAtKey = coveredByOther( document );
}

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
 * makes the first inert and gives it back on close. WordPress's enlarged
 * image is left out: an Image in the modal opens it, and inert it could not
 * be closed. It is hidden until then.
 *
 * @param {HTMLElement} modal The modal root.
 */
function makeRestInert( modal ) {
	const made = [];
	for ( const el of modal.ownerDocument.body.children ) {
		if (
			el === modal ||
			el.inert ||
			NOT_CONTENT.includes( el.tagName ) ||
			el.matches( ENLARGED_IMAGE )
		) {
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

// The link to a part of the page that was followed last, and where it goes. A
// modal it opens by its address gives focus back to it.
let followed = null;
if ( typeof window !== 'undefined' ) {
	window.addEventListener( 'click', ( event ) => {
		const target = followedTarget( event );
		followed = target && {
			target,
			link: event.target.closest( 'a[href]' ),
		};
	} );
}

/**
 * Give focus back to what opened a modal.
 *
 * It can be hidden by now: a link in the header's slide-out menu, which closes
 * when the link is followed, or in a dropdown or another modal. Focus then goes
 * to the button that shows it.
 *
 * @param {HTMLElement} el What opened the modal.
 */
function giveFocusBack( el ) {
	const doc = el.ownerDocument;
	let control = el;
	let region = el;
	while ( region ) {
		control?.focus();
		if ( control && doc.activeElement === control ) {
			return;
		}
		region = region.parentElement?.closest( '[id]' );
		control =
			region &&
			doc.querySelector(
				`[aria-controls~="${ CSS.escape( region.id ) }"]`
			);
	}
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
	const target = followedTarget( event );
	if (
		! target ||
		! openModals.some( ( modal ) => modal.contains( event.target ) ) ||
		coveredByOther( target.ownerDocument )
	) {
		return;
	}
	const top = () => openModals[ openModals.length - 1 ];
	while ( top() && ! top().contains( target ) ) {
		close( top(), false );
	}
}

/**
 * The radio buttons that share a Tab stop with this one, or just the element.
 *
 * @param {HTMLElement}   el   An element.
 * @param {HTMLElement[]} list The focusable elements it is one of.
 * @return {HTMLElement[]} Its group.
 */
function tabGroup( el, list ) {
	return el.type === 'radio' && el.name
		? list.filter(
				( other ) =>
					other.type === 'radio' &&
					other.name === el.name &&
					other.form === el.form
		  )
		: [ el ];
}

/**
 * Keep Tab in the modal: past the last stop comes the first, and the other way
 * round.
 *
 * A group of radio buttons is one stop: the chosen one, or the nearest end of
 * the group when none is. Counted one by one, a group at the end of a modal
 * let focus out, since its last button was not the one with focus.
 *
 * @param {KeyboardEvent} event The Tab key press.
 * @param {HTMLElement}   modal The modal root.
 */
function keepTabIn( event, modal ) {
	const list = focusableIn( modal );
	const at = list.indexOf( modal.ownerDocument.activeElement );
	if ( at === -1 ) {
		return;
	}
	const back = event.shiftKey;
	const stops = list.filter( ( el ) => {
		const group = tabGroup( el, list );
		const chosen = group.find( ( radio ) => radio.checked );
		return el === ( chosen || group[ back ? group.length - 1 : 0 ] );
	} );
	const own = tabGroup( list[ at ], list );
	const onward = back ? list.slice( 0, at ) : list.slice( at + 1 );
	if (
		onward.some( ( el ) => stops.includes( el ) && ! own.includes( el ) )
	) {
		return;
	}
	event.preventDefault();
	stops[ back ? stops.length - 1 : 0 ].focus();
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
		window.addEventListener( 'keydown', noteCover, true );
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
		// Only the modal on top answers, with nothing else above it.
		if ( openModals[ openModals.length - 1 ] !== modal || coveredAtKey ) {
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
			keepTabIn( e, modal );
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
		window.removeEventListener( 'keydown', noteCover, true );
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
			giveFocusBack( h.returnTo );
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

// The modal that answers to each ID.
const answering = new Map();

/**
 * Whether this modal answers to its ID: the first one on the page that has it.
 *
 * A new Modal starts with the same ID as any other new one, so a page can hold
 * two, and a button for that ID opened both, one over the other. Settled when
 * the page starts: an open modal is moved to the end of the page.
 *
 * @param {HTMLElement} modal The modal root.
 * @return {boolean} True for the first one.
 */
function answersToId( modal ) {
	if ( ! answering.get( modal.id )?.isConnected ) {
		const first = Array.from(
			modal.ownerDocument.querySelectorAll(
				'[data-wp-interactive="awt/modal"]'
			)
		).find( ( other ) => other.id === modal.id );
		answering.set( modal.id, first );
	}
	return answering.get( modal.id ) === modal;
}

function openFromAddress( modal ) {
	if (
		! addressNames( modal ) ||
		! answersToId( modal ) ||
		modal.classList.contains( 'is-visible' )
	) {
		return;
	}
	const id = CSS.escape( modal.id );
	const opener =
		followed?.target.id === modal.id
			? followed.link
			: document.querySelector(
					`[aria-controls="${ id }"], [data-modal-id="${ id }"]`
			  );
	followed = null;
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
			answersToId( modal );
			document.addEventListener( 'awt:toggle-panel', ( e ) => {
				if (
					! e.detail ||
					e.detail.id !== modal.id ||
					! answersToId( modal )
				) {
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
