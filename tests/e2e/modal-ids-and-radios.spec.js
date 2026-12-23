/**
 * One modal answers to an ID, an ID with spaces works, and radio buttons at the
 * end of a modal keep focus in it.
 *
 * - A new Modal and a new Modal opener start with the same ID, so two pairs left
 *   as they are opened both modals from either button, one over the other.
 * - A Modal ID typed as words left the dialog with no name: `aria-labelledby`
 *   read it as several IDs.
 * - The trap that keeps Tab in the modal took the last radio button of a group
 *   for the last stop, but a group is one stop and focus is on another button
 *   of it, so Tab went out of the modal.
 */

const { test, expect } = require( './fixtures' );

const text = ( t ) =>
	`<!-- wp:paragraph --><p>${ t }</p><!-- /wp:paragraph -->`;
const modal = ( attributes, content ) =>
	`<!-- wp:awt/modal ${ JSON.stringify( {
		primaryAction: '',
		secondaryAction: '',
		...attributes,
	} ) } -->${ content }<!-- /wp:awt/modal -->`;
const opener = ( label, modalId ) =>
	`<!-- wp:awt/modal-opener ${ JSON.stringify( {
		text: label,
		modalId,
	} ) } /-->`;
const radios = ( name, checked ) =>
	`<!-- wp:html --><p><input type="text" name="${ name }-text" aria-label="Text"> ${ [
		'a',
		'b',
		'c',
	]
		.map(
			( v ) =>
				`<label><input type="radio" name="${ name }" value="${ v }"${
					v === checked ? ' checked' : ''
				}> ${ v }</label>`
		)
		.join( ' ' ) }</p><!-- /wp:html -->`;

const CONTENT = [
	opener( 'Open one', 'awt-modal' ),
	modal( { heading: 'One' }, text( 'The first.' ) ),
	opener( 'Open two', 'awt-modal' ),
	modal( { heading: 'Two' }, text( 'The second.' ) ),
	opener( 'Open words', 'My first modal' ),
	modal( { id: 'My first modal', heading: 'Words' }, text( 'Named.' ) ),
	opener( 'Open none', 'none' ),
	modal( { id: 'none', heading: 'None chosen' }, radios( 'gate_none' ) ),
	opener( 'Open chosen', 'chosen' ),
	modal( { id: 'chosen', heading: 'Chosen' }, radios( 'gate_chosen', 'b' ) ),
].join( '\n' );

const openHeadings = ( page ) =>
	page.evaluate( () =>
		[ ...document.querySelectorAll( '[data-wp-interactive="awt/modal"]' ) ]
			.filter( ( m ) => m.classList.contains( 'is-visible' ) )
			.map( ( m ) => m.querySelector( 'h2' ).textContent )
	);

test.describe( 'Modal IDs and radio buttons', () => {
	let url;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: modal ids and radios',
			content: CONTENT,
			status: 'publish',
		} );
		url = `/?page_id=${ created.id }`;
	} );

	test( 'of two modals with one ID, the first answers', async ( {
		page,
	} ) => {
		await page.goto( url );
		// Twice each: an open modal is moved to the end of the page.
		for ( const name of [ 'Open one', 'Open two', 'Open one' ] ) {
			const button = page.getByRole( 'button', { name } );
			await button.click();
			await expect
				.poll( () => openHeadings( page ), name )
				.toEqual( [ 'One' ] );
			await page.keyboard.press( 'Escape' );
			await expect.poll( () => openHeadings( page ) ).toEqual( [] );
			await expect( button ).toBeFocused();
			expect(
				await page.evaluate( () => document.body.style.overflow )
			).toBe( '' );
		}
		await page.goto( `${ url }#awt-modal` );
		await expect.poll( () => openHeadings( page ) ).toEqual( [ 'One' ] );
	} );

	test( 'an ID with spaces opens its modal and names the dialog', async ( {
		page,
	} ) => {
		await page.goto( url );
		const button = page.getByRole( 'button', { name: 'Open words' } );
		await button.click();
		await expect.poll( () => openHeadings( page ) ).toEqual( [ 'Words' ] );
		// The name as Chrome gives it to assistive technology.
		const cdp = await page.context().newCDPSession( page );
		const { nodes } = await cdp.send( 'Accessibility.getFullAXTree' );
		expect(
			nodes
				.filter( ( n ) => ! n.ignored && n.role?.value === 'dialog' )
				.map( ( n ) => n.name?.value )
		).toEqual( [ 'Words' ] );
		await page.keyboard.press( 'Escape' );
		await expect( button ).toBeFocused();

		// By address too, and then focus goes to its button.
		await page.goto( `${ url }#My%20first%20modal` );
		await expect.poll( () => openHeadings( page ) ).toEqual( [ 'Words' ] );
		await page.keyboard.press( 'Escape' );
		await expect( button ).toBeFocused();
	} );

	for ( const [ name, forward, backward ] of [
		[ 'none', 'a', 'c' ],
		[ 'chosen', 'b', 'b' ],
	] ) {
		test( `Tab stays in a modal that ends in radio buttons, ${ name }`, async ( {
			page,
		} ) => {
			await page.goto( url );
			await page
				.getByRole( 'button', { name: `Open ${ name }` } )
				.click();
			const root = page.locator( `#${ name }` );
			const at = () =>
				root.evaluate( ( el ) => {
					const active = el.ownerDocument.activeElement;
					return el.contains( active )
						? active.getAttribute( 'aria-label' ) || active.value
						: 'outside';
				} );
			await expect.poll( at ).toBe( 'Close' );
			const visited = [];
			for ( const key of [
				...Array( 6 ).fill( 'Tab' ),
				...Array( 6 ).fill( 'Shift+Tab' ),
			] ) {
				await page.keyboard.press( key );
				visited.push( await at() );
			}
			expect( visited ).toEqual( [
				...[ 'Text', forward, 'Close' ],
				...[ 'Text', forward, 'Close' ],
				...[ backward, 'Text', 'Close' ],
				...[ backward, 'Text', 'Close' ],
			] );
		} );
	}
} );
