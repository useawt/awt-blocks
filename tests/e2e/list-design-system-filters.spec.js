/**
 * Another design system can draw the List's editor preview and choose its
 * settings, as it can the Link's and the Button's.
 *
 * `awt.classesFor` answers the list's and each item's classes, as
 * `classes_for()` does on the published page (src/shared/classes-for.js);
 * an item may get none, and then carries no class of its own.
 * `awt.componentOptions` narrows the types or leaves a setting out;
 * `awt.componentNotes` adds a note at the top of the List panel. Both places
 * the editor draws a list are covered: the normal one and the read-only
 * preview shown when another source fills the list. Without a filter the
 * preview keeps Carbon's classes and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/list {"type":"ordered","isExpressive":true} -->
<!-- wp:awt/list-item {"content":"First"} /-->
<!-- wp:awt/list-item {"content":"Second"} /-->
<!-- /wp:awt/list -->`;

const SELECT_LIST = () => {
	const { select, dispatch } = window.wp.data;
	const [ list ] = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( list.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/list', ( classes, component, v ) => {
		if ( component !== 'list' ) {
			return classes;
		}
		return v.element === 'item' ? '' : `gate-list gate-list--${ v.type }`;
	} );
	addFilter( 'awt.componentOptions', 'gate/list', ( options, ctx ) => {
		if ( ctx.component !== 'list' ) {
			return options;
		}
		if ( ctx.setting === 'type' ) {
			return options.filter( ( o ) => o.value === 'unordered' );
		}
		return ctx.setting === 'isExpressive' ? null : options;
	} );
	addFilter( 'awt.componentNotes', 'gate/list', ( notes, ctx ) =>
		ctx.component === 'list'
			? [ ...notes, { status: 'info', message: 'Gate list note.' } ]
			: notes
	);
};

// Fill the list from "another source", which shows the read-only preview.
const ADD_SOURCE = () => {
	window.wp.hooks.addFilter(
		'awt.dataSourceNote',
		'gate/list',
		() => 'Filled from a test source.'
	);
};

// Each item's class attribute in the read-only preview (null when absent).
const PREVIEW_ITEM_CLASSES = ( list ) =>
	[ ...list.querySelectorAll( 'li' ) ].map( ( li ) =>
		li.getAttribute( 'class' )
	);

test( 'design system filters shape the List preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: list design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const list = editor.canvas.locator( '.wp-block-awt-list' );
	await list.waitFor();
	const items = list.locator( '.wp-block-awt-list-item' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter: its classes and every setting.
	await page.evaluate( SELECT_LIST );
	await expect( list ).toHaveClass(
		/\bcds--list--ordered cds--list--expressive\b/
	);
	await expect( items.first() ).toHaveClass( /\bcds--list__item\b/ );
	for ( const label of [
		'Type',
		'Expressive text size',
		'Style as a sub-list',
	] ) {
		await expect( sidebar.getByLabel( label ) ).toBeVisible();
	}
	await expect( sidebar.getByText( 'Gate list note.' ) ).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT_LIST );

	// Classes from the filter; the items get none and keep no stray space.
	await expect( list ).toHaveClass( /\bgate-list gate-list--ordered\b/ );
	await expect( list ).not.toHaveClass( /cds--list/ );
	await expect( items.first() ).not.toHaveClass( /cds--list__item/ );
	expect(
		await items
			.first()
			.evaluate( ( li ) => /\s{2}|^\s|\s$/.test( li.className ) )
	).toBe( false );

	// Settings: types narrowed, the saved one still shown; one left out.
	const type = sidebar.getByLabel( 'Type' );
	await expect( type ).toHaveValue( 'ordered' );
	expect(
		await type
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'unordered', 'ordered' ] );
	await expect( sidebar.getByLabel( 'Expressive text size' ) ).toHaveCount(
		0
	);
	await expect( sidebar.getByLabel( 'Style as a sub-list' ) ).toBeVisible();
	await expect( sidebar.getByText( 'Gate list note.' ) ).toBeVisible();

	// The read-only preview: the list's classes from the filter, and items
	// with no class attribute at all.
	await page.evaluate( ADD_SOURCE );
	await page.evaluate( SELECT_LIST );
	const preview = list.locator( 'ol' );
	await expect( preview ).toHaveClass( 'gate-list gate-list--ordered' );
	expect( await preview.evaluate( PREVIEW_ITEM_CLASSES ) ).toEqual( [
		null,
		null,
	] );
} );
