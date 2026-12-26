/**
 * Another design system can draw the Side nav blocks' editor previews and
 * choose their settings, as it can the header's and the Modal's.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentPreview` can change the frame around the Side nav, the style of
 * the divider and a link's icon; `awt.componentOptions` can leave the link's
 * icon setting out; `awt.componentNotes` adds a note to each block's sidebar.
 * Without a filter the previews keep Carbon's classes, and a link set to
 * always be the current page looks like it, as on the page.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/side-nav {"ariaLabel":""} -->
<!-- wp:awt/side-nav-section {"title":"Start","iconName":"add"} -->
<!-- wp:awt/side-nav-link {"text":"Overview","href":"/a","iconName":"home"} /-->
<!-- wp:awt/side-nav-link {"text":"Here","href":"/b","isCurrent":true} /-->
<!-- /wp:awt/side-nav-section -->
<!-- wp:awt/side-nav-divider /-->
<!-- /wp:awt/side-nav -->`;

// Select the first block of this name; selecting a block draws it again.
const SELECT = ( name ) => {
	const { select, dispatch } = window.wp.data;
	const store = select( 'core/block-editor' );
	const id = store
		.getClientIdsWithDescendants()
		.find( ( one ) => store.getBlockName( one ) === name );
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( id );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/side-nav', ( classes, c, v ) => {
		if ( c !== 'side-nav' ) {
			return classes;
		}
		// None for the list and the heading.
		if ( [ 'items', 'heading' ].includes( v.element ) ) {
			return '';
		}
		const name = `gate-${ v.element || `root-${ v.mode }` }`;
		return v.isCurrent ? `${ name } is-current` : name;
	} );
	addFilter( 'awt.componentPreview', 'gate/side-nav', ( preview, ctx ) => {
		switch ( ctx.component ) {
			case 'side-nav':
				return { style: null, className: 'gate-frame' };
			case 'side-nav-divider':
				return { style: { marginTop: '7px' } };
			case 'side-nav-link':
				return { icon: null };
			default:
				return preview;
		}
	} );
	addFilter( 'awt.componentOptions', 'gate/side-nav', ( options, ctx ) =>
		ctx.component === 'side-nav-link' && ctx.setting === 'iconName'
			? null
			: options
	);
	addFilter( 'awt.componentNotes', 'gate/side-nav', ( notes, ctx ) =>
		ctx.component.startsWith( 'side-nav' )
			? [ ...notes, { message: `Note for ${ ctx.component }.` } ]
			: notes
	);
};

test( 'side nav previews and settings follow the filters', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: side nav design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const canvas = editor.canvas;
	const root = canvas.locator( '.wp-block-awt-side-nav' );
	await root.waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const section = canvas.locator( '.wp-block-awt-side-nav-section' );
	const links = canvas.locator( '.wp-block-awt-side-nav-link' );
	const divider = canvas.locator( '.wp-block-awt-side-nav-divider' );
	const heading = section.getByText( 'Start', { exact: true } );

	// Carbon, with no filter.
	await expect( root ).toHaveClass(
		/cds--side-nav cds--side-nav--persistent awt-side-nav-preview/
	);
	await expect( root ).toHaveCSS( 'min-width', /^(192|216)px$/ );
	await expect( root.locator( '> nav' ) ).toHaveAttribute(
		'aria-label',
		'Side navigation'
	);
	await expect( root.locator( '> nav > ul' ) ).toHaveClass(
		/cds--side-nav__items/
	);
	await expect( section ).toHaveClass( /cds--side-nav__section/ );
	await expect( heading ).toHaveClass( /cds--side-nav__heading/ );
	await expect( section.locator( '> ul' ) ).toHaveClass(
		/cds--side-nav__menu/
	);
	await expect( links.first() ).toHaveClass( /cds--side-nav__item/ );
	await expect( links.first().locator( '> a' ) ).toHaveClass(
		'cds--side-nav__link'
	);
	await expect(
		links.first().locator( '> a > .cds--side-nav__icon' )
	).toHaveCount( 1 );
	// Set to always be the current page, so it is marked.
	await expect( links.nth( 1 ).locator( '> a' ) ).toHaveClass(
		'cds--side-nav__link cds--side-nav__link--current'
	);
	await expect( divider ).toHaveClass( /cds--side-nav__divider/ );
	await expect( divider ).toHaveCSS( 'border-top-style', 'solid' );

	await page.evaluate( SELECT, 'awt/side-nav-link' );
	await expect( sidebar.getByText( 'Icon', { exact: true } ) ).toBeVisible();
	// The section offers no setting that does nothing.
	await page.evaluate( SELECT, 'awt/side-nav-section' );
	await expect(
		sidebar.getByText( 'A group of side navigation links' )
	).toBeVisible();
	await expect( sidebar.getByText( 'Icon', { exact: true } ) ).toHaveCount(
		0
	);
	await expect(
		sidebar.getByRole( 'button', { name: 'Side nav section' } )
	).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );

	await page.evaluate( SELECT, 'awt/side-nav' );
	await expect( root ).toHaveClass( /gate-root-persistent gate-frame/ );
	await expect( root ).not.toHaveClass( /cds--|awt-side-nav-preview/ );
	await expect( root ).toHaveJSProperty( 'style.length', 0 );
	await expect( root.locator( '> nav' ) ).toHaveClass( 'gate-navigation' );
	await expect( root.locator( '> nav > ul' ) ).not.toHaveClass( /cds--/ );
	await expect( sidebar.getByText( 'Note for side-nav.' ) ).toBeVisible();

	await page.evaluate( SELECT, 'awt/side-nav-section' );
	await expect( section ).toHaveClass( /gate-section/ );
	await expect( heading ).not.toHaveClass( /cds--/ );
	await expect( section.locator( '> ul' ) ).toHaveClass( /gate-menu/ );
	await expect(
		sidebar.getByText( 'Note for side-nav-section.' )
	).toBeVisible();

	// One after the other: a filter reaches a block when it draws again.
	await page.evaluate( SELECT, 'awt/side-nav-link' );
	const first = links.first();
	await expect( first ).toHaveClass( /gate-item/ );
	await expect( first.locator( '> a' ) ).toHaveClass( 'gate-link' );
	await expect( first.locator( '> a > .gate-link-text' ) ).toHaveText(
		'Overview'
	);
	await expect( first.locator( '> a > *' ) ).toHaveCount( 1 );
	await expect(
		sidebar.getByText( 'Note for side-nav-link.' )
	).toBeVisible();
	await expect( sidebar.getByText( 'Icon', { exact: true } ) ).toHaveCount(
		0
	);
	await links.nth( 1 ).click();
	await expect( links.nth( 1 ).locator( '> a' ) ).toHaveClass(
		'gate-link is-current'
	);

	await page.evaluate( SELECT, 'awt/side-nav-divider' );
	await expect( divider ).toHaveClass( /gate-divider/ );
	await expect( divider ).toHaveCSS( 'margin-top', '7px' );
	await expect( divider ).toHaveCSS( 'border-top-style', 'none' );
} );
