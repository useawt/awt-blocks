/**
 * Copying works with another design system's markup.
 *
 * view.js found the snippet by Carbon's `cds--snippet` class, so the Copy
 * button did nothing when another design system drew the block. The snippet is
 * now found by its own region. A copy also sets `copied` in the block's
 * context until the confirmation ends, so markup can follow it with a
 * directive, and `copiedFor` in the context sets how long that is.
 *
 * The page is served as such a design system would draw it: the served HTML
 * is rewritten before the browser reads it.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `
<!-- wp:awt/code-snippet {"code":"npm install","variant":"single","anchor":"first"} /-->
<!-- wp:awt/code-snippet {"code":"npm test","variant":"single","anchor":"second"} /-->
`;

// Another design system's markup: no Carbon class or tooltip in the snippets,
// a class that follows `context.copied`, and a longer confirmation in the
// first one.
const redraw = ( html ) =>
	html
		.replace(
			/<div class="cds--snippet cds--snippet--single/g,
			'<div data-wp-class--gate-copied="context.copied" class="gate-snippet'
		)
		.replace(
			/<span class="cds--popover-container[^>]*>(<button type="button") class="[^"]*"([^>]*>).*?<\/button><span class="cds--popover" aria-hidden="true">.*?<span class="cds--popover-caret"><\/span><\/span><\/span>/gs,
			'$1 class="gate-copy"$2Copy</button>'
		)
		.replace( /class="cds--snippet-container"/g, 'class="gate-box"' )
		.replace(
			'&quot;copiedLabel&quot;',
			'&quot;copiedFor&quot;:4000,&quot;copiedLabel&quot;'
		);

test( 'copying works with another design system’s markup', async ( {
	page,
	context,
	requestUtils,
} ) => {
	await context.grantPermissions( [ 'clipboard-read', 'clipboard-write' ] );
	const created = await requestUtils.createPage( {
		title: 'gate: code snippet copy, another design system',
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

	const first = page.locator( '#first' );
	const second = page.locator( '#second' );
	// The page is drawn as intended: nothing of Carbon's in the snippets.
	await expect( page.locator( '.gate-snippet .gate-copy' ) ).toHaveCount( 2 );
	await expect(
		page.locator( 'main' ).locator( '[class*="cds--snippet"]' )
	).toHaveCount( 0 );
	await expect( first ).not.toHaveClass( /gate-copied/ );

	const copy = async ( snippet ) => {
		await snippet.locator( 'button' ).focus();
		await page.keyboard.press( 'Enter' );
	};

	// The second one, with the usual two seconds.
	await copy( second );
	await expect( second ).toHaveClass( /gate-copied/ );
	expect(
		await page.evaluate( () => window.navigator.clipboard.readText() )
	).toBe( 'npm test' );
	await expect( second.locator( '[role="status"]' ) ).toHaveText( 'Copied' );
	// No Carbon class on the button, and only this snippet is copied.
	await expect( second.locator( 'button' ) ).toHaveClass( 'gate-copy' );
	await expect( first ).not.toHaveClass( /gate-copied/ );
	await expect( second ).not.toHaveClass( /gate-copied/, { timeout: 4000 } );
	await expect( second.locator( '[role="status"]' ) ).toHaveText( '' );

	// The first one, for the four seconds its context asks for.
	await copy( first );
	await expect( first ).toHaveClass( /gate-copied/ );
	const copiedAt = Date.now();
	await expect( first ).not.toHaveClass( /gate-copied/, { timeout: 8000 } );
	const shownFor = Date.now() - copiedAt;
	expect( shownFor ).toBeGreaterThan( 3000 );
	expect( shownFor ).toBeLessThan( 6000 );
} );
