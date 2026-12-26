/**
 * AWT's own accessibility checker finds nothing in AWT's own patterns.
 *
 * Three of them set it off (found 2026-12-26): "AWT page: Documentation index"
 * and "AWT page: Pricing" went from an H1 to an H3, and the link in "AWT: Card"
 * was "Learn more". An author who inserts a pattern should start with none.
 */

const { test, expect } = require( './fixtures' );

// Put one pattern in the page and return what the checker says about it, once
// it has read all of it. An image with no alt text goes in after it: when the
// checker reports that one, it has seen what comes before. A pattern can hold
// others, which the editor fills in a moment later, so that comes first.
const CHECK = async ( content ) => {
	const { select, dispatch } = window.wp.data;
	const { parse, createBlock } = window.wp.blocks;
	const editor = select( 'core/block-editor' );
	const until = async ( done ) => {
		for ( let i = 0; i < 200; i++ ) {
			if ( done() ) {
				return;
			}
			await new Promise( ( resolve ) => setTimeout( resolve, 25 ) );
		}
		throw new Error( 'The checker did not finish.' );
	};
	dispatch( 'core/block-editor' ).resetBlocks( parse( content ) );
	await until(
		() =>
			! editor
				.getClientIdsWithDescendants()
				.some( ( id ) => editor.getBlockName( id ) === 'core/pattern' )
	);
	const last = createBlock( 'core/image', { url: '/gate-no-alt.png' } );
	dispatch( 'core/block-editor' ).insertBlock( last, undefined, '', false );
	const findings = () => select( 'awt/linter' ).getFindings();
	await until( () =>
		findings().some( ( f ) => f.clientId === last.clientId )
	);
	return findings()
		.filter( ( f ) => f.clientId !== last.clientId )
		.map( ( f ) => f.title );
};

test( 'no AWT pattern sets off the checker', async ( { admin, page } ) => {
	test.setTimeout( 90_000 );
	await admin.createNewPost( { postType: 'page', title: 'gate: patterns' } );
	const patterns = await page.evaluate( async () =>
		(
			await window.wp.apiFetch( {
				path: '/wp/v2/block-patterns/patterns',
			} )
		)
			.filter( ( { name } ) => name.startsWith( 'awt/' ) )
			.map( ( { title, content } ) => ( { title, content } ) )
	);
	expect( patterns.length ).toBeGreaterThan( 35 );

	// It does see a fault, or the list below would prove nothing.
	expect(
		await page.evaluate(
			CHECK,
			'<!-- wp:heading {"level":1} --><h1 class="wp-block-heading">One</h1><!-- /wp:heading --><!-- wp:heading {"level":3} --><h3 class="wp-block-heading">Three</h3><!-- /wp:heading -->'
		)
	).toHaveLength( 1 );

	const found = {};
	for ( const { title, content } of patterns ) {
		const titles = await page.evaluate( CHECK, content );
		if ( titles.length ) {
			found[ title ] = titles;
		}
	}
	expect( found ).toEqual( {} );
} );
