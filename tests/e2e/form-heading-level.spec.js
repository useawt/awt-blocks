/**
 * The Form's Legend heading level, set in the Header panel, shows in the
 * editor and on the page.
 *
 * The Legend was always an h2, so under a section with its own h2 the form's
 * title sat at the same level as the section's (2026-12-23).
 */

const { test, expect } = require( './fixtures' );

test( 'the Legend takes the heading level set in the Header panel', async ( {
	admin,
	editor,
	page,
} ) => {
	await admin.createNewPost( {
		postType: 'page',
		title: 'Form heading level',
	} );
	await editor.insertBlock( {
		name: 'core/heading',
		attributes: { level: 2, content: 'Get in touch' },
	} );
	await editor.insertBlock( {
		name: 'awt/form',
		attributes: { legend: 'Contact us' },
	} );
	const title = editor.canvas.locator(
		'.wp-block-awt-form .cds--form__title'
	);
	expect( await title.evaluate( ( n ) => n.tagName ) ).toBe( 'H2' );

	await page.evaluate( () => {
		const { select, dispatch } = window.wp.data;
		const form = select( 'core/block-editor' )
			.getBlocks()
			.find( ( b ) => b.name === 'awt/form' );
		dispatch( 'core/block-editor' ).selectBlock( form.clientId );
	} );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	await sidebar
		.getByRole( 'button', { name: 'Header', exact: true } )
		.click();
	const level = sidebar.getByLabel( 'Legend heading level' );
	expect(
		await level
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.textContent ) )
	).toEqual( [
		'Heading 2 (default)',
		'Heading 3',
		'Heading 4',
		'Heading 5',
		'Heading 6',
	] );
	await level.selectOption( '3' );
	await expect( title ).toHaveText( 'Contact us' );
	expect( await title.evaluate( ( n ) => n.tagName ) ).toBe( 'H3' );

	await editor.publishPost();
	const link = await page.evaluate( () =>
		window.wp.data.select( 'core/editor' ).getPermalink()
	);
	const html = await ( await page.request.get( link ) ).text();
	expect( html ).toContain( '<h3 class="cds--form__title">Contact us</h3>' );
} );
