/**
 * The button a new Form comes with sends the form.
 *
 * It said "Submit" and did nothing: the Form's template left out the type, and
 * a Button's own default is a plain button (2026-12-27).
 */

const { test, expect } = require( './fixtures' );

test( 'a new Form is sent with the button it comes with', async ( {
	admin,
	editor,
	page,
} ) => {
	await admin.createNewPost( { postType: 'page', title: 'A new form' } );
	await editor.insertBlock( {
		name: 'awt/form',
		attributes: { method: 'get' },
	} );
	await editor.canvas
		.locator( '.wp-block-awt-form' )
		.getByText( 'Submit' )
		.waitFor();
	const id = await editor.publishPost();

	await page.goto( `/?page_id=${ id }` );
	const email = page.getByLabel( 'Email' );
	const submit = page.getByRole( 'button', { name: 'Submit' } );

	// Empty, the browser checks the required field first.
	await submit.click();
	await expect( email ).toBeFocused();

	await email.fill( 'a@example.com' );
	await submit.click();
	await page.waitForURL( /email=a/ );
} );
