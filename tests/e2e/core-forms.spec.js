/**
 * WordPress's own form blocks pass on an AWT page, logged out.
 *
 * Two failed before the theme dressed them (2026-12-23): Search with the
 * button inside had no field edge, because WordPress draws its border in a
 * `:where()` rule the reset beats (WCAG 1.4.11), and the comment form's
 * "Save my name" checkbox was 13px (WCAG 2.5.8). The theme now gives them,
 * and the Login/out form and the Archives and Categories dropdowns, the
 * hand-written forms' treatment, and theme.json draws their buttons as
 * Carbon's primary button, and its Outline style as Carbon's tertiary one.
 */

const AxeBuilder = require( '@axe-core/playwright' ).default;
const { test, expect } = require( './fixtures' );
const { PAGES } = require( './fixture-pages' );

const FIXTURE = PAGES.find( ( p ) => p.key === 'core-forms' );

test.describe( 'WordPress form blocks', () => {
	test.use( { storageState: { cookies: [], origins: [] } } );

	test( 'fields have edges, the checkbox is a 24px target, buttons are Carbon’s', async ( {
		page,
		requestUtils,
	} ) => {
		const created = await requestUtils.createPage( {
			title: FIXTURE.title,
			content: FIXTURE.content,
			status: 'publish',
			comment_status: 'open',
		} );
		await page.goto( `/?page_id=${ created.id }` );

		const inside = page.locator(
			'.wp-block-search__button-inside .wp-block-search__inside-wrapper'
		);
		await expect( inside ).toHaveCSS( 'border-top-style', 'solid' );
		await expect( inside ).toHaveCSS( 'border-top-width', '1px' );

		const box = await page
			.locator( '#wp-comment-cookies-consent' )
			.boundingBox();
		expect( box.width ).toBeGreaterThanOrEqual( 24 );
		expect( box.height ).toBeGreaterThanOrEqual( 24 );

		for ( const button of [
			page.locator( '.wp-block-search__button' ).first(),
			page.locator(
				'.wp-block-buttons > .wp-block-button:not(.is-style-outline) > a'
			),
			page.locator( '#wp-submit' ),
			page.locator( '#submit' ),
		] ) {
			await expect( button ).toHaveCSS(
				'background-color',
				'rgb(15, 98, 254)'
			);
		}

		// The Outline style is Carbon's tertiary button.
		const outline = page.locator(
			'.wp-block-buttons > .wp-block-button.is-style-outline > a'
		);
		await expect( outline ).toHaveCSS( 'color', 'rgb(15, 98, 254)' );
		await expect( outline ).toHaveCSS( 'border-top-width', '1px' );

		const results = await new AxeBuilder( { page } )
			.include( 'main' )
			.withTags( [
				'wcag2a',
				'wcag2aa',
				'wcag21a',
				'wcag21aa',
				'wcag22aa',
			] )
			.analyze();
		expect( results.violations.map( ( v ) => v.id ) ).toEqual( [] );
	} );
} );
