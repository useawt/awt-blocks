/**
 * Another design system can draw the Tile and Tile group editor previews and
 * choose their settings, as it can the Modal's and the Side nav's.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentPreview` can arrange the tile's parts its own way in a root of
 * its own; `awt.componentOptions` can narrow or leave out a setting;
 * `awt.componentNotes` adds a note at the top of the sidebar. Without a filter
 * the previews keep Carbon's classes and markup.
 *
 * The preview follows the page: a clickable tile with a link in it is a plain
 * tile there, and the sidebar says so for every kind of link.
 */

const { test, expect } = require( './fixtures' );

const TEXT = '<!-- wp:paragraph --><p>Body.</p><!-- /wp:paragraph -->';
const tile = ( attrs, content = TEXT ) =>
	`<!-- wp:awt/tile ${ JSON.stringify(
		attrs
	) } -->${ content }<!-- /wp:awt/tile -->`;

const VARIANTS = [
	tile( { variant: 'default' } ),
	tile( { variant: 'clickable', href: '/x' } ),
	tile( { variant: 'clickable' } ),
	tile( { variant: 'selectable' } ),
	tile( { variant: 'expandable', summary: 'More' } ),
	`<!-- wp:awt/tile-group {"label":"Size"} -->${ tile( {
		variant: 'selectable',
		groupName: 'size',
		value: 's',
	} ) }<!-- /wp:awt/tile-group -->`,
].join( '\n' );

// Select a block by its place among the page's blocks, or one inside it.
const SELECT = ( [ index, inner ] ) => {
	const { select, dispatch } = window.wp.data;
	const block = select( 'core/block-editor' ).getBlocks()[ index ];
	const { clientId } =
		inner === undefined ? block : block.innerBlocks[ inner ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	const { createElement: el } = window.wp.element;
	addFilter( 'awt.classesFor', 'gate/tile', ( classes, c, v ) => {
		if ( c !== 'tile' ) {
			return classes;
		}
		if ( v.element ) {
			return v.element === 'group-label' ? '' : `gate-${ v.element }`;
		}
		return [ `gate-${ v.variant }`, v.radio && 'radio', v.link && 'link' ]
			.filter( Boolean )
			.join( '-' );
	} );
	addFilter( 'awt.componentPreview', 'gate/tile', ( preview, ctx ) =>
		ctx.component === 'tile' && ctx.attributes.variant !== 'default'
			? {
					tagName: 'section',
					layout: ( p ) => [
						el( 'b', { key: 's' }, p.summary ),
						el( 'i', { key: 'm' }, p.checkmark || p.chevron ),
						el(
							'div',
							{ key: 'c', className: 'gate-in' },
							p.content
						),
					],
			  }
			: preview
	);
	addFilter( 'awt.componentOptions', 'gate/tile', ( options, ctx ) => {
		if ( ctx.component !== 'tile' ) {
			return options;
		}
		return ctx.setting === 'variant'
			? options.filter( ( o ) => o.value === 'default' )
			: null;
	} );
	addFilter( 'awt.componentNotes', 'gate/tile', ( notes, ctx ) =>
		ctx.component.startsWith( 'tile' )
			? [ ...notes, { message: `Note for ${ ctx.component }.` } ]
			: notes
	);
};

const open = async (
	{ admin, editor, page, requestUtils },
	title,
	content
) => {
	const created = await requestUtils.createPage( {
		title,
		content,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block-awt-tile' ).first().waitFor();
	await editor.openDocumentSettingsSidebar();
	return {
		tiles: editor.canvas.locator( '.wp-block-awt-tile' ),
		sidebar: page.locator( '.block-editor-block-inspector' ),
		select: ( index, inner ) => page.evaluate( SELECT, [ index, inner ] ),
	};
};

test( 'tile previews and settings follow the filters', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const { tiles, sidebar, select } = await open(
		{ admin, editor, page, requestUtils },
		'gate: tile design system filters',
		VARIANTS
	);
	const group = editor.canvas.locator( '.wp-block-awt-tile-group' );
	const variant = sidebar.getByLabel( 'Variant', { exact: true } );

	// Carbon, with no filter.
	const roots = await tiles.evaluateAll( ( all ) =>
		all.map( ( one ) =>
			[
				one.tagName,
				...[ ...one.classList ].filter( ( c ) =>
					/^cds--|^awt-tile/.test( c )
				),
				one.getAttribute( 'aria-checked' ),
			].join( ' ' )
		)
	);
	expect( roots ).toEqual( [
		'DIV cds--tile ',
		'DIV cds--tile cds--tile--clickable awt-tile--framed ',
		// No address, so a plain tile, as on the page.
		'DIV cds--tile ',
		'DIV cds--tile cds--tile--selectable awt-tile--framed false',
		'DETAILS cds--tile cds--tile--expandable ',
		'DIV cds--tile cds--tile--selectable cds--tile--radio awt-tile--framed ',
	] );
	await expect( group ).toHaveClass( /cds--tile-group/ );
	await select( 1 );
	await expect( variant.locator( 'option' ) ).toHaveCount( 4 );
	await expect( sidebar.getByText( 'Link URL' ) ).toBeVisible();
	await expect( sidebar.getByLabel( 'Carbon default' ) ).toBeVisible();
	// Tile group has no settings, so no panel.
	await select( 5 );
	const groupPanel = sidebar.getByRole( 'button', { name: 'Tile group' } );
	await expect( groupPanel ).toHaveCount( 0 );

	await page.evaluate( ADD_FILTERS );

	// A plain tile keeps free's own arrangement around the filter's class.
	await select( 0 );
	await expect( tiles.nth( 0 ) ).toHaveClass( /gate-default/ );
	await expect( tiles.nth( 0 ) ).toHaveJSProperty( 'tagName', 'DIV' );
	await expect( sidebar.getByText( 'Note for tile.' ) ).toBeVisible();

	// Every other one is drawn the filter's way, in its root. The frame went
	// with its setting, and what free's own arrangement needs on the root with
	// that.
	for ( const [ index, inner, name ] of [
		[ 1, undefined, 'gate-clickable-link' ],
		[ 2, undefined, 'gate-default' ],
		[ 3, undefined, 'gate-selectable' ],
		[ 4, undefined, 'gate-expandable' ],
		[ 5, 0, 'gate-selectable-radio' ],
	] ) {
		await select( index, inner );
		const one = tiles.nth( index );
		await expect( one ).toHaveJSProperty( 'tagName', 'SECTION' );
		await expect( one ).toHaveClass( new RegExp( `${ name }( |$)` ) );
		await expect( one ).not.toHaveClass( /cds--|awt-tile--framed/ );
		await expect( one ).not.toHaveAttribute( 'aria-checked' );
		await expect( one ).not.toHaveAttribute( 'open' );
		// The content comes with no wrapper of free's around it.
		await expect(
			one.locator( '> .gate-in > * > .wp-block-paragraph' )
		).toHaveText( 'Body.' );
		await expect( variant.locator( 'option' ) ).toHaveCount( 2 );
		for ( const label of [
			'Link URL',
			'Group name',
			'Value',
			'Summary (visible header)',
			'Open by default',
			'Carbon default',
		] ) {
			await expect(
				sidebar.getByText( label, { exact: true } ),
				label
			).toHaveCount( 0 );
		}
	}
	await expect( tiles.nth( 3 ).locator( '> i > *' ) ).toHaveClass(
		'gate-checkmark-persistent'
	);
	await expect( tiles.nth( 5 ).locator( '> i > *' ) ).toHaveClass(
		'gate-checkmark'
	);
	await expect( tiles.nth( 4 ).locator( '> i > *' ) ).toHaveClass(
		'gate-chevron'
	);
	await expect( tiles.nth( 4 ).locator( '> b' ) ).toHaveText( 'More' );

	await select( 5 );
	await expect( group ).toHaveClass( /gate-group/ );
	await expect( group.locator( '> legend' ) ).not.toHaveClass( /cds--/ );
	await expect( groupPanel ).toBeVisible();
	await expect( sidebar.getByText( 'Note for tile-group.' ) ).toBeVisible();
} );

test( 'a clickable tile with a link in it is drawn plain, with a warning', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const button = ( href ) =>
		`<!-- wp:buttons --><div class="wp-block-buttons"><!-- wp:button --><div class="wp-block-button"><a class="wp-block-button__link wp-element-button"${ href }>B</a></div><!-- /wp:button --></div><!-- /wp:buttons -->`;
	const contents = [
		[ TEXT, true ],
		[ '<!-- wp:awt/button {"text":"B"} /-->', true ],
		[
			'<!-- wp:paragraph --><p>A <a href="/y">link</a>.</p><!-- /wp:paragraph -->',
			false,
		],
		[ '<!-- wp:awt/button {"text":"B","href":"/y"} /-->', false ],
		[
			'<!-- wp:awt/menu-button {"label":"M","items":[{"label":"One","link":"/y"}]} /-->',
			false,
		],
		[
			'<!-- wp:awt/link {"text":"L","href":"/y","disabled":true} /-->',
			false,
		],
		[ button( ' href="/y"' ), false ],
		[ button( '' ), false ],
	];
	const { tiles, sidebar, select } = await open(
		{ admin, editor, page, requestUtils },
		'gate: tile, links inside',
		contents
			.map( ( [ content ] ) =>
				tile( { variant: 'clickable', href: '/x' }, content )
			)
			.join( '\n' )
	);
	const warning = sidebar.locator( '.components-notice__content', {
		hasText: 'This tile contains a link',
	} );
	const editorSays = [];
	for ( let i = 0; i < contents.length; i++ ) {
		await select( i );
		await expect( sidebar.getByText( 'Link URL' ) ).toBeVisible();
		editorSays.push(
			( await tiles
				.nth( i )
				.evaluate( ( el ) =>
					el.classList.contains( 'cds--tile--clickable' )
				) ) && ( await warning.count() ) === 0
		);
	}
	expect( editorSays ).toEqual( contents.map( ( [ , link ] ) => link ) );

	// And the page agrees, with every tile in one piece.
	const url = await page.evaluate( () =>
		window.wp.data.select( 'core/editor' ).getPermalink()
	);
	await page.goto( url );
	expect(
		await page
			.locator( '.wp-block-awt-tile' )
			.evaluateAll( ( all ) => all.map( ( one ) => one.tagName === 'A' ) )
	).toEqual( editorSays );
} );
