/**
 * Another design system can draw the Data table editor preview and choose its
 * settings, as it can the Pagination's.
 *
 * `awt.classesFor` answers the container's, the table's and the header
 * label's classes, as `classes_for()` does on the published page, and the
 * caption's, head's, rows', header cells', body's and cells', which Carbon
 * leaves without a class (src/shared/classes-for.js). Header cells and cells
 * are asked with their column (the object from `headers`, extra keys and all)
 * and its index, and every call carries the block's attributes.
 * `awt.componentOptions` can narrow Size and leave out the toggles;
 * `awt.componentNotes` adds a note at the top of the Data table panel;
 * `awt.componentPreview` can draw each body row's first cell as a row
 * heading, and typing, the toolbar, held widths and Shift+arrow keep working
 * there. Extra keys on a column survive editing and undo. Without a filter
 * the preview keeps Carbon's classes, markup and every setting.
 */

const { test, expect } = require( './fixtures' );

const HEADERS = [
	{ key: 'name', text: 'Name', format: 'text' },
	{ key: 'amount', text: 'Amount', format: 'numeric' },
	{ key: 'ok', text: 'OK', cellType: 'boolean' },
];
const ROWS = [
	{ name: 'Cedar', amount: '30', ok: 'yes' },
	{ name: 'Alder', amount: '200', ok: 'no' },
];

const block = ( attrs ) =>
	`<!-- wp:awt/data-table ${ JSON.stringify( attrs ) } /-->`;

// Select the nth Data table; selecting a block draws it again.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const blocks = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( blocks[ index ].clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	window.gateMissing = [];
	addFilter( 'awt.classesFor', 'gate/data-table', ( classes, c, v ) => {
		if ( c !== 'data-table' ) {
			return classes;
		}
		if ( ! v.attributes ) {
			window.gateMissing.push( v.element || 'root' );
		}
		const numeric = v.column?.format === 'numeric' ? ' gate-numeric' : '';
		switch ( v.element ) {
			case 'table':
				return `gate-table gate-table--${ v.size }`;
			case 'header-label':
				return v.sortable
					? 'gate-label gate-label--sortable'
					: 'gate-label';
			case 'caption':
			case 'head':
			case 'row':
			case 'body':
				return `gate-${ v.element }`;
			case 'header':
				return `gate-header gate-header--${ v.index }${ numeric }${
					v.rowHeading ? ' gate-row-heading' : ''
				}`;
			case 'cell':
				return `gate-cell${ numeric }`;
			default:
				return 'gate-wrap';
		}
	} );
	addFilter( 'awt.componentOptions', 'gate/data-table', ( options, ctx ) => {
		if ( ctx.component !== 'data-table' ) {
			return options;
		}
		if ( ctx.setting === 'size' ) {
			return options.filter( ( o ) => o.value === 'md' );
		}
		return [ 'zebra', 'stickyHeader' ].includes( ctx.setting )
			? null
			: options;
	} );
	addFilter( 'awt.componentNotes', 'gate/data-table', ( notes, ctx ) =>
		ctx.component === 'data-table'
			? [ ...notes, { message: 'Data table note.' } ]
			: notes
	);
};

const LEAVE_OUT_SORTING = () =>
	window.wp.hooks.addFilter(
		'awt.componentOptions',
		'gate/data-table-sort',
		( options, ctx ) =>
			ctx.component === 'data-table' && ctx.setting === 'sortable'
				? null
				: options
	);

const ADD_ROW_HEADINGS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.componentPreview', 'gate/data-table', ( preview, ctx ) =>
		ctx.component === 'data-table' ? { rowHeadings: true } : preview
	);
	addFilter( 'awt.dataSourceNote', 'gate/data-table', ( note, attrs ) =>
		attrs.caption === 'Filled' ? 'Filled from somewhere.' : note
	);
};

// The first Data table's columns, as saved.
const HEADERS_NOW = () =>
	window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ].attributes
		.headers;

test( 'design system filters shape the Data table preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: data table design system filters',
		content: block( {
			headers: HEADERS,
			rows: ROWS,
			sortable: true,
			caption: 'Trees',
		} ),
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const wrap = editor.canvas.locator( '.wp-block-awt-data-table' );
	await wrap.waitFor();
	const table = wrap.locator( 'table' );
	const caption = table.locator( 'caption' );
	const head = table.locator( 'thead' );
	const body = table.locator( 'tbody' );
	const headRow = head.locator( 'tr' );
	const bodyRow = body.locator( 'tr' ).first();
	const th = ( i ) => headRow.locator( 'th' ).nth( i );
	const td = ( i ) => bodyRow.locator( 'td' ).nth( i );
	const label = th( 0 ).locator( '[contenteditable]' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const classOf = ( locator ) => locator.getAttribute( 'class' );

	// Carbon, with no filter: classes, markup and every setting.
	await page.evaluate( SELECT, 0 );
	await expect( wrap ).toHaveClass( /\bcds--data-table-container\b/ );
	await expect( table ).toHaveClass(
		'cds--data-table cds--data-table--md cds--data-table--sort'
	);
	await expect( label ).toHaveClass( /\bcds--table-header-label\b/ );
	for ( const part of [
		caption,
		head,
		headRow,
		body,
		bodyRow,
		th( 0 ),
		td( 0 ),
	] ) {
		expect( await classOf( part ) ).toBeNull();
	}
	await expect( td( 2 ) ).toHaveClass( 'awt-data-table__cell--boolean' );
	for ( const name of [
		'Size',
		'Striped rows',
		'Fit width to content',
		'Sticky header',
		'Sortable columns',
		'Default sort column',
	] ) {
		await expect(
			sidebar.getByLabel( name, { exact: true } )
		).toBeVisible();
	}

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT, 0 );

	// Every part asks, with its column where it has one, and with the
	// block's attributes.
	await expect( wrap ).toHaveClass( /\bgate-wrap\b/ );
	await expect( wrap ).not.toHaveClass( /cds--/ );
	await expect( table ).toHaveClass( 'gate-table gate-table--md' );
	await expect( caption ).toHaveClass( 'gate-caption' );
	await expect( head ).toHaveClass( 'gate-head' );
	await expect( headRow ).toHaveClass( 'gate-row' );
	await expect( body ).toHaveClass( 'gate-body' );
	await expect( bodyRow ).toHaveClass( 'gate-row' );
	await expect( th( 0 ) ).toHaveClass( 'gate-header gate-header--0' );
	await expect( th( 1 ) ).toHaveClass(
		'gate-header gate-header--1 gate-numeric'
	);
	await expect( label ).toHaveClass( /\bgate-label gate-label--sortable\b/ );
	await expect( label ).not.toHaveClass( /cds--/ );
	await expect( td( 0 ) ).toHaveClass( 'gate-cell' );
	await expect( td( 1 ) ).toHaveClass( 'gate-cell gate-numeric' );
	await expect( td( 2 ) ).toHaveClass(
		'gate-cell awt-data-table__cell--boolean'
	);
	expect( await page.evaluate( () => window.gateMissing ) ).toEqual( [] );

	// Size narrowed, two toggles left out, a note of its own.
	expect(
		await sidebar
			.getByLabel( 'Size', { exact: true } )
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'md' ] );
	await expect( sidebar.getByLabel( 'Striped rows' ) ).toHaveCount( 0 );
	await expect( sidebar.getByLabel( 'Sticky header' ) ).toHaveCount( 0 );
	await expect( sidebar.getByLabel( 'Fit width to content' ) ).toBeVisible();
	await expect( sidebar.getByText( 'Data table note.' ) ).toBeVisible();

	// Sorting left out takes its default sort settings with it.
	await page.evaluate( LEAVE_OUT_SORTING );
	await page.evaluate( SELECT, 0 );
	await expect( sidebar.getByLabel( 'Sortable columns' ) ).toHaveCount( 0 );
	await expect( sidebar.getByLabel( 'Default sort column' ) ).toHaveCount(
		0
	);
} );

test( 'row headings: typed, yes/no and filled cells, and editing still works', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const yesNoFirst = [ HEADERS[ 2 ], HEADERS[ 0 ] ];
	const created = await requestUtils.createPage( {
		title: 'gate: data table row headings',
		content: [
			block( { headers: HEADERS, rows: ROWS } ),
			block( { headers: yesNoFirst, rows: ROWS } ),
			block( { headers: HEADERS, rows: ROWS, caption: 'Filled' } ),
		].join( '\n' ),
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const tables = editor.canvas.locator( '.wp-block-awt-data-table table' );
	await tables.first().waitFor();
	await page.evaluate( ADD_FILTERS );
	await page.evaluate( ADD_ROW_HEADINGS );
	for ( const i of [ 1, 2, 0 ] ) {
		await page.evaluate( SELECT, i );
	}

	// Each body row's first cell is a row heading, asked for as one; the
	// rest stay cells.
	for ( let t = 0; t < 3; t++ ) {
		const rows = tables.nth( t ).locator( 'tbody tr' );
		await expect( rows ).toHaveCount( 2 );
		for ( let r = 0; r < 2; r++ ) {
			const first = rows.nth( r ).locator( ':scope > *' ).first();
			expect( await first.evaluate( ( n ) => n.tagName ) ).toBe( 'TH' );
			await expect( first ).toHaveAttribute( 'scope', 'row' );
			await expect( first ).toHaveClass( /\bgate-row-heading\b/ );
			await expect( rows.nth( r ).locator( ':scope > td' ) ).toHaveCount(
				[ 2, 1, 2 ][ t ]
			);
		}
	}
	const yesNo = tables.nth( 1 ).locator( 'tbody tr' ).first();
	await expect( yesNo.locator( 'th' ) ).toHaveClass(
		/\bawt-data-table__cell--boolean\b/
	);
	await expect( tables.nth( 2 ).locator( 'tbody th' ).first() ).toHaveText(
		'Cedar'
	);

	// Typing in a row heading, Shift+arrow staying in it, held widths.
	const heading = tables.first().getByRole( 'textbox', {
		name: 'Name, row 1',
	} );
	await heading.click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( 's' );
	await page.keyboard.press( 'Home' );
	await page.keyboard.press( 'Shift+ArrowLeft' );
	await expect( heading ).toBeFocused();
	expect(
		await page.evaluate(
			() =>
				window.wp.data
					.select( 'core/block-editor' )
					.getMultiSelectedBlockClientIds().length
		)
	).toBe( 0 );
	expect(
		await tables.first().evaluate( ( n ) => n.style.tableLayout )
	).toBe( 'fixed' );
	expect(
		await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.attributes.rows[ 0 ].name
		)
	).toBe( 'Cedars' );

	// The toolbar's row action from a row heading: the new row has one too.
	await editor.clickBlockToolbarButton( 'Rows and columns' );
	await page.getByRole( 'menuitem', { name: 'Insert row after' } ).click();
	const second = tables.first().locator( 'tbody tr' ).nth( 1 );
	expect(
		await second
			.locator( ':scope > *' )
			.first()
			.evaluate( ( n ) => n.tagName )
	).toBe( 'TH' );
	await expect( tables.first().locator( 'tbody tr' ) ).toHaveCount( 3 );

	// A yes/no row heading still flips.
	const toggle = yesNo.locator( 'th button' );
	await expect( toggle ).toHaveAttribute( 'aria-pressed', 'true' );
	await toggle.click();
	await expect( toggle ).toHaveAttribute( 'aria-pressed', 'false' );
} );

test( 'extra keys on a column survive typing, rows, columns and undo', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: data table extra column keys',
		content: block( { headers: HEADERS, rows: ROWS } ),
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const extras = async () =>
		( await page.evaluate( HEADERS_NOW ) )
			.filter( ( h ) => [ 'name', 'amount' ].includes( h.key ) )
			.map( ( h ) => `${ h.key }:${ h.format }` );
	const kept = [ 'name:text', 'amount:numeric' ];

	await editor.canvas
		.getByRole( 'textbox', { name: 'Column 2 heading' } )
		.click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( ' (EUR)' );
	expect( await extras() ).toEqual( kept );
	expect( ( await page.evaluate( HEADERS_NOW ) )[ 1 ].text ).toBe(
		'Amount (EUR)'
	);

	await editor.clickBlockToolbarButton( 'Rows and columns' );
	await page.getByRole( 'menuitem', { name: 'Insert row after' } ).click();
	expect( await extras() ).toEqual( kept );

	await editor.clickBlockToolbarButton( 'Rows and columns' );
	await page.getByRole( 'menuitem', { name: 'Insert column after' } ).click();
	expect( ( await page.evaluate( HEADERS_NOW ) ).length ).toBe( 4 );
	expect( await extras() ).toEqual( kept );

	await editor.canvas
		.getByRole( 'textbox', { name: 'Column 3 heading' } )
		.click();
	await editor.clickBlockToolbarButton( 'Rows and columns' );
	await page.getByRole( 'menuitem', { name: 'Delete column' } ).click();
	expect( ( await page.evaluate( HEADERS_NOW ) ).length ).toBe( 3 );
	expect( await extras() ).toEqual( kept );

	for ( let i = 0; i < 4; i++ ) {
		await page.evaluate( () =>
			window.wp.data.dispatch( 'core/editor' ).undo()
		);
		expect( await extras() ).toEqual( kept );
	}
} );
