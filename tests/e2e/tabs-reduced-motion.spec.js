/**
 * Choosing a tab scrolls the list at once for a visitor who asked for less
 * motion. A scroll started from a script does not follow that setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `
<!-- wp:awt/tabs -->
<!-- wp:awt/tab {"label":"One"} /-->
<!-- wp:awt/tab {"label":"Two"} /-->
<!-- wp:awt/tab-panel --><!-- wp:paragraph --><p>First.</p><!-- /wp:paragraph --><!-- /wp:awt/tab-panel -->
<!-- wp:awt/tab-panel --><!-- wp:paragraph --><p>Second.</p><!-- /wp:paragraph --><!-- /wp:awt/tab-panel -->
<!-- /wp:awt/tabs -->
`;

test( 'choosing a tab scrolls without motion when asked to', async ( {
	page,
	requestUtils,
} ) => {
	const { id } = await requestUtils.createPage( {
		title: 'gate: tabs, reduced motion',
		content: CONTENT,
		status: 'publish',
	} );
	await page.addInitScript( () => {
		window.gateScrolls = [];
		const scroll = window.Element.prototype.scrollIntoView;
		window.Element.prototype.scrollIntoView = function ( options ) {
			window.gateScrolls.push( options?.behavior );
			return scroll.call( this, options );
		};
	} );
	for ( const [ reducedMotion, behavior ] of [
		[ 'reduce', 'instant' ],
		[ 'no-preference', 'smooth' ],
	] ) {
		await page.emulateMedia( { reducedMotion } );
		await page.goto( `/?page_id=${ id }` );
		await page.getByRole( 'tab', { name: 'Two' } ).click();
		await expect(
			page.getByRole( 'tab', { name: 'Two' } )
		).toHaveAttribute( 'aria-selected', 'true' );
		expect( await page.evaluate( () => window.gateScrolls ) ).toEqual( [
			behavior,
		] );
	}
} );
