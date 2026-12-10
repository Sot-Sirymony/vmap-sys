/**
 * BRD 43 (D-43-1) — the font catalogue: the 100 web fonts Appearance offers,
 * besides System default. GENERATED from the BRD 43 font list; the backend
 * `FontFamily` enum, the loaders in `fontLoaders.ts` and package.json are
 * checked against it by `fontCatalog.test.ts`.
 *
 * All are open-licensed Google Fonts (SIL OFL or Apache 2.0), self-hosted
 * through `@fontsource` packages and fetched only when chosen (BR-36).
 */

/** D-43-3: Display and Handwriting are for headings only (D-43-4, BR-35). */
export type FontCategory = 'SANS' | 'SERIF' | 'DISPLAY' | 'HANDWRITING' | 'MONO';

export const FONT_CATEGORIES: readonly FontCategory[] = ['SANS', 'SERIF', 'DISPLAY', 'HANDWRITING', 'MONO'];

/** Categories whose fonts style headings only, so body text stays readable (D-43-4). */
export const HEADING_ONLY_CATEGORIES: ReadonlySet<FontCategory> = new Set<FontCategory>(['DISPLAY', 'HANDWRITING']);

export type FontCatalogEntry = {
  readonly id: string;
  /** Backend enum name. */
  readonly stored: string;
  readonly label: string;
  readonly category: FontCategory;
  /** The CSS font-family name the package declares. */
  readonly family: string;
  /** The npm package. */
  readonly pkg: string;
  /** A variable font: one file covers every weight (D-43-2). */
  readonly variable: boolean;
};

export const FONT_CATALOG = [
  { id: 'inter', stored: 'INTER', label: 'Inter', category: 'SANS', family: 'Inter Variable', pkg: '@fontsource-variable/inter', variable: true },
  { id: 'publicSans', stored: 'PUBLIC_SANS', label: 'Public Sans', category: 'SANS', family: 'Public Sans Variable', pkg: '@fontsource-variable/public-sans', variable: true },
  { id: 'dmSans', stored: 'DM_SANS', label: 'DM Sans', category: 'SANS', family: 'DM Sans Variable', pkg: '@fontsource-variable/dm-sans', variable: true },
  { id: 'nunitoSans', stored: 'NUNITO_SANS', label: 'Nunito Sans', category: 'SANS', family: 'Nunito Sans Variable', pkg: '@fontsource-variable/nunito-sans', variable: true },
  { id: 'montserrat', stored: 'MONTSERRAT', label: 'Montserrat', category: 'SANS', family: 'Montserrat Variable', pkg: '@fontsource-variable/montserrat', variable: true },
  { id: 'lexend', stored: 'LEXEND', label: 'Lexend', category: 'SANS', family: 'Lexend Variable', pkg: '@fontsource-variable/lexend', variable: true },
  { id: 'plusJakartaSans', stored: 'PLUS_JAKARTA_SANS', label: 'Plus Jakarta Sans', category: 'SANS', family: 'Plus Jakarta Sans Variable', pkg: '@fontsource-variable/plus-jakarta-sans', variable: true },
  { id: 'roboto', stored: 'ROBOTO', label: 'Roboto', category: 'SANS', family: 'Roboto Variable', pkg: '@fontsource-variable/roboto', variable: true },
  { id: 'openSans', stored: 'OPEN_SANS', label: 'Open Sans', category: 'SANS', family: 'Open Sans Variable', pkg: '@fontsource-variable/open-sans', variable: true },
  { id: 'lato', stored: 'LATO', label: 'Lato', category: 'SANS', family: 'Lato', pkg: '@fontsource/lato', variable: false },
  { id: 'poppins', stored: 'POPPINS', label: 'Poppins', category: 'SANS', family: 'Poppins', pkg: '@fontsource/poppins', variable: false },
  { id: 'notoSans', stored: 'NOTO_SANS', label: 'Noto Sans', category: 'SANS', family: 'Noto Sans Variable', pkg: '@fontsource-variable/noto-sans', variable: true },
  { id: 'raleway', stored: 'RALEWAY', label: 'Raleway', category: 'SANS', family: 'Raleway Variable', pkg: '@fontsource-variable/raleway', variable: true },
  { id: 'nunito', stored: 'NUNITO', label: 'Nunito', category: 'SANS', family: 'Nunito Variable', pkg: '@fontsource-variable/nunito', variable: true },
  { id: 'ubuntu', stored: 'UBUNTU', label: 'Ubuntu', category: 'SANS', family: 'Ubuntu', pkg: '@fontsource/ubuntu', variable: false },
  { id: 'rubik', stored: 'RUBIK', label: 'Rubik', category: 'SANS', family: 'Rubik Variable', pkg: '@fontsource-variable/rubik', variable: true },
  { id: 'workSans', stored: 'WORK_SANS', label: 'Work Sans', category: 'SANS', family: 'Work Sans Variable', pkg: '@fontsource-variable/work-sans', variable: true },
  { id: 'robotoCondensed', stored: 'ROBOTO_CONDENSED', label: 'Roboto Condensed', category: 'SANS', family: 'Roboto Condensed Variable', pkg: '@fontsource-variable/roboto-condensed', variable: true },
  { id: 'firaSans', stored: 'FIRA_SANS', label: 'Fira Sans', category: 'SANS', family: 'Fira Sans', pkg: '@fontsource/fira-sans', variable: false },
  { id: 'mukta', stored: 'MUKTA', label: 'Mukta', category: 'SANS', family: 'Mukta', pkg: '@fontsource/mukta', variable: false },
  { id: 'kanit', stored: 'KANIT', label: 'Kanit', category: 'SANS', family: 'Kanit', pkg: '@fontsource/kanit', variable: false },
  { id: 'quicksand', stored: 'QUICKSAND', label: 'Quicksand', category: 'SANS', family: 'Quicksand Variable', pkg: '@fontsource-variable/quicksand', variable: true },
  { id: 'barlow', stored: 'BARLOW', label: 'Barlow', category: 'SANS', family: 'Barlow', pkg: '@fontsource/barlow', variable: false },
  { id: 'mulish', stored: 'MULISH', label: 'Mulish', category: 'SANS', family: 'Mulish Variable', pkg: '@fontsource-variable/mulish', variable: true },
  { id: 'heebo', stored: 'HEEBO', label: 'Heebo', category: 'SANS', family: 'Heebo Variable', pkg: '@fontsource-variable/heebo', variable: true },
  { id: 'manrope', stored: 'MANROPE', label: 'Manrope', category: 'SANS', family: 'Manrope Variable', pkg: '@fontsource-variable/manrope', variable: true },
  { id: 'ibmPlexSans', stored: 'IBM_PLEX_SANS', label: 'IBM Plex Sans', category: 'SANS', family: 'IBM Plex Sans Variable', pkg: '@fontsource-variable/ibm-plex-sans', variable: true },
  { id: 'karla', stored: 'KARLA', label: 'Karla', category: 'SANS', family: 'Karla Variable', pkg: '@fontsource-variable/karla', variable: true },
  { id: 'josefinSans', stored: 'JOSEFIN_SANS', label: 'Josefin Sans', category: 'SANS', family: 'Josefin Sans Variable', pkg: '@fontsource-variable/josefin-sans', variable: true },
  { id: 'hind', stored: 'HIND', label: 'Hind', category: 'SANS', family: 'Hind', pkg: '@fontsource/hind', variable: false },
  { id: 'cabin', stored: 'CABIN', label: 'Cabin', category: 'SANS', family: 'Cabin Variable', pkg: '@fontsource-variable/cabin', variable: true },
  { id: 'outfit', stored: 'OUTFIT', label: 'Outfit', category: 'SANS', family: 'Outfit Variable', pkg: '@fontsource-variable/outfit', variable: true },
  { id: 'figtree', stored: 'FIGTREE', label: 'Figtree', category: 'SANS', family: 'Figtree Variable', pkg: '@fontsource-variable/figtree', variable: true },
  { id: 'sourceSans3', stored: 'SOURCE_SANS_3', label: 'Source Sans 3', category: 'SANS', family: 'Source Sans 3 Variable', pkg: '@fontsource-variable/source-sans-3', variable: true },
  { id: 'ptSans', stored: 'PT_SANS', label: 'PT Sans', category: 'SANS', family: 'PT Sans', pkg: '@fontsource/pt-sans', variable: false },
  { id: 'titilliumWeb', stored: 'TITILLIUM_WEB', label: 'Titillium Web', category: 'SANS', family: 'Titillium Web', pkg: '@fontsource/titillium-web', variable: false },
  { id: 'exo2', stored: 'EXO_2', label: 'Exo 2', category: 'SANS', family: 'Exo 2 Variable', pkg: '@fontsource-variable/exo-2', variable: true },
  { id: 'archivo', stored: 'ARCHIVO', label: 'Archivo', category: 'SANS', family: 'Archivo Variable', pkg: '@fontsource-variable/archivo', variable: true },
  { id: 'redHatDisplay', stored: 'RED_HAT_DISPLAY', label: 'Red Hat Display', category: 'SANS', family: 'Red Hat Display Variable', pkg: '@fontsource-variable/red-hat-display', variable: true },
  { id: 'asap', stored: 'ASAP', label: 'Asap', category: 'SANS', family: 'Asap Variable', pkg: '@fontsource-variable/asap', variable: true },
  { id: 'assistant', stored: 'ASSISTANT', label: 'Assistant', category: 'SANS', family: 'Assistant Variable', pkg: '@fontsource-variable/assistant', variable: true },
  { id: 'overpass', stored: 'OVERPASS', label: 'Overpass', category: 'SANS', family: 'Overpass Variable', pkg: '@fontsource-variable/overpass', variable: true },
  { id: 'sora', stored: 'SORA', label: 'Sora', category: 'SANS', family: 'Sora Variable', pkg: '@fontsource-variable/sora', variable: true },
  { id: 'urbanist', stored: 'URBANIST', label: 'Urbanist', category: 'SANS', family: 'Urbanist Variable', pkg: '@fontsource-variable/urbanist', variable: true },
  { id: 'spaceGrotesk', stored: 'SPACE_GROTESK', label: 'Space Grotesk', category: 'SANS', family: 'Space Grotesk Variable', pkg: '@fontsource-variable/space-grotesk', variable: true },
  { id: 'merriweather', stored: 'MERRIWEATHER', label: 'Merriweather', category: 'SERIF', family: 'Merriweather Variable', pkg: '@fontsource-variable/merriweather', variable: true },
  { id: 'playfairDisplay', stored: 'PLAYFAIR_DISPLAY', label: 'Playfair Display', category: 'SERIF', family: 'Playfair Display Variable', pkg: '@fontsource-variable/playfair-display', variable: true },
  { id: 'lora', stored: 'LORA', label: 'Lora', category: 'SERIF', family: 'Lora Variable', pkg: '@fontsource-variable/lora', variable: true },
  { id: 'ptSerif', stored: 'PT_SERIF', label: 'PT Serif', category: 'SERIF', family: 'PT Serif', pkg: '@fontsource/pt-serif', variable: false },
  { id: 'notoSerif', stored: 'NOTO_SERIF', label: 'Noto Serif', category: 'SERIF', family: 'Noto Serif Variable', pkg: '@fontsource-variable/noto-serif', variable: true },
  { id: 'libreBaskerville', stored: 'LIBRE_BASKERVILLE', label: 'Libre Baskerville', category: 'SERIF', family: 'Libre Baskerville Variable', pkg: '@fontsource-variable/libre-baskerville', variable: true },
  { id: 'ebGaramond', stored: 'EB_GARAMOND', label: 'EB Garamond', category: 'SERIF', family: 'EB Garamond Variable', pkg: '@fontsource-variable/eb-garamond', variable: true },
  { id: 'crimsonText', stored: 'CRIMSON_TEXT', label: 'Crimson Text', category: 'SERIF', family: 'Crimson Text', pkg: '@fontsource/crimson-text', variable: false },
  { id: 'sourceSerif4', stored: 'SOURCE_SERIF_4', label: 'Source Serif 4', category: 'SERIF', family: 'Source Serif 4 Variable', pkg: '@fontsource-variable/source-serif-4', variable: true },
  { id: 'robotoSlab', stored: 'ROBOTO_SLAB', label: 'Roboto Slab', category: 'SERIF', family: 'Roboto Slab Variable', pkg: '@fontsource-variable/roboto-slab', variable: true },
  { id: 'bitter', stored: 'BITTER', label: 'Bitter', category: 'SERIF', family: 'Bitter Variable', pkg: '@fontsource-variable/bitter', variable: true },
  { id: 'arvo', stored: 'ARVO', label: 'Arvo', category: 'SERIF', family: 'Arvo', pkg: '@fontsource/arvo', variable: false },
  { id: 'cormorantGaramond', stored: 'CORMORANT_GARAMOND', label: 'Cormorant Garamond', category: 'SERIF', family: 'Cormorant Garamond Variable', pkg: '@fontsource-variable/cormorant-garamond', variable: true },
  { id: 'zillaSlab', stored: 'ZILLA_SLAB', label: 'Zilla Slab', category: 'SERIF', family: 'Zilla Slab', pkg: '@fontsource/zilla-slab', variable: false },
  { id: 'domine', stored: 'DOMINE', label: 'Domine', category: 'SERIF', family: 'Domine Variable', pkg: '@fontsource-variable/domine', variable: true },
  { id: 'spectral', stored: 'SPECTRAL', label: 'Spectral', category: 'SERIF', family: 'Spectral', pkg: '@fontsource/spectral', variable: false },
  { id: 'frankRuhlLibre', stored: 'FRANK_RUHL_LIBRE', label: 'Frank Ruhl Libre', category: 'SERIF', family: 'Frank Ruhl Libre Variable', pkg: '@fontsource-variable/frank-ruhl-libre', variable: true },
  { id: 'literata', stored: 'LITERATA', label: 'Literata', category: 'SERIF', family: 'Literata Variable', pkg: '@fontsource-variable/literata', variable: true },
  { id: 'alegreya', stored: 'ALEGREYA', label: 'Alegreya', category: 'SERIF', family: 'Alegreya Variable', pkg: '@fontsource-variable/alegreya', variable: true },
  { id: 'dmSerifDisplay', stored: 'DM_SERIF_DISPLAY', label: 'DM Serif Display', category: 'SERIF', family: 'DM Serif Display', pkg: '@fontsource/dm-serif-display', variable: false },
  { id: 'oswald', stored: 'OSWALD', label: 'Oswald', category: 'DISPLAY', family: 'Oswald Variable', pkg: '@fontsource-variable/oswald', variable: true },
  { id: 'bebasNeue', stored: 'BEBAS_NEUE', label: 'Bebas Neue', category: 'DISPLAY', family: 'Bebas Neue', pkg: '@fontsource/bebas-neue', variable: false },
  { id: 'anton', stored: 'ANTON', label: 'Anton', category: 'DISPLAY', family: 'Anton', pkg: '@fontsource/anton', variable: false },
  { id: 'abrilFatface', stored: 'ABRIL_FATFACE', label: 'Abril Fatface', category: 'DISPLAY', family: 'Abril Fatface', pkg: '@fontsource/abril-fatface', variable: false },
  { id: 'righteous', stored: 'RIGHTEOUS', label: 'Righteous', category: 'DISPLAY', family: 'Righteous', pkg: '@fontsource/righteous', variable: false },
  { id: 'lobster', stored: 'LOBSTER', label: 'Lobster', category: 'DISPLAY', family: 'Lobster', pkg: '@fontsource/lobster', variable: false },
  { id: 'alfaSlabOne', stored: 'ALFA_SLAB_ONE', label: 'Alfa Slab One', category: 'DISPLAY', family: 'Alfa Slab One', pkg: '@fontsource/alfa-slab-one', variable: false },
  { id: 'archivoBlack', stored: 'ARCHIVO_BLACK', label: 'Archivo Black', category: 'DISPLAY', family: 'Archivo Black', pkg: '@fontsource/archivo-black', variable: false },
  { id: 'fjallaOne', stored: 'FJALLA_ONE', label: 'Fjalla One', category: 'DISPLAY', family: 'Fjalla One', pkg: '@fontsource/fjalla-one', variable: false },
  { id: 'comfortaa', stored: 'COMFORTAA', label: 'Comfortaa', category: 'DISPLAY', family: 'Comfortaa Variable', pkg: '@fontsource-variable/comfortaa', variable: true },
  { id: 'fredoka', stored: 'FREDOKA', label: 'Fredoka', category: 'DISPLAY', family: 'Fredoka Variable', pkg: '@fontsource-variable/fredoka', variable: true },
  { id: 'bungee', stored: 'BUNGEE', label: 'Bungee', category: 'DISPLAY', family: 'Bungee', pkg: '@fontsource/bungee', variable: false },
  { id: 'russoOne', stored: 'RUSSO_ONE', label: 'Russo One', category: 'DISPLAY', family: 'Russo One', pkg: '@fontsource/russo-one', variable: false },
  { id: 'teko', stored: 'TEKO', label: 'Teko', category: 'DISPLAY', family: 'Teko Variable', pkg: '@fontsource-variable/teko', variable: true },
  { id: 'barlowCondensed', stored: 'BARLOW_CONDENSED', label: 'Barlow Condensed', category: 'DISPLAY', family: 'Barlow Condensed', pkg: '@fontsource/barlow-condensed', variable: false },
  { id: 'dancingScript', stored: 'DANCING_SCRIPT', label: 'Dancing Script', category: 'HANDWRITING', family: 'Dancing Script Variable', pkg: '@fontsource-variable/dancing-script', variable: true },
  { id: 'pacifico', stored: 'PACIFICO', label: 'Pacifico', category: 'HANDWRITING', family: 'Pacifico', pkg: '@fontsource/pacifico', variable: false },
  { id: 'caveat', stored: 'CAVEAT', label: 'Caveat', category: 'HANDWRITING', family: 'Caveat Variable', pkg: '@fontsource-variable/caveat', variable: true },
  { id: 'shadowsIntoLight', stored: 'SHADOWS_INTO_LIGHT', label: 'Shadows Into Light', category: 'HANDWRITING', family: 'Shadows Into Light', pkg: '@fontsource/shadows-into-light', variable: false },
  { id: 'indieFlower', stored: 'INDIE_FLOWER', label: 'Indie Flower', category: 'HANDWRITING', family: 'Indie Flower', pkg: '@fontsource/indie-flower', variable: false },
  { id: 'satisfy', stored: 'SATISFY', label: 'Satisfy', category: 'HANDWRITING', family: 'Satisfy', pkg: '@fontsource/satisfy', variable: false },
  { id: 'kalam', stored: 'KALAM', label: 'Kalam', category: 'HANDWRITING', family: 'Kalam', pkg: '@fontsource/kalam', variable: false },
  { id: 'greatVibes', stored: 'GREAT_VIBES', label: 'Great Vibes', category: 'HANDWRITING', family: 'Great Vibes', pkg: '@fontsource/great-vibes', variable: false },
  { id: 'permanentMarker', stored: 'PERMANENT_MARKER', label: 'Permanent Marker', category: 'HANDWRITING', family: 'Permanent Marker', pkg: '@fontsource/permanent-marker', variable: false },
  { id: 'amaticSc', stored: 'AMATIC_SC', label: 'Amatic SC', category: 'HANDWRITING', family: 'Amatic SC', pkg: '@fontsource/amatic-sc', variable: false },
  { id: 'robotoMono', stored: 'ROBOTO_MONO', label: 'Roboto Mono', category: 'MONO', family: 'Roboto Mono Variable', pkg: '@fontsource-variable/roboto-mono', variable: true },
  { id: 'sourceCodePro', stored: 'SOURCE_CODE_PRO', label: 'Source Code Pro', category: 'MONO', family: 'Source Code Pro Variable', pkg: '@fontsource-variable/source-code-pro', variable: true },
  { id: 'firaCode', stored: 'FIRA_CODE', label: 'Fira Code', category: 'MONO', family: 'Fira Code Variable', pkg: '@fontsource-variable/fira-code', variable: true },
  { id: 'jetbrainsMono', stored: 'JETBRAINS_MONO', label: 'JetBrains Mono', category: 'MONO', family: 'JetBrains Mono Variable', pkg: '@fontsource-variable/jetbrains-mono', variable: true },
  { id: 'ibmPlexMono', stored: 'IBM_PLEX_MONO', label: 'IBM Plex Mono', category: 'MONO', family: 'IBM Plex Mono', pkg: '@fontsource/ibm-plex-mono', variable: false },
  { id: 'spaceMono', stored: 'SPACE_MONO', label: 'Space Mono', category: 'MONO', family: 'Space Mono', pkg: '@fontsource/space-mono', variable: false },
  { id: 'inconsolata', stored: 'INCONSOLATA', label: 'Inconsolata', category: 'MONO', family: 'Inconsolata Variable', pkg: '@fontsource-variable/inconsolata', variable: true },
  { id: 'ubuntuMono', stored: 'UBUNTU_MONO', label: 'Ubuntu Mono', category: 'MONO', family: 'Ubuntu Mono', pkg: '@fontsource/ubuntu-mono', variable: false },
  { id: 'dmMono', stored: 'DM_MONO', label: 'DM Mono', category: 'MONO', family: 'DM Mono', pkg: '@fontsource/dm-mono', variable: false },
  { id: 'courierPrime', stored: 'COURIER_PRIME', label: 'Courier Prime', category: 'MONO', family: 'Courier Prime', pkg: '@fontsource/courier-prime', variable: false },
] as const satisfies readonly FontCatalogEntry[];

/** The id of one of the 100 web fonts. */
export type WebFontId = (typeof FONT_CATALOG)[number]['id'];

/** The backend enum name of one of the 100 web fonts. */
export type StoredWebFont = (typeof FONT_CATALOG)[number]['stored'];
