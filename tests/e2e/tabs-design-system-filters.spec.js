/**
 * Another design system can draw the Tabs, Tab and Tab panel editor previews
 * and choose their settings, as it can the Accordion's.
 *
 * `awt.classesFor` answers the tabs' and each part's classes, as
 * `classes_for()` does on the published page (src/shared/classes-for.js);
 * a part may get none. `awt.componentOptions` can narrow or leave out a
 * setting, and a panel left with no control and no note is left out;
 * `awt.componentNotes` adds a note at the top of a panel;
 * `awt.componentPreview` can change the root elements, draw something before
 * the tabs, arrange a tab's label, and drop the panel's own style. Without a
 * filter the previews keep Carbon's classes, markup and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/tabs -->
<!-- wp:awt/tab {"label":"First"} /-->
<!-- wp:awt/tab {"label":"Second","disabled":true} /-->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>One</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- wp:awt/tab-panel -->
<!-- wp:paragraph --><p>Two</p><!-- /wp:paragraph -->
<!-- /wp:awt/tab-panel -->
<!-- /wp:awt/tabs -->`;

// Select the tabs or one of their children by index.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const [ tabs ] = select( 'core/block-editor' ).getBlocks();
	const block = index === null ? tabs : tabs.innerBlocks[ index ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/tabs', ( classes, c, v ) => {
		if ( c !== 'tabs' ) {
			return classes;
		}
		return v.element ? '' : `gate-tabs gate-tabs--${ v.orientation }`;
	} );
	addFilter( 'awt.componentOptions', 'gate/tabs', ( options, ctx ) => {
		if ( ctx.component === 'tabs' && ctx.setting === 'orientation' ) {
			return options.filter( ( o ) => o.value === 'vertical' );
		}
		if ( ctx.component === 'tabs' && ctx.setting === 'ariaLabel' ) {
			return null;
		}
		return ctx.component === 'tab' ? null : options;
	} );
	addFilter( 'awt.componentNotes', 'gate/tabs', ( notes, ctx ) =>
		ctx.component === 'tabs'
			? [ ...notes, { message: 'Tabs note.' } ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const el = window.wp.element.createElement;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/tabs',
		( preview, ctx ) => {
			if ( ctx.component === 'tabs' ) {
				return {
					tagName: 'section',
					start: el( 'p', { className: 'gate-start' }, 'Contents' ),
				};
			}
			if ( ctx.component === 'tab' ) {
				return {
					tagName: 'div',
					layout: ( p ) =>
						el(
							'a',
							{ className: 'gate-tab', href: '#' },
							p.label
						),
				};
			}
			if ( ctx.component === 'tab-panel' ) {
				return { style: null };
			}
			return preview;
		}
	);
};

const NO_STRAY_SPACE = ( el ) => ! /\s{2}|^\s|\s$/.test( el.className );

test( 'design system filters shape the Tabs previews and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: tabs design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const tabs = editor.canvas.locator( '.wp-block-awt-tabs' );
	await tabs.waitFor();
	const tab = tabs.locator( '.wp-block-awt-tab' );
	const button = tab.first().locator( ':scope > button' );
	const label = tab.first().locator( '[contenteditable]' );
	const panel = tabs.locator( '.wp-block-awt-tab-panel' ).first();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const panelTitle = ( name ) =>
		sidebar.getByRole( 'button', { name, exact: true } );

	// Carbon, with no filter: classes, markup and every setting.
	await page.evaluate( SELECT, null );
	await expect( tabs ).toHaveClass( /\bcds--tabs cds--tabs--horizontal\b/ );
	expect( await tabs.evaluate( ( n ) => n.tagName ) ).toBe( 'DIV' );
	await expect( tab.first() ).toHaveClass( /\bcds--tabs__nav-item\b/ );
	await expect( tab.nth( 1 ) ).toHaveClass(
		/\bcds--tabs__nav-item cds--tabs__nav-item--disabled\b/
	);
	await expect( button ).toHaveClass( 'cds--tabs__nav-link' );
	await expect( label ).toHaveClass( /\bcds--tabs__nav-item-label\b/ );
	await expect( panel ).toHaveClass( /\bcds--tab-content\b/ );
	expect(
		await panel.evaluate( ( n ) => n.style.borderTop.includes( '1px' ) )
	).toBe( true );
	await expect( sidebar.getByLabel( 'Orientation' ) ).toBeVisible();
	await expect(
		sidebar.getByLabel( 'Accessible name (aria-label)' )
	).toBeVisible();
	await page.evaluate( SELECT, 1 );
	await expect( sidebar.getByLabel( 'Disabled' ) ).toBeVisible();

	await page.evaluate( ADD_FILTERS );

	// The tabs: classes, Orientation narrowed, the name left out, a note.
	await page.evaluate( SELECT, null );
	await expect( tabs ).toHaveClass( /\bgate-tabs gate-tabs--horizontal\b/ );
	await expect( tabs ).not.toHaveClass( /cds--/ );
	const orientation = sidebar.getByLabel( 'Orientation' );
	expect(
		await orientation
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'vertical', 'horizontal' ] );
	await expect(
		sidebar.getByLabel( 'Accessible name (aria-label)' )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Tabs note.' ) ).toBeVisible();

	// A tab: parts with no class of ours; Disabled left out, so no Tab panel.
	// Selecting a block draws it again, with the filters.
	await page.evaluate( SELECT, 0 );
	await page.evaluate( SELECT, 2 );
	await page.evaluate( SELECT, 1 );
	await expect( tab.nth( 1 ) ).not.toHaveClass( /cds--/ );
	expect( await tab.nth( 1 ).evaluate( NO_STRAY_SPACE ) ).toBe( true );
	expect( await button.getAttribute( 'class' ) ).toBeNull();
	await expect( label ).not.toHaveClass( /cds--/ );
	await expect( panel ).not.toHaveClass( /cds--/ );
	await expect( panelTitle( 'Tab' ) ).toHaveCount( 0 );

	// Previews of their own: root elements, a start, a layout, no style.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT, 0 );
	await page.evaluate( SELECT, 2 );
	await page.evaluate( SELECT, null );
	expect( await tabs.evaluate( ( n ) => n.tagName ) ).toBe( 'SECTION' );
	await expect( tabs.locator( ':scope > .gate-start' ) ).toHaveText(
		'Contents'
	);
	expect( await tab.first().evaluate( ( n ) => n.tagName ) ).toBe( 'DIV' );
	await expect( tab.first().locator( ':scope > a.gate-tab' ) ).toHaveText(
		'First'
	);
	expect(
		await panel.evaluate( ( n ) => n.style.borderTop + n.style.padding )
	).toBe( '' );
} );
