/**
 * An inline Code snippet straight in a page lines up with the text and wraps.
 *
 * WordPress lines blocks up with automatic side margins, which do nothing on
 * an inline box, so the snippet sat at the edge of the page, 94px left of the
 * text at 1280px. Carbon keeps its code on one line, so a long one made a
 * 375px page 1423px wide. The theme draws the chip with `::before` there, and
 * it has to look the same as the chip inside a Section and stay under the
 * code: Carbon's own `::before` rule carries a z-index of 6000, which put the
 * chip on top and hid the code.
 */

const { test, expect } = require( './fixtures' );

const LONG =
	'npm install @wordpress/env @wordpress/scripts @wordpress/interactivity @wordpress/hooks @wordpress/block-editor @wordpress/components @wordpress/i18n';
const CONTENT = `
<!-- wp:paragraph {"anchor":"text"} --><p id="text">The text it lines up with.</p><!-- /wp:paragraph -->
<!-- wp:awt/code-snippet {"code":"npm test","variant":"inline","anchor":"loose"} /-->
<!-- wp:awt/code-snippet {"code":"${ LONG }","variant":"inline","anchor":"long"} /-->
<!-- wp:awt/section --><!-- wp:awt/code-snippet {"code":"npm test","variant":"inline","anchor":"sectioned"} /--><!-- /wp:awt/section -->
<!-- wp:awt/code-snippet {"code":"npm test","variant":"inline","anchor":"no-copy","hideCopyBtn":true} /-->
`;

// The chip as drawn: where the code and the button sit in it, and its colour.
// The loose one's chip is `::before`; everywhere else it is the snippet.
const CHIP = ( root ) => {
	const view = root.ownerDocument.defaultView;
	const style = view.getComputedStyle( root );
	const isGrid = style.display === 'grid';
	const chip = isGrid ? view.getComputedStyle( root, '::before' ) : style;
	const round = ( n ) => Math.round( n * 10 ) / 10;
	const box = root.getBoundingClientRect();
	const code = root.querySelector( 'code' ).getBoundingClientRect();
	const btn = root.querySelector( 'button' )?.getBoundingClientRect();
	return {
		width: round( isGrid ? parseFloat( chip.width ) : box.width ),
		height: round( isGrid ? parseFloat( chip.height ) : box.height ),
		background: chip.backgroundColor,
		radius: chip.borderTopLeftRadius,
		codeAt: [ round( code.x - box.x ), round( code.y - box.y ) ],
		buttonAt: btn && [ round( btn.x - box.x ), round( btn.y - box.y ) ],
	};
};

test( 'an inline snippet in a page lines up with the text and wraps', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: inline code snippet layout',
		content: CONTENT,
		status: 'publish',
	} );
	const left = ( id ) =>
		page
			.locator( `#${ id }` )
			.evaluate( ( el ) => el.getBoundingClientRect().x );
	const pageWidth = () =>
		page.evaluate( () => document.documentElement.scrollWidth );

	for ( const width of [ 1280, 375 ] ) {
		await page.setViewportSize( { width, height: 900 } );
		await page.goto( `/?page_id=${ created.id }` );
		const text = await left( 'text' );
		for ( const id of [ 'loose', 'long', 'no-copy' ] ) {
			expect( await left( id ), `${ id } at ${ width }` ).toBe( text );
		}
		expect( await pageWidth() ).toBe( width );

		// The same chip as inside a Section.
		expect( await page.locator( '#loose' ).evaluate( CHIP ) ).toEqual(
			await page.locator( '#sectioned' ).evaluate( CHIP )
		);

		// The code and the button are on top of the chip, not under it.
		for ( const id of [ 'loose', 'long' ] ) {
			const onTop = await page.locator( `#${ id }` ).evaluate( ( root ) =>
				[ 'code', 'button' ].map( ( part ) => {
					const el = root.querySelector( part );
					el.scrollIntoView( { block: 'center' } );
					const r = el.getBoundingClientRect();
					const hit = root.ownerDocument.elementFromPoint(
						r.x + r.width / 2,
						r.y + r.height / 2
					);
					return el.contains( hit );
				} )
			);
			expect( onTop, `${ id } at ${ width }` ).toEqual( [ true, true ] );
		}
	}
	// At 375px the long one takes several lines.
	const tall = await page
		.locator( '#long' )
		.evaluate( ( el ) => el.getBoundingClientRect().height );
	expect( tall ).toBeGreaterThan( 80 );
} );

test( 'an inline snippet lines up with the text in the editor', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	// Wide enough for space beside the text in the canvas: without it the
	// page's edge and the text's are the same place.
	await page.setViewportSize( { width: 1800, height: 900 } );
	const created = await requestUtils.createPage( {
		title: 'gate: inline code snippet layout, editor',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	await editor.canvas
		.locator( '.wp-block-awt-code-snippet' )
		.nth( 1 )
		.waitFor();
	const [ padding, text, snippet ] = await editor.canvas
		.locator( '.is-root-container' )
		.evaluate( ( root ) => [
			parseFloat(
				root.ownerDocument.defaultView.getComputedStyle( root )
					.paddingLeft
			),
			root.querySelector( ':scope > p' ).getBoundingClientRect().x,
			root
				.querySelector( ':scope > .wp-block-awt-code-snippet' )
				.getBoundingClientRect().x,
		] );
	expect( text ).toBeGreaterThan( padding + 20 );
	expect( snippet ).toBe( text );
} );
