/**
 * Another design system can draw the Form editor preview, as it can the Text
 * input's and the Radio button group's.
 *
 * `awt.classesFor` answers the form's, header's, title's and description's
 * classes, as `classes_for()` does on the published page
 * (src/shared/classes-for.js), with the block's attributes; a part may get
 * none. `awt.componentNotes` adds a note at the top of the Form panel.
 * `awt.componentPreview` can arrange the parts (title, description, fields)
 * its own way; a part not drawn is null. Without a filter the preview keeps
 * Carbon's classes and markup.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/form {"legend":"Contact us","description":"We answer in a day."} -->
<!-- wp:awt/text-input {"label":"Email","type":"email","name":"email"} /-->
<!-- /wp:awt/form -->
<!-- wp:awt/form -->
<!-- wp:awt/text-input {"label":"Name","name":"name"} /-->
<!-- /wp:awt/form -->`;

// Select the nth form; selecting a block draws it again.
const SELECT = ( index ) => {
	const { select, dispatch } = window.wp.data;
	const forms = select( 'core/block-editor' ).getBlocks();
	dispatch( 'core/block-editor' ).clearSelectedBlock();
	dispatch( 'core/block-editor' ).selectBlock( forms[ index ].clientId );
};

const ADD_FILTERS = () => {
	const { addFilter } = window.wp.hooks;
	window.gateMissing = [];
	addFilter( 'awt.classesFor', 'gate/form', ( classes, c, v ) => {
		if ( c !== 'form' ) {
			return classes;
		}
		if ( ! v.attributes ) {
			window.gateMissing.push( v.element || 'root' );
		}
		return v.element ? '' : 'gate-form';
	} );
	addFilter( 'awt.componentNotes', 'gate/form', ( notes, ctx ) =>
		ctx.component === 'form'
			? [ ...notes, { message: 'Form note.' } ]
			: notes
	);
};

// A fieldset with a legend, the description, then the fields.
const ADD_PREVIEW = () => {
	const el = window.wp.element.createElement;
	window.wp.hooks.addFilter(
		'awt.componentPreview',
		'gate/form',
		( preview, ctx ) =>
			ctx.component === 'form'
				? {
						layout: ( p ) =>
							el(
								'fieldset',
								{ className: 'gate-fieldset' },
								p.title &&
									el( 'legend', null, ctx.attributes.legend ),
								p.description,
								p.fields,
								el(
									'p',
									{ className: 'gate-parts' },
									`title:${ !! p.title } description:${ !! p.description }`
								)
							),
				  }
				: preview
	);
};

test( 'design system filters shape the Form preview', async ( {
	admin,
	editor,
	page,
	requestUtils,
} ) => {
	const created = await requestUtils.createPage( {
		title: 'gate: form design system filters',
		content: CONTENT,
		status: 'publish',
	} );
	await admin.editPost( created.id );
	const forms = editor.canvas.locator( 'form.wp-block-awt-form' );
	const form = forms.first();
	await form.waitFor();
	const header = form.locator( ':scope > div' ).first();
	const title = header.locator( 'h2' );
	const description = header.locator( 'p' );
	await editor.openDocumentSettingsSidebar();
	const sidebar = page.locator( '.block-editor-block-inspector' );

	// Carbon, with no filter.
	await page.evaluate( SELECT, 0 );
	await expect( form ).toHaveClass( /\bcds--form\b/ );
	await expect( header ).toHaveClass( 'cds--form__header' );
	await expect( title ).toHaveClass( 'cds--form__title' );
	await expect( title ).toHaveText( 'Contact us' );
	await expect( description ).toHaveClass( 'cds--form__description' );
	await expect( forms.nth( 1 ).locator( 'h2' ) ).toHaveCount( 0 );

	// Classes of its own, parts with none, with the block's attributes; a note.
	await page.evaluate( ADD_FILTERS );
	await page.evaluate( SELECT, 1 );
	await page.evaluate( SELECT, 0 );
	await expect( form ).toHaveClass( /\bgate-form\b/ );
	await expect( form ).not.toHaveClass( /cds--form/ );
	for ( const part of [ header, title, description ] ) {
		expect( await part.getAttribute( 'class' ) ).toBeNull();
	}
	expect( await page.evaluate( () => window.gateMissing ) ).toEqual( [] );
	await expect( sidebar.getByText( 'Form note.' ) ).toBeVisible();

	// A layout of its own: the parts it is given, null when not drawn, and
	// the fields still there to edit.
	await page.evaluate( ADD_PREVIEW );
	await page.evaluate( SELECT, 1 );
	await page.evaluate( SELECT, 0 );
	const fieldset = form.locator( ':scope > fieldset.gate-fieldset' );
	await expect( fieldset.locator( ':scope > legend' ) ).toHaveText(
		'Contact us'
	);
	await expect( fieldset.locator( ':scope > p' ).first() ).toHaveText(
		'We answer in a day.'
	);
	await expect( fieldset.locator( '.gate-parts' ) ).toHaveText(
		'title:true description:true'
	);
	await expect( form.locator( ':scope > div' ) ).toHaveCount( 0 );
	await expect( forms.nth( 1 ).locator( '.gate-parts' ) ).toHaveText(
		'title:false description:false'
	);
	const email = fieldset.getByRole( 'textbox', { name: 'Label' } ).first();
	await expect( fieldset.locator( '.wp-block-awt-text-input' ) ).toHaveCount(
		1
	);
	await email.click();
	await page.keyboard.press( 'End' );
	await page.keyboard.type( ' address' );
	expect(
		await page.evaluate(
			() =>
				window.wp.data.select( 'core/block-editor' ).getBlocks()[ 0 ]
					.innerBlocks[ 0 ].attributes.label
		)
	).toBe( 'Email address' );
} );
