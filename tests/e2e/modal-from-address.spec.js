/**
 * A page address ending in # and a modal's id opens that modal.
 *
 * Asked for so a link can go straight to a page's "Get a demo" or "Get a
 * trial" form (2026-12-21). Opening, focus and closing must behave as when
 * the modal's button opens it, and closing drops the # so a reload does not
 * open it again.
 */

const { test, expect } = require( './fixtures' );

const PAGE_CONTENT = `
<!-- wp:paragraph --><p><a href="#get-a-trial">Start a trial</a></p><!-- /wp:paragraph -->

<!-- wp:awt/modal-opener {"text":"Get a demo","modalId":"get-a-demo"} /-->
<!-- wp:awt/modal {"id":"get-a-demo","heading":"Get a demo","primaryAction":"","secondaryAction":""} -->
<!-- wp:awt/form {"ariaLabel":"Demo request"} -->
<!-- wp:awt/text-input {"label":"First name","name":"first_name"} /-->
<!-- wp:awt/button {"text":"Send","type":"submit"} /-->
<!-- /wp:awt/form -->
<!-- /wp:awt/modal -->

<!-- wp:awt/modal-opener {"text":"Get a trial","modalId":"get-a-trial"} /-->
<!-- wp:awt/modal {"id":"get-a-trial","heading":"Get a trial","primaryAction":"","secondaryAction":""} -->
<!-- wp:paragraph --><p>Trial form.</p><!-- /wp:paragraph -->
<!-- /wp:awt/modal -->
`;

test.describe( 'modal opened from the page address', () => {
	let url;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: modal from address',
			content: PAGE_CONTENT,
			status: 'publish',
		} );
		url = `/?page_id=${ created.id }`;
	} );

	const dialog = ( page, name ) =>
		page.getByRole( 'dialog', { name, exact: true } );

	test( 'opens on load, and closing returns focus and drops the #', async ( {
		page,
	} ) => {
		await page.goto( `${ url }#get-a-demo` );
		await expect( dialog( page, 'Get a demo' ) ).toBeVisible();
		await expect( dialog( page, 'Get a trial' ) ).toBeHidden();
		// Focus goes to the dialog's first control, its Close button, as when
		// the modal's own button opens it.
		await expect(
			dialog( page, 'Get a demo' ).getByRole( 'button', {
				name: 'Close',
			} )
		).toBeFocused();

		await page.keyboard.press( 'Escape' );
		await expect( dialog( page, 'Get a demo' ) ).toBeHidden();
		await expect(
			page.getByRole( 'button', { name: 'Get a demo', exact: true } )
		).toBeFocused();
		expect( new URL( page.url() ).hash ).toBe( '' );

		await page.reload();
		await page.waitForLoadState( 'load' );
		await expect( dialog( page, 'Get a demo' ) ).toBeHidden();
	} );

	test( 'a link to the # on the page opens it', async ( { page } ) => {
		await page.goto( url );
		await expect( dialog( page, 'Get a trial' ) ).toBeHidden();
		const link = page.getByRole( 'link', { name: 'Start a trial' } );
		// Twice: closing takes the # away, so the link works again.
		for ( let i = 0; i < 2; i++ ) {
			await link.click();
			await expect( dialog( page, 'Get a trial' ) ).toBeVisible();
			// Focus goes back to the link, not to the modal's own button.
			await page.keyboard.press( 'Escape' );
			await expect( dialog( page, 'Get a trial' ) ).toBeHidden();
			await expect( link ).toBeFocused();
		}
	} );

	test( 'a # that names no modal opens nothing', async ( { page } ) => {
		await page.goto( `${ url }#get-a-quote` );
		await page.waitForLoadState( 'load' );
		await expect( page.getByRole( 'dialog' ) ).toHaveCount( 0 );
	} );
} );
