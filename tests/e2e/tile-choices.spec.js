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

const LINK =
	'<!-- wp:paragraph --><p>Read the <a href="#terms">terms</a> first.</p><!-- /wp:paragraph -->';

test( 'a link in a checkbox tile is followed, and the tile left alone', async ( {
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: a link in a tile',
		content:
			tile( { variant: 'selectable' }, LINK ) +
			'<!-- wp:heading {"anchor":"terms"} --><h2 class="wp-block-heading" id="terms">Terms</h2><!-- /wp:heading -->',
		status: 'publish',
	} );
	const url = `/?page_id=${ id }`;
	await page.goto( url );
	const box = page.locator( '.wp-block-awt-tile' );
	const hash = () => new URL( page.url() ).hash;

	await box.locator( 'a' ).click();
	await expect.poll( hash ).toBe( '#terms' );
	await expect( box ).toHaveAttribute( 'aria-checked', 'false' );

	// Enter on the link used to pick the tile and go nowhere.
	await page.goto( url );
	await box.locator( 'a' ).press( 'Enter' );
	await expect.poll( hash ).toBe( '#terms' );
	await expect( box ).toHaveAttribute( 'aria-checked', 'false' );

	// The tile itself still answers to a click on its text, Space and Enter.
	await box.locator( 'p' ).click( { position: { x: 5, y: 5 } } );
	await expect( box ).toHaveAttribute( 'aria-checked', 'true' );
	await box.press( ' ' );
	await expect( box ).toHaveAttribute( 'aria-checked', 'false' );
	await box.press( 'Enter' );
	await expect( box ).toHaveAttribute( 'aria-checked', 'true' );
} );

test( 'the editor warns about a link or button in a checkbox tile', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: controls in a tile, the editor',
		content: [
			tile( { variant: 'selectable' }, LINK ),
			tile(
				{ variant: 'selectable' },
				'<!-- wp:awt/button {"text":"Do it"} /-->'
			),
			tile( { variant: 'selectable' }, text( 'Text' ) ),
			// One of a group is a radio button with a label, where links work.
			tile( { variant: 'selectable', groupName: 'g' }, LINK ),
		].join( '\n' ),
		status: 'publish',
	} );
	await admin.editPost( id );
	await editor.canvas.locator( '.wp-block-awt-tile' ).last().waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const warned = [];
	for ( let i = 0; i < 4; i++ ) {
		await page.evaluate( ( index ) => {
			const { select, dispatch } = window.wp.data;
			dispatch( 'core/block-editor' ).selectBlock(
				select( 'core/block-editor' ).getBlocks()[ index ].clientId
			);
		}, i );
		// Only a tile with a group name has a Value.
		await expect(
			sidebar.getByText( 'Value', { exact: true } )
		).toHaveCount( i === 3 ? 1 : 0 );
		await expect(
			sidebar.getByText( 'Group name', { exact: true } )
		).toBeVisible();
		warned.push(
			await sidebar
				.locator( '.components-notice__content', {
					hasText: 'The whole tile is a checkbox',
				} )
				.count()
		);
	}
	expect( warned ).toEqual( [ 1, 1, 0, 0 ] );
} );
