/**
 * Another design system can draw the Notification's editor preview and choose
 * its settings, as it can the Text input's.
 *
 * `awt.classesFor` answers the notification's and each part's classes, as
 * `classes_for()` does on the published page (src/shared/classes-for.js);
 * a part may get none. `awt.componentOptions` narrows the kinds or leaves out
 * Variant, Low contrast and Hide close button; `awt.componentNotes` adds a
 * note at the top of the Notification panel; `awt.componentPreview` can
 * arrange the parts in a layout of its own. Without a filter the preview
 * keeps Carbon's classes, layout and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/notification {"kind":"warning","title":"Title","subtitle":"Sub"} /-->`;

const SELECT = () => {
	const { select, dispatch } = window.wp.data;
	const [ block ] = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/notification', ( classes, c, v ) => {
		if ( c !== 'notification' ) {
			return classes;
		}
		return v.element ? '' : `gate-note gate-note--${ v.kind }`;
	} );
	addFilter(
		'awt.componentOptions',
		'gate/notification',
		( options, ctx ) => {
			if ( ctx.component !== 'notification' ) {
				return options;
			}
			if ( ctx.setting === 'kind' ) {
				return options.filter( ( o ) => o.value === 'info' );
			}
			return [ 'variant', 'lowContrast', 'hideCloseButton' ].includes(
				ctx.setting
			)
				? null
				: options;
		}
	);
	addFilter( 'awt.componentNotes', 'gate/notification', ( notes, ctx ) =>
		ctx.component === 'notification'
			? [ ...notes, { status: 'info', message: 'Gate note.' } ]
			: notes
	);
};

const ADD_LAYOUT = () => {
	const el = window.wp.element.createElement;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/notification',
		( preview, ctx ) =>
			ctx.component === 'notification'
				? {
						layout: ( p ) =>
							el(
								'div',
								{ className: 'gate-layout' },
								p.title,
								p.close
							),
				  }
				: preview
	);
};

test( 'design system filters shape the Notification preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: notification design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const note = editor.canvas.locator( '.wp-block-awt-notification' );
	await note.waitFor();
	const details = note.locator( ':scope > div' ).first();
	const close = note.locator( 'button' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter: its classes, layout and every setting.
	await page.evaluate( SELECT );
	await expect( note ).toHaveClass(
		/\bcds--inline-notification cds--inline-notification--warning\b/
	);
	await expect( details ).toHaveClass( 'cds--inline-notification__details' );
	await expect(
		note.locator( '.cds--inline-notification__title' )
	).toContainText( 'Title' );
	await expect( close ).toHaveClass(
		'cds--inline-notification__close-button'
	);
	for ( const name of [
		'Kind',
		'Variant',
		'Low contrast',
		'Hide close button',
	] ) {
		await expect( sidebar.getByLabel( name ) ).toBeVisible();
	}
	await expect( sidebar.getByText( 'Gate note.' ) ).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT );

	// Classes from the filter; the parts get none, so no class attribute.
	await expect( note ).toHaveClass( /\bgate-note gate-note--warning\b/ );
	await expect( note ).not.toHaveClass( /cds--/ );
	expect( await details.getAttribute( 'class' ) ).toBeNull();
	expect( await close.getAttribute( 'class' ) ).toBeNull();
	expect(
		await note.evaluate(
			( n ) => n.querySelectorAll( '[class*="cds--"]' ).length
		)
	).toBe( 1 ); // Only the hidden kind label keeps its class.

	// Settings: kinds narrowed, the saved one still shown; the rest left out.
	const kind = sidebar.getByLabel( 'Kind' );
	await expect( kind ).toHaveValue( 'warning' );
	expect(
		await kind
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'info', 'warning' ] );
	for ( const name of [ 'Variant', 'Low contrast', 'Hide close button' ] ) {
		await expect( sidebar.getByLabel( name ) ).toHaveCount( 0 );
	}
	await expect( sidebar.getByText( 'Gate note.' ) ).toBeVisible();

	// A layout of its own, from the same parts.
	await page.evaluate( ADD_LAYOUT );
	await page.evaluate( SELECT );
	const layout = note.locator( ':scope > .gate-layout' );
	await expect( layout ).toHaveCount( 1 );
	await expect( layout ).toContainText( 'Title' );
	await expect( layout.locator( 'button' ) ).toHaveCount( 1 );
	await expect( note.locator( 'svg path' ) ).toHaveCount( 1 ); // Close icon only.
} );
