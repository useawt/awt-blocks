/**
 * WordPress's Details block in a form.
 *
 * A required field in a closed Details made the form a dead end: the browser
 * cannot show its message on a hidden field, so it sent nothing and said
 * nothing. The Details now opens when the form is sent. Safari needs it open
 * before it checks the fields, so this runs in Safari's engine too.
 */

const { test, expect } = require( './fixtures' );

const details = ( summary, content ) => `<!-- wp:details -->
<details class="wp-block-details"><summary>${ summary }</summary>${ content }</details>
<!-- /wp:details -->`;

const paragraph = `<!-- wp:paragraph -->
<p>Text that explains.</p>
<!-- /wp:paragraph -->`;

const CONTENT = `<!-- wp:awt/form {"ariaLabel":"Sign up","method":"get"} -->
<!-- wp:awt/text-input {"label":"Email","name":"email"} /-->
${ details( 'Help with your email', paragraph ) }
<!-- wp:awt/text-input {"label":"Company","name":"company"} /-->
${ details(
	'About you',
	details(
		'Your address',
		'<!-- wp:awt/text-input {"label":"City","name":"city","required":true} /-->'
	)
) }
<!-- wp:awt/button {"text":"Send","type":"submit"} /-->
<!-- /wp:awt/form -->`;

test.describe( 'Details in a form', () => {
	let id;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'Details in a form',
			content: CONTENT,
			status: 'publish',
		} );
		id = created.id;
	} );

	const isOpen = ( page, summary ) =>
		page
			.locator( 'details', {
				has: page.locator( `> summary:text-is("${ summary }")` ),
			} )
			.last()
			.evaluate( ( el ) => el.open );

	for ( const how of [ 'the button', 'Enter in a field' ] ) {
		test( `a field to fix shows when the form is sent with ${ how }`, async ( {
			page,
		} ) => {
			await page.goto( `/?page_id=${ id }` );
			const email = page.getByLabel( 'Email' );
			const city = page.getByLabel( 'City' );
			const send = () =>
				how === 'the button'
					? page.getByRole( 'button', { name: 'Send' } ).click()
					: email.press( 'Enter' );

			await email.fill( 'a@example.com' );
			await expect( city ).toBeHidden();
			await send();

			await expect( city ).toBeVisible();
			await expect( city ).toBeFocused();
			expect( await isOpen( page, 'About you' ) ).toBe( true );
			expect( await isOpen( page, 'Your address' ) ).toBe( true );
			// One with nothing to fix stays as the visitor left it.
			expect( await isOpen( page, 'Help with your email' ) ).toBe(
				false
			);
			expect( page.url() ).not.toContain( 'city=' );

			// Filled in and closed again, it stays closed and the form is sent.
			await city.fill( 'Malmö' );
			await page.getByText( 'About you' ).click();
			expect( await isOpen( page, 'About you' ) ).toBe( false );
			await send();
			await page.waitForURL( /city=Malm/ );
		} );
	}

	test( 'has the space of a field, on the page and in the editor', async ( {
		page,
		admin,
		editor,
		browserName,
	} ) => {
		test.skip( browserName !== 'chromium', 'The layout is the same.' );

		// From the closed Details to the fields around it.
		const gaps = ( root ) =>
			root.evaluate( ( form ) => {
				const box = ( el ) => el.getBoundingClientRect();
				const fields = form.querySelectorAll(
					'.wp-block-awt-text-input'
				);
				const help = form.querySelector( '.wp-block-details' );
				return {
					above: Math.round(
						box( help ).top - box( fields[ 0 ] ).bottom
					),
					below: Math.round(
						box( fields[ 1 ] ).top - box( help ).bottom
					),
					line: Math.round( box( help ).height ),
				};
			} );
		const wanted = { above: 16, below: 16, line: 24 };

		await page.goto( `/?page_id=${ id }` );
		expect( await gaps( page.locator( '.wp-block-awt-form' ) ) ).toEqual(
			wanted
		);

		await page.getByLabel( 'Email' ).focus();
		await page.keyboard.press( 'Tab' );
		const summary = page.getByText( 'Help with your email' );
		await expect( summary ).toBeFocused();
		await expect( summary ).toHaveCSS( 'outline-style', 'solid' );
		await expect( summary ).toHaveCSS( 'outline-width', '2px' );

		await admin.editPost( id );
		await editor.canvas.getByText( 'Help with your email' ).waitFor();
		expect(
			await gaps( editor.canvas.locator( '.wp-block-awt-form' ) )
		).toEqual( wanted );
	} );
} );
