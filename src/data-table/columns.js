/**
 * Column helpers shared by the Data table editor and its block transforms.
 */

// Make a stable column key from a header label (falls back to col1, col2 …).
export function slugifyKey( text, i ) {
	const s = String( text )
		.toLowerCase()
		.replace( /[^a-z0-9]+/g, '-' )
		.replace( /^-+|-+$/g, '' );
	return s || `col${ i + 1 }`;
}

// Plain text of a cell's HTML: option labels, column keys, captions.
export function plainText( html ) {
	const doc = new window.DOMParser().parseFromString(
		String( html || '' ),
		'text/html'
	);
	return ( doc.body.textContent || '' ).trim();
}

// De-duplicate column keys in place (Carbon needs one key per column).
export function dedupeKeys( headers ) {
	const seen = {};
	headers.forEach( ( h ) => {
		let k = h.key;
		while ( seen[ k ] ) {
			k = `${ k }-2`;
		}
		seen[ k ] = true;
		h.key = k;
	} );
	return headers;
}

/**
 * Which old column each imported column replaces: the one with the same key,
 * or else the same heading (case ignored), each old column used once and key
 * matches first.
 *
 * @param {Array} previous The columns the table has now.
 * @param {Array} imported The columns from the import.
 * @return {Map} Imported column to the old column it replaces.
 */
export function matchColumns( previous, imported ) {
	const heading = ( h ) => plainText( h.text ).toLowerCase();
	const match = new Map();
	const used = new Set();
	const pair = ( same ) =>
		imported.forEach( ( h ) => {
			if ( match.has( h ) ) {
				return;
			}
			const found = previous.find(
				( p ) => ! used.has( p ) && same( p, h )
			);
			if ( found ) {
				match.set( h, found );
				used.add( found );
			}
		} );
	pair( ( p, h ) => p.key === h.key );
	pair( ( p, h ) => heading( p ) !== '' && heading( p ) === heading( h ) );
	return match;
}

/**
 * Imported columns keep what was set on the columns they replace: each takes
 * the other settings of its old column (a yes/no cellType, and whatever
 * another design system keeps there); the key and the heading come from the
 * import. Without this, a table refreshed from a spreadsheet lost its yes/no
 * columns every time (reported by the AWT Premium session, 2026-12-23).
 *
 * @param {Array} previous The columns the table has now.
 * @param {Array} imported The columns from the import.
 * @return {Array} The imported columns, with the settings they keep.
 */
export function keepColumnSettings( previous, imported ) {
	const match = matchColumns( previous, imported );
	return imported.map( ( h ) =>
		match.has( h ) ? { ...match.get( h ), key: h.key, text: h.text } : h
	);
}

/**
 * The default sort column after an import: the imported column that replaces
 * the old one, under its new key, or none.
 *
 * @param {string} sortKey  The default sort column's key now.
 * @param {Array}  previous The columns the table has now.
 * @param {Array}  imported The columns from the import.
 * @return {string} The key to sort by, or ''.
 */
export function keepSortColumn( sortKey, previous, imported ) {
	if ( ! sortKey ) {
		return '';
	}
	const match = matchColumns( previous, imported );
	const column =
		imported.find( ( h ) => match.get( h )?.key === sortKey ) ||
		imported.find( ( h ) => ! match.has( h ) && h.key === sortKey );
	return column ? column.key : '';
}
