/**
 * Another design system can draw the Modal and Modal opener editor previews
 * and choose their settings, as it can the Form's and Button's.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentOptions` can narrow or leave out a setting;
 * `awt.componentNotes` adds a note at the top of each panel;
 * `awt.componentPreview` can arrange the Modal's parts its own way, and change
 * or drop the frame around them. Without a filter the previews keep Carbon's
 * classes, markup and every setting.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/modal {"id":"gate","heading":"Delete it?","label":"Account","danger":true,"size":"lg"} -->
<!-- wp:paragraph --><p>Body.</p><!-- /wp:paragraph -->
<!-- /wp:awt/modal -->
<!-- wp:awt/inline-set --><!-- wp:awt/modal-opener {"text":"Open","modalId":"gate","kind":"tertiary","size":"sm"} /--><!-- /wp:awt/inline-set -->`;

// Select the modal or the opener; selecting a block draws it again.
const SELECT = ( name ) => {
	const { select, dispatch } = window.wp.data;
	const [ modal, set ] = select( 'core/block-editor' ).getBlocks();
	const block = name === 'modal' ? modal : set.innerBlocks[ 0 ];
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( block.clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/modal', ( classes, c, v ) => {
		if ( c !== 'modal' ) {
			return classes;
		}
		return (
			{
				'primary-button': `gate-primary gate-primary--${ !! v.danger }`,
				opener: `gate-opener--${ v.kind }-${ v.size }`,
			}[ v.element ] ?? ''
		);
	} );
	addFilter( 'awt.componentOptions', 'gate/modal', ( options, ctx ) => {
		if ( ctx.component === 'modal' ) {
			return ctx.setting === 'size'
				? options.filter( ( o ) => o.value === 'md' )
				: null;
		}
		if ( ctx.component === 'modal-opener' ) {
			return ctx.setting === 'kind'
				? options.filter( ( o ) => o.value === 'primary' )
				: null;
		}
		return options;
	} );
	addFilter( 'awt.componentNotes', 'gate/modal', ( notes, ctx ) =>
		[ 'modal', 'modal-opener' ].includes( ctx.component )
			? [ ...notes, { message: `Note for ${ ctx.component }.` } ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const { createElement: el, cloneElement } = window.wp.element;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/modal',
		( preview, ctx ) =>
			ctx.component === 'modal'
				? {
						layout: ( p ) => [
							el( 'div', { key: 'l' }, p.label ),
							el( 'div', { key: 'h' }, p.heading ),
							el( 'div', { key: 'c' }, p.content ),
							p.primary &&
								cloneElement( p.primary, {
									key: 'p',
									className: 'gate-cloned',
								} ),
							p.secondary &&
								cloneElement( p.secondary, { key: 's' } ),
						],
						style: null,
						className: 'gate-frame',
				  }
				: preview
	);
};

test( 'design system filters shape the Modal and Modal opener previews', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: modal design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const modal = editor.canvas.locator( '.wp-block-awt-modal' );
	const opener = editor.canvas.locator( '.wp-block-awt-modal-opener' );
	await modal.waitFor();
	const heading = modal.locator( 'h2' );
	const footer = modal.locator( ':scope > .cds--modal-footer' );
	// The modal's own two buttons, not the editor's in its content.
	const buttons = modal
		.locator( 'button' )
		.filter( { hasText: /^(Cancel|Continue)$/ } );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const field = ( label ) => sidebar.getByLabel( label, { exact: true } );
	const values = ( label ) =>
		field( label )
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) );
	const classOf = ( locator ) => locator.getAttribute( 'class' );
	const hasFrame = () =>
		modal.evaluate( ( n ) => n.style.cssText.includes( 'dashed' ) );
	const SETTINGS = [
		'Optional label (above heading)',
		'Primary action label',
		'Secondary action label',
		'Danger styling',
	];

	// Carbon, with no filter.
	await page.evaluate( SELECT, 'modal' );
	await expect( modal ).toHaveClass( /\bawt-modal-preview\b/ );
	expect( await hasFrame() ).toBe( true );
	await expect( modal.locator( '.cds--modal-header__label' ) ).toHaveText(
		'Account'
	);
	await expect( heading ).toHaveClass( /\bcds--modal-header__heading\b/ );
	await expect( modal.locator( '.cds--modal-content' ) ).toContainText(
		'Body.'
	);
	await expect( footer.locator( 'button' ) ).toHaveText( [
		'Cancel',
		'Continue',
	] );
	await expect( footer.locator( 'button' ).last() ).toHaveClass(
		/\bcds--btn--danger\b/
	);
	expect( await values( 'Size' ) ).toEqual( [ 'sm', 'md', 'lg', 'xs' ] );
	for ( const label of SETTINGS ) {
		await expect( field( label ) ).toBeVisible();
	}
	await page.evaluate( SELECT, 'opener' );
	await expect( opener ).toHaveClass(
		/\bcds--btn cds--btn--tertiary cds--btn--sm cds--layout--size-sm\b/
	);
	expect( await values( 'Kind' ) ).toHaveLength( 5 );
	expect( await values( 'Size' ) ).toHaveLength( 4 );

	await page.evaluate( ADD_FILTERS );

	// The modal: parts with no class, Size narrowed with the saved value kept,
	// the other settings left out, a note. Its ID stays.
	await page.evaluate( SELECT, 'modal' );
	await expect( modal.locator( '[class*="cds--modal"]' ) ).toHaveCount( 0 );
	await expect( buttons.last() ).toHaveClass(
		'gate-primary gate-primary--true'
	);
	expect( await classOf( buttons.first() ) ).toBeNull();
	expect( await values( 'Size' ) ).toEqual( [ 'md', 'lg' ] );
	for ( const label of SETTINGS ) {
		await expect( field( label ) ).toHaveCount( 0 );
	}
	await expect( field( 'Modal ID' ) ).toBeVisible();
	await expect(
		sidebar.getByText( 'Note for modal.', { exact: true } )
	).toBeVisible();

	// The opener.
	await page.evaluate( SELECT, 'opener' );
	await expect( opener ).toHaveClass( /\bgate-opener--tertiary-sm\b/ );
	await expect( opener ).not.toHaveClass( /cds--/ );
	expect( await values( 'Kind' ) ).toEqual( [ 'primary', 'tertiary' ] );
	await expect( field( 'Size' ) ).toHaveCount( 0 );
	await expect(
		sidebar.getByText( 'Note for modal-opener.', { exact: true } )
	).toBeVisible();

	// A preview of its own: no notice, the primary button first, no frame.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT, 'modal' );
	await expect( modal ).toHaveClass( /\bawt-modal-preview gate-frame\b/ );
	expect( await hasFrame() ).toBe( false );
	await expect( modal.locator( '.components-notice' ) ).toHaveCount( 0 );
	await expect( buttons ).toHaveText( [ 'Continue', 'Cancel' ] );
	await expect( buttons.first() ).toHaveClass( 'gate-cloned' );
	await expect( modal ).toContainText( 'Body.' );

	// The heading stays editable in a layout of its own.
	await heading.click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( ' Now' );
	expect(
		await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.attributes.heading
		)
	).toBe( 'Delete it? Now' );
} );
