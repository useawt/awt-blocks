/**
 * The "Invalid message" field in a form field's "Help & validation" panel,
 * shared by every field block that has one. It takes text only while Invalid
 * is on.
 *
 * It goes through the `awt.invalidMessageControl` filter (`@wordpress/hooks`)
 * with the block's name, attributes and setAttributes, so other code can
 * change it or put another control in its place.
 */

import { __ } from '@wordpress/i18n';
import { TextControl } from '@wordpress/components';
import { applyFilters } from '@wordpress/hooks';

export default function InvalidMessageControl( {
	name,
	attributes,
	setAttributes,
} ) {
	return applyFilters(
		'awt.invalidMessageControl',
		<TextControl
			label={ __( 'Invalid message', 'awt-blocks' ) }
			value={ attributes.invalidText }
			onChange={ ( v ) => setAttributes( { invalidText: v } ) }
			disabled={ ! attributes.invalid }
		/>,
		{ name, attributes, setAttributes }
	);
}
