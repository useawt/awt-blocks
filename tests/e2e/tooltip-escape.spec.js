/**
 * Escape hides a tooltip shown by the mouse, wherever focus is.
 *
 * Only a tooltip whose button had focus heard the key, so one shown by
 * hovering stayed over what was under it until the mouse moved (WCAG 1.4.13).
 */

const { test, expect } = require( './fixtures' );

test( 'Escape hides a tooltip shown by hovering', async ( {
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: tooltip escape',
		content: `<!-- wp:paragraph --><p><a href="#elsewhere">Elsewhere</a></p><!-- /wp:paragraph -->
<!-- wp:awt/tooltip {"triggerText":"Tip","description":"Tooltip text"} /-->`,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );
	const trigger = page.locator( 'main .cds--tooltip button' );
	const tooltip = page.locator( 'main [role="tooltip"]' );
	const elsewhere = page.getByRole( 'link', { name: 'Elsewhere' } );

	await elsewhere.focus();
	await trigger.hover();
	await expect( tooltip ).toBeVisible();
	await page.keyboard.press( 'Escape' );
	await expect( tooltip ).toBeHidden();
	await expect( trigger ).toHaveAttribute( 'aria-expanded', 'false' );
	await expect( elsewhere ).toBeFocused();

	// And it comes back with the mouse, and with focus.
	await page.mouse.move( 0, 0 );
	await trigger.hover();
	await expect( tooltip ).toBeVisible();
	await page.mouse.move( 0, 0 );
	await expect( tooltip ).toBeHidden();
	await trigger.focus();
	await expect( tooltip ).toBeVisible();
	await page.keyboard.press( 'Escape' );
	await expect( tooltip ).toBeHidden();
	await expect( trigger ).toBeFocused();
} );
