/**
 * Other code can narrow the Button's settings and add notes to its sidebar.
 *
 * `awt.componentOptions` narrows a select's choices or leaves a control out;
 * `awt.componentNotes` adds notices, with a button that sets attributes
 * (src/shared/component-settings.js). A select keeps showing a saved value
 * that is not among its choices, so the block never looks changed, and a
 * kind Carbon does not have previews as primary, as it renders.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/button {"text":"Tertiary one","kind":"tertiary","size":"md"} /--><!-- wp:awt/button {"text":"Foreign one","kind":"start"} /-->`;

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter(
		'awt.componentOptions',
		'gate/narrow',
		( options, { component, setting } ) => {
			if ( component !== 'button' ) {
				return options;
			}
			if ( setting === 'kind' ) {
				return [
					{ label: 'Primary', value: 'primary' },
					{ label: 'Secondary', value: 'secondary' },
				];
			}
			return [ 'size', 'isExpressive', 'icon' ].includes( setting )
				? null
				: options;
		}
	);
	addFilter(
		'awt.componentNotes',
		'gate/notes',
		( notes, { component, attributes } ) =>
			component === 'button' && attributes.kind === 'tertiary'
				? [
						...notes,
						{
							status: 'warning',
							message: 'Tertiary shows as Secondary here.',
							action: {
								label: 'Change to Secondary',
								attributes: { kind: 'secondary' },
							},
						},
				  ]
				: notes
	);
};

const SELECT_BUTTON = ( text ) => {
	const { select, dispatch } = window.wp.data;
	const block = select( 'core/block-editor' )
		.getBlocks()
		.find( ( b ) => b.attributes.text === text );
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
	return block.clientId;
};

const KIND_OF = ( clientId ) =>
	window.wp.data.select( 'core/block-editor' ).getBlockAttributes( clientId )
		.kind;

test( 'Button settings follow awt.componentOptions and awt.componentNotes', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: component settings filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	await editor.canvas.locator( '.wp-block-awt-button' ).first().waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// No filter: the block's own controls.
	await page.evaluate( SELECT_BUTTON, 'Tertiary one' );
	await expect( sidebar.getByLabel( 'Size', { exact: true } ) ).toBeVisible();
	await expect(
		sidebar.getByRole( 'button', { name: 'Icon', exact: true } )
	).toBeVisible();

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT_BUTTON, 'Foreign one' );
	const tertiary = await page.evaluate( SELECT_BUTTON, 'Tertiary one' );

	// The narrowed kinds, plus the saved one with its own label.
	const kind = sidebar.getByLabel( 'Kind', { exact: true } );
	await expect( kind ).toHaveValue( 'tertiary' );
	await expect( kind.locator( 'option' ) ).toHaveText( [
		'Primary',
		'Secondary',
		'Tertiary',
	] );
	// Left out.
	await expect( sidebar.getByLabel( 'Size', { exact: true } ) ).toHaveCount(
		0
	);
	await expect( sidebar.getByLabel( 'Expressive text size' ) ).toHaveCount(
		0
	);
	await expect(
		sidebar.getByRole( 'button', { name: 'Icon', exact: true } )
	).toHaveCount( 0 );
	// Nothing saved changed.
	expect( await page.evaluate( KIND_OF, tertiary ) ).toBe( 'tertiary' );

	// The note, and its button.
	await expect(
		sidebar.getByText( 'Tertiary shows as Secondary here.' )
	).toBeVisible();
	await sidebar
		.getByRole( 'button', { name: 'Change to Secondary' } )
		.click();
	expect( await page.evaluate( KIND_OF, tertiary ) ).toBe( 'secondary' );
	await expect(
		sidebar.getByText( 'Tertiary shows as Secondary here.' )
	).toHaveCount( 0 );
	await expect( kind.locator( 'option' ) ).toHaveText( [
		'Primary',
		'Secondary',
	] );

	// A kind Carbon does not have: kept in the list, previewed as primary.
	const foreign = await page.evaluate( SELECT_BUTTON, 'Foreign one' );
	await expect( kind ).toHaveValue( 'start' );
	expect( await page.evaluate( KIND_OF, foreign ) ).toBe( 'start' );
	const preview = editor.canvas.locator( '.wp-block-awt-button', {
		hasText: 'Foreign one',
	} );
	await expect( preview ).toHaveClass( /cds--btn--primary/ );
	await expect( preview ).not.toHaveClass( /cds--btn--start/ );
} );
