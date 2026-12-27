/**
 * WordPress's Code, Preformatted, Verse and Details blocks have readable type.
 *
 * Carbon's reset gives `<pre>` its parent's font at a line height of 1, so
 * their lines touched, and Preformatted lost its fixed-width font, so text
 * lined up with spaces no longer did. Code was in WordPress's Menlo, not the
 * theme's code font. The theme sets them in theme.json, so the Styles panel
 * can still change them.
 *
 * Details had the same line height of 1, in theme.css since 2026-12-27.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `
<!-- wp:code --><pre class="wp-block-code"><code>first line
second line</code></pre><!-- /wp:code -->
<!-- wp:preformatted --><pre class="wp-block-preformatted">iiii|
MMMM|</pre><!-- /wp:preformatted -->
<!-- wp:verse --><pre class="wp-block-verse">first line
second line</pre><!-- /wp:verse -->
<!-- wp:details --><details class="wp-block-details"><summary>A summary</summary><!-- wp:paragraph --><p>What it opens.</p><!-- /wp:paragraph --></details><!-- /wp:details -->
<!-- wp:details {"style":{"typography":{"lineHeight":"2"}}} --><details class="wp-block-details" style="line-height:2"><summary>The author's line height</summary><!-- wp:paragraph --><p>What it opens.</p><!-- /wp:paragraph --></details><!-- /wp:details -->
`;

const TYPE = ( el ) => {
	const c = window.getComputedStyle( el );
	return {
		lines:
			Math.round(
				( parseFloat( c.lineHeight ) / parseFloat( c.fontSize ) ) * 100
			) / 100,
		font: c.fontFamily.split( ',' )[ 0 ].replace( /["']/g, '' ),
	};
};

const EXPECTED = {
	code: { lines: 1.5, font: 'IBM Plex Mono' },
	preformatted: { lines: 1.5, font: 'IBM Plex Mono' },
	verse: { lines: 1.5, font: 'IBM Plex Sans' },
	'details:not( [style] ) > summary': { lines: 1.5, font: 'IBM Plex Sans' },
	'details[style] > summary': { lines: 2, font: 'IBM Plex Sans' },
};

test( 'Code, Preformatted, Verse and Details have readable type', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: core pre blocks',
		content: CONTENT,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );
	for ( const [ name, type ] of Object.entries( EXPECTED ) ) {
		expect(
			await page.locator( `main .wp-block-${ name }` ).evaluate( TYPE ),
			name
		).toEqual( type );
	}
	// The code itself follows its block.
	expect(
		await page.locator( 'main .wp-block-code code' ).evaluate( TYPE )
	).toEqual( EXPECTED.code );

	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block-verse' ).waitFor();
	for ( const [ name, type ] of Object.entries( EXPECTED ) ) {
		expect(
			await editor.canvas
				.locator( `.wp-block-${ name }` )
				.evaluate( TYPE ),
			`${ name } in the editor`
		).toEqual( type );
	}
} );
