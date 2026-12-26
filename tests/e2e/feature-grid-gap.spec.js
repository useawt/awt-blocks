/**
 * The space between the tiles of a Feature grid is the same across and down.
 *
 * It is the grid's "Space between tiles". Each tile added its own Spacing
 * below, so rows stood 16px further apart than columns (evened out 2026-12-26).
 * The same for a Group in the grid, on the page and in the editor, and in one
 * column on a phone.
 */

const { test, expect } = require( './fixtures' );

const tile = ( attrs = '' ) =>
	`<!-- wp:awt/tile ${ attrs }--><!-- wp:paragraph --><p>Card</p><!-- /wp:paragraph --><!-- /wp:awt/tile -->`;
const group =
	'<!-- wp:group {"awtSpacing":"09"} --><div class="wp-block-group"><!-- wp:paragraph --><p>Group</p><!-- /wp:paragraph --></div><!-- /wp:group -->';
const grid = ( gap, inner ) =>
	`<!-- wp:awt/feature-grid {"columns":2,"gap":"${ gap }"} -->${ inner }<!-- /wp:awt/feature-grid -->`;

// Carbon's spacing steps, in rem.
const GRIDS = [
	[ '04', 0.75, tile().repeat( 4 ) ],
	[ '06', 1.5, tile().repeat( 4 ) ],
	[ '09', 3, tile().repeat( 4 ) ],
	[ '06', 1.5, tile( '{"awtSpacing":"09"} ' ).repeat( 4 ) ],
	[ '06', 1.5, group.repeat( 4 ) ],
];

// For each grid: the space across, down, and under its last row, in rem.
const MEASURE = () => {
	const rem = parseFloat(
		window.getComputedStyle( document.documentElement ).fontSize
	);
	return [ ...document.querySelectorAll( '.awt-feature-grid' ) ].map(
		( one ) => {
			const [ a, b, c, d ] = [ ...one.children ]
				.filter( ( el ) =>
					el.matches( '.wp-block-awt-tile, .wp-block-group' )
				)
				.map( ( el ) => el.getBoundingClientRect() );
			const wide = Math.abs( a.top - b.top ) < 1;
			const round = ( px ) => Math.round( ( px / rem ) * 100 ) / 100;
			return [
				wide ? round( b.left - a.right ) : null,
				round( ( wide ? c : b ).top - a.bottom ),
				round( one.getBoundingClientRect().bottom - d.bottom ),
			];
		}
	);
};

test( 'tiles are as far apart down as across', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: feature grid gap',
		content: GRIDS.map( ( [ step, , inner ] ) => grid( step, inner ) ).join(
			'\n'
		),
		status: 'publish',
	} );
	const even = GRIDS.map( ( [ , gap ] ) => [ gap, gap, 0 ] );

	await page.setViewportSize( { width: 1440, height: 900 } );
	await page.goto( `/?page_id=${ id }` );
	expect( await page.evaluate( MEASURE ) ).toEqual( even );

	await page.setViewportSize( { width: 390, height: 900 } );
	expect( await page.evaluate( MEASURE ) ).toEqual(
		GRIDS.map( ( [ , gap ] ) => [ null, gap, 0 ] )
	);

	await page.setViewportSize( { width: 1600, height: 1000 } );
	await admin.editPost( id );
	await editor.canvas.locator( '.wp-block-awt-tile' ).last().waitFor();
	expect( await editor.canvas.locator( 'body' ).evaluate( MEASURE ) ).toEqual(
		even
	);
} );
