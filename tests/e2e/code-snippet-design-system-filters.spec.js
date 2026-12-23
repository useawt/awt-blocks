/**
 * Another design system can draw the Code snippet editor preview and choose
 * its variants, as it can Dropdown's and Toggle's settings.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentOptions` can narrow or leave out Variant.
 * `awt.componentNotes` adds a note at the top of the panel.
 * `awt.componentPreview` can arrange the parts its own way: `code`, the code
 * alone; `box`, the scrolling box around it, null when inline; `copy`, the
 * Copy button, null with "Hide copy button" on. Without a filter the preview
 * keeps Carbon's classes, markup and settings.
 *
 * Other code can also register the block with other default labels; an
 * emptied label setting then shows those, in its hint and in the preview.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/code-snippet {"code":"npm install","variant":"multi"} /-->
<!-- wp:awt/code-snippet {"code":"npm test","variant":"inline"} /-->
<!-- wp:awt/code-snippet {"code":"npm run build","variant":"single","hideCopyBtn":true} /-->`;

// Select the nth block; selecting a block draws it again.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const blocks = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( blocks[ index ].clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/snippet', ( classes, c, v ) => {
		if ( c !== 'code-snippet' ) {
			return classes;
		}
		return v.element ? '' : `gate-snippet gate-snippet--${ v.variant }`;
	} );
	addFilter( 'awt.componentOptions', 'gate/snippet', ( options, ctx ) => {
		if ( ctx.component !== 'code-snippet' || ctx.setting !== 'variant' ) {
			return options;
		}
		return ctx.attributes.hideCopyBtn
			? null
			: options.filter( ( o ) => o.value !== 'multi' );
	} );
	addFilter( 'awt.componentNotes', 'gate/snippet', ( notes, ctx ) =>
		ctx.component === 'code-snippet'
			? [ ...notes, { message: 'Note for code-snippet.' } ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const { createElement: el } = window.wp.element;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/snippet',
		( preview, ctx ) =>
			ctx.component === 'code-snippet'
				? {
						layout: ( p ) => [
							el(
								'figure',
								{
									key: 'f',
									'data-parts': Object.keys( p )
										.filter( ( k ) => p[ k ] !== null )
										.join( ' ' ),
								},
								p.code
							),
						],
				  }
				: preview
	);
};

test( 'design system filters shape the Code snippet preview and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: code snippet design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const snippets = editor.canvas.locator( '.wp-block-awt-code-snippet' );
	const multi = snippets.nth( 0 );
	const inline = snippets.nth( 1 );
	const noCopy = snippets.nth( 2 );
	await multi.waitFor();
	const box = multi.locator( ':scope > div' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const variant = sidebar.getByLabel( 'Variant', { exact: true } );
	const variants = () =>
		variant
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) );

	// Carbon, with no filter.
	await page.evaluate( SELECT, 0 );
	await expect( multi ).toHaveClass( /\bcds--snippet cds--snippet--multi\b/ );
	await expect( box ).toHaveClass( 'cds--snippet-container' );
	await expect( multi.locator( 'button' ) ).toHaveClass(
		'cds--snippet-button cds--copy-btn'
	);
	await expect( inline.locator( 'button' ) ).toHaveClass(
		'cds--snippet-button cds--copy-btn cds--snippet-button--inline'
	);
	await expect( inline.locator( ':scope > code' ) ).toHaveText( 'npm test' );
	await expect( noCopy.locator( 'button' ) ).toHaveCount( 0 );
	expect( await variants() ).toEqual( [ 'inline', 'single', 'multi' ] );

	await page.evaluate( ADD_FILTERS );

	// Classes of its own, parts with none, a note. Variant offers fewer
	// choices and keeps the saved one.
	await page.evaluate( SELECT, 1 );
	await page.evaluate( SELECT, 0 );
	await expect( multi ).toHaveClass( /\bgate-snippet--multi\b/ );
	await expect( multi ).not.toHaveClass( /cds--/ );
	expect( await box.getAttribute( 'class' ) ).toBeNull();
	expect(
		await multi.locator( 'button' ).getAttribute( 'class' )
	).toBeNull();
	expect( await variants() ).toEqual( [ 'inline', 'single', 'multi' ] );
	await expect( sidebar.getByText( 'Note for code-snippet.' ) ).toBeVisible();
	await page.evaluate( SELECT, 1 );
	expect( await variants() ).toEqual( [ 'inline', 'single' ] );
	await page.evaluate( SELECT, 2 );
	await expect( variant ).toHaveCount( 0 );

	// A preview of its own, from the parts each snippet has.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT, 0 );
	await page.evaluate( SELECT, 1 );
	await page.evaluate( SELECT, 2 );
	await page.evaluate( SELECT, 0 );
	const figure = ( snippet ) => snippet.locator( ':scope > figure' );
	await expect( figure( multi ) ).toHaveAttribute(
		'data-parts',
		'code box copy'
	);
	await expect( figure( inline ) ).toHaveAttribute(
		'data-parts',
		'code copy'
	);
	await expect( figure( noCopy ) ).toHaveAttribute(
		'data-parts',
		'code box'
	);
	await expect( figure( multi ).locator( ':scope > code' ) ).toHaveText(
		'npm install'
	);
	await expect( multi.locator( 'pre, button' ) ).toHaveCount( 0 );
} );

test( 'an emptied label shows the default the block is registered with', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: code snippet default labels',
		content:
			'<!-- wp:awt/code-snippet {"copyLabel":"","copiedLabel":""} /-->',
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const snippet = editor.canvas.locator( '.wp-block-awt-code-snippet' );
	await snippet.waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const shown = async () => ( {
		copyHint: await sidebar
			.getByLabel( 'Copy button label', { exact: true } )
			.getAttribute( 'placeholder' ),
		copiedHint: await sidebar
			.getByLabel( 'Label shown after copying', { exact: true } )
			.getAttribute( 'placeholder' ),
		copy: await snippet.locator( 'button' ).getAttribute( 'aria-label' ),
		copied: await snippet.locator( '.cds--popover-content' ).textContent(),
	} );

	await page.evaluate( SELECT, 0 );
	expect( await shown() ).toEqual( {
		copyHint: 'Copy',
		copiedHint: 'Copied',
		copy: 'Copy',
		copied: 'Copied',
	} );

	await page.evaluate( () => {
		const { attributes } =
			window.wp.blocks.getBlockType( 'awt/code-snippet' );
		attributes.copyLabel.default = 'Copy code';
		attributes.copiedLabel.default = 'Code copied';
		window.wp.data.dispatch( 'core/block-editor' ).clearSelectedBlock();
	} );
	await page.evaluate( SELECT, 0 );
	await expect.poll( shown ).toEqual( {
		copyHint: 'Copy code',
		copiedHint: 'Code copied',
		copy: 'Copy code',
		copied: 'Code copied',
	} );
} );
