/**
 * WordPress's buttons keep the color the owner picks in Styles.
 *
 * The theme had a hover and a pressed color of its own in theme.json, so a
 * purple button turned Carbon's blue under the mouse (2026-12-27). Picked on
 * one button, a color always stayed.
 *
 * `?awt_test_button_color=1` is the test site's switch
 * (mu-plugins/button-color.php).
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `
<!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button {"className":"gate-plain"} --><div class="wp-block-button gate-plain"><a class="wp-block-button__link wp-element-button" href="#a">Plain</a></div><!-- /wp:button -->
<!-- wp:button {"className":"is-style-outline gate-outline","style":{"color":{"text":"#7b2d8e"}}} --><div class="wp-block-button is-style-outline gate-outline"><a class="wp-block-button__link has-text-color wp-element-button" href="#b" style="color:#7b2d8e">Outline</a></div><!-- /wp:button --></div><!-- /wp:buttons -->
<!-- wp:search {"label":"Search","buttonText":"Find"} /-->
`;

const PURPLE = 'rgb(123, 45, 142)';
const NONE = 'rgba(0, 0, 0, 0)';

test.describe( 'A button color picked in Styles', () => {
	let id;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'gate: a button color from Styles',
			content: CONTENT,
			status: 'publish',
		} );
		id = created.id;
	} );

	/**
	 * A button's background at rest, under the mouse, and pressed.
	 *
	 * @param {import('@playwright/test').Page}    page   The page.
	 * @param {import('@playwright/test').Locator} button The button.
	 */
	const states = async ( page, button ) => {
		const background = async () => {
			await button.evaluate( ( el ) =>
				Promise.all( el.getAnimations().map( ( a ) => a.finished ) )
			);
			return button.evaluate(
				( el ) =>
					el.ownerDocument.defaultView.getComputedStyle( el )
						.backgroundColor
			);
		};
		await page.mouse.move( 0, 0 );
		const rest = await background();
		await button.hover();
		const hover = await background();
		await page.mouse.down();
		const pressed = await background();
		await page.mouse.move( 0, 0 );
		await page.mouse.up();
		return [ rest, hover, pressed ];
	};

	const CASES = [
		{
			name: 'none picked: Carbon’s three blues',
			query: '',
			plain: [ 'rgb(15, 98, 254)', 'rgb(0, 80, 230)', 'rgb(0, 45, 156)' ],
		},
		{
			name: 'stays under the mouse',
			query: '&awt_test_button_color=1',
			plain: [ PURPLE, PURPLE, PURPLE ],
		},
		{
			name: 'gives way to a picked hover color',
			query: '&awt_test_button_color=hover',
			plain: [ PURPLE, 'rgb(11, 110, 79)', 'rgb(11, 110, 79)' ],
		},
	];
	for ( const { name, query, plain } of CASES ) {
		test( name, async ( { page } ) => {
			await page.goto( `/?page_id=${ id }${ query }` );
			expect(
				await states( page, page.locator( '.gate-plain a' ) )
			).toEqual( plain );
			expect(
				await states( page, page.locator( '.wp-block-search__button' ) )
			).toEqual( plain );
			// An outlined button with a text color of its own is not filled.
			if ( ! query.endsWith( 'hover' ) ) {
				expect(
					await states( page, page.locator( '.gate-outline a' ) )
				).toEqual( [ NONE, NONE, NONE ] );
			}
		} );
	}
} );
