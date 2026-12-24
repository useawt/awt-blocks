/**
 * Links that go to a part of the page they are on.
 *
 * No new page loads, so whatever is open over the page has to close by itself:
 * a modal, the header's slide-out menu, a dropdown in the header. Left open,
 * it covers the place the visitor asked for, and nothing seems to happen.
 */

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
 * Where on this page a click is about to take the visitor.
 *
 * Listen on `window`, so that a script that cancels the click has already done
 * it. The browser follows the link after that: it scrolls, and the next Tab
 * goes on from the target.
 *
 * @param {MouseEvent} event The click.
 * @return {HTMLElement|null} The target, or null when the click goes somewhere
 *                            else, opens a new tab, was cancelled, or its
 *                            target does not exist.
 */
export function followedTarget( event ) {
	const link = event.target.closest?.( 'a[href]' );
	if (
		! link ||
		event.defaultPrevented ||
		event.button !== 0 ||
		event.metaKey ||
		event.ctrlKey ||
		event.shiftKey ||
		event.altKey ||
		link.hasAttribute( 'download' ) ||
		( link.target && link.target !== '_self' )
	) {
		return null;
	}
	return targetOnPage( link );
}
