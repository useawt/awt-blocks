/**
 * AWT global block controls (editor only).
 *
 * Injects two cross-cutting affordances into AWT blocks without editing each
 * block's edit.js:
 *
 *   1. A "Spacing" inspector panel — a Carbon spacing-token select
 *      (spacing-01 … spacing-13, default 05) that sets the block's BOTTOM
 *      margin, with a link to the Carbon spacing docs underneath. Applies to
 *      top-level, non-UI-shell blocks.
 *   2. A link to the matching Carbon component's documentation, rendered
 *      directly under the block-card description (top of the inspector), for
 *      any block that maps to a real Carbon component.
 *
 * Both go through filters, so another design system can name its own:
 * `awt.componentDocs( { label, url } | null, { block } )` for the link, and
 * `awt.spacingScale( { options, docs }, { block, mode } )` for the Spacing
 * panel's choices and its docs link (`docs` null leaves the link out). The
 * choices' values are the spacing steps the server understands ('01' to
 * '13', and '' for none on core blocks); only their labels may change.
 *
 * The `awtSpacing` ATTRIBUTE is registered server-side (register_block_type_args,
 * see global-controls.php). This file only supplies the editor UI + the canvas
 * spacing class; global-controls.php applies the matching class on the front end.
 *
 * Hand-authored (no JSX / build step) — uses wp.* globals via createElement.
 * @param {Object} wp The global wp object.
 */
( function ( wp ) {
	if ( ! wp || ! wp.hooks || ! wp.element || ! wp.blocks ) {
		return;
	}

	const addFilter = wp.hooks.addFilter;
	const applyFilters = wp.hooks.applyFilters;
	const el = wp.element.createElement;
	const Fragment = wp.element.Fragment;
	const InspectorControls = wp.blockEditor.InspectorControls;
	const PanelBody = wp.components.PanelBody;
	const SelectControl = wp.components.SelectControl;
	const ExternalLink = wp.components.ExternalLink;
	const createHOC = wp.compose.createHigherOrderComponent;
	const __ = wp.i18n.__;
	const getBlockType = wp.blocks.getBlockType;

	const PREFIX = 'awt/';
	const SPACING_DEFAULT = '05';
	// Links match the inspector's regular control text size (13px) so they
	// never render larger than the surrounding field text.
	const LINK_STYLE = { fontSize: '0.8125rem' };

	const SPACING_OPTIONS = [
		{ value: '01', label: '2px — spacing-01' },
		{ value: '02', label: '4px — spacing-02' },
		{ value: '03', label: '8px — spacing-03' },
		{ value: '04', label: '12px — spacing-04' },
		{ value: '05', label: '16px — spacing-05 (default)' },
		{ value: '06', label: '24px — spacing-06' },
		{ value: '07', label: '32px — spacing-07' },
		{ value: '08', label: '40px — spacing-08' },
		{ value: '09', label: '48px — spacing-09' },
		{ value: '10', label: '64px — spacing-10' },
		{ value: '11', label: '80px — spacing-11' },
		{ value: '12', label: '96px — spacing-12' },
		{ value: '13', label: '160px — spacing-13' },
	];

	// AWT block slug (sans `awt/`) → Carbon component docs. Only blocks that map
	// to a real Carbon component (present in the official component list) appear
	// here; AWT-original blocks have no entry and show no link.
	const DOCS = {
		button: {
			label: 'Carbon Button',
			url: 'https://carbondesignsystem.com/components/button/usage/',
		},
		link: {
			label: 'Carbon Link',
			url: 'https://carbondesignsystem.com/components/link/usage/',
		},
		list: {
			label: 'Carbon List',
			url: 'https://carbondesignsystem.com/components/list/usage/',
		},
		breadcrumb: {
			label: 'Carbon Breadcrumb',
			url: 'https://carbondesignsystem.com/components/breadcrumb/usage/',
		},
		checkbox: {
			label: 'Carbon Checkbox',
			url: 'https://carbondesignsystem.com/components/checkbox/usage/',
		},
		'radio-button-group': {
			label: 'Carbon Radio button',
			url: 'https://carbondesignsystem.com/components/radio-button/usage/',
		},
		'text-input': {
			label: 'Carbon Text input',
			url: 'https://carbondesignsystem.com/components/text-input/usage/',
		},
		'password-input': {
			label: 'Carbon Text input',
			url: 'https://carbondesignsystem.com/components/text-input/usage/',
		},
		'text-area': {
			label: 'Carbon Text input',
			url: 'https://carbondesignsystem.com/components/text-input/usage/',
		},
		toggle: {
			label: 'Carbon Toggle',
			url: 'https://carbondesignsystem.com/components/toggle/usage/',
		},
		form: {
			label: 'Carbon Form',
			url: 'https://carbondesignsystem.com/components/form/usage/',
		},
		'menu-button': {
			label: 'Carbon Menu buttons',
			url: 'https://carbondesignsystem.com/components/menu-buttons/usage/',
		},
		tooltip: {
			label: 'Carbon Tooltip',
			url: 'https://carbondesignsystem.com/components/tooltip/usage/',
		},
		toggletip: {
			label: 'Carbon Toggletip',
			url: 'https://carbondesignsystem.com/components/toggletip/usage/',
		},
		notification: {
			label: 'Carbon Notification',
			url: 'https://carbondesignsystem.com/components/notification/usage/',
		},
		accordion: {
			label: 'Carbon Accordion',
			url: 'https://carbondesignsystem.com/components/accordion/usage/',
		},
		tile: {
			label: 'Carbon Tile',
			url: 'https://carbondesignsystem.com/components/tile/usage/',
		},
		tag: {
			label: 'Carbon Tag',
			url: 'https://carbondesignsystem.com/components/tag/usage/',
		},
		pagination: {
			label: 'Carbon Pagination',
			url: 'https://carbondesignsystem.com/components/pagination/usage/',
		},
		select: {
			label: 'Carbon Select',
			url: 'https://carbondesignsystem.com/components/select/usage/',
		},
		dropdown: {
			label: 'Carbon Dropdown',
			url: 'https://carbondesignsystem.com/components/dropdown/usage/',
		},
		'content-switcher': {
			label: 'Carbon Content switcher',
			url: 'https://carbondesignsystem.com/components/content-switcher/usage/',
		},
		tabs: {
			label: 'Carbon Tabs',
			url: 'https://carbondesignsystem.com/components/tabs/usage/',
		},
		modal: {
			label: 'Carbon Modal',
			url: 'https://carbondesignsystem.com/components/modal/usage/',
		},
		'code-snippet': {
			label: 'Carbon Code snippet',
			url: 'https://carbondesignsystem.com/components/code-snippet/usage/',
		},
		'data-table': {
			label: 'Carbon Data table',
			url: 'https://carbondesignsystem.com/components/data-table/usage/',
		},
		'header-nav-item': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'header-menu': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'skip-link': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'header-brand': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'header-nav': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'header-global': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'header-action': {
			label: 'Carbon UI shell: header',
			url: 'https://carbondesignsystem.com/components/UI-shell-header/usage/',
		},
		'side-nav': {
			label: 'Carbon UI shell: left panel',
			url: 'https://carbondesignsystem.com/components/UI-shell-left-panel/usage/',
		},
	};

	// Core blocks excluded from the opt-in Spacing control (structural /
	// invisible blocks where a bottom margin is meaningless). Mirrors the PHP
	// CORE_SPACING_DENY in global-controls.php.
	const CORE_SPACING_DENY = {
		'core/spacer': 1,
		'core/nextpage': 1,
		'core/more': 1,
		'core/freeform': 1,
		'core/html': 1,
		'core/shortcode': 1,
		'core/missing': 1,
		'core/block': 1,
		'core/template-part': 1,
		'core/post-content': 1,
		'core/query': 1,
		'core/legacy-widget': 1,
		'core/widget-group': 1,
		'core/navigation': 1,
		'core/list-item': 1,
		'core/page-list-item': 1,
	};

	// Per-block default Spacing token for core blocks. Most core blocks are
	// opt-in (default '' = no AWT spacing), but the blocks that carry body
	// copy take a default so the page has one editorial rhythm, mirroring
	// Carbon's long-form pages: paragraphs, lists and preformatted '06'
	// (24px), headings '05' (16px). Lists and preformatted computed to 0
	// before 2026.09.0, so they sat flush against the next block. Quote is
	// deliberately absent: it has its own margin and is not flush.
	// Mirror in global-controls.php.
	const CORE_SPACING_DEFAULTS = {
		'core/paragraph': '06',
		'core/list': '06',
		'core/preformatted': '06',
		'core/heading': '05',
	};

	// An AWT block's default step: the attribute's registered default, which
	// the server's `awt_spacing_default` filter sets per block
	// (global-controls.php), so the canvas and the panel agree with the page.
	function awtSpacingDefault( name ) {
		const t = getBlockType( name );
		const d =
			t &&
			t.attributes &&
			t.attributes.awtSpacing &&
			t.attributes.awtSpacing.default;
		return /^(0[1-9]|1[0-3])$/.test( d ) ? d : SPACING_DEFAULT;
	}

	function coreSpacingDefault( name ) {
		return CORE_SPACING_DEFAULTS[ name ] || '';
	}

	function inScopeCore( name, t ) {
		if (
			! name ||
			name.indexOf( 'core/' ) !== 0 ||
			CORE_SPACING_DENY[ name ]
		) {
			return false;
		}
		if (
			! t ||
			( t.parent && t.parent.length ) ||
			( t.ancestor && t.ancestor.length )
		) {
			return false;
		}
		return true;
	}

	// Returns the Spacing mode for a block: 'awt' (forced default 05), 'core'
	// (opt-in, default none), or null (no control). Spacing applies to TOP-LEVEL
	// blocks; AWT UI-shell blocks (header / nav / footer) opt out.
	function spacingMode( name ) {
		if ( name && name.indexOf( PREFIX ) === 0 ) {
			const t = getBlockType( name );
			if ( ! t || ( t.parent && t.parent.length ) ) {
				return null;
			}
			return t.category !== 'awt-ui-shell' ? 'awt' : null;
		}
		if ( name && name.indexOf( 'core/' ) === 0 ) {
			return inScopeCore( name, getBlockType( name ) ) ? 'core' : null;
		}
		return null;
	}

	// Register the `awtSpacing` attribute on in-scope core blocks so the editor
	// persists it (default '' = no AWT spacing; the block keeps its theme/blockGap
	// margins until the author picks a token). The server mirrors this in
	// global-controls.php. AWT blocks register the attribute server-side already.
	addFilter(
		'blocks.registerBlockType',
		'awt/core-spacing-attr',
		function ( settings, name ) {
			if (
				! name ||
				name.indexOf( 'core/' ) !== 0 ||
				CORE_SPACING_DENY[ name ]
			) {
				return settings;
			}
			if (
				( settings.parent && settings.parent.length ) ||
				( settings.ancestor && settings.ancestor.length )
			) {
				return settings;
			}
			if ( settings.attributes && settings.attributes.awtSpacing ) {
				return settings;
			}
			return Object.assign( {}, settings, {
				attributes: Object.assign( {}, settings.attributes, {
					awtSpacing: {
						type: 'string',
						default: coreSpacingDefault( name ),
					},
				} ),
			} );
		}
	);

	const withControls = createHOC( function ( BlockEdit ) {
		return function ( props ) {
			const isAwt = props.name && props.name.indexOf( PREFIX ) === 0;
			const mode = spacingMode( props.name ); // 'awt' | 'core' | null
			if ( ! isAwt && mode !== 'core' ) {
				return el( BlockEdit, props );
			}
			const ownDoc = isAwt
				? DOCS[ props.name.slice( PREFIX.length ) ] || null
				: null;
			const filteredDoc = isAwt
				? applyFilters( 'awt.componentDocs', ownDoc, {
						block: props.name,
				  } )
				: null;
			const doc =
				filteredDoc && filteredDoc.url && filteredDoc.label
					? filteredDoc
					: null;
			// awt/section's "No gap below" switch (its own Layout panel)
			// overrides the token, so the Spacing panel would be a dead
			// control while it's on — hide it instead.
			const noGapBelow =
				props.name === 'awt/section' &&
				props.attributes &&
				!! props.attributes.noGapBelow;
			const showSpacing = mode !== null && ! noGapBelow;
			if ( ! doc && ! showSpacing ) {
				return el( BlockEdit, props );
			}
			// AWT blocks default to 05 (forced); core blocks default to '' (none).
			const rawSpacing = props.attributes && props.attributes.awtSpacing;
			let spacing = rawSpacing;
			if ( rawSpacing === undefined || rawSpacing === null ) {
				spacing = mode === 'awt' ? awtSpacingDefault( props.name ) : '';
			}
			// Core blocks get an explicit "None" choice so the author can keep
			// the theme's natural spacing; AWT blocks always carry a token.
			// The "(default)" tag follows each block's own default: paragraphs
			// mark spacing-06, headings spacing-05, and blocks with no per-block
			// default mark nothing (there "None" is the default). The hardcoded
			// tag on spacing-05 in SPACING_OPTIONS is for AWT blocks; strip it
			// in core mode so only the real default carries the tag.
			const blockDefault = coreSpacingDefault( props.name );
			const spacingOptions =
				mode === 'core'
					? [
							{
								value: '',
								label: __( 'None', 'awt' ),
							},
					  ].concat(
							SPACING_OPTIONS.map( function ( o ) {
								let label =
									o.value === '05'
										? '16px — spacing-05'
										: o.label;
								if ( o.value === blockDefault ) {
									label += ' (default)';
								}
								return { value: o.value, label };
							} )
					  )
					: SPACING_OPTIONS.map( function ( o ) {
							// Mark the block's own default, which a design
							// system may have moved off spacing-05.
							const plain = o.label.replace( ' (default)', '' );
							return {
								value: o.value,
								label:
									o.value === awtSpacingDefault( props.name )
										? plain + ' (default)'
										: plain,
							};
					  } );
			const scale = applyFilters(
				'awt.spacingScale',
				{
					options: spacingOptions,
					docs: {
						label: __( 'Carbon spacing', 'awt' ),
						url: 'https://carbondesignsystem.com/elements/spacing/overview/#spacing',
					},
				},
				{ block: props.name, mode }
			);
			// Only the labels may change: a choice whose value the server does
			// not know would save a spacing nothing draws.
			const shownOptions =
				scale && Array.isArray( scale.options )
					? scale.options.filter( function ( o ) {
							return spacingOptions.some( function ( own ) {
								return own.value === o.value;
							} );
					  } )
					: spacingOptions;
			const spacingDocs =
				scale && scale.docs && scale.docs.url && scale.docs.label
					? scale.docs
					: null;

			// The doc link's InspectorControls is rendered BEFORE the block's own
			// controls so its fill mounts first and lands at the very top of the
			// Settings tab — directly under the block-card description, not in a
			// separate panel.
			const docFill = doc
				? el(
						InspectorControls,
						null,
						el(
							'p',
							{
								style: {
									padding: '0 16px',
									margin: '0 0 8px',
									fontSize: '0.8125rem',
								},
							},
							el(
								ExternalLink,
								{ href: doc.url, style: LINK_STYLE },
								doc.label
							)
						)
				  )
				: null;

			const spacingFill = showSpacing
				? el(
						InspectorControls,
						null,
						el(
							PanelBody,
							{
								title: __( 'Spacing', 'awt' ),
								initialOpen: false,
							},
							el( SelectControl, {
								label: __( 'Space below', 'awt' ),
								help: __(
									'How much space to leave under this block.',
									'awt'
								),
								value: spacing,
								options: shownOptions.length
									? shownOptions
									: spacingOptions,
								onChange( v ) {
									props.setAttributes( { awtSpacing: v } );
								},
							} ),
							spacingDocs &&
								el(
									'p',
									{
										style: {
											margin: '4px 0 0',
											fontSize: '0.8125rem',
										},
									},
									el(
										ExternalLink,
										{
											href: spacingDocs.url,
											style: LINK_STYLE,
										},
										spacingDocs.label
									)
								)
						)
				  )
				: null;

			return el(
				Fragment,
				null,
				docFill,
				el( BlockEdit, props ),
				spacingFill
			);
		};
	}, 'withAwtControls' );
	addFilter( 'editor.BlockEdit', 'awt/global-controls', withControls );

	// Mirror the chosen token onto the editor canvas wrapper so the spacing is
	// visible while authoring (theme.css `.awt-spacing-NN` is loaded in the
	// canvas). The front-end class is added by the render_block filter.
	const withCanvasClass = createHOC( function ( BlockListBlock ) {
		return function ( props ) {
			const mode = spacingMode( props.name );
			if ( mode === null ) {
				return el( BlockListBlock, props );
			}
			// awt/section's "No gap below" switch wins over the token —
			// mirror the front end's awt-spacing-none class.
			if (
				props.name === 'awt/section' &&
				props.attributes &&
				props.attributes.noGapBelow
			) {
				return el(
					BlockListBlock,
					Object.assign( {}, props, {
						className:
							( props.className ? props.className + ' ' : '' ) +
							'awt-spacing-none',
					} )
				);
			}
			const raw = props.attributes && props.attributes.awtSpacing;
			let spacing = raw;
			if ( raw === undefined || raw === null || raw === '' ) {
				spacing = mode === 'awt' ? awtSpacingDefault( props.name ) : '';
			}
			if ( ! spacing ) {
				return el( BlockListBlock, props ); // core block with no token chosen
			}
			const cls =
				( props.className ? props.className + ' ' : '' ) +
				'awt-spacing-' +
				spacing;
			return el(
				BlockListBlock,
				Object.assign( {}, props, { className: cls } )
			);
		};
	}, 'withAwtCanvasClass' );
	addFilter(
		'editor.BlockListBlock',
		'awt/global-canvas-class',
		withCanvasClass
	);

	// Header appearance parity: when AWT Settings forces the header to a fixed
	// light/dark scheme, add the matching Carbon scope class to the header
	// group in the editor canvas (the front end does this via a render_block
	// filter keyed on `.cds--header`). Site-wide appearance is handled
	// server-side on the canvas body (theme functions.php).
	const withHeaderScope = createHOC( function ( BlockListBlock ) {
		return function ( props ) {
			const aw =
				( typeof window !== 'undefined' && window.awtSettings ) || {};
			const scheme = aw.headerColorScheme;
			const cn = ( props.attributes && props.attributes.className ) || '';
			if (
				( scheme === 'light' || scheme === 'dark' ) &&
				cn.indexOf( 'cds--header' ) !== -1
			) {
				const scope = scheme === 'dark' ? aw.darkScope : aw.lightScope;
				if (
					scope &&
					( ' ' + ( props.className || '' ) + ' ' ).indexOf(
						' ' + scope + ' '
					) === -1
				) {
					return el(
						BlockListBlock,
						Object.assign( {}, props, {
							className: (
								( props.className || '' ) +
								' ' +
								scope
							).trim(),
						} )
					);
				}
			}
			return el( BlockListBlock, props );
		};
	}, 'withAwtHeaderScope' );
	addFilter(
		'editor.BlockListBlock',
		'awt/header-appearance-scope',
		withHeaderScope
	);
} )( window.wp );
