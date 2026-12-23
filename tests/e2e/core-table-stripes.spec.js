/**
 * WordPress's Table block with the Stripes style stays readable in a dark
 * zone.
 *
 * Core paints the striped rows a fixed #f0f0f0. In a dark zone the text turns
 * light, so the striped rows read at 1.03:1 (reported 2026-12-23). The theme
 * routes the stripe through Carbon's `--cds-layer`, which follows the zone.
 */

const AxeBuilder = require( '@axe-core/playwright' ).default;
const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:table {"className":"is-style-stripes"} -->
<figure class="wp-block-table is-style-stripes"><table><thead><tr><th>Name</th><th>Value</th></tr></thead><tbody><tr><td>Odd</td><td>1</td></tr><tr><td>Even</td><td>2</td></tr><tr><td>Odd</td><td>3</td></tr></tbody></table></figure>
<!-- /wp:table -->`;

const DARK = () => {
	[ 'white', 'g10', 'g90' ].forEach( ( v ) =>
		document.body.classList.remove( `cds--${ v }` )
	);
	document.body.classList.add( 'cds--g100' );
};

test( 'striped Table block rows are readable in light and dark zones', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: core table stripes',
		content: CONTENT,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );
	const stripe = page.locator( '.is-style-stripes tbody tr' ).first();
	const contrast = () =>
		new AxeBuilder( { page } )
			.include( '.wp-block-table' )
			.withRules( [ 'color-contrast' ] )
			.analyze();

	await expect( stripe ).toHaveCSS(
		'background-color',
		'rgb(244, 244, 244)'
	);
	expect( ( await contrast() ).violations ).toEqual( [] );

	await page.evaluate( DARK );
	await expect( stripe ).toHaveCSS( 'background-color', 'rgb(38, 38, 38)' );
	expect( ( await contrast() ).violations ).toEqual( [] );
} );
