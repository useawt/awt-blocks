/**
 * A sorted column follows the numbers and dates in its cells.
 *
 * The order itself is unit-tested in src/data-table/sort-order.test.js; this
 * checks the page uses it: the script finds it, reads each row's cell, and
 * moves the rows.
 */

const { test, expect } = require( './fixtures' );

const rows = [
	{ site: 'Selma', popularity: 'Top 10,000', scanned: 'December 19, 2026' },
	{ site: 'accessiBe', popularity: 'Top 1,000', scanned: 'January 5, 2027' },
	{ site: 'UserWay', popularity: 'Top 5,000', scanned: 'March 3, 2026' },
	{ site: 'Equally', popularity: 'Top 500', scanned: 'December 2, 2026' },
];

const block = `<!-- wp:awt/data-table ${ JSON.stringify( {
	headers: [
		{ key: 'site', text: 'Site' },
		{ key: 'popularity', text: 'Popularity' },
		{ key: 'scanned', text: 'Scanned on' },
	],
	rows,
	sortable: true,
	caption: 'Sites',
} ) } /-->`;

test( 'numbers inside text and written-out dates sort by value', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: data table sort order',
		content: block,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );

	const table = page.locator( 'main .wp-block-awt-data-table' );
	const column = ( key ) =>
		table.locator( `tbody td[data-key="${ key }"]` ).allTextContents();
	const sortBy = ( label ) =>
		table.getByRole( 'button', { name: label, exact: true } ).click();

	await sortBy( 'Popularity' );
	await expect
		.poll( () => column( 'popularity' ) )
		.toEqual( [ 'Top 500', 'Top 1,000', 'Top 5,000', 'Top 10,000' ] );

	await sortBy( 'Popularity' );
	await expect
		.poll( () => column( 'popularity' ) )
		.toEqual( [ 'Top 10,000', 'Top 5,000', 'Top 1,000', 'Top 500' ] );

	await sortBy( 'Scanned on' );
	await expect
		.poll( () => column( 'scanned' ) )
		.toEqual( [
			'March 3, 2026',
			'December 2, 2026',
			'December 19, 2026',
			'January 5, 2027',
		] );

	await sortBy( 'Site' );
	await expect
		.poll( () => column( 'site' ) )
		.toEqual( [ 'accessiBe', 'Equally', 'Selma', 'UserWay' ] );
} );
