/**
 * Another design system can draw the Breadcrumb's editor preview and choose
 * its settings, as it can the Tag's and the List's.
 *
 * `awt.classesFor` answers the trail's, the list's, each item's and each
 * link's classes, as `classes_for()` does on the published page
 * (src/shared/classes-for.js); all but the trail may get none.
 * `awt.componentOptions` can leave out "No trailing slash";
 * `awt.componentNotes` adds a note at the top of the Breadcrumb panel and of
 * the Breadcrumb item panel. Without a filter the preview keeps Carbon's
 * classes and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/breadcrumb {"noTrailingSlash":true} -->
<!-- wp:awt/breadcrumb-item {"text":"Home","href":"/"} /-->
<!-- wp:awt/breadcrumb-item {"text":"Current page","isCurrentPage":true} /-->
<!-- /wp:awt/breadcrumb -->`;

// Select the trail (no index) or one of its items.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const [ trail ] = select( 'core/block-editor' ).getBlocks();
	const block = index === null ? trail : trail.innerBlocks[ index ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/breadcrumb', ( classes, c, v ) => {
		if ( c !== 'breadcrumb' ) {
			return classes;
		}
		if ( v.element ) {
			return '';
		}
		return v.noTrailingSlash
			? 'gate-crumbs gate-crumbs--bare'
			: 'gate-crumbs';
	} );
	addFilter( 'awt.componentOptions', 'gate/breadcrumb', ( options, ctx ) =>
		ctx.component === 'breadcrumb' && ctx.setting === 'noTrailingSlash'
			? null
			: options
	);
	addFilter( 'awt.componentNotes', 'gate/breadcrumb', ( notes, ctx ) => {
		if ( ctx.component === 'breadcrumb' ) {
			return [
				...notes,
				{ status: 'info', message: 'Gate trail note.' },
			];
		}
		if ( ctx.component === 'breadcrumb-item' ) {
			return [ ...notes, { status: 'info', message: 'Gate item note.' } ];
		}
		return notes;
	} );
};

const NO_STRAY_SPACE = ( el ) => ! /\s{2}|^\s|\s$/.test( el.className );

test( 'design system filters shape the Breadcrumb preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: breadcrumb design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const nav = editor.canvas.locator( 'nav.wp-block-awt-breadcrumb' );
	await nav.waitFor();
	const list = nav.locator( 'ol' );
	const items = nav.locator( 'li.wp-block-awt-breadcrumb-item' );
	const link = items.first().locator( 'a' );
	const current = items.nth( 1 ).locator( '[aria-current="page"]' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const toggle = sidebar.getByLabel( 'No trailing slash' );

	// Carbon, with no filter: its classes and every setting.
	await page.evaluate( SELECT, null );
	await expect( nav ).toHaveClass(
		/\bcds--breadcrumb cds--breadcrumb--no-trailing-slash\b/
	);
	await expect( list ).toHaveClass( /\bcds--breadcrumb__list\b/ );
	await expect( items.first() ).toHaveClass( /\bcds--breadcrumb-item\b/ );
	await expect( link ).toHaveClass( /\bcds--link\b/ );
	await expect( current ).not.toHaveClass( /cds--link/ );
	await expect( toggle ).toBeVisible();
	await expect( sidebar.getByText( 'Gate trail note.' ) ).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT, null );

	// Classes from the filter; the list, items and links get none and keep
	// no stray space.
	await expect( nav ).toHaveClass( /\bgate-crumbs gate-crumbs--bare\b/ );
	for ( const el of [ nav, list, items.first(), items.nth( 1 ), link ] ) {
		await expect( el ).not.toHaveClass( /cds--/ );
		expect( await el.evaluate( NO_STRAY_SPACE ) ).toBe( true );
	}

	// Settings: the toggle left out, the note at the top of each panel.
	await expect( toggle ).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Gate trail note.' ) ).toBeVisible();
	await page.evaluate( SELECT, 0 );
	await expect( sidebar.getByText( 'Gate item note.' ) ).toBeVisible();
	await expect( sidebar.getByText( 'Gate trail note.' ) ).toHaveCount( 0 );
} );
