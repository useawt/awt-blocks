/**
 * The button in a Pricing tile and the link in a Testimonial look like the
 * Button and Link blocks, whichever design system is active.
 *
 * Both previews named Carbon's classes, so another design system showed its
 * own button on the page and Carbon's in the editor. They ask
 * `awt.classesFor` now, for `button` and `link`; the Pricing tile's Button
 * style offers the kinds the Button block does after `awt.componentOptions`.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/pricing-tile {"tierName":"Pro","ctaText":"Buy","ctaHref":"/buy","ctaKind":"tertiary"} /-->
<!-- wp:awt/testimonial {"quote":"Good.","authorName":"Ada","href":"/story","iconName":"arrow--right"} /-->`;

const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const { clientId } = select( 'core/block-editor' ).getBlocks()[ index ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( clientId );
};

test( 'the pricing button and the testimonial link follow the filters', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: pricing and testimonial design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const button = editor.canvas.locator( '.awt-pricing-tile__cta' );
	const link = editor.canvas.locator( '.awt-testimonial__source-link' );
	await button.waitFor();
	await editor.openDocumentSettingsSidebar();
	const kind = page.getByLabel( 'Button style', { exact: true } );

	// Carbon, with no filter.
	await expect( button ).toHaveClass(
		'cds--btn cds--btn--tertiary cds--btn--lg cds--layout--size-lg awt-pricing-tile__cta'
	);
	await expect( link ).toHaveClass( /(^| )cds--link( |$)/ );
	await expect( link.locator( '> span' ) ).toHaveClass( 'cds--link__icon' );
	await page.evaluate( SELECT, 0 );
	await expect( kind.locator( 'option' ) ).toHaveCount( 4 );

	await page.evaluate( () => {
		const { addFilter } = window.wp.hooks;
		addFilter( 'awt.classesFor', 'gate/both', ( classes, c, v ) =>
			[ 'button', 'link' ].includes( c )
				? `gate-${ c }-${ v.element || v.kind || 'root' }`
				: classes
		);
		addFilter( 'awt.componentOptions', 'gate/both', ( options, ctx ) =>
			ctx.component === 'button' && ctx.setting === 'kind'
				? [
						{ label: 'Gate main', value: 'primary' },
						{ label: 'Gate start', value: 'start' },
				  ]
				: options
		);
	} );
	await page.evaluate( SELECT, 1 );
	await expect( link ).toHaveClass(
		'awt-testimonial__source-link gate-link-root'
	);
	await expect( link.locator( '> span' ) ).toHaveClass( 'gate-link-icon' );
	await page.evaluate( SELECT, 0 );
	await expect( button ).toHaveClass(
		'gate-button-tertiary awt-pricing-tile__cta'
	);
	// With the filter's label. A kind the page would print as Primary is not
	// offered, and the saved one stays in the list.
	await expect( kind ).toHaveValue( 'tertiary' );
	await expect( kind.locator( 'option' ) ).toHaveText( [
		'Gate main',
		'Tertiary',
	] );
} );
