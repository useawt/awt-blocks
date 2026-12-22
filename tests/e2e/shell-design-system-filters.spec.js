/**
 * Another design system can draw the header and footer blocks' editor
 * previews and shape their settings.
 *
 * `awt.classesFor` answers every class the previews draw
 * (src/shared/classes-for.js); `awt.componentPreview` lets the Header brand
 * draw its own root around the same parts; `awt.componentOptions` narrows or
 * hides the Header action and colour scheme toggle kinds; `awt.componentNotes`
 * adds notes keyed by block; `awt.componentDocs` replaces the docs link.
 * Without a filter the previews keep Carbon's classes.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = [
	'<!-- wp:awt/header-brand {"kind":"text-with-prefix","prefix":"AWT","siteTitle":"Site"} /-->',
	'<!-- wp:awt/header-nav {"ariaLabel":"Main"} --><!-- wp:awt/header-nav-item {"text":"Home","href":"/","isCurrent":true} /--><!-- wp:awt/header-menu {"text":"More"} --><!-- wp:awt/header-nav-item {"text":"Sub","href":"/sub"} /--><!-- /wp:awt/header-menu --><!-- /wp:awt/header-nav -->',
	'<!-- wp:awt/header-global {"ariaLabel":"Actions"} --><!-- wp:awt/header-action {"kind":"with-label","iconName":"user","label":"Sign in"} /--><!-- wp:awt/color-scheme-toggle {"kind":"icon-only"} /--><!-- /wp:awt/header-global -->',
	'<!-- wp:awt/footer-section {"title":"Product"} --><!-- wp:awt/footer-link {"text":"Docs","href":"/docs"} /--><!-- /wp:awt/footer-section -->',
	'<!-- wp:awt/skip-link /-->',
].join( '' );

// Selects the first block of this name, nested or not.
const SELECT = ( name ) => {
	const { select, dispatch } = window.wp.data;
	const find = ( blocks ) => {
		for ( const b of blocks ) {
			if ( b.name === name ) {
				return b;
			}
			const inner = find( b.innerBlocks );
			if ( inner ) {
				return inner;
			}
		}
		return null;
	};
	const block = find( select( 'core/block-editor' ).getBlocks() );
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	const { createElement } = window.wp.element;
	const shell = [
		'skip-link',
		'header-brand',
		'header-nav',
		'header-global',
		'header-action',
		'footer',
	];
	addFilter( 'awt.classesFor', 'gate/shell', ( classes, c, v ) => {
		if ( ! shell.includes( c ) ) {
			return classes;
		}
		const name = `gate-${ c }-${ v.element || 'root' }`;
		return v.isCurrent ? `${ name } is-current` : name;
	} );
	addFilter( 'awt.componentPreview', 'gate/shell', ( preview, ctx ) =>
		ctx.component === 'header-brand'
			? {
					layout: ( parts, { blockProps, linkProps } ) =>
						createElement(
							'div',
							blockProps,
							createElement(
								'div',
								{ className: 'gate-brand-inner' },
								createElement(
									'a',
									linkProps,
									parts.logo,
									parts.prefix,
									parts.text
								)
							)
						),
			  }
			: preview
	);
	addFilter( 'awt.componentOptions', 'gate/shell', ( options, ctx ) => {
		if ( ctx.setting !== 'kind' ) {
			return options;
		}
		if ( ctx.component === 'color-scheme-toggle' ) {
			return null;
		}
		return ctx.component === 'header-action'
			? options.filter( ( o ) => o.value === 'icon-only' )
			: options;
	} );
	addFilter( 'awt.componentNotes', 'gate/shell', ( notes, ctx ) => [
		...notes,
		{ status: 'info', message: `Note for ${ ctx.component }.` },
	] );
	addFilter( 'awt.componentDocs', 'gate/shell', ( doc, { block } ) =>
		block === 'awt/header-nav-item'
			? { label: 'Gate nav item', url: 'https://example.com/nav/' }
			: doc
	);
};

test( 'header and footer previews and settings follow the filters', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: shell design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const canvas = editor.canvas;
	await canvas.locator( '.wp-block-awt-header-brand' ).waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter.
	await expect( canvas.locator( 'a.wp-block-awt-header-brand' ) ).toHaveClass(
		/cds--header__name/
	);
	await expect( canvas.locator( 'nav.wp-block-awt-header-nav' ) ).toHaveClass(
		/cds--header__nav/
	);
	await page.evaluate( SELECT, 'awt/header-nav-item' );
	await expect(
		sidebar.getByRole( 'link', { name: /Carbon UI shell: header/ } )
	).toBeVisible();

	await page.evaluate( ADD_FILTERS );

	// Header brand: its own root around the same parts.
	await page.evaluate( SELECT, 'awt/header-brand' );
	const brand = canvas.locator( '.wp-block-awt-header-brand' );
	await expect( brand ).toHaveJSProperty( 'tagName', 'DIV' );
	await expect( brand ).toHaveClass( /gate-header-brand-root/ );
	await expect(
		brand.locator( '.gate-brand-inner > a .gate-header-brand-prefix' )
	).toContainText( 'AWT' );
	await expect(
		brand.locator( '.gate-brand-inner > a .gate-header-brand-name-text' )
	).toHaveText( 'Site' );
	await expect( sidebar.getByText( 'Note for header-brand.' ) ).toBeVisible();

	// Nav: every element asks, and the item hears it is the current page.
	await page.evaluate( SELECT, 'awt/header-nav-item' );
	const nav = canvas.locator( 'nav.wp-block-awt-header-nav' );
	await expect( nav ).toHaveClass( /gate-header-nav-root/ );
	await expect( nav.locator( '> ul' ) ).toHaveClass(
		/gate-header-nav-menu-bar/
	);
	const home = canvas.locator( 'li.wp-block-awt-header-nav-item' ).first();
	await expect( home ).toHaveClass( /gate-header-nav-item is-current/ );
	await expect( home.locator( '> a' ) ).toHaveClass(
		/gate-header-nav-menu-item is-current/
	);
	await expect(
		sidebar.getByRole( 'link', { name: /Gate nav item/ } )
	).toHaveAttribute( 'href', 'https://example.com/nav/' );
	await expect(
		sidebar.getByText( 'Note for header-nav-item.' )
	).toBeVisible();

	await page.evaluate( SELECT, 'awt/header-menu' );
	const menu = canvas.locator( '.wp-block-awt-header-menu' );
	await expect( menu ).toHaveClass( /gate-header-nav-submenu/ );
	await expect( menu.locator( '> a' ) ).toHaveClass(
		/gate-header-nav-menu-title/
	);
	await expect( menu.locator( '> ul' ) ).toHaveClass(
		/gate-header-nav-menu/
	);
	await expect( sidebar.getByText( 'Note for header-menu.' ) ).toBeVisible();

	// Header action: kinds narrowed, the saved one kept.
	await page.evaluate( SELECT, 'awt/header-action' );
	const action = canvas.locator( '.wp-block-awt-header-action' );
	await expect( action ).toHaveClass( /gate-header-action-root/ );
	await expect( action.locator( '.gate-header-action-label' ) ).toHaveText(
		'Sign in'
	);
	const kind = sidebar.getByLabel( 'Kind', { exact: true } );
	await expect( kind ).toHaveValue( 'with-label' );
	await expect( kind.locator( 'option' ) ).toHaveText( [
		'Icon only',
		'Icon with label',
	] );

	// Colour scheme toggle: the kind left out, the header action class asked.
	await page.evaluate( SELECT, 'awt/color-scheme-toggle' );
	await expect(
		canvas.locator( '.wp-block-awt-color-scheme-toggle' )
	).toHaveClass( /gate-header-action-root/ );
	await expect( sidebar.getByLabel( 'Kind', { exact: true } ) ).toHaveCount(
		0
	);

	// Footer: every element asks; the section's note shows with no panel.
	await page.evaluate( SELECT, 'awt/footer-section' );
	const section = canvas.locator( '.wp-block-awt-footer-section' );
	await expect( section ).toHaveClass( /gate-footer-section/ );
	await expect( section.locator( '> h2' ) ).toHaveClass(
		/gate-footer-heading/
	);
	await expect( section.locator( '> ul' ) ).toHaveClass(
		/gate-footer-links/
	);
	await expect(
		section.locator( 'li.gate-footer-link > a.gate-footer-anchor' )
	).toHaveCount( 1 );
	await expect(
		sidebar.getByText( 'Note for footer-section.' )
	).toBeVisible();
	await expect( sidebar.getByText( 'Icon (optional)' ) ).toHaveCount( 0 );

	// Skip link and global actions.
	await expect( canvas.locator( '.wp-block-awt-skip-link' ) ).toHaveClass(
		/gate-skip-link-root/
	);
	await expect( canvas.locator( '.wp-block-awt-header-global' ) ).toHaveClass(
		/gate-header-global-root/
	);
} );
