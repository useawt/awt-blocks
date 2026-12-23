/**
 * Sorting works with another design system's markup.
 *
 * view.js found each sort button by Carbon's `cds--table-sort` class and
 * each row's value by `td[data-key]`. With a design system that gives the
 * button other classes, the announcement fell back to the column's key
 * ("amount" for "Amount"); with a row's first cell drawn as a row heading,
 * `<th scope="row">`, a sort by that column left the rows as they were. The
 * button is now found by structure, the value in any cell of the row, and
 * Carbon's state classes go only on a button that has Carbon's class.
 *
 * The page is served as such a design system would draw it: the served HTML
 * is rewritten before the browser reads it.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/data-table {"headers":[{"key":"name","text":"Name"},{"key":"amount","text":"Amount"}],"rows":[{"name":"Cedar","amount":"30"},{"name":"Alder","amount":"200"},{"name":"Birch","amount":"5"}],"sortable":true,"caption":"Trees"} /-->`;

// Another design system's markup: no Carbon class on the sort buttons, and
// each row's first cell a row heading.
const redraw = ( html ) =>
	html
		.replace(
			/<button type="button" class="cds--table-sort"/g,
			'<button type="button" class="gate-sort"'
		)
		.replace(
			/<tr><td( data-key="[^"]*")>(.*?)<\/td>/g,
			'<tr><th scope="row"$1>$2</th>'
		);

test( 'sorting works with another design system’s markup', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: data table sort, another design system',
		content: CONTENT,
		status: 'publish',
	} );
	const url = `/?page_id=${ created.id }`;
	await page.route( `**${ url }`, async ( route ) => {
		const response = await route.fetch();
		await route.fulfill( {
			response,
			body: redraw( await response.text() ),
		} );
	} );
	await page.goto( url );

	const table = page.locator( 'main .wp-block-awt-data-table' );
	const names = table.locator( 'tbody tr > :first-child' );
	const announce = table.locator( '.awt-data-table__sort-announce' );
	const button = ( name ) =>
		table.getByRole( 'button', { name, exact: true } );
	const header = ( name ) =>
		table.locator( 'thead th' ).filter( {
			has: page.getByRole( 'button', { name, exact: true } ),
		} );

	// The page is drawn as intended: row headings, no Carbon sort class.
	await expect( names.first() ).toHaveAttribute( 'scope', 'row' );
	await expect( table.locator( '.cds--table-sort' ) ).toHaveCount( 0 );
	await expect( names ).toHaveText( [ 'Cedar', 'Alder', 'Birch' ] );

	// By Amount: the column's label in the announcement, aria-sort on the
	// header, no Carbon state class on the button.
	await button( 'Amount' ).click();
	await expect( names ).toHaveText( [ 'Birch', 'Cedar', 'Alder' ] );
	await expect( announce ).toHaveText( 'Table sorted by Amount ascending.' );
	await expect( header( 'Amount' ) ).toHaveAttribute(
		'aria-sort',
		'ascending'
	);
	await expect( button( 'Amount' ) ).toHaveClass( 'gate-sort' );

	// By Name, the column drawn as row headings.
	await button( 'Name' ).click();
	await expect( names ).toHaveText( [ 'Alder', 'Birch', 'Cedar' ] );
	await expect( announce ).toHaveText( 'Table sorted by Name ascending.' );
	await expect( header( 'Amount' ) ).toHaveAttribute( 'aria-sort', 'none' );
	await button( 'Name' ).click();
	await expect( names ).toHaveText( [ 'Cedar', 'Birch', 'Alder' ] );
	await expect( announce ).toHaveText( 'Table sorted by Name descending.' );
	await expect( button( 'Name' ) ).toHaveClass( 'gate-sort' );
} );
