/**
 * Another design system can draw the Button's editor preview and name its
 * own docs and spacing.
 *
 * `awt.classesFor` answers the preview's classes, as `classes_for()` does on
 * the published page (src/shared/classes-for.js); `awt.componentPreview`
 * leaves the icon out or adds an element after the label;
 * `awt.componentDocs` and `awt.spacingScale` change the block card's docs
 * link and the Spacing panel (assets/global-block-controls.js). Without a
 * filter the preview keeps Carbon's classes.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/button {"text":"Start now","kind":"secondary","size":"md","iconName":"arrow--right"} /-->`;

const SELECT_BUTTON = () => {
	const { select, dispatch } = window.wp.data;
	const block = select( 'core/block-editor' ).getBlocks()[ 0 ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	const { createElement } = window.wp.element;
	addFilter( 'awt.classesFor', 'gate/ds', ( classes, component, v ) => {
		if ( component !== 'button' ) {
			return classes;
		}
		return v.element === 'icon'
			? 'gate-button__icon'
			: `gate-button gate-button--${ v.kind }`;
	} );
	addFilter( 'awt.componentPreview', 'gate/ds', ( parts, { component } ) =>
		component === 'button'
			? {
					icon: null,
					end: createElement( 'svg', {
						className: 'gate-button__end',
						'aria-hidden': 'true',
					} ),
			  }
			: parts
	);
	addFilter( 'awt.componentDocs', 'gate/ds', ( doc, { block } ) =>
		block === 'awt/button'
			? { label: 'Gate Button', url: 'https://example.com/button/' }
			: doc
	);
	addFilter( 'awt.spacingScale', 'gate/ds', ( scale ) => ( {
		options: [
			...scale.options.map( ( o ) => ( {
				value: o.value,
				label: `Step ${ o.value }`,
			} ) ),
			{ value: '99', label: 'Not a step' },
		],
		docs: null,
	} ) );
};

test( 'design system filters shape the Button preview, docs and spacing', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: design system preview filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const button = editor.canvas.locator( '.wp-block-awt-button' );
	await button.waitFor();
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter.
	await page.evaluate( SELECT_BUTTON );
	await expect( button ).toHaveClass( /\bcds--btn\b/ );
	await expect( button ).toHaveClass( /cds--btn--secondary/ );
	await expect( button ).toHaveClass( /cds--layout--size-md/ );
	await expect( button.locator( '.cds--btn__icon' ) ).toHaveCount( 1 );
	await expect(
		sidebar.getByRole( 'link', { name: /Carbon Button/ } )
	).toBeVisible();

	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT_BUTTON );

	// Classes from the filter, the icon left out, the end element added.
	await expect( button ).toHaveClass( /gate-button gate-button--secondary/ );
	await expect( button ).not.toHaveClass( /cds--btn/ );
	await expect( button.locator( '.cds--btn__icon' ) ).toHaveCount( 0 );
	await expect( button.locator( '.gate-button__icon' ) ).toHaveCount( 0 );
	await expect( button.locator( '.gate-button__end' ) ).toHaveCount( 1 );
	expect(
		await button.evaluate(
			( el ) => el.lastElementChild.getAttribute( 'class' ) || ''
		)
	).toContain( 'gate-button__end' );

	// The block card's docs link.
	await expect(
		sidebar.getByRole( 'link', { name: /Gate Button/ } )
	).toHaveAttribute( 'href', 'https://example.com/button/' );
	await expect(
		sidebar.getByRole( 'link', { name: /Carbon Button/ } )
	).toHaveCount( 0 );

	// The Spacing panel: new labels, an unknown step dropped, no docs link.
	await sidebar.getByRole( 'button', { name: 'Spacing' } ).click();
	const spaceBelow = sidebar.getByLabel( 'Space below' );
	await expect( spaceBelow ).toHaveValue( '05' );
	const labels = await spaceBelow.locator( 'option' ).allTextContents();
	expect( labels ).toHaveLength( 13 );
	expect( labels[ 4 ] ).toBe( 'Step 05' );
	expect( labels ).not.toContain( 'Not a step' );
	await expect(
		sidebar.getByRole( 'link', { name: /Carbon spacing/ } )
	).toHaveCount( 0 );
} );
