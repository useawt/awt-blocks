import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	useInnerBlocksProps,
	InspectorControls,
	RichText,
} from '@wordpress/block-editor';
import {
	PanelBody,
	TextControl,
	SelectControl,
	ToggleControl,
	Notice,
} from '@wordpress/components';
import PremiumNotice from '../shared/premium-notice';
import LinkField from '../shared/link-field';

const TEMPLATE = [ [ 'core/paragraph', { content: 'Modal body content.' } ] ];

const TARGET_OPTIONS = [
	{ label: 'Same window', value: '' },
	{ label: 'New tab/window', value: '_blank' },
	{ label: 'Parent frame', value: '_parent' },
	{ label: 'Top frame', value: '_top' },
];

export default function Edit( { attributes, setAttributes } ) {
	// onClickFunction stays in block.json for round-trip of Premium-authored
	// content, but the editor only shows the Premium upsell (no control).
	const {
		id,
		heading,
		label,
		size,
		primaryAction,
		secondaryAction,
		danger,
		primaryHref,
		primaryTarget,
		primaryRel,
	} = attributes;
	// Editor-only preview wrapper. The front-end modal is display:none until
	// opened, so we render a dashed-border "preview frame" in the editor so
	// authors can see + edit the modal's content. The buttons/footer/header
	// inside use Carbon classes; loaded carbon.min.css styles them.
	const blockProps = useBlockProps( {
		className: 'awt-modal-preview',
		style: {
			border: '1px dashed var(--cds-border-strong, #8d8d8d)',
			padding: 'var(--cds-spacing-05, 1rem)',
			background: 'var(--cds-layer-01, #f4f4f4)',
		},
	} );
	const innerProps = useInnerBlocksProps(
		{ className: 'cds--modal-content' },
		{ template: TEMPLATE }
	);

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Modal', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<TextControl
						label={ __( 'Modal ID', 'awt-blocks' ) }
						help={ __(
							'Enter this ID in a Modal opener block to open the modal. A link to the page that ends in # and this ID opens it when the page loads.',
							'awt-blocks'
						) }
						value={ id }
						onChange={ ( v ) => setAttributes( { id: v } ) }
					/>
					<TextControl
						label={ __(
							'Optional label (above heading)',
							'awt-blocks'
						) }
						value={ label }
						onChange={ ( v ) => setAttributes( { label: v } ) }
					/>
					<SelectControl
						label={ __( 'Size', 'awt-blocks' ) }
						value={ size }
						options={ [
							{ label: 'sm', value: 'sm' },
							{ label: 'md', value: 'md' },
							{ label: 'lg', value: 'lg' },
							{ label: 'xs', value: 'xs' },
						] }
						onChange={ ( v ) => setAttributes( { size: v } ) }
					/>
					<TextControl
						label={ __( 'Primary action label', 'awt-blocks' ) }
						value={ primaryAction }
						onChange={ ( v ) =>
							setAttributes( { primaryAction: v } )
						}
					/>
					<TextControl
						label={ __( 'Secondary action label', 'awt-blocks' ) }
						help={ __(
							'Leave empty for a modal with only one button.',
							'awt-blocks'
						) }
						value={ secondaryAction }
						onChange={ ( v ) =>
							setAttributes( { secondaryAction: v } )
						}
					/>
					<ToggleControl
						label={ __( 'Danger styling', 'awt-blocks' ) }
						checked={ danger }
						onChange={ ( v ) => setAttributes( { danger: v } ) }
					/>
				</PanelBody>
				<PanelBody
					title={ __( 'Primary action link', 'awt-blocks' ) }
					initialOpen={ false }
				>
					<LinkField
						label={ __(
							'URL (turns the primary button into a link)',
							'awt-blocks'
						) }
						value={ primaryHref }
						onChange={ ( v ) =>
							setAttributes( { primaryHref: v } )
						}
					/>
					<SelectControl
						label={ __( 'Target', 'awt-blocks' ) }
						value={ primaryTarget }
						options={ TARGET_OPTIONS }
						onChange={ ( v ) =>
							setAttributes( { primaryTarget: v } )
						}
						disabled={ ! primaryHref }
					/>
					<TextControl
						label={ __( 'Link relationship', 'awt-blocks' ) }
						value={ primaryRel }
						onChange={ ( v ) => setAttributes( { primaryRel: v } ) }
						help={ __(
							'Optional. Sets the rel attribute. New-tab links already get “noopener noreferrer”.',
							'awt-blocks'
						) }
						disabled={ ! primaryHref }
					/>
				</PanelBody>
				<PanelBody
					title={ __(
						'When the primary button is clicked',
						'awt-blocks'
					) }
					initialOpen={ false }
				>
					<PremiumNotice
						feature="click-function"
						attributes={ attributes }
						setAttributes={ setAttributes }
						title={ __(
							'Run a JavaScript function',
							'awt-blocks'
						) }
						description={ __(
							'Call a JavaScript function by name when clicked.',
							'awt-blocks'
						) }
					/>
				</PanelBody>
			</InspectorControls>
			<div { ...blockProps }>
				<Notice status="info" isDismissible={ false }>
					{ __(
						'Editing preview. On your site, the modal stays hidden until a visitor opens it.',
						'awt-blocks'
					) }
				</Notice>
				{ label && (
					<p className="cds--modal-header__label">{ label }</p>
				) }
				<RichText
					identifier="heading"
					tagName="h2"
					className="cds--modal-header__heading"
					value={ heading }
					onChange={ ( v ) => setAttributes( { heading: v } ) }
					placeholder={ __( 'Modal heading', 'awt-blocks' ) }
					allowedFormats={ [] }
					disableLineBreaks
				/>
				<div { ...innerProps } />
				{ /* No labels, no footer: render.php leaves it out too. */ }
				{ ( secondaryAction.trim() || primaryAction.trim() ) && (
					<div className="cds--modal-footer">
						{ secondaryAction.trim() && (
							<button
								type="button"
								className="cds--btn cds--btn--secondary cds--btn--lg"
							>
								{ secondaryAction }
							</button>
						) }
						{ /* Blank label means no primary button, the same as the
						     secondary above and the same as render.php. Without
						     this the editor drew an empty blue rectangle for a
						     modal whose content carries its own submit button. */ }
						{ primaryAction.trim() &&
							( primaryHref ? (
								<a
									href={ primaryHref }
									className={ `cds--btn cds--btn--${
										danger ? 'danger' : 'primary'
									} cds--btn--lg cds--modal-primary-button` }
									onClick={ ( e ) => e.preventDefault() }
								>
									{ primaryAction }
								</a>
							) : (
								<button
									type="button"
									className={ `cds--btn cds--btn--${
										danger ? 'danger' : 'primary'
									} cds--btn--lg` }
								>
									{ primaryAction }
								</button>
							) ) }
					</div>
				) }
			</div>
		</>
	);
}
