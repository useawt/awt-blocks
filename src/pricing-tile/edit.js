import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	ToggleControl,
} from '@wordpress/components';
import LinkField from '../shared/link-field';

export default function Edit( { attributes, setAttributes } ) {
	const {
		tierName,
		price,
		pricePeriod,
		description,
		ctaText,
		ctaHref,
		ctaKind,
		featured,
		badge,
		selectable,
	} = attributes;

	const classes = [
		'awt-pricing-tile',
		featured ? 'awt-pricing-tile--featured' : '',
		selectable ? 'awt-pricing-tile--selectable' : '',
	]
		.filter( Boolean )
		.join( ' ' );

	const blockProps = useBlockProps( { className: classes } );

	return (
		<>
			<InspectorControls>
				<PanelBody title={ __( 'Pricing tile', 'awt-blocks' ) }>
					<ToggleControl
						label={ __( 'Featured', 'awt-blocks' ) }
						help={ __(
							'Adds an accent border and a slight lift. Usually one per row.',
							'awt-blocks'
						) }
						checked={ featured }
						onChange={ ( v ) => setAttributes( { featured: v } ) }
					/>
					<TextControl
						label={ __( 'Badge text', 'awt-blocks' ) }
						help={ __(
							'Optional. E.g. "Most popular", "Best value".',
							'awt-blocks'
						) }
						value={ badge }
						onChange={ ( v ) => setAttributes( { badge: v } ) }
					/>
					<ToggleControl
						label={ __( 'Selectable', 'awt-blocks' ) }
						help={ __(
							'Picking one tile clears the others. This is styling only: the choice is not saved or submitted.',
							'awt-blocks'
						) }
						checked={ selectable }
						onChange={ ( v ) => setAttributes( { selectable: v } ) }
					/>
					<TextControl
						label={ __( 'Price period', 'awt-blocks' ) }
						help={ __(
							'For example "/month" or "/year". Shows right after the price. Leave it empty for "Free" or "Custom" pricing.',
							'awt-blocks'
						) }
						value={ pricePeriod }
						onChange={ ( v ) =>
							setAttributes( { pricePeriod: v } )
						}
					/>
					<SelectControl
						label={ __( 'Button style', 'awt-blocks' ) }
						value={ ctaKind }
						options={ [
							{
								value: 'primary',
								label: __( 'Primary', 'awt-blocks' ),
							},
							{
								value: 'secondary',
								label: __( 'Secondary', 'awt-blocks' ),
							},
							{
								value: 'tertiary',
								label: __( 'Tertiary', 'awt-blocks' ),
							},
							{
								value: 'ghost',
								label: __( 'Ghost', 'awt-blocks' ),
							},
						] }
						onChange={ ( v ) => setAttributes( { ctaKind: v } ) }
					/>
					<LinkField
						label={ __( 'Button URL', 'awt-blocks' ) }
						value={ ctaHref }
						onChange={ ( v ) => setAttributes( { ctaHref: v } ) }
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				{ badge && (
					<div className="awt-pricing-tile__badge">{ badge }</div>
				) }
				<RichText
					identifier="tierName"
					tagName="h3"
					className="awt-pricing-tile__tier-name"
					value={ tierName }
					onChange={ ( v ) => setAttributes( { tierName: v } ) }
					placeholder={ __( 'Tier name', 'awt-blocks' ) }
					allowedFormats={ [] }
				/>
				<div className="awt-pricing-tile__price-row">
					<RichText
						identifier="price"
						tagName="span"
						className="awt-pricing-tile__price"
						value={ price }
						onChange={ ( v ) => setAttributes( { price: v } ) }
						placeholder={ __( 'Price (e.g. $49)', 'awt-blocks' ) }
						allowedFormats={ [] }
					/>
					{ pricePeriod && (
						<span className="awt-pricing-tile__price-period">
							{ pricePeriod }
						</span>
					) }
				</div>
				<RichText
					identifier="description"
					tagName="p"
					className="awt-pricing-tile__description"
					value={ description }
					onChange={ ( v ) => setAttributes( { description: v } ) }
					placeholder={ __(
						'Short description of this plan',
						'awt-blocks'
					) }
					allowedFormats={ [
						'core/bold',
						'core/italic',
						'core/link',
					] }
				/>
				{ /* Mirrors render.php → classes_for('button', {kind, size:'lg'}): kind + size
				     modifier + the cds--layout--size-lg the resolver emits, so the editor CTA
				     matches the published button exactly (editor previews stay Carbon-styled). */ }
				{ /* A click on the button text is for editing it, never for
				     following the link: the canvas is a document of its own, so
				     following `#` loaded the admin page into it and the editor
				     lost its canvas (found 2026-12-19). Every other block that
				     draws a link in the editor already did this. */ }
				<a
					className={ `cds--btn cds--btn--${ ctaKind } cds--btn--lg cds--layout--size-lg awt-pricing-tile__cta` }
					href={ ctaHref }
					onClick={ ( e ) => e.preventDefault() }
				>
					<RichText
						identifier="ctaText"
						tagName="span"
						value={ ctaText }
						onChange={ ( v ) => setAttributes( { ctaText: v } ) }
						placeholder={ __( 'Get started', 'awt-blocks' ) }
						allowedFormats={ [] }
					/>
				</a>
			</div>
		</>
	);
}
