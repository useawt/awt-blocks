import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
} from '@wordpress/block-editor';
import { PanelBody, TextControl, ToggleControl } from '@wordpress/components';
import classesFor from '../shared/classes-for';
import { componentOptions, ComponentNotes } from '../shared/component-settings';

const TEMPLATE = [
	[ 'awt/breadcrumb-item', { text: 'Home', href: '/' } ],
	[ 'awt/breadcrumb-item', { text: 'Section', href: '#' } ],
	[ 'awt/breadcrumb-item', { text: 'Current page', isCurrentPage: true } ],
];

export default function Edit( { attributes, setAttributes } ) {
	const { noTrailingSlash, ariaLabel } = attributes;
	// The toggle this sidebar shows, after the `awt.componentOptions` filter
	// (src/shared/component-settings.js); `null` leaves it out.
	const showNoTrailingSlash =
		componentOptions(
			'breadcrumb',
			'noTrailingSlash',
			true,
			attributes
		) !== null;

	// The preview asks the active design system for its classes, with the
	// variants render.php passes (src/shared/classes-for.js).
	const blockProps = useBlockProps( {
		className:
			classesFor( 'breadcrumb', {
				noTrailingSlash: !! noTrailingSlash,
			} ) || undefined,
		'aria-label': ariaLabel || 'Breadcrumbs',
	} );
	const innerProps = useInnerBlocksProps(
		{
			className:
				classesFor( 'breadcrumb', { element: 'list' } ) || undefined,
		},
		{
			template: TEMPLATE,
			allowedBlocks: [ 'awt/breadcrumb-item' ],
			orientation: 'horizontal',
		}
	);

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Breadcrumb', 'awt-blocks' ) }>
					<ComponentNotes
						component="breadcrumb"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<TextControl
						label={ __(
							'Accessible name (aria-label)',
							'awt-blocks'
						) }
						value={ ariaLabel }
						onChange={ ( v ) => setAttributes( { ariaLabel: v } ) }
					/>
					{ showNoTrailingSlash && (
						<ToggleControl
							label={ __( 'No trailing slash', 'awt-blocks' ) }
							checked={ noTrailingSlash }
							onChange={ ( v ) =>
								setAttributes( { noTrailingSlash: v } )
							}
						/>
					) }
				</PanelBody>
			</InspectorControls>
			<nav { ...blockProps }>
				<ol { ...innerProps } />
			</nav>
		</>
	);
}
