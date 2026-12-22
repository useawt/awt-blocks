/**
 * Another design system can draw the Tag's editor preview and choose its
 * settings, as it can the Link's and the List's.
 *
 * `awt.classesFor` answers the tag's, the label's and the dismiss button's
 * classes, as `classes_for()` does on the published page
 * (src/shared/classes-for.js); the label and the button may get none.
 * `awt.componentOptions` narrows the colors or leaves out Size, the dismiss
 * toggle and the whole Link panel; `awt.componentNotes` adds a note at the
 * top of the Tag panel. A tag that already has a link or a dismiss button
 * keeps it. Without a filter the preview keeps Carbon's classes and every
 * setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/tag {"text":"Region: us-east","type":"red","size":"sm","filter":true} /-->
<!-- wp:awt/tag {"text":"Docs","type":"blue","href":"https://example.com/"} /-->`;

const SELECT_TAG = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const tag = select( 'core/block-editor' ).getBlocks()[ index ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( tag.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/tag', ( classes, component, v ) => {
		if ( component !== 'tag' ) {
			return classes;
		}
		return v.element ? '' : `gate-tag gate-tag--${ v.type }`;
	} );
	addFilter( 'awt.componentOptions', 'gate/tag', ( options, ctx ) => {
		if ( ctx.component !== 'tag' ) {
			return options;
		}
		if ( ctx.setting === 'type' ) {
			return options.filter( ( o ) => o.value === 'blue' );
		}
		return [ 'size', 'filter', 'link' ].includes( ctx.setting )
			? null
			: options;
	} );
	addFilter( 'awt.componentNotes', 'gate/tag', ( notes, ctx ) =>
		ctx.component === 'tag'
			? [ ...notes, { status: 'info', message: 'Gate tag note.' } ]
			: notes
	);
};

const NO_STRAY_SPACE = ( el ) => ! /\s{2}|^\s|\s$/.test( el.className );

test( 'design system filters shape the Tag preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: tag design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const tags = editor.canvas.locator( '.wp-block-awt-tag' );
	await tags.first().waitFor();
	const filterTag = tags.nth( 0 );
	const linkTag = tags.nth( 1 );
	const label = filterTag.locator( '[contenteditable]' );
	const close = filterTag.locator( 'button' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const linkPanel = sidebar.getByRole( 'button', {
		name: 'Link',
		exact: true,
	} );

	// Carbon, with no filter: its classes and every setting.
	await page.evaluate( SELECT_TAG, 0 );
	await expect( filterTag ).toHaveClass(
		/\bcds--tag cds--tag--red cds--tag--sm cds--tag--filter\b/
	);
	await expect( label ).toHaveClass( /\bcds--tag__label\b/ );
	await expect( close ).toHaveClass( 'cds--tag__close-icon' );
	await expect( linkTag ).toHaveClass(
		/\bcds--tag cds--tag--blue cds--tag--md awt-tag--link\b/
	);
	for ( const name of [ 'Color', 'Size', 'Filter (dismissible)' ] ) {
		await expect( sidebar.getByLabel( name ) ).toBeVisible();
	}
	await expect( linkPanel ).toBeVisible();
	await expect( sidebar.getByText( 'Gate tag note.' ) ).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT_TAG, 0 );

	// Classes from the filter. The label and the dismiss button get none:
	// the button has no class attribute, and nothing keeps a stray space.
	await expect( filterTag ).toHaveClass( /\bgate-tag gate-tag--red\b/ );
	await expect( filterTag ).not.toHaveClass( /cds--tag/ );
	await expect( label ).not.toHaveClass( /cds--tag/ );
	expect( await label.evaluate( NO_STRAY_SPACE ) ).toBe( true );
	expect( await close.getAttribute( 'class' ) ).toBeNull();
	await expect( linkTag ).toHaveClass(
		/\bgate-tag gate-tag--blue awt-tag--link\b/
	);
	expect( await linkTag.evaluate( NO_STRAY_SPACE ) ).toBe( true );

	// Settings: colors narrowed, the saved one still shown; Size, the
	// dismiss toggle and the Link panel left out; the note at the top.
	const color = sidebar.getByLabel( 'Color' );
	await expect( color ).toHaveValue( 'red' );
	expect(
		await color
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'blue', 'red' ] );
	await expect( sidebar.getByLabel( 'Size' ) ).toHaveCount( 0 );
	await expect( sidebar.getByLabel( 'Filter (dismissible)' ) ).toHaveCount(
		0
	);
	await expect( linkPanel ).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Gate tag note.' ) ).toBeVisible();

	// The tags keep what they already have: the dismiss button and the link.
	await expect( close ).toBeVisible();
	await page.evaluate( SELECT_TAG, 1 );
	await expect( linkPanel ).toHaveCount( 0 );
	expect( await linkTag.evaluate( ( a ) => a.tagName ) ).toBe( 'A' );
	await expect( linkTag ).toHaveAttribute( 'href', 'https://example.com/' );
} );
