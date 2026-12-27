/**
 * No two blocks in AWT's own patterns touch.
 *
 * In "AWT: Pricing table" the comparison table started right under the three
 * pricing tiles (AWT Premium session, 2026-12-27): WordPress's Columns has no
 * space below it inside a Section, and the Data table none above it.
 */

const { test, expect } = require( './fixtures' );

// Neighbours in a column of blocks with less than 8px between them, by the
// pattern they are in. Sections and heroes are bands that meet on purpose.
const TOUCHING = () => {
	const name = ( e ) =>
		`${ ( e.className.match( /wp-block-[\w-]+/ ) || [ e.tagName ] )[ 0 ] }`;
	const band = '.awt-section, .awt-hero, .alignfull';
	const found = [];
	let pairs = 0;
	for ( const pattern of document.querySelectorAll( '.gate-pattern' ) ) {
		for ( const box of [
			pattern,
			...pattern.querySelectorAll( 'div, form' ),
		] ) {
			if (
				! /^(block|flow-root)$/.test( getComputedStyle( box ).display )
			) {
				continue;
			}
			const blocks = [ ...box.children ].filter( ( e ) => {
				const { width, height } = e.getBoundingClientRect();
				return (
					/wp-block|awt-/.test( e.className ) &&
					getComputedStyle( e ).position !== 'absolute' &&
					width > 1 &&
					height > 1
				);
			} );
			blocks.slice( 1 ).forEach( ( next, i ) => {
				const block = blocks[ i ];
				if ( block.matches( band ) && next.matches( band ) ) {
					return;
				}
				pairs++;
				const gap =
					next.getBoundingClientRect().top -
					block.getBoundingClientRect().bottom;
				// A negative one is a block beside the other.
				if ( gap > -2 && gap < 8 ) {
					found.push(
						`${ pattern.id }: ${ name( block ) }, ${ name( next ) }`
					);
				}
			} );
		}
	}
	return { found, pairs };
};

test( 'no two blocks in an AWT pattern touch', async ( {
	page,
	requestUtils,
} ) => {
	const patterns = (
		await requestUtils.rest( { path: '/wp/v2/block-patterns/patterns' } )
	).filter( ( { name } ) => name.startsWith( 'awt/' ) );
	expect( patterns.length ).toBeGreaterThan( 35 );
	const created = await requestUtils.createPage( {
		title: 'gate: patterns, spacing',
		content: patterns
			.map(
				( { name } ) =>
					`<!-- wp:group {"className":"gate-pattern"} --><div class="wp-block-group gate-pattern" id="${ name }"><!-- wp:pattern {"slug":"${ name }"} /--></div><!-- /wp:group -->`
			)
			.join( '\n' ),
		status: 'publish',
	} );
	for ( const width of [ 1280, 390 ] ) {
		await page.setViewportSize( { width, height: 900 } );
		await page.goto( `/?page_id=${ created.id }` );
		await expect( page.locator( '.gate-pattern' ) ).toHaveCount(
			patterns.length
		);
		const { found, pairs } = await page.evaluate( TOUCHING );
		expect( found, `${ width }px` ).toEqual( [] );
		expect( pairs ).toBeGreaterThan( 50 );
	}
} );
