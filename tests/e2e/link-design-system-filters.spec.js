/**
 * Another design system can draw the Link's editor preview and choose its
 * settings, as it can the Button's.
 *
 * `awt.classesFor` answers the preview's classes, as `classes_for()` does on
 * the published page (src/shared/classes-for.js); `awt.componentPreview`
 * leaves the trailing icon out or adds an element after the text;
 * `awt.componentOptions` narrows the sizes or leaves a setting out;
 * `awt.componentNotes` adds a note at the top of the Link panel. Without a
 * filter the preview keeps Carbon's classes and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/link {"text":"Read more","href":"/more","size":"sm","inline":true,"iconName":"arrow--right"} /-->`;

const SELECT_LINK = () => {
	const { select, dispatch } = window.wp.data;
	const id = select( 'core/block-editor' )
		.getClientIdsWithDescendants()
		.find(
			( c ) =>
				select( 'core/block-editor' ).getBlockName( c ) === 'awt/link'
		);
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( id );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	const { createElement } = window.wp.element;
	addFilter( 'awt.classesFor', 'gate/link', ( classes, component, v ) => {
		if ( component !== 'link' ) {
			return classes;
		}
		return v.element === 'icon'
			? 'gate-link__icon'
			: `gate-link gate-link--${ v.size }${
					v.inline ? ' gate-link--inline' : ''
			  }`;
	} );
	addFilter( 'awt.componentPreview', 'gate/link', ( parts, { component } ) =>
		component === 'link'
			? {
					icon: null,
					end: createElement( 'svg', {
						className: 'gate-link__end',
						'aria-hidden': 'true',
					} ),
			  }
			: parts
	);
	addFilter( 'awt.componentOptions', 'gate/link', ( options, ctx ) => {
		if ( ctx.component !== 'link' ) {
			return options;
		}
		if ( ctx.setting === 'size' ) {
			return options.filter( ( o ) => o.value === 'md' );
		}
		return [ 'visited', 'disabled', 'icon' ].includes( ctx.setting )
			? null
			: options;
	} );
	addFilter( 'awt.componentNotes', 'gate/link', ( notes, ctx ) =>
		ctx.component === 'link'
			? [ ...notes, { status: 'info', message: 'Gate link note.' } ]
			: notes
	);
};

// Opens a closed sidebar panel by its title.
async function openPanel( sidebar, title ) {
	const toggle = sidebar.getByRole( 'button', { name: title, exact: true } );
	if ( ( await toggle.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
		await toggle.click();
	}
}

test( 'design system filters shape the Link preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: link design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const link = editor.canvas.locator( 'a.wp-block-awt-link' );
	await link.waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter: its classes and every setting.
	await page.evaluate( SELECT_LINK );
	await expect( link ).toHaveClass( /\bcds--link cds--link--sm\b/ );
	await expect( link ).toHaveClass( /cds--link--inline/ );
	await expect( link.locator( '.cds--link__icon' ) ).toHaveCount( 1 );
	for ( const label of [
		'Size',
		'Inline style',
		'Show visited state',
		'Disabled',
	] ) {
		await expect( sidebar.getByLabel( label ) ).toBeVisible();
	}
	await openPanel( sidebar, 'Target & icon' );
	await expect( sidebar.getByText( 'Trailing icon' ) ).toBeVisible();
	await expect( sidebar.getByText( 'Gate link note.' ) ).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT_LINK );

	// Classes from the filter, the icon left out, the end element added.
	await expect( link ).toHaveClass(
		/gate-link gate-link--sm gate-link--inline/
	);
	await expect( link ).not.toHaveClass( /cds--link/ );
	await expect( link.locator( '.cds--link__icon' ) ).toHaveCount( 0 );
	await expect( link.locator( '.gate-link__icon' ) ).toHaveCount( 0 );
	await expect( link.locator( '.gate-link__end' ) ).toHaveCount( 1 );
	expect(
		await link.evaluate(
			( el ) => el.lastElementChild.getAttribute( 'class' ) || ''
		)
	).toContain( 'gate-link__end' );

	// Settings: sizes narrowed, the saved one still shown; three left out.
	const size = sidebar.getByLabel( 'Size' );
	await expect( size ).toHaveValue( 'sm' );
	expect(
		await size
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'md', 'sm' ] );
	await expect( sidebar.getByLabel( 'Inline style' ) ).toBeVisible();
	await expect( sidebar.getByLabel( 'Show visited state' ) ).toHaveCount( 0 );
	await expect( sidebar.getByLabel( 'Disabled' ) ).toHaveCount( 0 );
	// With the icon picker gone, the panel is titled for what is left.
	await expect(
		sidebar.getByRole( 'button', { name: 'Target & icon', exact: true } )
	).toHaveCount( 0 );
	await openPanel( sidebar, 'Target' );
	await expect( sidebar.getByText( 'Trailing icon' ) ).toHaveCount( 0 );

	// The note, at the top of the Link panel.
	await expect( sidebar.getByText( 'Gate link note.' ) ).toBeVisible();
} );
