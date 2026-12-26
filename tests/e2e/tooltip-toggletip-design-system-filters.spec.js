/**
 * Another design system can draw the Toggletip and Tooltip editor previews and
 * choose their settings, as it can the Tile's.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentPreview` can arrange the parts its own way in a root of its
 * own, and knows whether the block is selected; `awt.componentOptions` can
 * narrow or leave out a setting; `awt.componentNotes` adds a note at the top of
 * the sidebar. Without a filter the previews keep Carbon's classes and markup.
 *
 * The Accessibility panel gives the name Chrome computes on the page, and
 * `awt.accessibleName` can change it.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/toggletip {"label":"Limits","description":"10 GB a month.","align":"left"} /-->
<!-- wp:awt/toggletip {"label":"","description":"No label."} /-->
<!-- wp:awt/toggletip {"label":"Only a label","description":""} /-->
<!-- wp:awt/tooltip {"triggerText":"Draft","description":"Not published yet.","align":"bottom-start"} /-->
<!-- wp:awt/tooltip {"triggerText":"Plain","description":"","defaultOpen":true} /-->`;

const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const blocks = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( blocks[ index ].clientId );
};

// The markup of one preview without what the editor adds to it: each element
// with its classes (Carbon's and the block's own wrapper class), one per line.
const SHAPE = ( root ) =>
	[ root, ...root.querySelectorAll( '*' ) ]
		.filter( ( n ) => ! n.closest( 'svg' ) || n.tagName === 'svg' )
		.map( ( n ) =>
			[
				n.tagName.toLowerCase(),
				...( n.getAttribute( 'class' ) || '' )
					.split( ' ' )
					.filter( ( c ) =>
						/^cds--|^awt-block-wrap|^gate/.test( c )
					),
			].join( ' ' )
		);

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	const mine = [ 'toggletip', 'tooltip' ];
	addFilter( 'awt.classesFor', 'gate/tips', ( classes, c, v ) => {
		if ( ! mine.includes( c ) ) {
			return classes;
		}
		if ( v.element === 'button' || v.element === 'content' ) {
			return '';
		}
		return `gate-${ c }-${ v.element || v.align }`;
	} );
	addFilter( 'awt.componentOptions', 'gate/tips', ( options, ctx ) => {
		if ( ! mine.includes( ctx.component ) ) {
			return options;
		}
		return ctx.setting === 'align'
			? options.filter( ( o ) => o.value === 'top' )
			: null;
	} );
	addFilter( 'awt.componentNotes', 'gate/tips', ( notes, ctx ) =>
		mine.includes( ctx.component )
			? [ ...notes, { message: `Note for ${ ctx.component }.` } ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const { createElement: el } = window.wp.element;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/tips',
		( preview, ctx ) => {
			if ( ctx.component === 'toggletip' ) {
				return {
					tagName: 'section',
					className: 'gate-details',
					layout: ( p ) => [
						el( 'b', { key: 'l' }, p.label ),
						ctx.isSelected &&
							el( 'div', { key: 'd' }, p.description ),
					],
				};
			}
			if ( ctx.component === 'tooltip' ) {
				return {
					...preview,
					tagName: 'p',
					layout: ( p ) => [
						el( 'b', { key: 't' }, p.trigger ),
						el( 'i', { key: 'c' }, p.content ),
						el( 'u', { key: 'd' }, p.description ),
					],
				};
			}
			return preview;
		}
	);
};

test( 'design system filters shape the Toggletip and Tooltip previews', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: toggletip and tooltip design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const toggletips = editor.canvas.locator( '.wp-block-awt-toggletip' );
	const tooltips = editor.canvas.locator( '.wp-block-awt-tooltip' );
	await toggletips.first().waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const select = ( index ) => page.evaluate( SELECT, index );
	const placements = ( label ) =>
		sidebar
			.getByLabel( label, { exact: true } )
			.locator( 'option' )
			.allInnerTexts();
	const ALL = [
		'Top',
		'Top start',
		'Top end',
		'Bottom',
		'Bottom start',
		'Bottom end',
		'Left',
		'Right',
	];
	const POPOVER = ( align ) => [
		`span cds--popover-container cds--popover--caret cds--popover--high-contrast cds--popover--${ align } cds--toggletip`,
		'button cds--toggletip-button',
		'svg',
		'span cds--popover',
		'span cds--popover-content',
		'div cds--toggletip-content',
		'p',
		'span cds--popover-caret',
	];

	// Carbon, with no filter.
	await select( 0 );
	expect( await toggletips.nth( 0 ).evaluate( SHAPE ) ).toEqual( [
		'span',
		'span cds--toggletip-label',
		...POPOVER( 'left' ),
	] );
	expect( await toggletips.nth( 1 ).evaluate( SHAPE ) ).toEqual( [
		'span',
		...POPOVER( 'bottom' ),
	] );
	// No description, so no button, as on the page.
	expect( await toggletips.nth( 2 ).evaluate( SHAPE ) ).toEqual( [
		'span',
		'span cds--toggletip-label',
	] );
	expect( await placements( 'Placement' ) ).toEqual( ALL );
	for ( const label of [
		'Trigger label',
		'Trigger accessible name',
		'Description',
	] ) {
		await expect(
			sidebar.getByLabel( label, { exact: true } ),
			label
		).toBeVisible();
	}
	const bubble = tooltips.nth( 0 ).locator( '[role="tooltip"]' );
	await expect( bubble ).toBeHidden();
	await select( 3 );
	await expect( bubble ).toBeVisible();
	await expect( bubble ).toHaveAttribute( 'data-placement', 'bottom-start' );
	expect( await tooltips.nth( 0 ).evaluate( SHAPE ) ).toEqual( [
		'div awt-block-wrap',
		'span cds--tooltip cds--tooltip--bottom-start',
		'span cds--definition-term',
		'span cds--tooltip__content',
	] );
	expect( await placements( 'Alignment' ) ).toEqual( ALL );
	await expect(
		sidebar.getByRole( 'button', { name: 'Delays (ms)' } )
	).toBeVisible();
	// No description: plain text, and nothing opens.
	await select( 4 );
	expect( await tooltips.nth( 1 ).evaluate( SHAPE ) ).toEqual( [
		'div awt-block-wrap',
		'span cds--tooltip cds--tooltip--top',
		'span',
		'span cds--tooltip__content',
	] );
	await expect(
		tooltips.nth( 1 ).locator( '[role="tooltip"]' )
	).toBeHidden();

	// Classes and settings.
	await page.evaluate( ADD_FILTERS );
	await select( 0 );
	expect( await toggletips.nth( 0 ).evaluate( SHAPE ) ).toEqual( [
		'span',
		'span gate-toggletip-label',
		'span gate-toggletip-left',
		'button',
		'svg',
		'span gate-toggletip-popover',
		'span gate-toggletip-popover-content',
		'div',
		'p',
		'span gate-toggletip-caret',
	] );
	await expect( toggletips.nth( 0 ).locator( 'button' ) ).not.toHaveAttribute(
		'class'
	);
	await expect( sidebar.getByText( 'Note for toggletip.' ) ).toBeVisible();
	// The saved value stays in the list.
	expect( await placements( 'Placement' ) ).toEqual( [ 'Top', 'Left' ] );
	for ( const label of [
		'Trigger label',
		'Trigger accessible name',
		'Description',
	] ) {
		await expect(
			sidebar.getByLabel( label, { exact: true } ),
			label
		).toHaveCount( 0 );
	}
	await select( 3 );
	expect( await tooltips.nth( 0 ).evaluate( SHAPE ) ).toEqual( [
		'div awt-block-wrap',
		'span gate-tooltip-bottom-start',
		'span gate-tooltip-trigger',
		'span',
	] );
	await expect( sidebar.getByText( 'Note for tooltip.' ) ).toBeVisible();
	expect( await placements( 'Alignment' ) ).toEqual( [
		'Top',
		'Bottom start',
	] );
	for ( const label of [ 'Description', 'Open by default' ] ) {
		await expect(
			sidebar.getByLabel( label, { exact: true } ),
			label
		).toHaveCount( 0 );
	}
	await expect(
		sidebar.getByRole( 'button', { name: 'Delays (ms)' } )
	).toHaveCount( 0 );

	// An arrangement of its own, in its own root.
	await page.evaluate( ADD_PREVIEW );
	for ( const index of [ 0, 1, 2 ] ) {
		await select( index );
		const one = toggletips.nth( index );
		await expect( one ).toHaveJSProperty( 'tagName', 'SECTION' );
		await expect( one ).toHaveClass( /\bgate-details\b/ );
		// The label is there to type in when it is empty too.
		await expect(
			one.locator( '> b > [contenteditable="true"]' )
		).toHaveCount( 1 );
		await expect( one.locator( '> div' ) ).toHaveText(
			[ '10 GB a month.', 'No label.', '' ][ index ]
		);
		await expect( one.locator( 'button' ) ).toHaveCount( 0 );
	}
	// Only the selected one is open.
	await expect( toggletips.nth( 0 ).locator( '> div' ) ).toHaveCount( 0 );
	const empty = toggletips.nth( 1 ).locator( '[contenteditable="true"]' );
	await empty.click();
	await page.keyboard.type( 'Regions' );
	await expect( empty ).toHaveText( 'Regions' );
	await expect( toggletips.nth( 1 ).locator( '> div' ) ).toHaveText(
		'No label.'
	);
	await select( 3 );
	const one = tooltips.nth( 0 );
	await expect( one ).toHaveJSProperty( 'tagName', 'P' );
	await expect( one ).toHaveClass( /\bawt-block-wrap\b/ );
	await expect( one.locator( '> b' ) ).toHaveText( 'Draft' );
	await expect( one.locator( '> i > [role="tooltip"]' ) ).toHaveText(
		'Not published yet.'
	);
	await expect( one.locator( '> u' ) ).toHaveText( 'Not published yet.' );
} );

test( 'the Accessibility panel gives the names the page has', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const NAMES = [
		'More information: Terms & limits',
		'About limits',
		'More information',
		'Draft & review',
		'Our own name',
	];
	const created = await requestUtils.createPage( {
		title: 'gate: toggletip and tooltip names',
		content: `<!-- wp:awt/toggletip {"label":"Terms &amp; limits"} /-->
<!-- wp:awt/toggletip {"label":"Limits","ariaLabel":"About limits"} /-->
<!-- wp:awt/toggletip /-->
<!-- wp:awt/tooltip {"triggerText":"Draft &amp; <em>review</em>"} /-->
<!-- wp:awt/tooltip {"triggerText":"Draft","ariaLabel":"Our own name"} /-->
<!-- wp:awt/toggletip {"label":"Only a label","description":""} /-->`,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block-awt-tooltip' ).first().waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const heading = page.getByRole( 'button', {
		name: 'Accessibility',
		exact: true,
	} );
	const panel = sidebar
		.locator( '.components-panel__body' )
		.filter( { has: heading } );
	const nameOf = async ( index ) => {
		await page.evaluate( SELECT, index );
		// Each block's panel starts closed.
		await panel.getByRole( 'button' ).first().click();
		return panel.locator( 'code' ).first().innerText();
	};
	const editorSays = [];
	for ( let i = 0; i < NAMES.length; i++ ) {
		editorSays.push( await nameOf( i ) );
	}
	expect( editorSays ).toEqual( NAMES );
	// No description, so no button: only the label is read.
	expect( await nameOf( 5 ) ).toBe( 'Only a label' );

	await page.evaluate( () =>
		window.wp.hooks.addFilter(
			'awt.accessibleName',
			'gate/tips',
			( name, { block, attributes } ) =>
				block === 'awt/toggletip' ? attributes.label : name
		)
	);
	expect( await nameOf( 1 ) ).toBe( 'Limits' );
	expect( await nameOf( 4 ) ).toBe( 'Our own name' );

	// And Chrome's own names on the page.
	await page.goto( `/?page_id=${ created.id }` );
	const cdp = await page.context().newCDPSession( page );
	const { root } = await cdp.send( 'DOM.getDocument', { depth: -1 } );
	const { nodeIds } = await cdp.send( 'DOM.querySelectorAll', {
		nodeId: root.nodeId,
		selector:
			'main .wp-block-awt-toggletip button, main .wp-block-awt-tooltip button',
	} );
	const pageSays = [];
	for ( const nodeId of nodeIds ) {
		const { nodes } = await cdp.send( 'Accessibility.getPartialAXTree', {
			nodeId,
			fetchRelatives: false,
		} );
		pageSays.push( nodes[ 0 ].name.value );
	}
	expect( pageSays ).toEqual( NAMES );
} );

test( 'line breaks typed in a description show', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: toggletip and tooltip line breaks',
		content: `<!-- wp:awt/toggletip {"label":"T","description":"One.\\nTwo."} /-->
<!-- wp:awt/tooltip {"triggerText":"T","description":"One.\\nTwo.","defaultOpen":true} /-->`,
		status: 'publish',
	} );
	await page.goto( `/?page_id=${ created.id }` );
	await page.locator( 'main .cds--toggletip-button' ).click();
	const shown = ( root, selector ) =>
		root.locator( selector ).evaluate( ( el ) => el.innerText );
	expect( await shown( page, 'main .cds--toggletip-content > p' ) ).toBe(
		'One.\nTwo.'
	);
	expect( await shown( page, 'main [role="tooltip"]' ) ).toBe( 'One.\nTwo.' );

	await admin.editPost( created.id );
	await editor.canvas.locator( '[role="tooltip"]' ).waitFor();
	expect( await shown( editor.canvas, '[role="tooltip"]' ) ).toBe(
		'One.\nTwo.'
	);
} );
