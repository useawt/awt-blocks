/**
 * A form takes every field block.
 *
 * The form's allowed list named Text input, Checkbox, Radio button group,
 * Toggle, Button, Paragraph and Heading, so the editor refused to insert Text
 * area, Password input, Select or Dropdown into a form (found 2026-12-22), nor
 * a Tile group, whose tiles send a value like radio buttons (2026-12-26), nor
 * a Details or a Toggletip, for help with a field (2026-12-27).
 *
 * A Details takes any block, so in a form it has a list of its own: another
 * form in it would end the outer one early.
 *
 * `canInsertBlockType` is the question the editor asks itself before it
 * allows an insert, a duplicate or a drag, so it is the property under test.
 * The last assertion is the control: the list still keeps out what does not
 * belong, or the others pass for the wrong reason.
 */

const { test, expect } = require( './fixtures' );

const CONTENT = `<!-- wp:awt/form {"ariaLabel":"Sign up"} --><!-- wp:awt/text-input {"label":"Email","name":"email"} /--><!-- /wp:awt/form -->`;

const FIELDS = [
	'awt/text-input',
	'awt/text-area',
	'awt/password-input',
	'awt/select',
	'awt/dropdown',
	'awt/checkbox',
	'awt/radio-button-group',
	'awt/tile-group',
	'awt/toggle',
	'awt/button',
	'awt/toggletip',
	'core/details',
];

// What the editor is asked, for the block the author is holding.
const CAN_INSERT = ( name ) => {
	const { select } = window.wp.data;
	const form = select( 'core/block-editor' )
		.getBlocks()
		.find( ( b ) => b.name === 'awt/form' );
	return select( 'core/block-editor' ).canInsertBlockType(
		name,
		form.clientId
	);
};

const DETAILS = ( summary, content = '' ) =>
	`<!-- wp:details --><details class="wp-block-details"><summary>${ summary }</summary>${ content }</details><!-- /wp:details -->`;

// The same question for a Details, found by its summary.
const CAN_INSERT_IN_DETAILS = ( [ names, summary ] ) => {
	const editor = window.wp.data.select( 'core/block-editor' );
	const id = editor
		.getClientIdsWithDescendants()
		.find(
			( clientId ) =>
				String(
					editor.getBlockAttributes( clientId )?.summary ?? ''
				) === summary
		);
	return Object.fromEntries(
		names.map( ( name ) => [ name, editor.canInsertBlockType( name, id ) ] )
	);
};

test.describe( 'Form allowed blocks', () => {
	test( 'awt/form takes every field block and still refuses a data table', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const created = await requestUtils.createPage( {
			title: 'Fields in a form',
			content: CONTENT,
			status: 'publish',
		} );

		await admin.editPost( created.id );
		await editor.canvas.locator( 'form.cds--form' ).first().waitFor();

		for ( const name of FIELDS ) {
			expect(
				await page.evaluate( CAN_INSERT, name ),
				`a form should accept ${ name }`
			).toBe( true );
		}

		expect(
			await page.evaluate( CAN_INSERT, 'awt/data-table' ),
			'a form should still refuse a data table'
		).toBe( false );
	} );

	test( 'a Details in a form takes text and fields, and no other form', async ( {
		admin,
		editor,
		page,
		requestUtils,
	} ) => {
		const created = await requestUtils.createPage( {
			title: 'Details in a form',
			content:
				`<!-- wp:awt/form {"ariaLabel":"Sign up"} -->${ DETAILS(
					'In the form',
					DETAILS( 'In another' )
				) }<!-- /wp:awt/form -->` + DETAILS( 'On its own' ),
			status: 'publish',
		} );
		await admin.editPost( created.id );
		await editor.canvas.getByText( 'On its own' ).waitFor();

		const text = [
			'core/paragraph',
			'core/list',
			'core/image',
			'awt/list',
			'awt/link',
		];
		const forms = [ 'awt/form', 'core/search', 'core/loginout' ];
		const names = [ ...FIELDS, ...text, ...forms, 'awt/accordion' ];
		const answers = ( refused ) =>
			Object.fromEntries(
				names.map( ( name ) => [ name, ! refused.includes( name ) ] )
			);

		for ( const summary of [ 'In the form', 'In another' ] ) {
			expect(
				await page.evaluate( CAN_INSERT_IN_DETAILS, [
					names,
					summary,
				] ),
				summary
			).toEqual( answers( [ ...forms, 'awt/accordion' ] ) );
		}
		// The control: elsewhere a Details takes any block, as WordPress has it.
		expect(
			await page.evaluate( CAN_INSERT_IN_DETAILS, [
				names,
				'On its own',
			] )
		).toEqual( answers( [] ) );
	} );
} );
