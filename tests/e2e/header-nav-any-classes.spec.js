/**
 * The header menu works whichever design system names its elements.
 *
 * header-nav/view.js used to find the header, its nav and a submenu's title
 * by Carbon's class names (`.cds--header`, `.cds--header__nav`,
 * `.cds--header__menu-title`), so under another system's names Escape left
 * focus where it was and Tab from the menu button went nowhere. It now finds
 * them by what they are. Here every Carbon header class is taken off the page
 * after it loads, and the keyboard still works.
 */

const { test, expect } = require( './fixtures' );

const STRIP = () => {
	for ( const el of document.querySelectorAll( 'header, header *' ) ) {
		for ( const c of [ ...el.classList ] ) {
			if (
				c.startsWith( 'cds--header' ) ||
				c === 'cds--skip-to-content'
			) {
				el.classList.remove( c );
			}
		}
	}
	return document.querySelectorAll( '[class*="cds--header"]' ).length;
};

test.describe( 'Header menu without Carbon class names', () => {
	test( 'Escape in a submenu returns focus to its title', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 1400, height: 900 } );
		await page.goto( '/' );
		const title = page
			.locator( 'header .wp-block-awt-header-menu > [aria-controls]' )
			.first();
		await expect( title ).toBeVisible();
		expect( await page.evaluate( STRIP ) ).toBe( 0 );

		await title.click();
		await expect( title ).toHaveAttribute( 'aria-expanded', 'true' );
		const panelId = await title.getAttribute( 'aria-controls' );
		await page.locator( `[id="${ panelId }"] a` ).first().focus();
		await page.keyboard.press( 'Escape' );
		await expect( title ).toHaveAttribute( 'aria-expanded', 'false' );
		await expect( title ).toBeFocused();
	} );

	test( 'Tab from the open menu button moves into the menu', async ( {
		page,
	} ) => {
		await page.setViewportSize( { width: 400, height: 900 } );
		await page.goto( '/' );
		const trigger = page.locator( '.awt-header-nav__trigger' );
		await expect( trigger ).toBeVisible();
		expect( await page.evaluate( STRIP ) ).toBe( 0 );

		await trigger.click();
		await expect( trigger ).toHaveAttribute( 'aria-expanded', 'true' );
		await trigger.focus();
		await page.keyboard.press( 'Tab' );
		const inMenu = await page.evaluate( () => {
			// eslint-disable-next-line @wordpress/no-global-active-element
			const focused = document.activeElement;
			return !! focused?.closest( '.awt-header-nav > nav' );
		} );
		expect( inMenu ).toBe( true );
	} );
} );
