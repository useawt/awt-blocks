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
 * Imported columns keep what was set on the columns they replace. A column
 * with the same key, or else the same heading, hands its other settings
 * (a yes/no cellType, and whatever another design system keeps there) to the
 * imported one; the key and the heading come from the import. Without this, a
 * table refreshed from a spreadsheet lost its yes/no columns every time
 * (reported by the AWT Premium session, 2026-12-23).
 *
 * @param {Array} previous The columns the table has now.
 * @param {Array} imported The columns from the import.
 * @return {Array} The imported columns, with the settings they keep.
 */
export function keepColumnSettings( previous, imported ) {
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
	return imported.map( ( h ) =>
		match.has( h ) ? { ...match.get( h ), key: h.key, text: h.text } : h
	);
}
