/**
 * Another design system can draw the Pagination editor preview and choose its
 * settings, as it can the Tabs'.
 *
 * `awt.classesFor` answers the nav's and each part's classes, as
 * `classes_for()` does on the published page (src/shared/classes-for.js);
 * a part may get none. `awt.componentOptions` can leave out a setting, and a
 * panel left with no control and no note is left out; the note about Total
 * pages goes with Total pages. `awt.componentNotes` adds a note at the top of
 * the panel; `awt.componentPreview` can draw the pages in place of the list.
 * Without a filter the preview keeps Carbon's classes, markup and every
 * setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = '<!-- wp:awt/pagination {"totalPages":3,"currentPage":1} /-->';

// Selecting the block draws it again, with the filters.
const SELECT = () => {
	const { select, dispatch } = window.wp.data;
	const [ block ] = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/pagination', ( classes, c, v ) => {
		if ( c !== 'pagination' ) {
			return classes;
		}
		return v.element ? '' : 'gate-pagination';
	} );
	addFilter( 'awt.componentOptions', 'gate/pagination', ( options, ctx ) =>
		ctx.component === 'pagination' &&
		[ 'totalPages', 'baseUrl' ].includes( ctx.setting )
			? null
			: options
	);
	addFilter( 'awt.componentNotes', 'gate/pagination', ( notes, ctx ) =>
		ctx.component === 'pagination'
			? [ ...notes, { message: 'Pagination note.' } ]
			: notes
	);
};

const LEAVE_ALL_OUT = () => {
	const { addFilter, removeFilter } = window.wp.hooks;
	removeFilter( 'awt.componentNotes', 'gate/pagination' );
	addFilter(
		'awt.componentOptions',
		'gate/pagination-all',
		( options, ctx ) => ( ctx.component === 'pagination' ? null : options )
	);
};

const ADD_PREVIEW = () => {
	const el = window.wp.element.createElement;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/pagination',
		( preview, ctx ) =>
			ctx.component === 'pagination'
				? {
						layout: () =>
							el(
								'p',
								{ className: 'gate-pages' },
								'Page 2 of 3'
							),
				  }
				: preview
	);
};

test( 'design system filters shape the Pagination preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: pagination design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const nav = editor.canvas.locator( '.wp-block-awt-pagination' );
	await nav.waitFor();
	const list = nav.locator( ':scope > ul' );
	const items = list.locator( ':scope > li' );
	const current = nav.locator( '[aria-current="page"]' );
	const disabled = nav.locator( '[aria-disabled="true"]' );
	const hidden = disabled.locator( 'span' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const notice = sidebar.getByText( 'leave Total pages at 0', {
		exact: false,
	} );

	// Carbon, with no filter: classes, markup and every setting.
	await page.evaluate( SELECT );
	await expect( nav ).toHaveClass( /\bcds--pagination-nav\b/ );
	await expect( list ).toHaveClass( 'cds--pagination-nav__list' );
	await expect( items.first() ).toHaveClass(
		'cds--pagination-nav__list-item'
	);
	await expect( disabled ).toHaveClass(
		'cds--pagination-nav__page cds--pagination-nav__page--disabled'
	);
	await expect( hidden ).toHaveClass( 'cds--visually-hidden' );
	await expect( current ).toHaveClass(
		'cds--pagination-nav__page cds--pagination-nav__page--current'
	);
	await expect( nav.locator( 'a' ).first() ).toHaveClass(
		'cds--pagination-nav__page'
	);
	await expect( notice ).toBeVisible();
	for ( const label of [
		'Total pages (0 = automatic)',
		'Current page (0 = automatic)',
		'Base URL (leave blank to use the current page)',
		'Accessible name (aria-label)',
	] ) {
		await expect( sidebar.getByLabel( label ) ).toBeVisible();
	}

	await page.evaluate( ADD_FILTERS );

	// Classes of its own, parts with none; Total pages and its note, and
	// Base URL, left out; a note of its own.
	await page.evaluate( SELECT );
	await expect( nav ).toHaveClass( /\bgate-pagination\b/ );
	await expect( nav ).not.toHaveClass( /cds--/ );
	for ( const part of [
		list,
		items.first(),
		disabled,
		hidden,
		current,
		nav.locator( 'a' ).first(),
	] ) {
		expect( await part.getAttribute( 'class' ) ).toBeNull();
	}
	await expect( notice ).toHaveCount( 0 );
	await expect(
		sidebar.getByLabel( 'Total pages (0 = automatic)' )
	).toHaveCount( 0 );
	await expect(
		sidebar.getByLabel( 'Base URL (leave blank to use the current page)' )
	).toHaveCount( 0 );
	await expect(
		sidebar.getByLabel( 'Current page (0 = automatic)' )
	).toBeVisible();
	await expect(
		sidebar.getByLabel( 'Accessible name (aria-label)' )
	).toBeVisible();
	await expect( sidebar.getByText( 'Pagination note.' ) ).toBeVisible();

	// No control and no note left: no panel.
	await page.evaluate( LEAVE_ALL_OUT );
	await page.evaluate( SELECT );
	await expect(
		sidebar.getByRole( 'button', { name: 'Pagination', exact: true } )
	).toHaveCount( 0 );

	// A preview of its own: the pages drawn in place of the list, inside the
	// nav with its name.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT );
	await expect( list ).toHaveCount( 0 );
	await expect( nav.locator( ':scope > p.gate-pages' ) ).toHaveText(
		'Page 2 of 3'
	);
	await expect( nav ).toHaveAttribute( 'aria-label', 'Pagination' );
} );
