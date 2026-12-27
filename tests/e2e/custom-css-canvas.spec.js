/**
 * The editor shows the site's Custom CSS as the page does.
 *
 * A color set for the light themes and not for the dark ones also reached a
 * dark canvas, on a site that follows each visitor's setting: the page was
 * dark grey and the canvas pale orange, with light text on it (2026-12-27).
 *
 * `?awt_test_custom_css=1` is the test site's switch
 * (mu-plugins/custom-css.php).
 */

const { test, expect } = require( './fixtures' );

const PAGE_CONTENT = `
<!-- wp:awt/section {"backgroundColor":"layer-01"} -->
<!-- wp:paragraph {"className":"awt-test-plain"} -->
<p class="awt-test-plain">On Layer 01.</p>
<!-- /wp:paragraph -->
<!-- /wp:awt/section -->

<!-- wp:awt/section {"themeScope":"light","backgroundColor":"layer-01"} -->
<!-- wp:paragraph -->
<p>In a light section.</p>
<!-- /wp:paragraph -->
<!-- /wp:awt/section -->
`;

/**
 * The colors behind both paragraphs, and the two rules that name no theme.
 *
 * @param {import('@playwright/test').Locator} body The page's or the canvas's body.
 */
function measure( body ) {
	return body.evaluate( ( root ) => {
		const document = root.ownerDocument;
		const behind = ( text ) => {
			let el = [ ...document.querySelectorAll( 'p' ) ].find( ( p ) =>
				p.textContent.includes( text )
			);
			while (
				el &&
				getComputedStyle( el ).backgroundColor === 'rgba(0, 0, 0, 0)'
			) {
				el = el.parentElement;
			}
			return el ? getComputedStyle( el ).backgroundColor : null;
		};
		return {
			section: behind( 'On Layer 01.' ),
			lightSection: behind( 'In a light section.' ),
			plainRule: getComputedStyle(
				document.querySelector( '.awt-test-plain' )
			).letterSpacing,
			imported: getComputedStyle( document.documentElement )
				.getPropertyValue( '--awt-test-imported' )
				.trim(),
		};
	} );
}

test.describe( 'Custom CSS in the editor', () => {
	let pageId;

	test.beforeAll( async ( { requestUtils } ) => {
		const created = await requestUtils.createPage( {
			title: 'Custom CSS for the light themes only',
			content: PAGE_CONTENT,
			status: 'publish',
		} );
		pageId = created.id;
	} );

	for ( const [ colorScheme, layer ] of [
		[ 'light', 'rgb(255, 243, 224)' ],
		[ 'dark', 'rgb(38, 38, 38)' ],
	] ) {
		test( `is what the page shows, ${ colorScheme }`, async ( {
			admin,
			editor,
			page,
		} ) => {
			await page.emulateMedia( { colorScheme } );

			await page.goto( `/?page_id=${ pageId }&awt_test_custom_css=1` );
			await expect( page.locator( 'body' ) ).toHaveClass(
				colorScheme === 'dark' ? /cds--g100/ : /cds--white/
			);
			const onThePage = await measure( page.locator( 'body' ) );
			expect( onThePage ).toEqual( {
				section: layer,
				lightSection: 'rgb(255, 243, 224)',
				plainRule: '2px',
				imported: 'yes',
			} );

			await admin.visitAdminPage(
				'post.php',
				`post=${ pageId }&action=edit&awt_test_custom_css=1`
			);
			await expect(
				editor.canvas.getByText( 'In a light section.' )
			).toBeVisible();
			expect( await measure( editor.canvas.locator( 'body' ) ) ).toEqual(
				onThePage
			);
		} );
	}
} );
