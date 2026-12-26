/**
 * Text as a screen reader gets it: tags dropped, entities (`&amp;`) decoded.
 *
 * @param {string} html Text that may hold markup.
 * @return {string} Plain text.
 */
export default function plainText( html ) {
	const box = document.createElement( 'textarea' );
	box.innerHTML = ( html || '' ).replace( /<[^>]*>/g, '' );
	return box.value.trim();
}
