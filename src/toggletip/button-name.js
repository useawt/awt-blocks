import { __, sprintf } from '@wordpress/i18n';
import plainText from '../shared/plain-text';

/**
 * The info button's name. It names what it explains, as render.php does: a
 * name the author typed is kept; the default gains the label.
 *
 * @param {string} ariaLabel The name in the settings.
 * @param {string} label     The toggletip's label.
 * @return {string} The name.
 */
export default function buttonName( ariaLabel, label ) {
	if ( ariaLabel && ariaLabel.trim() && ariaLabel !== 'More information' ) {
		return ariaLabel;
	}
	const text = plainText( label );
	return text
		? sprintf(
				/* translators: %s: the toggletip's label, for example "Storage limits". */
				__( 'More information: %s', 'awt-blocks' ),
				text
		  )
		: __( 'More information', 'awt-blocks' );
}
