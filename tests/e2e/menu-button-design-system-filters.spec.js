/**
 * Another design system can draw the Menu button editor preview and choose
 * its settings, as it can Button's.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentOptions` can narrow or leave out a setting, and the Menu
 * button panel is left out with no control and no note in it;
 * `awt.componentNotes` adds a note at the top of it; `awt.componentPreview`
 * can draw another arrow, or none. Without a filter the preview keeps Carbon's
 * classes, markup and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT =
	'<!-- wp:awt/menu-button {"label":"Actions","kind":"tertiary","size":"sm","menuAlignment":"top-end","items":[{"label":"Edit","value":"edit"},{"label":"Delete","value":"delete","disabled":true}]} /-->';

// Selecting a block draws it again.
const SELECT = () => {
	const { select, dispatch } = window.wp.data;
	const [ block ] = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	const el = window.wp.element.createElement;
	addFilter( 'awt.classesFor', 'gate/menu', ( classes, c, v ) => {
		if ( c !== 'menu-button' ) {
			return classes;
		}
		return v.element === 'trigger'
			? `gate-trigger gate-trigger--${ v.kind }-${ v.size }`
			: '';
	} );
	addFilter( 'awt.componentOptions', 'gate/menu', ( options, ctx ) => {
		if ( ctx.component !== 'menu-button' ) {
			return options;
		}
		if ( window.gateNoSettings ) {
			return null;
		}
		switch ( ctx.setting ) {
			case 'kind':
				return options.filter( ( o ) => o.value === 'primary' );
			case 'size':
				return null;
			case 'menuAlignment':
				return options.filter( ( o ) =>
					o.value.startsWith( 'bottom-' )
				);
			default:
				return options;
		}
	} );
	addFilter( 'awt.componentNotes', 'gate/menu', ( notes, ctx ) =>
		ctx.component === 'menu-button' && ! window.gateNoSettings
			? [ ...notes, { message: 'Menu note.' } ]
			: notes
	);
	addFilter( 'awt.componentPreview', 'gate/menu', ( preview, ctx ) =>
		ctx.component === 'menu-button'
			? { icon: el( 'i', { className: 'gate-arrow' } ) }
			: preview
	);
};

test( 'design system filters shape the Menu button preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: menu button design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const root = editor.canvas.locator( '.wp-block-awt-menu-button > div' );
	await root.waitFor();
	const trigger = root.locator( ':scope > button' );
	const menu = root.locator( ':scope > ul' );
	const items = menu.locator( ':scope > li' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const values = ( label ) =>
		sidebar
			.getByLabel( label, { exact: true } )
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) );
	const panelTitle = ( name ) =>
		sidebar.getByRole( 'button', { name, exact: true } );
	const classOf = ( locator ) => locator.getAttribute( 'class' );

	// Carbon, with no filter.
	await page.evaluate( SELECT );
	expect( await classOf( root ) ).toBe( 'cds--menu-button' );
	expect( await classOf( trigger ) ).toBe(
		'cds--btn cds--btn--tertiary cds--btn--sm cds--layout--size-sm cds--menu-button__trigger'
	);
	await expect( trigger.locator( 'svg.cds--btn__icon' ) ).toHaveCount( 1 );
	expect( await classOf( menu ) ).toBe( 'cds--menu cds--menu--top-end' );
	expect( await classOf( items.first() ) ).toBe( 'cds--menu-item' );
	expect( await classOf( items.nth( 1 ) ) ).toBe(
		'cds--menu-item cds--menu-item--disabled'
	);
	expect( await classOf( items.first().locator( 'button' ) ) ).toBe(
		'cds--menu-item__button'
	);
	expect( await values( 'Kind' ) ).toHaveLength( 4 );
	expect( await values( 'Size' ) ).toHaveLength( 3 );
	expect( await values( 'Menu alignment' ) ).toHaveLength( 6 );

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT );

	// Classes of its own, parts with none, another arrow.
	expect( await classOf( trigger ) ).toBe(
		'gate-trigger gate-trigger--tertiary-sm'
	);
	for ( const part of [
		root,
		menu,
		items.first(),
		items.nth( 1 ),
		items.first().locator( 'button' ),
	] ) {
		expect( await classOf( part ) ).toBeNull();
	}
	await expect( trigger.locator( '.gate-arrow' ) ).toHaveCount( 1 );
	await expect( trigger.locator( 'svg' ) ).toHaveCount( 0 );

	// Settings narrowed, the saved value kept; Size left out; a note.
	expect( await values( 'Kind' ) ).toEqual( [ 'primary', 'tertiary' ] );
	await expect( sidebar.getByLabel( 'Size', { exact: true } ) ).toHaveCount(
		0
	);
	expect( await values( 'Menu alignment' ) ).toEqual( [
		'bottom-start',
		'bottom-end',
		'top-end',
	] );
	await expect( sidebar.getByText( 'Menu note.' ) ).toBeVisible();

	// Nothing left in the panel: no panel. The items keep theirs.
	await page.evaluate( () => ( window.gateNoSettings = true ) );
	await page.evaluate( SELECT );
	await expect( panelTitle( 'Menu button' ) ).toHaveCount( 0 );
	await expect( panelTitle( 'Items' ) ).toBeVisible();
} );
