/**
 * Tiles people pick, used as a visitor would.
 *
 * Two Tile groups left as they are inserted have the same group name, and were
 * one choice: picking a tile in one cleared the other. The tiles of a group
 * touched, whatever their Spacing. And a tile with only a picture had no name
 * in Chrome, which leaves a `<figure>` out of the name of the link or button
 * around it (all reported 2026-12-26).
 */

const { test, expect } = require( './fixtures' );

const tile = ( attrs, content ) =>
	`<!-- wp:awt/tile ${ JSON.stringify(
		attrs
	) } -->${ content }<!-- /wp:awt/tile -->`;
const text = ( t ) =>
	`<!-- wp:paragraph --><p>${ t }</p><!-- /wp:paragraph -->`;
const picture = ( alt ) =>
	`<!-- wp:image --><figure class="wp-block-image"><img src="/wp-includes/images/w-logo-blue.png" alt="${ alt }"/></figure><!-- /wp:image -->`;
const group = ( ...tiles ) =>
	`<!-- wp:awt/tile-group -->${ tiles
		.map( ( content ) =>
			tile( { variant: 'selectable', groupName: 'tile-choice' }, content )
		)
		.join( '' ) }<!-- /wp:awt/tile-group -->`;

const CONTENT = [
	group( text( 'Small' ), text( 'Large' ) ),
	group( text( 'Red' ), picture( 'Blue' ) ),
	tile( { variant: 'clickable', href: '/x' }, picture( 'Our office' ) ),
	tile( { variant: 'selectable' }, picture( 'Our garden' ) ),
].join( '\n' );

test( 'two Tile groups are two choices, with room between tiles and a name for each', async ( {
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: tile choices',
		content: CONTENT,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ id }` );

	const tiles = page.locator( 'label.wp-block-awt-tile' );
	await tiles.nth( 1 ).click();
	await tiles.nth( 2 ).click();
	const checked = () =>
		page
			.locator( '.wp-block-awt-tile-group input' )
			.evaluateAll( ( all ) => all.map( ( one ) => one.checked ) );
	expect( await checked() ).toEqual( [ false, true, true, false ] );
	// The arrow keys stay in the group.
	await page.keyboard.press( 'ArrowDown' );
	expect( await checked() ).toEqual( [ false, true, false, true ] );
	await page.keyboard.press( 'ArrowDown' );
	expect( await checked() ).toEqual( [ false, true, true, false ] );

	const boxes = await tiles.evaluateAll( ( all ) =>
		all.map( ( one ) => one.getBoundingClientRect().toJSON() )
	);
	expect( boxes[ 1 ].top - boxes[ 0 ].bottom ).toBeGreaterThanOrEqual( 16 );

	// The names Chrome gives, not the ones Playwright works out itself.
	const cdp = await page.context().newCDPSession( page );
	const { nodes } = await cdp.send( 'Accessibility.getFullAXTree' );
	const names = nodes
		.filter( ( n ) =>
			[ 'link', 'radio', 'checkbox' ].includes( n.role?.value )
		)
		.map( ( n ) => `${ n.role.value } ${ n.name?.value }` );
	expect( names ).toEqual(
		expect.arrayContaining( [
			'radio Red',
			'radio Blue',
			'link Our office',
			'checkbox Our garden',
		] )
	);
} );
