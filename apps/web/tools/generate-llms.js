#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

const CLEAN_CONTENT_REGEX = {
	comments: /\/\*[\s\S]*?\*\/|\/\/.*$/gm,
	templateLiterals: /`[\s\S]*?`/g,
	strings: /'[^']*'|"[^"]*"/g,
	jsxExpressions: /\{.*?\}/g,
	whitespace: /\s+/g,
	escapedSingleQuote: /\\'/g,
	htmlEntities: {
		quot: /&quot;/g,
		amp: /&amp;/g,
		lt: /&lt;/g,
		gt: /&gt;/g,
		apos: /&apos;/g
	}
};

// Builder imports write every value as a string literal in braces (`{"..."}`), and
// AI-written pages sometimes do too, so each value is read either way.
const STRING_LITERAL_EXPRESSION = String.raw`\{\s*(?:"((?:[^"\\\n]|\\.)*)"|'((?:[^'\\\n]|\\.)*)')\s*\}`;
const JSX_VALUE = String.raw`(?:"([^"]*)"|'([^']*)'|${STRING_LITERAL_EXPRESSION})`;

const EXTRACTION_REGEX = {
	// `element={<Page />}` puts a `>` inside the tag, so the attribute scan has
	// to step over brace groups instead of stopping at the first `>`.
	route: /<Route\s+(?:[^>{]|\{[^}]*\})*\/?>/g,
	path: new RegExp(String.raw`\bpath=${JSX_VALUE}`),
	index: /\sindex(?=[\s/>=])/,
	element: /element=\{([\s\S]*)\}/,
	elementComponent: /<(\w+)/g,
	defaultImport: /import\s+(\w+)\s+from\s+["']([^"']+)["']/g,
	helmet: /<Helmet[^>]*?>([\s\S]*?)<\/Helmet>/i,
	helmetTest: /<Helmet[\s\S]*?<\/Helmet>/i,
	title: /<title[^>]*?>\s*(.*?)\s*<\/title>/i,
	titleLiteral: new RegExp(`^${STRING_LITERAL_EXPRESSION}$`),
	description: new RegExp(String.raw`<meta\s+name=["']description["']\s+content=${JSX_VALUE}`, 'i'),
	robots: new RegExp(String.raw`<meta\s+name=["']robots["']\s+content=${JSX_VALUE}`, 'i'),
	dynamicPath: /[:*]/
};

const PAGE_NAME_REGEX = {
	pageSuffix: /Page$/,
	pageTitleSuffix: /(?:Page)?(?:_\d+)?$/,
	wordBoundary: /(?<=[\p{Ll}\d])(?=\p{Lu})|(?<=\p{Lu})(?=\p{Lu}\p{Ll})|(?<=\p{L})(?=\d)/gu,
	wordSeparators: /[-_\s]+/g
};

const APP_FILE_NAME = 'App';

const PAGE_FILE_EXTENSIONS = ['.jsx', '.js'];
const SOURCE_ALIAS = '@/';

function cleanContent(content) {
	return content
		.replace(CLEAN_CONTENT_REGEX.comments, '')
		.replace(CLEAN_CONTENT_REGEX.templateLiterals, '""')
		.replace(CLEAN_CONTENT_REGEX.strings, '""');
}

function collapseWhitespace(text) {
	return text.replace(CLEAN_CONTENT_REGEX.whitespace, ' ').trim();
}

function cleanText(text) {
	if (!text) return text;

	return collapseWhitespace(text
		.replace(CLEAN_CONTENT_REGEX.jsxExpressions, '')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.quot, '"')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.amp, '&')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.lt, '<')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.gt, '>')
		.replace(CLEAN_CONTENT_REGEX.htmlEntities.apos, "'"));
}

// The converter writes these with `JSON.stringify`, so `JSON.parse` decodes them;
// a literal it can't parse keeps its raw text.
function readStringLiteral(doubleQuoted, singleQuoted) {
	const raw = doubleQuoted ?? singleQuoted.replace(CLEAN_CONTENT_REGEX.escapedSingleQuote, "'");

	try {
		return collapseWhitespace(JSON.parse(`"${raw}"`));
	} catch {
		return collapseWhitespace(raw);
	}
}

function readJsxValue(match) {
	if (!match) return undefined;

	const [, doubleQuoted, singleQuoted, doubleQuotedLiteral, singleQuotedLiteral] = match;

	if (doubleQuotedLiteral !== undefined || singleQuotedLiteral !== undefined) {
		return readStringLiteral(doubleQuotedLiteral, singleQuotedLiteral);
	}

	return cleanText(doubleQuoted ?? singleQuoted);
}

function readTitle(rawTitle) {
	if (!rawTitle) return rawTitle;

	const literalMatch = rawTitle.match(EXTRACTION_REGEX.titleLiteral);

	return literalMatch
		? readStringLiteral(literalMatch[1], literalMatch[2])
		: cleanText(rawTitle);
}

function resolveSourceFile(appJsxPath, specifier) {
	let basePath;

	if (specifier.startsWith(SOURCE_ALIAS)) {
		basePath = path.join(path.dirname(appJsxPath), specifier.slice(SOURCE_ALIAS.length));
	} else if (specifier.startsWith('.')) {
		basePath = path.resolve(path.dirname(appJsxPath), specifier);
	} else {
		return null;
	}

	const candidates = [basePath, ...PAGE_FILE_EXTENSIONS.map(extension => `${basePath}${extension}`)];

	return candidates.find(candidate => fs.existsSync(candidate) && fs.statSync(candidate).isFile()) ?? null;
}

function extractImports(content, appJsxPath) {
	const imports = new Map();

	for (const [, localName, specifier] of content.matchAll(EXTRACTION_REGEX.defaultImport)) {
		const filePath = resolveSourceFile(appJsxPath, specifier);
		if (filePath) imports.set(localName, filePath);
	}

	return imports;
}

function addRoutePath(routePaths, key, routePath) {
	if (!routePaths.has(key)) routePaths.set(key, []);
	routePaths.get(key).push(routePath);
}

function extractRoutes(appJsxPath) {
	const routes = { byComponent: new Map(), byFile: new Map() };

	if (!fs.existsSync(appJsxPath)) return routes;

	try {
		const content = fs.readFileSync(appJsxPath, 'utf8');
		const imports = extractImports(content, appJsxPath);
		const routeMatches = [...content.matchAll(EXTRACTION_REGEX.route)];

		for (const match of routeMatches) {
			const routeTag = match[0];
			const pathValue = readJsxValue(routeTag.match(EXTRACTION_REGEX.path));
			const elementMatch = routeTag.match(EXTRACTION_REGEX.element);
			const isIndex = EXTRACTION_REGEX.index.test(routeTag);

			if (elementMatch) {
				// A guarded route reads `element={<ProtectedRoute><SettingsPage /></ProtectedRoute>}`,
				// so the page is the innermost component rather than the first one.
				const componentNames = [...elementMatch[1].matchAll(EXTRACTION_REGEX.elementComponent)];
				const componentName = componentNames.at(-1)?.[1];

				if (!componentName) continue;

				let routePath;

				if (isIndex) {
					routePath = '/';
				} else if (pathValue) {
					routePath = pathValue.startsWith('/') ? pathValue : `/${pathValue}`;
				}

				if (!routePath) continue;

				addRoutePath(routes.byComponent, componentName, routePath);

				const filePath = imports.get(componentName);
				if (filePath) addRoutePath(routes.byFile, filePath, routePath);
			}
		}

		return routes;
	} catch (error) {
		return routes;
	}
}

// A page routed only with params (`/product/:slug`) stands for many URLs and is not listed.
function pickRoutePath(routePaths) {
	return routePaths.findLast(routePath => !EXTRACTION_REGEX.dynamicPath.test(routePath)) ?? null;
}

// Pages in `src/pages` subfolders (Builder imports, section files) are listed only when
// App.jsx routes to their file; top-level pages fall back to their component or file name.
function resolvePageUrl(filePath, routes, pagesDir) {
	const fileRoutePaths = routes.byFile.get(filePath);
	if (fileRoutePaths) return pickRoutePath(fileRoutePaths);

	if (path.dirname(filePath) !== pagesDir) return null;

	const fileName = path.basename(filePath, path.extname(filePath));
	const componentRoutePaths = routes.byComponent.get(fileName);

	return componentRoutePaths ? pickRoutePath(componentRoutePaths) : generateFallbackUrl(fileName);
}

function findReactFiles(dir) {
	return fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
		const entryPath = path.join(dir, entry.name);

		if (entry.isDirectory()) return findReactFiles(entryPath);
		return entry.isFile() ? [entryPath] : [];
	});
}

function extractHelmetData(content, fileName, url) {
	const cleanedContent = cleanContent(content);

	if (!EXTRACTION_REGEX.helmetTest.test(cleanedContent)) {
		return null;
	}

	const helmetMatch = content.match(EXTRACTION_REGEX.helmet);
	if (!helmetMatch) return null;

	const helmetContent = helmetMatch[1];

	if (readJsxValue(helmetContent.match(EXTRACTION_REGEX.robots))?.toLowerCase().includes('noindex')) {
		return null;
	}

	const title = readTitle(helmetContent.match(EXTRACTION_REGEX.title)?.[1]);
	const description = readJsxValue(helmetContent.match(EXTRACTION_REGEX.description));

	return {
		url,
		title: title || generateFallbackTitle(fileName) || 'Untitled Page',
		description: description || 'No description available'
	};
}

function generateFallbackTitle(fileName) {
	if (fileName === APP_FILE_NAME) return 'Home';

	return fileName
		.replace(PAGE_NAME_REGEX.pageTitleSuffix, '')
		.replace(PAGE_NAME_REGEX.wordBoundary, ' ')
		.replace(PAGE_NAME_REGEX.wordSeparators, ' ')
		.trim();
}

function generateFallbackUrl(fileName) {
	const cleanName = fileName.replace(PAGE_NAME_REGEX.pageSuffix, '').toLowerCase();
	return cleanName === APP_FILE_NAME.toLowerCase() ? '/' : `/${cleanName}`;
}

function generateLlmsTxt(pages) {
	const sortedPages = pages.sort((a, b) => a.title.localeCompare(b.title));
	const pageEntries = sortedPages.map(page =>
		`- [${page.title}](${page.url}): ${page.description}`
	).join('\n');

	return `## Pages\n${pageEntries}`;
}

function ensureDirectoryExists(dirPath) {
	if (!fs.existsSync(dirPath)) {
		fs.mkdirSync(dirPath, { recursive: true });
	}
}

function processPageFile(filePath, url) {
	if (!url) return null;

	try {
		const content = fs.readFileSync(filePath, 'utf8');
		return extractHelmetData(content, path.basename(filePath, path.extname(filePath)), url);
	} catch (error) {
		console.error(`❌ Error processing ${filePath}:`, error.message);
		return null;
	}
}

function main() {
	const pagesDir = path.join(process.cwd(), 'src', 'pages');
	const appJsxPath = path.join(process.cwd(), 'src', 'App.jsx');

	let pages = [];

	if (!fs.existsSync(pagesDir)) {
		pages.push(processPageFile(appJsxPath, '/'))
		pages = pages.filter(Boolean);
	} else {
		const routes = extractRoutes(appJsxPath);
		const reactFiles = findReactFiles(pagesDir);

		pages = reactFiles
			.map(filePath => processPageFile(filePath, resolvePageUrl(filePath, routes, pagesDir)))
			.filter(Boolean);
	}

	if (pages.length === 0) {
		console.error('❌ No pages with Helmet components found!');
		process.exit(1);
	}


	const llmsTxtContent = generateLlmsTxt(pages);
	const outputPath = path.join(process.cwd(), 'public', 'llms.txt');

	ensureDirectoryExists(path.dirname(outputPath));
	fs.writeFileSync(outputPath, llmsTxtContent, 'utf8');
}

const isMainModule = import.meta.url === `file://${process.argv[1]}`;

if (isMainModule) {
	main();
}
