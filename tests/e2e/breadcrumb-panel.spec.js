/**
 * The theme's Breadcrumb panel in the page sidebar (awt-theme
 * src/breadcrumb-editor.js).
 *
 * "Hide breadcrumb on this page" has to save, show the saved choice when the
 * page is opened again, and take the automatic trail off the page. It wrote a
 * setting under an old name for months, so it did none of the three.
 *
 * The panel also has to say so when the page has a breadcrumb block of its
 * own: then the automatic trail is not shown.
 */

const { test, expect } = require( './fixtures' );

const PLAIN = '<!-- wp:paragraph --><p>Text</p><!-- /wp:paragraph -->';

async function childPage( requestUtils, content ) {
	const parent = await requestUtils.createPage( {
		title: 'gate: crumb parent',
		status: 'publish',
	} );
	return requestUtils.createPage( {
		title: 'gate: crumb child',
		status: 'publish',
		parent: parent.id,
		content,
	} );
}

async function openPanel( editor, page ) {
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.getByRole( 'region', { name: 'Editor settings' } );
	const button = sidebar.getByRole( 'button', {
		name: 'Breadcrumb',
		exact: true,
	} );
	if ( ( await button.getAttribute( 'aria-expanded' ) ) === 'false' ) {
		await button.click();
	}
	return sidebar;
}

test.describe( 'Breadcrumb panel', () => {
	test( 'Hide breadcrumb on this page saves and takes the trail off', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const child = await childPage( requestUtils, PLAIN );
		await page.goto( child.link );
		await expect( page.locator( '.awt-breadcrumb-auto' ) ).toHaveCount( 1 );

		await admin.editPost( child.id );
		let sidebar = await openPanel( editor, page );
		const toggle = () =>
			sidebar.getByRole( 'checkbox', {
				name: 'Hide breadcrumb on this page',
			} );
		await expect( toggle() ).not.toBeChecked();
		await toggle().click();
		await expect( toggle() ).toBeChecked();
		await page.evaluate( () =>
			window.wp.data.dispatch( 'core/editor' ).savePost()
		);

		// Saved: the page has no automatic trail, and the toggle shows the
		// choice when the page is opened again.
		await page.goto( child.link );
		await expect( page.locator( '.awt-breadcrumb-auto' ) ).toHaveCount( 0 );
		await admin.editPost( child.id );
		sidebar = await openPanel( editor, page );
		await expect( toggle() ).toBeChecked();
	} );

	test( 'says so when the page has a breadcrumb block of its own', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const child = await childPage(
			requestUtils,
			'<!-- wp:breadcrumbs /-->'
		);
		await admin.editPost( child.id );
		const sidebar = await openPanel( editor, page );
		await expect(
			sidebar.getByText(
				'This page has a breadcrumb block of its own, so the automatic one is hidden.',
				{ exact: false }
			)
		).toBeVisible();
		await expect(
			sidebar.getByText( 'Breadcrumb at the top of this page:' )
		).toHaveCount( 0 );
	} );
} );
