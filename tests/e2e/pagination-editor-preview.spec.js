/**
 * The Pagination editor preview shows the pages the published page shows.
 *
 * It used to draw pages 1 to 5 with Previous disabled whatever was set, so
 * Total pages 12 on page 8 marked no page as current. It now draws
 * render.php's window: every page up to 7, otherwise the first, the current
 * page and its neighbours, and the last, with an ellipsis for a gap, and
 * Previous or Next disabled at either end.
 *
 * Current page also takes 0 (automatic), as its label says; the field used to
 * turn 0 into 1.
 */

const { test, expect } = require( './fixtures' );

const SHAPES = [
	{ totalPages: 12, currentPage: 8 },
	{ totalPages: 12, currentPage: 1 },
	{ totalPages: 9, currentPage: 9 },
	{ totalPages: 9, currentPage: 4 },
	{ totalPages: 3, currentPage: 2 },
	{ totalPages: 5, currentPage: 7 },
];

const CONTENT = SHAPES.map(
	( a ) =>
		`<!-- wp:awt/pagination ${ JSON.stringify( {
			...a,
			baseUrl: '/docs',
		} ) } /-->`
).join( '\n' );

// Each nav's items: element, current, disabled, name, text and classes.
const ITEMS = ( navs ) =>
	navs.map( ( nav ) =>
		[ ...nav.querySelectorAll( ':scope > ul > li' ) ].map( ( li ) => {
			const el = li.firstElementChild;
			return [
				el.tagName,
				el.getAttribute( 'aria-current' ) || '',
				el.getAttribute( 'aria-disabled' ) || '',
				el.getAttribute( 'aria-hidden' ) || '',
				el.getAttribute( 'aria-label' ) || '',
				el.textContent.trim(),
				el.className,
				li.className,
			].join( ' | ' );
		} )
	);

test( 'the Pagination editor preview shows the published page’s pages', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: pagination editor preview',
		content: CONTENT,
		status: 'publish',
	} );

	await page.goto( created.link );
	const published = await page
		.locator( '.wp-block-awt-pagination' )
		.evaluateAll( ITEMS );
	expect( published ).toHaveLength( SHAPES.length );

	await admin.editPost( created.id );
	const navs = editor.canvas.locator( '.wp-block-awt-pagination' );
	await navs.first().waitFor();
	expect( await navs.evaluateAll( ITEMS ) ).toEqual( published );

	// Current page 0 is kept, not turned into 1.
	await page.evaluate( () => {
		const { select, dispatch } = window.wp.data;
		const [ block ] = select( 'core/block-editor' ).getBlocks();
		dispatch( 'core/block-editor' ).selectBlock( block.clientId );
	} );
	await editor.openDocumentSettingsSidebar();
	const field = page
		.locator( '.block-editor-block-inspector' )
		.getByLabel( 'Current page (0 = automatic)' );
	await field.fill( '0' );
	expect(
		await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.attributes.currentPage
		)
	).toBe( 0 );
} );
