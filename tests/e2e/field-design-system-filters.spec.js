/**
 * Another design system can draw the form field blocks' editor previews and
 * shape their settings, as it can the Button's.
 *
 * For each field block: `awt.classesFor` answers every element's classes
 * (src/shared/classes-for.js); `awt.componentPreview` returns a `layout`
 * that arranges the named parts in another order; `awt.componentOptions`
 * leaves settings out; `awt.componentNotes` adds notes; `awt.componentDocs`
 * replaces or removes the Carbon usage link. Without a filter the preview
 * keeps Carbon's classes and order.
 */

const { test, expect } = require( './fixtures' );

const SELECT_FIRST = () => {
	const { select, dispatch } = window.wp.data;
	const block = select( 'core/block-editor' ).getBlocks()[ 0 ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

// Filters answering for one component: every class is `gate-<element>`,
// the layout puts the parts in `order`, the settings in `hide` are left out,
// one note is added and the usage link removed.
const ADD_FILTERS = ( { component, order, hide } ) => {
	const { addFilter } = window.wp.hooks;
	const { createElement, Fragment } = window.wp.element;
	addFilter( 'awt.classesFor', 'gate/fields', ( classes, c, v ) =>
		c === component ? `gate-${ v.element || 'root' }` : classes
	);
	addFilter( 'awt.componentPreview', 'gate/fields', ( preview, ctx ) =>
		ctx.component === component
			? {
					layout: ( parts ) =>
						createElement(
							Fragment,
							null,
							...order.map( ( k ) => parts[ k ] )
						),
			  }
			: preview
	);
	addFilter( 'awt.componentOptions', 'gate/fields', ( options, ctx ) =>
		ctx.component === component && hide.includes( ctx.setting )
			? null
			: options
	);
	addFilter( 'awt.componentNotes', 'gate/fields', ( notes, ctx ) =>
		ctx.component === component
			? [ ...notes, { status: 'info', message: 'Gate note.' } ]
			: notes
	);
	addFilter( 'awt.componentDocs', 'gate/fields', () => null );
};

async function openWith( { admin, editor, page, requestUtils }, content ) {
	const created = await requestUtils.createPage( {
		title: 'gate: field design system filters',
		content,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block' ).first().waitFor();
	await editor.openDocumentSettingsSidebar();
	await page.evaluate( SELECT_FIRST );
	return page.locator( '.block-editor-block-inspector' );
}

// Opens a closed sidebar panel by its title.
async function openPanel( sidebar, title ) {
	const toggle = sidebar.getByRole( 'button', { name: title, exact: true } );
	if ( ( await toggle.getAttribute( 'aria-expanded' ) ) !== 'true' ) {
		await toggle.click();
	}
}

// The tag and class of each element child of the block, in order.
const CHILDREN = ( el ) =>
	[ ...el.children ].map(
		( c ) => `${ c.tagName.toLowerCase() }.${ c.getAttribute( 'class' ) }`
	);

test( 'Text input', async ( { admin, editor, page, requestUtils } ) => {
	const sidebar = await openWith(
		{ admin, editor, page, requestUtils },
		`<!-- wp:awt/text-input {"label":"Email","size":"sm","inline":true,"invalid":true,"invalidText":"Bad","helperText":"Help"} /-->`
	);
	const block = editor.canvas.locator( '.wp-block-awt-text-input' );

	// Carbon, in Carbon's order, with every setting.
	await expect( block ).toHaveClass( /cds--text-input-wrapper--inline/ );
	await expect( block.locator( '> label' ) ).toHaveClass(
		/cds--label cds--label--inline/
	);
	await expect(
		block.locator( '.cds--text-input__field-wrapper > input' )
	).toHaveClass( /cds--text-input--sm/ );
	await expect( block.locator( '.cds--form-requirement' ) ).toHaveText(
		'Bad'
	);
	await expect( block.locator( '> .cds--form__helper-text' ) ).toHaveText(
		'Help'
	);
	await openPanel( sidebar, 'Help & validation' );
	for ( const label of [
		'Size',
		'Inline layout',
		'Fluid layout',
		'Warning',
		'Warning message',
	] ) {
		await expect(
			sidebar.getByLabel( label, { exact: true } )
		).toHaveCount( 1 );
	}
	await expect(
		sidebar.getByRole( 'link', { name: /Carbon usage guidelines/ } )
	).toBeVisible();

	await page.evaluate( ADD_FILTERS, {
		component: 'text-input',
		order: [ 'label', 'helper', 'message', 'control', 'icon' ],
		hide: [ 'size', 'inline', 'fluid', 'warn', 'carbonDefault' ],
	} );
	await page.evaluate( SELECT_FIRST );

	await openPanel( sidebar, 'Help & validation' );
	await expect( block ).toHaveClass( /gate-root/ );
	await expect( block ).not.toHaveClass( /cds--text-input-wrapper/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable gate-label rich-text',
		'div.gate-helper',
		'div.gate-message',
		'input.gate-input',
		'span.gate-icon',
	] );
	// The label is still the block's own editable text.
	await expect( block.locator( '> label' ) ).toHaveAttribute(
		'contenteditable',
		'true'
	);
	for ( const label of [
		'Size',
		'Inline layout',
		'Fluid layout',
		'Warning',
		'Warning message',
	] ) {
		await expect(
			sidebar.getByLabel( label, { exact: true } )
		).toHaveCount( 0 );
	}
	await expect(
		sidebar.getByRole( 'button', { name: 'Style', exact: true } )
	).toHaveCount( 0 );
	await expect(
		sidebar.getByRole( 'link', { name: /Carbon usage guidelines/ } )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Gate note.' ) ).toBeVisible();
} );

test( 'Text area', async ( { admin, editor, page, requestUtils } ) => {
	const sidebar = await openWith(
		{ admin, editor, page, requestUtils },
		`<!-- wp:awt/text-area {"label":"Message","invalid":true,"invalidText":"Bad","helperText":"Help"} /-->`
	);
	const block = editor.canvas.locator( '.wp-block-awt-text-area' );

	await expect( block ).toHaveClass( /cds--text-area-wrapper/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable cds--label rich-text',
		'div.cds--text-area__wrapper cds--text-area__wrapper--invalid',
		'div.cds--form-requirement',
		'div.cds--form__helper-text',
	] );
	await openPanel( sidebar, 'Help & validation' );
	await expect(
		sidebar.getByLabel( 'Warning', { exact: true } )
	).toHaveCount( 1 );

	await page.evaluate( ADD_FILTERS, {
		component: 'text-area',
		order: [ 'label', 'helper', 'message', 'control', 'icon', 'counter' ],
		hide: [ 'warn', 'carbonDefault' ],
	} );
	await page.evaluate( SELECT_FIRST );

	await openPanel( sidebar, 'Help & validation' );
	await expect( block ).toHaveClass( /gate-root/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable gate-label rich-text',
		'div.gate-helper',
		'div.gate-message',
		'textarea.gate-textarea',
		'svg.gate-icon',
	] );
	await expect(
		sidebar.getByLabel( 'Warning', { exact: true } )
	).toHaveCount( 0 );
	await expect(
		sidebar.getByRole( 'button', { name: 'Style', exact: true } )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Gate note.' ) ).toBeVisible();
} );

test( 'Select', async ( { admin, editor, page, requestUtils } ) => {
	const sidebar = await openWith(
		{ admin, editor, page, requestUtils },
		`<!-- wp:awt/select {"label":"Plan","size":"sm","invalid":true,"invalidText":"Bad","helperText":"Help"} /-->`
	);
	const block = editor.canvas.locator( '.wp-block-awt-select' );

	await expect( block ).toHaveClass( /cds--select--invalid/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable cds--label rich-text',
		'div.cds--select-input__wrapper',
		'div.cds--form-requirement',
		'div.cds--form__helper-text',
	] );
	await expect( sidebar.getByLabel( 'Size', { exact: true } ) ).toHaveCount(
		1
	);

	await page.evaluate( ADD_FILTERS, {
		component: 'select',
		order: [ 'label', 'helper', 'message', 'control', 'icon', 'status' ],
		hide: [ 'size', 'carbonDefault' ],
	} );
	await page.evaluate( SELECT_FIRST );

	await expect( block ).toHaveClass( /gate-root/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable gate-label rich-text',
		'div.gate-helper',
		'div.gate-message',
		'select.gate-input',
		'svg.gate-chevron',
		'svg.gate-icon',
	] );
	await expect( sidebar.getByLabel( 'Size', { exact: true } ) ).toHaveCount(
		0
	);
	await expect(
		sidebar.getByRole( 'button', { name: 'Style', exact: true } )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Gate note.' ) ).toBeVisible();
} );

test( 'Password input', async ( { admin, editor, page, requestUtils } ) => {
	const sidebar = await openWith(
		{ admin, editor, page, requestUtils },
		`<!-- wp:awt/password-input {"label":"Password","warn":true,"warnText":"Weak","helperText":"Help"} /-->`
	);
	const block = editor.canvas.locator( '.wp-block-awt-password-input' );

	await expect( block ).toHaveClass( /cds--password-input-wrapper/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable cds--label rich-text',
		'div.cds--text-input__field-outer-wrapper',
		'div.cds--form__helper-text',
	] );
	await openPanel( sidebar, 'Help & validation' );
	await expect(
		sidebar.getByLabel( 'Warning', { exact: true } )
	).toHaveCount( 1 );

	await page.evaluate( ADD_FILTERS, {
		component: 'password-input',
		order: [ 'label', 'helper', 'message', 'control', 'toggle', 'icon' ],
		hide: [ 'size', 'warn', 'carbonDefault' ],
	} );
	await page.evaluate( SELECT_FIRST );
	await openPanel( sidebar, 'Help & validation' );

	await expect( block ).toHaveClass( /gate-root/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'label.block-editor-rich-text__editable gate-label rich-text',
		'div.gate-helper',
		'div.gate-message',
		'input.gate-input',
		'button.gate-toggle',
	] );
	for ( const label of [ 'Size', 'Warning' ] ) {
		await expect(
			sidebar.getByLabel( label, { exact: true } )
		).toHaveCount( 0 );
	}
	await expect( sidebar.getByText( 'Gate note.' ) ).toBeVisible();
} );

test( 'Checkbox', async ( { admin, editor, page, requestUtils } ) => {
	const sidebar = await openWith(
		{ admin, editor, page, requestUtils },
		`<!-- wp:awt/checkbox {"label":"I agree","invalid":true,"invalidText":"Bad","helperText":"Help"} /-->`
	);
	const block = editor.canvas.locator( '.wp-block-awt-checkbox' );

	await expect( block ).toHaveClass( /cds--checkbox-wrapper--invalid/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'input.cds--checkbox',
		'label.cds--checkbox-label',
		'div.cds--checkbox__validation-msg',
		'div.cds--form__helper-text',
	] );
	await expect(
		sidebar.getByLabel( 'Indeterminate (partially checked)' )
	).toHaveCount( 1 );

	await page.evaluate( ADD_FILTERS, {
		component: 'checkbox',
		order: [ 'message', 'helper', 'control', 'label' ],
		hide: [ 'indeterminate' ],
	} );
	await page.evaluate( SELECT_FIRST );

	await expect( block ).toHaveClass( /gate-root/ );
	expect( await block.evaluate( CHILDREN ) ).toEqual( [
		'div.gate-validation',
		'div.gate-helper-text',
		'input.gate-input',
		'label.gate-label',
	] );
	await expect(
		block.locator( '.gate-label > .gate-label-text' )
	).toHaveAttribute( 'contenteditable', 'true' );
	await expect(
		sidebar.getByLabel( 'Indeterminate (partially checked)' )
	).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Gate note.' ) ).toBeVisible();
} );
