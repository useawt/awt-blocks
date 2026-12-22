import { __ } from '@wordpress/i18n';
import {
	useBlockProps,
	InspectorControls,
	MediaUpload,
	MediaUploadCheck,
} from '@wordpress/block-editor';
import {
	PanelBody,
	SelectControl,
	TextControl,
	Button,
} from '@wordpress/components';
import LinkField from '../shared/link-field';
import classesFor from '../shared/classes-for';
import { ComponentNotes } from '../shared/component-settings';
import { applyFilters } from '@wordpress/hooks';

// Empty-string value is the "inherit from AWT Settings → Identity" choice —
// render.php's precedence chain is: per-block kind → theme default brandMode →
// 'auto'. An explicit kind pins THIS instance; leaving it empty lets the
// site-wide default flow through.
const KIND_OPTIONS = [
	{
		value: '',
		label: __( 'Use site default (from AWT Settings)', 'awt-blocks' ),
	},
	{ value: 'text-only', label: __( 'Text only', 'awt-blocks' ) },
	{
		value: 'text-with-prefix',
		label: __( 'Text with prefix', 'awt-blocks' ),
	},
	{ value: 'logo-only', label: __( 'Logo only', 'awt-blocks' ) },
	{ value: 'logo-with-text', label: __( 'Logo with text', 'awt-blocks' ) },
	{
		value: 'logo-with-text-and-prefix',
		label: __( 'Logo with text and prefix', 'awt-blocks' ),
	},
];

const ALT_HINT = [
	__( 'Good logo alt text:', 'awt-blocks' ),
	__( '• Include the brand name', 'awt-blocks' ),
	__( '• Say if it links home (e.g., "Acme, home page")', 'awt-blocks' ),
	__(
		'• Don\'t add "image" or "logo". Screen readers already say it is an image',
		'awt-blocks'
	),
	__( '• Keep it short, under about 100 characters', 'awt-blocks' ),
].join( '\n' );

export default function Edit( { attributes, setAttributes } ) {
	const { kind, prefix, siteTitle, logoUrl, logoUrlDark, logoAlt, href } =
		attributes;

	// Resolve against AWT Settings (mirrors render.php) so the editor preview
	// reflects the configured brand mode / logo / prefix / title when this
	// instance leaves them blank ("use site default").
	const awt = ( typeof window !== 'undefined' && window.awtSettings ) || {};
	const rawKind = kind || awt.brandMode || 'auto';
	const effPrefix = prefix || awt.prefix || '';
	const effTitle = siteTitle || awt.siteTitle || '';
	const effAlt = logoAlt || awt.logoAlt || '';
	const effLogoLight = logoUrl || awt.logoUrl || '';
	const effLogoDark = logoUrlDark || awt.logoUrlDark || '';

	// Mirror render.php's 'auto' resolution: the default brand mode shows
	// whatever has been set — the logo once there is one, the prefix once there
	// is one. Resolved from the effective values so a logo set on this block
	// alone still shows.
	const isAuto = rawKind === 'auto';
	let effKind = rawKind;
	if ( isAuto ) {
		if ( effLogoLight ) {
			effKind = effPrefix
				? 'logo-with-text-and-prefix'
				: 'logo-with-text';
		} else {
			effKind = effPrefix ? 'text-with-prefix' : 'text-only';
		}
	}
	// Mirror render.php: when a distinct dark logo is configured, emit BOTH
	// imgs with the --light / --dark classes and let theme.css swap them based
	// on the header's scope (cds--g90/g100) or the page color scheme — exactly
	// as the front end does. That's why a dark header shows the dark logo
	// without the editor having to guess the scheme.
	const hasDualLogos =
		effLogoLight && effLogoDark && effLogoDark !== effLogoLight;

	const showLogo = [
		'logo-only',
		'logo-with-text',
		'logo-with-text-and-prefix',
	].includes( effKind );
	const showText = effKind !== 'logo-only';
	const showPrefix = [
		'text-with-prefix',
		'logo-with-text-and-prefix',
	].includes( effKind );

	// In automatic mode the logo + prefix fields are what *decide* whether those
	// parts render, so their controls have to stay reachable while still empty —
	// otherwise there is no way to fill them in. The preview keeps using
	// showLogo / showPrefix, which describe what actually renders.
	const offerLogoFields = showLogo || isAuto;
	const offerPrefixField = showPrefix || isAuto;

	// Mirror render.php: tag the brand when it actually renders a logo image, so
	// theme.css hides the title/prefix on mobile only for logo brands (text-only
	// brands keep their title on mobile).
	const hasLogo = showLogo && !! effLogoLight;
	const blockProps = useBlockProps( {
		className:
			classesFor( 'header-brand' ) +
			' awt-header-brand-preview' +
			( hasLogo ? ' awt-brand--has-logo' : '' ),
	} );

	// The preview's parts, each null when not drawn, and free's own
	// arrangement of them: the link itself, carrying the block's props. Every
	// class comes from the active design system (src/shared/classes-for.js).
	// Another design system can draw the same parts its own way through
	// `awt.componentPreview`; its layout gets the block props and the link's
	// props too, since it draws the root.
	let logo = null;
	if ( showLogo && effLogoLight ) {
		logo = hasDualLogos ? (
			<>
				<img
					className={ classesFor( 'header-brand', {
						element: 'logo-light',
					} ) }
					src={ effLogoLight }
					alt={ effAlt }
				/>
				<img
					className={ classesFor( 'header-brand', {
						element: 'logo-dark',
					} ) }
					src={ effLogoDark }
					alt={ effAlt }
				/>
			</>
		) : (
			<img
				className={ classesFor( 'header-brand', { element: 'logo' } ) }
				src={ effLogoLight }
				alt={ effAlt }
			/>
		);
	}
	const parts = {
		logo,
		prefix:
			showPrefix && effPrefix ? (
				<span
					className={ classesFor( 'header-brand', {
						element: 'prefix',
					} ) }
				>
					{ effPrefix }&nbsp;
				</span>
			) : null,
		text: showText ? (
			<span
				className={ classesFor( 'header-brand', {
					element: 'name-text',
				} ) }
			>
				{ effTitle || __( '(Site title)', 'awt-blocks' ) }
			</span>
		) : null,
	};
	const linkHref = href || '/';
	const linkProps = {
		href: linkHref,
		onClick: ( e ) => e.preventDefault(),
	};
	const ownLayout = ( p, { blockProps: props } ) => (
		// No inline sizing: the rule lives in theme.css `.cds--header__logo`,
		// so editor and published get the same constraint via CSS.
		<a { ...props } { ...linkProps }>
			{ p.logo }
			{ p.prefix }
			{ p.text }
		</a>
	);
	const preview = applyFilters(
		'awt.componentPreview',
		{ layout: ownLayout },
		{ component: 'header-brand', attributes }
	);
	const layout =
		preview && typeof preview.layout === 'function'
			? preview.layout
			: ownLayout;

	return (
		<>
			<InspectorControls>
				<PanelBody
					title={ __( 'Header brand', 'awt-blocks' ) }
					initialOpen={ true }
				>
					<ComponentNotes
						component="header-brand"
						attributes={ attributes }
						setAttributes={ setAttributes }
					/>
					<SelectControl
						label={ __( 'Brand mode', 'awt-blocks' ) }
						help={
							isAuto
								? __(
										'Shows your logo and prefix if set, otherwise the site title.',
										'awt-blocks'
								  )
								: undefined
						}
						value={ kind }
						options={ KIND_OPTIONS }
						onChange={ ( value ) =>
							setAttributes( { kind: value } )
						}
					/>
					{ showText && (
						<TextControl
							label={ __( 'Site title override', 'awt-blocks' ) }
							help={ __(
								'Leave blank to use the WordPress site title.',
								'awt-blocks'
							) }
							value={ siteTitle }
							onChange={ ( value ) =>
								setAttributes( { siteTitle: value } )
							}
						/>
					) }
					{ offerPrefixField && (
						<TextControl
							label={ __( 'Prefix (e.g., "IBM")', 'awt-blocks' ) }
							value={ prefix }
							onChange={ ( value ) =>
								setAttributes( { prefix: value } )
							}
						/>
					) }
					{ offerLogoFields && (
						<>
							<MediaUploadCheck>
								<MediaUpload
									onSelect={ ( media ) =>
										setAttributes( {
											logoUrl: media.url,
											logoAlt: logoAlt || media.alt || '',
										} )
									}
									allowedTypes={ [ 'image' ] }
									render={ ( { open } ) => (
										<Button
											variant="secondary"
											onClick={ open }
										>
											{ logoUrl
												? __(
														'Replace logo',
														'awt-blocks'
												  )
												: __(
														'Upload logo',
														'awt-blocks'
												  ) }
										</Button>
									) }
								/>
							</MediaUploadCheck>
							{ logoUrl && (
								<>
									<TextControl
										label={ __(
											'Logo alt text',
											'awt-blocks'
										) }
										help={ ALT_HINT }
										value={ logoAlt }
										onChange={ ( value ) =>
											setAttributes( { logoAlt: value } )
										}
									/>
									<Button
										variant="tertiary"
										onClick={ () =>
											setAttributes( {
												logoUrl: '',
												logoAlt: '',
											} )
										}
									>
										{ __( 'Remove logo', 'awt-blocks' ) }
									</Button>
								</>
							) }
						</>
					) }
					<LinkField
						label={ __( 'Link target', 'awt-blocks' ) }
						value={ href }
						onChange={ ( value ) =>
							setAttributes( { href: value } )
						}
					/>
				</PanelBody>
			</InspectorControls>
			{ layout( parts, { blockProps, href: linkHref, linkProps } ) }
		</>
	);
}
