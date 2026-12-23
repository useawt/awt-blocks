/**
 * What a label setting falls back to when the author empties it, for the
 * setting's hint and the editor preview.
 *
 * It is the block's own word, translated. Other code can register the block
 * with another default for the attribute; that one is used as it is.
 */

import { getBlockType } from '@wordpress/blocks';

/**
 * The default for one label attribute.
 *
 * @param {Object} metadata   The block's block.json.
 * @param {string} attribute  Attribute name, such as 'copyLabel'.
 * @param {string} translated The block.json default, translated.
 * @return {string} The label.
 */
export default function defaultLabel( metadata, attribute, translated ) {
	const registered = getBlockType( metadata.name )?.attributes?.[ attribute ]
		?.default;
	return registered && registered !== metadata.attributes[ attribute ].default
		? registered
		: translated;
}
