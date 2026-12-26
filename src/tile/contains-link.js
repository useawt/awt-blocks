/**
 * Does anything inside a tile print a link?
 *
 * A clickable tile is a link itself, and a link cannot hold another one, so on
 * the page a tile whose content has an `<a>` is a plain tile (render.php looks
 * for one in the finished HTML). The editor has only the blocks, so this reads
 * their settings for what will become an `<a>`.
 *
 * A link with no address counts: a disabled Link, or a Button nobody has given
 * an address yet, is an `<a>` all the same.
 */

import looksLikeUrl from '../shared/looks-like-url';

const LINK_TAG = /<a[\s>]/i;

/**
 * Whether a setting's value holds a link: rich text with one in it, or an
 * address in a setting named for one (`href`, `primaryHref`, a Menu button
 * item's `link`), at any depth.
 *
 * @param {*}      value The setting's value.
 * @param {string} name  The setting's name.
 * @return {boolean} True when it does.
 */
function valueHasLink( value, name = '' ) {
	if ( typeof value === 'string' ) {
		return /^link$|href$/i.test( name )
			? looksLikeUrl( value )
			: LINK_TAG.test( value );
	}
	if ( ! value || typeof value !== 'object' ) {
		return false;
	}
	// WordPress keeps rich text in an object, not in a string.
	if ( typeof value.toHTMLString === 'function' ) {
		return LINK_TAG.test( value.toHTMLString() );
	}
	// A disabled Menu button item is a button on the page, address or not.
	if ( name !== '' && value.disabled ) {
		return false;
	}
	return Object.entries( value ).some( ( [ key, one ] ) =>
		valueHasLink( one, key )
	);
}

/**
 * Whether any of these blocks, or a block inside them, prints a link.
 *
 * @param {Array} blocks Inner blocks to look through.
 * @return {boolean} True when one does.
 */
export default function containsLink( blocks ) {
	return ( blocks || [] ).some(
		( { name, attributes = {}, innerBlocks } ) =>
			name === 'awt/link' ||
			// WordPress's Button is a link unless it is set to be a button.
			( name === 'core/button' && attributes.tagName !== 'button' ) ||
			valueHasLink( attributes ) ||
			containsLink( innerBlocks )
	);
}

// Blocks that print a button, whatever their settings.
const BUTTONS = [
	'awt/button',
	'awt/modal-opener',
	'awt/menu-button',
	'awt/toggletip',
	'core/button',
];

/**
 * Whether any of these blocks, or a block inside them, prints a link or a
 * button. A tile that is a checkbox hides both from screen readers: whatever
 * is in a checkbox is read as its name.
 *
 * @param {Array} blocks Inner blocks to look through.
 * @return {boolean} True when one does.
 */
export function containsControl( blocks ) {
	return (
		containsLink( blocks ) ||
		( blocks || [] ).some(
			( { name, innerBlocks } ) =>
				BUTTONS.includes( name ) || containsControl( innerBlocks )
		)
	);
}
