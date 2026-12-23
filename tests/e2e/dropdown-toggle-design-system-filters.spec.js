/**
 * Another design system can draw the Dropdown and Toggle editor previews and
 * choose their settings, as it can Select's and Checkbox's.
 *
 * `awt.classesFor` answers every class, as `classes_for()` does on the
 * published page (src/shared/classes-for.js); a part may get none.
 * `awt.componentOptions` can narrow or rename Size and leave out the
 * Dropdown's Style panel and the Toggle's state labels (the State labels
 * panel goes with both). `awt.componentNotes` adds a note at the top of each
 * block's panel. `awt.componentPreview` can arrange the parts its own way:
 * the Dropdown's `control` replaced by a select, and the Toggle's `label`
 * given only its `text` through cloneElement, keeping its click handling.
 * Without a filter the previews keep Carbon's classes, markup and settings.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/dropdown {"label":"Country","placeholder":"Choose","invalid":true,"invalidText":"Pick one","helperText":"We ship there."} /-->
<!-- wp:awt/toggle {"label":"Alerts","labelA":"No","labelB":"Yes"} /-->`;

// Select the nth block; selecting a block draws it again.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const blocks = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( blocks[ index ].clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	addFilter( 'awt.classesFor', 'gate/fields', ( classes, c, v ) => {
		if ( c === 'dropdown' ) {
			return v.element ? '' : 'gate-dropdown';
		}
		if ( c === 'toggle' ) {
			return v.element ? '' : 'gate-toggle';
		}
		return classes;
	} );
	addFilter( 'awt.componentOptions', 'gate/fields', ( options, ctx ) => {
		if ( ctx.component === 'dropdown' && ctx.setting === 'size' ) {
			return options.filter( ( o ) => o.value === 'md' );
		}
		if ( ctx.component === 'dropdown' && ctx.setting === 'carbonDefault' ) {
			return null;
		}
		if ( ctx.component === 'toggle' && ctx.setting === 'size' ) {
			return options.map( ( o ) => ( {
				...o,
				label: `Size ${ o.value }`,
			} ) );
		}
		if (
			ctx.component === 'toggle' &&
			[ 'labelA', 'labelB' ].includes( ctx.setting )
		) {
			return null;
		}
		return options;
	} );
	addFilter( 'awt.componentNotes', 'gate/fields', ( notes, ctx ) =>
		[ 'dropdown', 'toggle' ].includes( ctx.component )
			? [ ...notes, { message: `Note for ${ ctx.component }.` } ]
			: notes
	);
};

const ADD_PREVIEW = () => {
	const { createElement: el, cloneElement } = window.wp.element;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/fields',
		( preview, ctx ) => {
			if ( ctx.component === 'dropdown' ) {
				return {
					layout: ( p ) => [
						el( 'div', { key: 'l' }, p.label ),
						el(
							'select',
							{ key: 's', className: 'gate-select' },
							el( 'option', null, 'Choose' )
						),
						el( 'div', { key: 'm' }, p.message ),
						el( 'div', { key: 'h' }, p.helper ),
					],
				};
			}
			if ( ctx.component === 'toggle' ) {
				return {
					layout: ( p ) => [
						el( 'span', { key: 'c' }, p.control ),
						cloneElement(
							p.label,
							{ key: 'l', className: 'gate-label' },
							p.text
						),
					],
				};
			}
			return preview;
		}
	);
};

test( 'design system filters shape the Dropdown and Toggle previews and settings', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: dropdown and toggle design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const dropdown = editor.canvas.locator( '.wp-block-awt-dropdown' );
	const toggle = editor.canvas.locator( '.wp-block-awt-toggle' );
	await dropdown.waitFor();
	const ddLabel = dropdown.locator( ':scope > label' );
	const listBox = dropdown.locator( ':scope > div[data-invalid]' );
	const trigger = listBox.locator( 'button' );
	const message = dropdown.locator( ':scope > div' ).nth( 1 );
	const helper = dropdown.locator( ':scope > div' ).nth( 2 );
	const toggleRoot = toggle.locator( ':scope > div' );
	const toggleLabel = toggleRoot.locator( 'label' );
	const toggleText = toggleLabel.locator( '[contenteditable]' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );
	const panelTitle = ( name ) =>
		sidebar.getByRole( 'button', { name, exact: true } );
	const classOf = ( locator ) => locator.getAttribute( 'class' );

	// Carbon, with no filter.
	await page.evaluate( SELECT, 0 );
	await expect( dropdown ).toHaveClass( /\bcds--dropdown__wrapper\b/ );
	await expect( ddLabel ).toHaveClass( /\bcds--label\b/ );
	await expect( listBox ).toHaveClass(
		/\bcds--dropdown\b.*\bcds--dropdown--invalid\b/
	);
	await expect( trigger ).toHaveClass( 'cds--list-box__field' );
	await expect( message ).toHaveClass( 'cds--form-requirement' );
	await expect( helper ).toHaveClass( 'cds--form__helper-text' );
	await expect( sidebar.getByLabel( 'Size', { exact: true } ) ).toBeVisible();
	await expect( panelTitle( 'Style' ) ).toBeVisible();
	await page.evaluate( SELECT, 1 );
	await expect( toggleRoot ).toHaveClass( 'cds--toggle' );
	await expect( toggleLabel ).toHaveClass( 'cds--toggle__label' );
	await expect( toggleLabel.locator( '.cds--toggle__switch' ) ).toHaveCount(
		1
	);
	await expect( panelTitle( 'State labels' ) ).toBeVisible();

	await page.evaluate( ADD_FILTERS );

	// Dropdown: classes of its own, parts with none, Size narrowed, the
	// Style panel left out, a note.
	await page.evaluate( SELECT, 1 );
	await page.evaluate( SELECT, 0 );
	await expect( dropdown ).toHaveClass( /\bgate-dropdown\b/ );
	await expect( dropdown ).not.toHaveClass( /cds--dropdown/ );
	for ( const part of [ listBox, trigger, message, helper ] ) {
		expect( await classOf( part ) ).toBeNull();
	}
	await expect( ddLabel ).not.toHaveClass( /cds--/ );
	expect(
		await sidebar
			.getByLabel( 'Size', { exact: true } )
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.value ) )
	).toEqual( [ 'md' ] );
	await expect( panelTitle( 'Style' ) ).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Note for dropdown.' ) ).toBeVisible();

	// Toggle: the root class on the div inside the block's wrapper, Size
	// renamed, no State labels panel, a note.
	await page.evaluate( SELECT, 1 );
	await expect( toggleRoot ).toHaveClass( 'gate-toggle' );
	expect( await classOf( toggleLabel ) ).toBeNull();
	expect(
		await sidebar
			.getByLabel( 'Size', { exact: true } )
			.locator( 'option' )
			.evaluateAll( ( os ) => os.map( ( o ) => o.textContent ) )
	).toEqual( [ 'Size sm', 'Size md' ] );
	await expect( panelTitle( 'State labels' ) ).toHaveCount( 0 );
	await expect( sidebar.getByText( 'Note for toggle.' ) ).toBeVisible();

	// Previews of their own.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT, 0 );
	await page.evaluate( SELECT, 1 );
	await expect( dropdown.locator( 'select.gate-select' ) ).toHaveCount( 1 );
	await expect( dropdown.locator( '[data-invalid]' ) ).toHaveCount( 0 );
	await expect( dropdown ).toContainText( 'Pick one' );
	await expect( dropdown ).toContainText( 'We ship there.' );
	const gateLabel = toggleRoot.locator( 'label.gate-label' );
	await expect( gateLabel ).toHaveCount( 1 );
	await expect( gateLabel.locator( '[contenteditable]' ) ).toHaveCount( 1 );
	await expect( toggleRoot.locator( '[role="switch"]' ) ).toHaveCount( 1 );
	await expect( gateLabel.locator( 'span[aria-hidden]' ) ).toHaveCount( 0 );

	// The label keeps its click handling: a click puts the cursor in the
	// text, and typing changes the label.
	await gateLabel.locator( '[contenteditable]' ).click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( ' on' );
	expect(
		await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 1 ]
					.attributes.label
		)
	).toBe( 'Alerts on' );
	await expect( toggleText ).toHaveCount( 1 );

	// Dropdown label stays editable in a layout of its own.
	await dropdown.locator( '[contenteditable]' ).click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( ' list' );
	expect(
		await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.attributes.label
		)
	).toBe( 'Country list' );
} );
