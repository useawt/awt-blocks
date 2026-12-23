/**
 * Another design system can draw the Content switcher, segment and panel
 * editor previews and choose their settings, as it can the Tabs'.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none, and the
 * classes only a selected segment has mark the one that is shown.
 * `awt.componentOptions` can narrow or leave out a setting, and a panel left
 * with no control and no note is left out; `awt.componentNotes` adds a note at
 * the top of a panel; `awt.componentPreview` can change the root elements, draw
 * something before the segments, drop Carbon's row layout and the panel's own
 * style. One panel shows at a time, whichever design system draws it. Without
 * a filter the previews keep Carbon's classes, markup and every setting.
 *
 * Also held: the selected look stays when a segment is selected in the editor,
 * and a click in a switcher inside a panel leaves the outer one as it is.
 */

const { test, expect } = require( './fixtures' );

const paragraph = ( t ) =>
	`<!-- wp:paragraph --><p>${ t }</p><!-- /wp:paragraph -->`;
const INNER = `<!-- wp:awt/content-switcher -->
<!-- wp:awt/content-switcher-item {"label":"Inner one"} /-->
<!-- wp:awt/content-switcher-item {"label":"Inner two"} /-->
<!-- wp:awt/content-switcher-panel -->${ paragraph(
	'Inner A'
) }<!-- /wp:awt/content-switcher-panel -->
<!-- wp:awt/content-switcher-panel -->${ paragraph(
	'Inner B'
) }<!-- /wp:awt/content-switcher-panel -->
<!-- /wp:awt/content-switcher -->`;
const CONTENT = `<!-- wp:awt/content-switcher {"size":"sm"} -->
<!-- wp:awt/content-switcher-item {"label":"First"} /-->
<!-- wp:awt/content-switcher-item {"label":"Second","disabled":true} /-->
<!-- wp:awt/content-switcher-panel -->${ INNER }<!-- /wp:awt/content-switcher-panel -->
<!-- wp:awt/content-switcher-panel -->${ paragraph(
	'Two'
) }<!-- /wp:awt/content-switcher-panel -->
<!-- /wp:awt/content-switcher -->`;

// Select the switcher or one of its children by index.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const [ switcher ] = select( 'core/block-editor' ).getBlocks();
	const block = index === null ? switcher : switcher.innerBlocks[ index ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/switcher', ( classes, c, v ) => {
		if ( c !== 'content-switcher' ) {
			return classes;
		}
		return (
			{
				btn: 'gate-item',
				'btn-selected': 'gate-item gate-item--on gate-item--bold',
				label: '',
			}[ v.element ] ?? 'gate-switcher'
		);
	} );
	addFilter( 'awt.componentOptions', 'gate/switcher', ( options, ctx ) => {
		if ( ctx.component === 'content-switcher' ) {
			return ctx.setting === 'size'
				? options.filter( ( o ) => o.value === 'md' )
				: null;
		}
		return ctx.component === 'content-switcher-item' ? null : options;
	} );
	addFilter( 'awt.componentNotes', 'gate/switcher', ( notes, ctx ) =>
		ctx.component === 'content-switcher'
			? [ ...notes, { message: 'Switcher note.' } ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const el = window.wp.element.createElement;
	const answers = {
		'content-switcher': {
			tagName: 'section',
			start: el( 'p', { className: 'gate-start' }, 'Contents' ),
			className: '',
		},
		'content-switcher-item': { tagName: 'li' },
		'content-switcher-panel': { style: null },
	};
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/switcher',
		( preview, ctx ) => answers[ ctx.component ] ?? preview
	);
};

test( 'design system filters shape the Content switcher previews and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: content switcher design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const root = editor.canvas.locator(
		'.is-root-container > .wp-block-awt-content-switcher'
	);
	await root.waitFor();
	const item = root.locator( ':scope > .wp-block-awt-content-switcher-item' );
	const panel = root.locator(
		':scope > .wp-block-awt-content-switcher-panel'
	);
	const label = item.first().locator( '[contenteditable]' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const panelTitle = ( name ) =>
		sidebar.getByRole( 'button', { name, exact: true } );
	const tagOf = ( locator ) => locator.evaluate( ( n ) => n.tagName );
	const shown = () =>
		panel.evaluateAll( ( ps ) => ps.map( ( p ) => ! p.hidden ) );

	// Carbon, with no filter: classes, markup and every setting.
	await page.evaluate( SELECT, null );
	await expect( root ).toHaveClass(
		/\bawt-content-switcher awt-content-switcher--editor cds--content-switcher cds--content-switcher--sm cds--layout--size-sm\b/
	);
	expect( await tagOf( root ) ).toBe( 'DIV' );
	expect( await tagOf( item.first() ) ).toBe( 'BUTTON' );
	await expect( item.nth( 1 ) ).toBeDisabled();
	await expect( label ).toHaveClass( /\bcds--content-switcher__label\b/ );
	expect( await shown() ).toEqual( [ true, false ] );
	expect(
		await panel.first().evaluate( ( n ) => n.style.paddingBlockStart )
	).toBe( '1rem' );
	await expect( sidebar.getByLabel( 'Size' ) ).toBeVisible();
	await expect(
		sidebar.getByLabel( 'Accessible name (aria-label)' )
	).toBeVisible();

	// The selected look stays when the segment itself is selected.
	await page.evaluate( SELECT, 0 );
	await expect( sidebar.getByLabel( 'Value (optional)' ) ).toBeVisible();
	await expect( sidebar.getByLabel( 'Disabled' ) ).toBeVisible();
	await expect( item.first() ).toHaveClass(
		/\bis-selected\b.*\bcds--content-switcher--selected\b/
	);

	// A click in the switcher inside the panel leaves this one as it is.
	await root.getByText( 'Inner two', { exact: true } ).click();
	await expect( root.getByText( 'Inner B', { exact: true } ) ).toBeVisible();
	expect( await shown() ).toEqual( [ true, false ] );

	await page.evaluate( ADD_FILTERS );

	// The switcher: classes, Size narrowed, the name left out, a note.
	await page.evaluate( SELECT, null );
	await expect( root ).toHaveClass( /\bgate-switcher\b/ );
	await expect( root ).not.toHaveClass( /cds--/ );
	expect(
		await sidebar
			.getByLabel( 'Size' )
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'md', 'sm' ] );
	await expect(
		sidebar.getByLabel( 'Accessible name (aria-label)' )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Switcher note.' ) ).toBeVisible();

	// A segment: its own classes, a label with none, no Segment panel.
	// Selecting a block draws it again, with the filters.
	await page.evaluate( SELECT, 1 );
	await page.evaluate( SELECT, 0 );
	await expect( item.first() ).toHaveClass( /\bgate-item--on\b/ );
	await expect( item.first() ).toHaveClass( /\bgate-item--bold\b/ );
	await expect( item.nth( 1 ) ).toHaveClass( /\bgate-item\b/ );
	await expect( item.nth( 1 ) ).not.toHaveClass( /gate-item--/ );
	await expect( label ).not.toHaveClass( /cds--/ );
	await expect( panelTitle( 'Segment' ) ).toHaveCount( 0 );

	// Previews of their own: root elements, a start, no row, no style.
	await page.evaluate( ADD_PREVIEW );
	for ( const index of [ 0, 1, 2, 3, null ] ) {
		await page.evaluate( SELECT, index );
	}
	await expect( root.locator( ':scope > .gate-start' ) ).toHaveText(
		'Contents'
	);
	expect( await tagOf( root ) ).toBe( 'SECTION' );
	await expect( root ).not.toHaveClass( /awt-content-switcher--editor/ );
	expect( await tagOf( item.nth( 1 ) ) ).toBe( 'LI' );
	expect(
		await item
			.nth( 1 )
			.evaluate( ( n ) => [
				n.hasAttribute( 'type' ),
				n.hasAttribute( 'disabled' ),
			] )
	).toEqual( [ false, false ] );
	expect(
		await panel.first().evaluate( ( n ) => n.style.paddingBlockStart )
	).toBe( '' );

	// Still one panel at a time, switched by a click, with its marks.
	await expect( item.first() ).toHaveClass( /\bgate-item--on\b/ );
	expect( await shown() ).toEqual( [ true, false ] );
	await item.nth( 1 ).click();
	await expect( item.nth( 1 ) ).toHaveClass( /\bgate-item--on\b/ );
	await expect( item.first() ).not.toHaveClass( /gate-item--/ );
	expect( await shown() ).toEqual( [ false, true ] );
} );
