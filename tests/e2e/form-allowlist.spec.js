/**
 * A form takes every field block.
 *
 * The form's allowed list named Text input, Checkbox, Radio button group,
 * Toggle, Button, Paragraph and Heading, so the editor refused to insert Text
 * area, Password input, Select or Dropdown into a form (found 2026-12-22), nor
 * a Tile group, whose tiles send a value like radio buttons (2026-12-26).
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
} );
