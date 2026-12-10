// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __exportAll = (all, no_symbols) => {
	let target = {};
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!no_symbols) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return target;
};
// \0vite/modulepreload-polyfill.js
(function polyfill() {
	const relList = document.createElement("link").relList;
	if (relList && relList.supports && relList.supports("modulepreload")) return;
	for (const link of document.querySelectorAll("link[rel=\"modulepreload\"]")) processPreload(link);
	new MutationObserver((mutations) => {
		for (const mutation of mutations) {
			if (mutation.type !== "childList") continue;
			for (const node of mutation.addedNodes) if (node.tagName === "LINK" && node.rel === "modulepreload") processPreload(node);
		}
	}).observe(document, {
		childList: true,
		subtree: true
	});
	function getFetchOpts(link) {
		const fetchOpts = {};
		if (link.integrity) fetchOpts.integrity = link.integrity;
		if (link.referrerPolicy) fetchOpts.referrerPolicy = link.referrerPolicy;
		if (link.crossOrigin === "use-credentials") fetchOpts.credentials = "include";
		else if (link.crossOrigin === "anonymous") fetchOpts.credentials = "omit";
		else fetchOpts.credentials = "same-origin";
		return fetchOpts;
	}
	function processPreload(link) {
		if (link.ep) return;
		link.ep = true;
		const fetchOpts = getFetchOpts(link);
		fetch(link.href, fetchOpts);
	}
})();
// \0vite/preload-helper.js
var scriptRel = "modulepreload";
var assetsURL = function(dep) {
	return "/" + dep;
};
var seen = {};
var isCssPreloadUrl = function isCssPreloadUrl(url) {
	return url.pathname.endsWith(".css");
};
var preloadOnce = function preloadOnce(seen, href, preload) {
	if (href in seen) return seen[href];
	const promise = preload();
	if (!promise) {
		seen[href] = void 0;
		return;
	}
	const preloadPromise = promise.then(() => {
		seen[href] = void 0;
	}, (err) => {
		seen[href] = void 0;
		throw err;
	});
	seen[href] = preloadPromise;
	return preloadPromise;
};
var __vitePreload = function preload(baseModule, deps, importerUrl) {
	let promise = Promise.resolve();
	if (deps && deps.length > 0) {
		let preloadedHrefs;
		const cspNonceMeta = document.querySelector("meta[property=csp-nonce]");
		const cspNonce = cspNonceMeta?.nonce || cspNonceMeta?.getAttribute("nonce");
		function allSettled(promises) {
			return Promise.all(promises.map((p) => Promise.resolve(p).then((value) => ({
				status: "fulfilled",
				value
			}), (reason) => ({
				status: "rejected",
				reason
			}))));
		}
		function importMetaResolve(specifier) {
			if (import.meta.resolve) return new URL(import.meta.resolve(specifier));
			return new URL(
				specifier,
				/** #__KEEP__ */
				import.meta.url
			);
		}
		promise = allSettled(deps.map((depString) => {
			depString = assetsURL(depString, importerUrl);
			const dep = importMetaResolve(depString);
			const isCss = isCssPreloadUrl(dep);
			return preloadOnce(seen, dep.href, () => {
				if (preloadedHrefs === void 0) {
					preloadedHrefs = {
						all: /* @__PURE__ */ new Set(),
						styles: /* @__PURE__ */ new Set()
					};
					const links = document.getElementsByTagName("link");
					for (let i = links.length - 1; i >= 0; i--) {
						const link = links[i];
						preloadedHrefs.all.add(link.href);
						if (link.rel === "stylesheet") preloadedHrefs.styles.add(link.href);
					}
				}
				if ((isCss ? preloadedHrefs.styles : preloadedHrefs.all).has(dep.href)) return;
				const link = document.createElement("link");
				link.rel = isCss ? "stylesheet" : scriptRel;
				if (!isCss) link.as = "script";
				link.crossOrigin = "";
				link.href = dep.href;
				if (cspNonce) link.setAttribute("nonce", cspNonce);
				document.head.appendChild(link);
				if (isCss) return new Promise((res, rej) => {
					const handleSettle = (e) => {
						link.removeEventListener("load", handleSettle);
						link.removeEventListener("error", handleSettle);
						if (e.type === "error") rej(/* @__PURE__ */ new Error(`Unable to preload CSS for ${dep}`));
						else res(e);
					};
					link.addEventListener("load", handleSettle);
					link.addEventListener("error", handleSettle);
				});
			});
		}).filter((p) => p !== void 0));
	}
	function handlePreloadError(err) {
		const e = new Event("vite:preloadError", { cancelable: true });
		e.payload = err;
		window.dispatchEvent(e);
		if (!e.defaultPrevented) throw err;
	}
	return promise.then((res) => {
		for (const item of res || []) {
			if (item.status !== "rejected") continue;
			handlePreloadError(item.reason);
		}
		return baseModule().catch(handlePreloadError);
	});
};
// ../../@vite-plugin-pwa/virtual:pwa-register
var autoUpdateMode = "true";
var selfDestroying = "false";
var auto = autoUpdateMode === "true";
var autoDestroy = selfDestroying === "true";
function registerSW(options = {}) {
	const { immediate = false, onNeedReload, onNeedRefresh, onOfflineReady, onRegistered, onRegisteredSW, onRegisterError } = options;
	let wb;
	let registerPromise;
	let sendSkipWaitingMessage;
	const updateServiceWorker = async (_reloadPage = true) => {
		await registerPromise;
		if (!auto) sendSkipWaitingMessage?.();
	};
	async function register() {
		if ("serviceWorker" in navigator) {
			wb = await __vitePreload(async () => {
				const { Workbox } = await import("./workbox-window.prod.es5-CzJxx9q2.js");
				return { Workbox };
			}, []).then(({ Workbox }) => {
				return new Workbox("/sw.js", {
					scope: "/",
					type: "classic"
				});
			}).catch((e) => {
				onRegisterError?.(e);
			});
			if (!wb) return;
			sendSkipWaitingMessage = () => {
				wb?.messageSkipWaiting();
			};
			if (!autoDestroy) {
				if (auto) {
					wb.addEventListener("activated", (event) => {
						if (event.isUpdate || event.isExternal) {
							if (onNeedReload) onNeedReload();
							else window.location.reload();
						}
					});
					wb.addEventListener("installed", (event) => {
						if (!event.isUpdate) onOfflineReady?.();
					});
				} else {
					let onNeedRefreshCalled = false;
					const showSkipWaitingPrompt = () => {
						onNeedRefreshCalled = true;
						wb?.addEventListener("controlling", (event) => {
							if (event.isUpdate) {
								if (onNeedReload) onNeedReload();
								else window.location.reload();
							}
						});
						onNeedRefresh?.();
					};
					wb.addEventListener("installed", (event) => {
						if (typeof event.isUpdate === "undefined") {
							if (typeof event.isExternal !== "undefined") {
								if (event.isExternal) showSkipWaitingPrompt();
								else !onNeedRefreshCalled && onOfflineReady?.();
							} else !onNeedRefreshCalled && onOfflineReady?.();
						} else if (!event.isUpdate) onOfflineReady?.();
					});
					wb.addEventListener("waiting", showSkipWaitingPrompt);
				}
			}
			wb.register({ immediate }).then((r) => {
				if (onRegisteredSW) onRegisteredSW("/sw.js", r);
				else onRegistered?.(r);
			}).catch((e) => {
				onRegisterError?.(e);
			});
		}
	}
	registerPromise = register();
	return updateServiceWorker;
}
// node_modules/html-to-image/es/util.js
function resolveUrl(url, baseUrl) {
	if (url.match(/^[a-z]+:\/\//i)) return url;
	if (url.match(/^\/\//)) return window.location.protocol + url;
	if (url.match(/^[a-z]+:/i)) return url;
	const doc = document.implementation.createHTMLDocument();
	const base = doc.createElement("base");
	const a = doc.createElement("a");
	doc.head.appendChild(base);
	doc.body.appendChild(a);
	if (baseUrl) base.href = baseUrl;
	a.href = url;
	return a.href;
}
var uuid = (() => {
	let counter = 0;
	const random = () => `0000${(Math.random() * 36 ** 4 << 0).toString(36)}`.slice(-4);
	return () => {
		counter += 1;
		return `u${random()}${counter}`;
	};
})();
function toArray(arrayLike) {
	const arr = [];
	for (let i = 0, l = arrayLike.length; i < l; i++) arr.push(arrayLike[i]);
	return arr;
}
var styleProps = null;
function getStyleProperties(options = {}) {
	if (styleProps) return styleProps;
	if (options.includeStyleProperties) {
		styleProps = options.includeStyleProperties;
		return styleProps;
	}
	styleProps = toArray(window.getComputedStyle(document.documentElement));
	return styleProps;
}
function px(node, styleProperty) {
	const val = (node.ownerDocument.defaultView || window).getComputedStyle(node).getPropertyValue(styleProperty);
	return val ? parseFloat(val.replace("px", "")) : 0;
}
function getNodeWidth(node) {
	const leftBorder = px(node, "border-left-width");
	const rightBorder = px(node, "border-right-width");
	return node.clientWidth + leftBorder + rightBorder;
}
function getNodeHeight(node) {
	const topBorder = px(node, "border-top-width");
	const bottomBorder = px(node, "border-bottom-width");
	return node.clientHeight + topBorder + bottomBorder;
}
function getImageSize(targetNode, options = {}) {
	return {
		width: options.width || getNodeWidth(targetNode),
		height: options.height || getNodeHeight(targetNode)
	};
}
function getPixelRatio() {
	let ratio;
	let FINAL_PROCESS;
	try {
		FINAL_PROCESS = process;
	} catch (e) {}
	const val = FINAL_PROCESS && FINAL_PROCESS.env ? FINAL_PROCESS.env.devicePixelRatio : null;
	if (val) {
		ratio = parseInt(val, 10);
		if (Number.isNaN(ratio)) ratio = 1;
	}
	return ratio || window.devicePixelRatio || 1;
}
var canvasDimensionLimit = 16384;
function checkCanvasDimensions(canvas) {
	if (canvas.width > canvasDimensionLimit || canvas.height > canvasDimensionLimit) {
		if (canvas.width > canvasDimensionLimit && canvas.height > canvasDimensionLimit) {
			if (canvas.width > canvas.height) {
				canvas.height *= canvasDimensionLimit / canvas.width;
				canvas.width = canvasDimensionLimit;
			} else {
				canvas.width *= canvasDimensionLimit / canvas.height;
				canvas.height = canvasDimensionLimit;
			}
		} else if (canvas.width > canvasDimensionLimit) {
			canvas.height *= canvasDimensionLimit / canvas.width;
			canvas.width = canvasDimensionLimit;
		} else {
			canvas.width *= canvasDimensionLimit / canvas.height;
			canvas.height = canvasDimensionLimit;
		}
	}
}
function canvasToBlob(canvas, options = {}) {
	if (canvas.toBlob) return new Promise((resolve) => {
		canvas.toBlob(resolve, options.type ? options.type : "image/png", options.quality ? options.quality : 1);
	});
	return new Promise((resolve) => {
		const binaryString = window.atob(canvas.toDataURL(options.type ? options.type : void 0, options.quality ? options.quality : void 0).split(",")[1]);
		const len = binaryString.length;
		const binaryArray = new Uint8Array(len);
		for (let i = 0; i < len; i += 1) binaryArray[i] = binaryString.charCodeAt(i);
		resolve(new Blob([binaryArray], { type: options.type ? options.type : "image/png" }));
	});
}
function createImage(url) {
	return new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => {
			img.decode().then(() => {
				requestAnimationFrame(() => resolve(img));
			});
		};
		img.onerror = reject;
		img.crossOrigin = "anonymous";
		img.decoding = "async";
		img.src = url;
	});
}
async function svgToDataURL(svg) {
	return Promise.resolve().then(() => new XMLSerializer().serializeToString(svg)).then(encodeURIComponent).then((html) => `data:image/svg+xml;charset=utf-8,${html}`);
}
async function nodeToDataURL(node, width, height) {
	const xmlns = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(xmlns, "svg");
	const foreignObject = document.createElementNS(xmlns, "foreignObject");
	svg.setAttribute("width", `${width}`);
	svg.setAttribute("height", `${height}`);
	svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
	foreignObject.setAttribute("width", "100%");
	foreignObject.setAttribute("height", "100%");
	foreignObject.setAttribute("x", "0");
	foreignObject.setAttribute("y", "0");
	foreignObject.setAttribute("externalResourcesRequired", "true");
	svg.appendChild(foreignObject);
	foreignObject.appendChild(node);
	return svgToDataURL(svg);
}
var isInstanceOfElement = (node, instance) => {
	if (node instanceof instance) return true;
	const nodePrototype = Object.getPrototypeOf(node);
	if (nodePrototype === null) return false;
	return nodePrototype.constructor.name === instance.name || isInstanceOfElement(nodePrototype, instance);
};
// node_modules/html-to-image/es/clone-pseudos.js
function formatCSSText(style) {
	const content = style.getPropertyValue("content");
	return `${style.cssText} content: '${content.replace(/'|"/g, "")}';`;
}
function formatCSSProperties(style, options) {
	return getStyleProperties(options).map((name) => {
		return `${name}: ${style.getPropertyValue(name)}${style.getPropertyPriority(name) ? " !important" : ""};`;
	}).join(" ");
}
function getPseudoElementStyle(className, pseudo, style, options) {
	const selector = `.${className}:${pseudo}`;
	const cssText = style.cssText ? formatCSSText(style) : formatCSSProperties(style, options);
	return document.createTextNode(`${selector}{${cssText}}`);
}
function clonePseudoElement(nativeNode, clonedNode, pseudo, options) {
	const style = window.getComputedStyle(nativeNode, pseudo);
	const content = style.getPropertyValue("content");
	if (content === "" || content === "none") return;
	const className = uuid();
	try {
		clonedNode.className = `${clonedNode.className} ${className}`;
	} catch (err) {
		return;
	}
	const styleElement = document.createElement("style");
	styleElement.appendChild(getPseudoElementStyle(className, pseudo, style, options));
	clonedNode.appendChild(styleElement);
}
function clonePseudoElements(nativeNode, clonedNode, options) {
	clonePseudoElement(nativeNode, clonedNode, ":before", options);
	clonePseudoElement(nativeNode, clonedNode, ":after", options);
}
// node_modules/html-to-image/es/mimes.js
var WOFF = "application/font-woff";
var JPEG = "image/jpeg";
var mimes = {
	woff: WOFF,
	woff2: WOFF,
	ttf: "application/font-truetype",
	eot: "application/vnd.ms-fontobject",
	png: "image/png",
	jpg: JPEG,
	jpeg: JPEG,
	gif: "image/gif",
	tiff: "image/tiff",
	svg: "image/svg+xml",
	webp: "image/webp"
};
function getExtension(url) {
	const match = /\.([^./]*?)$/g.exec(url);
	return match ? match[1] : "";
}
function getMimeType(url) {
	return mimes[getExtension(url).toLowerCase()] || "";
}
// node_modules/html-to-image/es/dataurl.js
function getContentFromDataUrl(dataURL) {
	return dataURL.split(/,/)[1];
}
function isDataUrl(url) {
	return url.search(/^(data:)/) !== -1;
}
function makeDataUrl(content, mimeType) {
	return `data:${mimeType};base64,${content}`;
}
async function fetchAsDataURL(url, init, process) {
	const res = await fetch(url, init);
	if (res.status === 404) throw new Error(`Resource "${res.url}" not found`);
	const blob = await res.blob();
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = reject;
		reader.onloadend = () => {
			try {
				resolve(process({
					res,
					result: reader.result
				}));
			} catch (error) {
				reject(error);
			}
		};
		reader.readAsDataURL(blob);
	});
}
var cache = {};
function getCacheKey(url, contentType, includeQueryParams) {
	let key = url.replace(/\?.*/, "");
	if (includeQueryParams) key = url;
	if (/ttf|otf|eot|woff2?/i.test(key)) key = key.replace(/.*\//, "");
	return contentType ? `[${contentType}]${key}` : key;
}
async function resourceToDataURL(resourceUrl, contentType, options) {
	const cacheKey = getCacheKey(resourceUrl, contentType, options.includeQueryParams);
	if (cache[cacheKey] != null) return cache[cacheKey];
	if (options.cacheBust) resourceUrl += (/\?/.test(resourceUrl) ? "&" : "?") + (/* @__PURE__ */ new Date()).getTime();
	let dataURL;
	try {
		dataURL = makeDataUrl(await fetchAsDataURL(resourceUrl, options.fetchRequestInit, ({ res, result }) => {
			if (!contentType) contentType = res.headers.get("Content-Type") || "";
			return getContentFromDataUrl(result);
		}), contentType);
	} catch (error) {
		dataURL = options.imagePlaceholder || "";
		let msg = `Failed to fetch resource: ${resourceUrl}`;
		if (error) msg = typeof error === "string" ? error : error.message;
		if (msg) console.warn(msg);
	}
	cache[cacheKey] = dataURL;
	return dataURL;
}
// node_modules/html-to-image/es/clone-node.js
async function cloneCanvasElement(canvas) {
	const dataURL = canvas.toDataURL();
	if (dataURL === "data:,") return canvas.cloneNode(false);
	return createImage(dataURL);
}
async function cloneVideoElement(video, options) {
	if (video.currentSrc) {
		const canvas = document.createElement("canvas");
		const ctx = canvas.getContext("2d");
		canvas.width = video.clientWidth;
		canvas.height = video.clientHeight;
		ctx === null || ctx === void 0 || ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
		return createImage(canvas.toDataURL());
	}
	const poster = video.poster;
	return createImage(await resourceToDataURL(poster, getMimeType(poster), options));
}
async function cloneIFrameElement(iframe, options) {
	var _a;
	try {
		if ((_a = iframe === null || iframe === void 0 ? void 0 : iframe.contentDocument) === null || _a === void 0 ? void 0 : _a.body) return await cloneNode(iframe.contentDocument.body, options, true);
	} catch (_b) {}
	return iframe.cloneNode(false);
}
async function cloneSingleNode(node, options) {
	if (isInstanceOfElement(node, HTMLCanvasElement)) return cloneCanvasElement(node);
	if (isInstanceOfElement(node, HTMLVideoElement)) return cloneVideoElement(node, options);
	if (isInstanceOfElement(node, HTMLIFrameElement)) return cloneIFrameElement(node, options);
	return node.cloneNode(isSVGElement(node));
}
var isSlotElement = (node) => node.tagName != null && node.tagName.toUpperCase() === "SLOT";
var isSVGElement = (node) => node.tagName != null && node.tagName.toUpperCase() === "SVG";
async function cloneChildren(nativeNode, clonedNode, options) {
	var _a, _b;
	if (isSVGElement(clonedNode)) return clonedNode;
	let children = [];
	if (isSlotElement(nativeNode) && nativeNode.assignedNodes) children = toArray(nativeNode.assignedNodes());
	else if (isInstanceOfElement(nativeNode, HTMLIFrameElement) && ((_a = nativeNode.contentDocument) === null || _a === void 0 ? void 0 : _a.body)) children = toArray(nativeNode.contentDocument.body.childNodes);
	else children = toArray(((_b = nativeNode.shadowRoot) !== null && _b !== void 0 ? _b : nativeNode).childNodes);
	if (children.length === 0 || isInstanceOfElement(nativeNode, HTMLVideoElement)) return clonedNode;
	await children.reduce((deferred, child) => deferred.then(() => cloneNode(child, options)).then((clonedChild) => {
		if (clonedChild) clonedNode.appendChild(clonedChild);
	}), Promise.resolve());
	return clonedNode;
}
function cloneCSSStyle(nativeNode, clonedNode, options) {
	const targetStyle = clonedNode.style;
	if (!targetStyle) return;
	const sourceStyle = window.getComputedStyle(nativeNode);
	if (sourceStyle.cssText) {
		targetStyle.cssText = sourceStyle.cssText;
		targetStyle.transformOrigin = sourceStyle.transformOrigin;
	} else getStyleProperties(options).forEach((name) => {
		let value = sourceStyle.getPropertyValue(name);
		if (name === "font-size" && value.endsWith("px")) value = `${Math.floor(parseFloat(value.substring(0, value.length - 2))) - .1}px`;
		if (isInstanceOfElement(nativeNode, HTMLIFrameElement) && name === "display" && value === "inline") value = "block";
		if (name === "d" && clonedNode.getAttribute("d")) value = `path(${clonedNode.getAttribute("d")})`;
		targetStyle.setProperty(name, value, sourceStyle.getPropertyPriority(name));
	});
}
function cloneInputValue(nativeNode, clonedNode) {
	if (isInstanceOfElement(nativeNode, HTMLTextAreaElement)) clonedNode.innerHTML = nativeNode.value;
	if (isInstanceOfElement(nativeNode, HTMLInputElement)) clonedNode.setAttribute("value", nativeNode.value);
}
function cloneSelectValue(nativeNode, clonedNode) {
	if (isInstanceOfElement(nativeNode, HTMLSelectElement)) {
		const clonedSelect = clonedNode;
		const selectedOption = Array.from(clonedSelect.children).find((child) => nativeNode.value === child.getAttribute("value"));
		if (selectedOption) selectedOption.setAttribute("selected", "");
	}
}
function decorate(nativeNode, clonedNode, options) {
	if (isInstanceOfElement(clonedNode, Element)) {
		cloneCSSStyle(nativeNode, clonedNode, options);
		clonePseudoElements(nativeNode, clonedNode, options);
		cloneInputValue(nativeNode, clonedNode);
		cloneSelectValue(nativeNode, clonedNode);
	}
	return clonedNode;
}
async function ensureSVGSymbols(clone, options) {
	const uses = clone.querySelectorAll ? clone.querySelectorAll("use") : [];
	if (uses.length === 0) return clone;
	const processedDefs = {};
	for (let i = 0; i < uses.length; i++) {
		const id = uses[i].getAttribute("xlink:href");
		if (id) {
			const exist = clone.querySelector(id);
			const definition = document.querySelector(id);
			if (!exist && definition && !processedDefs[id]) processedDefs[id] = await cloneNode(definition, options, true);
		}
	}
	const nodes = Object.values(processedDefs);
	if (nodes.length) {
		const ns = "http://www.w3.org/1999/xhtml";
		const svg = document.createElementNS(ns, "svg");
		svg.setAttribute("xmlns", ns);
		svg.style.position = "absolute";
		svg.style.width = "0";
		svg.style.height = "0";
		svg.style.overflow = "hidden";
		svg.style.display = "none";
		const defs = document.createElementNS(ns, "defs");
		svg.appendChild(defs);
		for (let i = 0; i < nodes.length; i++) defs.appendChild(nodes[i]);
		clone.appendChild(svg);
	}
	return clone;
}
async function cloneNode(node, options, isRoot) {
	if (!isRoot && options.filter && !options.filter(node)) return null;
	return Promise.resolve(node).then((clonedNode) => cloneSingleNode(clonedNode, options)).then((clonedNode) => cloneChildren(node, clonedNode, options)).then((clonedNode) => decorate(node, clonedNode, options)).then((clonedNode) => ensureSVGSymbols(clonedNode, options));
}
// node_modules/html-to-image/es/embed-resources.js
var URL_REGEX = /url\((['"]?)([^'"]+?)\1\)/g;
var URL_WITH_FORMAT_REGEX = /url\([^)]+\)\s*format\((["']?)([^"']+)\1\)/g;
var FONT_SRC_REGEX = /src:\s*(?:url\([^)]+\)\s*format\([^)]+\)[,;]\s*)+/g;
function toRegex(url) {
	const escaped = url.replace(/([.*+?^${}()|\[\]\/\\])/g, "\\$1");
	return new RegExp(`(url\\(['"]?)(${escaped})(['"]?\\))`, "g");
}
function parseURLs(cssText) {
	const urls = [];
	cssText.replace(URL_REGEX, (raw, quotation, url) => {
		urls.push(url);
		return raw;
	});
	return urls.filter((url) => !isDataUrl(url));
}
async function embed(cssText, resourceURL, baseURL, options, getContentFromUrl) {
	try {
		const resolvedURL = baseURL ? resolveUrl(resourceURL, baseURL) : resourceURL;
		const contentType = getMimeType(resourceURL);
		let dataURL;
		if (getContentFromUrl) dataURL = makeDataUrl(await getContentFromUrl(resolvedURL), contentType);
		else dataURL = await resourceToDataURL(resolvedURL, contentType, options);
		return cssText.replace(toRegex(resourceURL), `$1${dataURL}$3`);
	} catch (error) {}
	return cssText;
}
function filterPreferredFontFormat(str, { preferredFontFormat }) {
	return !preferredFontFormat ? str : str.replace(FONT_SRC_REGEX, (match) => {
		while (true) {
			const [src, , format] = URL_WITH_FORMAT_REGEX.exec(match) || [];
			if (!format) return "";
			if (format === preferredFontFormat) return `src: ${src};`;
		}
	});
}
function shouldEmbed(url) {
	return url.search(URL_REGEX) !== -1;
}
async function embedResources(cssText, baseUrl, options) {
	if (!shouldEmbed(cssText)) return cssText;
	const filteredCSSText = filterPreferredFontFormat(cssText, options);
	return parseURLs(filteredCSSText).reduce((deferred, url) => deferred.then((css) => embed(css, url, baseUrl, options)), Promise.resolve(filteredCSSText));
}
// node_modules/html-to-image/es/embed-images.js
async function embedProp(propName, node, options) {
	var _a;
	const propValue = (_a = node.style) === null || _a === void 0 ? void 0 : _a.getPropertyValue(propName);
	if (propValue) {
		const cssString = await embedResources(propValue, null, options);
		node.style.setProperty(propName, cssString, node.style.getPropertyPriority(propName));
		return true;
	}
	return false;
}
async function embedBackground(clonedNode, options) {
	await embedProp("background", clonedNode, options) || await embedProp("background-image", clonedNode, options);
	await embedProp("mask", clonedNode, options) || await embedProp("-webkit-mask", clonedNode, options) || await embedProp("mask-image", clonedNode, options) || await embedProp("-webkit-mask-image", clonedNode, options);
}
async function embedImageNode(clonedNode, options) {
	const isImageElement = isInstanceOfElement(clonedNode, HTMLImageElement);
	if (!(isImageElement && !isDataUrl(clonedNode.src)) && !(isInstanceOfElement(clonedNode, SVGImageElement) && !isDataUrl(clonedNode.href.baseVal))) return;
	const url = isImageElement ? clonedNode.src : clonedNode.href.baseVal;
	const dataURL = await resourceToDataURL(url, getMimeType(url), options);
	await new Promise((resolve, reject) => {
		clonedNode.onload = resolve;
		clonedNode.onerror = options.onImageErrorHandler ? (...attributes) => {
			try {
				resolve(options.onImageErrorHandler(...attributes));
			} catch (error) {
				reject(error);
			}
		} : reject;
		const image = clonedNode;
		if (image.decode) image.decode = resolve;
		if (image.loading === "lazy") image.loading = "eager";
		if (isImageElement) {
			clonedNode.srcset = "";
			clonedNode.src = dataURL;
		} else clonedNode.href.baseVal = dataURL;
	});
}
async function embedChildren(clonedNode, options) {
	const deferreds = toArray(clonedNode.childNodes).map((child) => embedImages(child, options));
	await Promise.all(deferreds).then(() => clonedNode);
}
async function embedImages(clonedNode, options) {
	if (isInstanceOfElement(clonedNode, Element)) {
		await embedBackground(clonedNode, options);
		await embedImageNode(clonedNode, options);
		await embedChildren(clonedNode, options);
	}
}
// node_modules/html-to-image/es/apply-style.js
function applyStyle(node, options) {
	const { style } = node;
	if (options.backgroundColor) style.backgroundColor = options.backgroundColor;
	if (options.width) style.width = `${options.width}px`;
	if (options.height) style.height = `${options.height}px`;
	const manual = options.style;
	if (manual != null) Object.keys(manual).forEach((key) => {
		style[key] = manual[key];
	});
	return node;
}
// node_modules/html-to-image/es/embed-webfonts.js
var cssFetchCache = {};
async function fetchCSS(url) {
	let cache = cssFetchCache[url];
	if (cache != null) return cache;
	cache = {
		url,
		cssText: await (await fetch(url)).text()
	};
	cssFetchCache[url] = cache;
	return cache;
}
async function embedFonts(data, options) {
	let cssText = data.cssText;
	const regexUrl = /url\(["']?([^"')]+)["']?\)/g;
	const loadFonts = (cssText.match(/url\([^)]+\)/g) || []).map(async (loc) => {
		let url = loc.replace(regexUrl, "$1");
		if (!url.startsWith("https://")) url = new URL(url, data.url).href;
		return fetchAsDataURL(url, options.fetchRequestInit, ({ result }) => {
			cssText = cssText.replace(loc, `url(${result})`);
			return [loc, result];
		});
	});
	return Promise.all(loadFonts).then(() => cssText);
}
function parseCSS(source) {
	if (source == null) return [];
	const result = [];
	let cssText = source.replace(/(\/\*[\s\S]*?\*\/)/gi, "");
	const keyframesRegex = /* @__PURE__ */ new RegExp("((@.*?keyframes [\\s\\S]*?){([\\s\\S]*?}\\s*?)})", "gi");
	while (true) {
		const matches = keyframesRegex.exec(cssText);
		if (matches === null) break;
		result.push(matches[0]);
	}
	cssText = cssText.replace(keyframesRegex, "");
	const importRegex = /@import[\s\S]*?url\([^)]*\)[\s\S]*?;/gi;
	const unifiedRegex = /* @__PURE__ */ new RegExp("((\\s*?(?:\\/\\*[\\s\\S]*?\\*\\/)?\\s*?@media[\\s\\S]*?){([\\s\\S]*?)}\\s*?})|(([\\s\\S]*?){([\\s\\S]*?)})", "gi");
	while (true) {
		let matches = importRegex.exec(cssText);
		if (matches === null) {
			matches = unifiedRegex.exec(cssText);
			if (matches === null) break;
			else importRegex.lastIndex = unifiedRegex.lastIndex;
		} else unifiedRegex.lastIndex = importRegex.lastIndex;
		result.push(matches[0]);
	}
	return result;
}
async function getCSSRules(styleSheets, options) {
	const ret = [];
	const deferreds = [];
	styleSheets.forEach((sheet) => {
		if ("cssRules" in sheet) try {
			toArray(sheet.cssRules || []).forEach((item, index) => {
				if (item.type === CSSRule.IMPORT_RULE) {
					let importIndex = index + 1;
					const url = item.href;
					const deferred = fetchCSS(url).then((metadata) => embedFonts(metadata, options)).then((cssText) => parseCSS(cssText).forEach((rule) => {
						try {
							sheet.insertRule(rule, rule.startsWith("@import") ? importIndex += 1 : sheet.cssRules.length);
						} catch (error) {
							console.error("Error inserting rule from remote css", {
								rule,
								error
							});
						}
					})).catch((e) => {
						console.error("Error loading remote css", e.toString());
					});
					deferreds.push(deferred);
				}
			});
		} catch (e) {
			const inline = styleSheets.find((a) => a.href == null) || document.styleSheets[0];
			if (sheet.href != null) deferreds.push(fetchCSS(sheet.href).then((metadata) => embedFonts(metadata, options)).then((cssText) => parseCSS(cssText).forEach((rule) => {
				inline.insertRule(rule, inline.cssRules.length);
			})).catch((err) => {
				console.error("Error loading remote stylesheet", err);
			}));
			console.error("Error inlining remote css file", e);
		}
	});
	return Promise.all(deferreds).then(() => {
		styleSheets.forEach((sheet) => {
			if ("cssRules" in sheet) try {
				toArray(sheet.cssRules || []).forEach((item) => {
					ret.push(item);
				});
			} catch (e) {
				console.error(`Error while reading CSS rules from ${sheet.href}`, e);
			}
		});
		return ret;
	});
}
function getWebFontRules(cssRules) {
	return cssRules.filter((rule) => rule.type === CSSRule.FONT_FACE_RULE).filter((rule) => shouldEmbed(rule.style.getPropertyValue("src")));
}
async function parseWebFontRules(node, options) {
	if (node.ownerDocument == null) throw new Error("Provided element is not within a Document");
	return getWebFontRules(await getCSSRules(toArray(node.ownerDocument.styleSheets), options));
}
function normalizeFontFamily(font) {
	return font.trim().replace(/["']/g, "");
}
function getUsedFonts(node) {
	const fonts = /* @__PURE__ */ new Set();
	function traverse(node) {
		(node.style.fontFamily || getComputedStyle(node).fontFamily).split(",").forEach((font) => {
			fonts.add(normalizeFontFamily(font));
		});
		Array.from(node.children).forEach((child) => {
			if (child instanceof HTMLElement) traverse(child);
		});
	}
	traverse(node);
	return fonts;
}
async function getWebFontCSS(node, options) {
	const rules = await parseWebFontRules(node, options);
	const usedFonts = getUsedFonts(node);
	return (await Promise.all(rules.filter((rule) => usedFonts.has(normalizeFontFamily(rule.style.fontFamily))).map((rule) => {
		const baseUrl = rule.parentStyleSheet ? rule.parentStyleSheet.href : null;
		return embedResources(rule.cssText, baseUrl, options);
	}))).join("\n");
}
async function embedWebFonts(clonedNode, options) {
	const cssText = options.fontEmbedCSS != null ? options.fontEmbedCSS : options.skipFonts ? null : await getWebFontCSS(clonedNode, options);
	if (cssText) {
		const styleNode = document.createElement("style");
		const sytleContent = document.createTextNode(cssText);
		styleNode.appendChild(sytleContent);
		if (clonedNode.firstChild) clonedNode.insertBefore(styleNode, clonedNode.firstChild);
		else clonedNode.appendChild(styleNode);
	}
}
// node_modules/html-to-image/es/index.js
var es_exports = /* @__PURE__ */ __exportAll({
	getFontEmbedCSS: () => getFontEmbedCSS,
	toBlob: () => toBlob,
	toCanvas: () => toCanvas,
	toJpeg: () => toJpeg,
	toPixelData: () => toPixelData,
	toPng: () => toPng,
	toSvg: () => toSvg
});
async function toSvg(node, options = {}) {
	const { width, height } = getImageSize(node, options);
	const clonedNode = await cloneNode(node, options, true);
	await embedWebFonts(clonedNode, options);
	await embedImages(clonedNode, options);
	applyStyle(clonedNode, options);
	return await nodeToDataURL(clonedNode, width, height);
}
async function toCanvas(node, options = {}) {
	const { width, height } = getImageSize(node, options);
	const img = await createImage(await toSvg(node, options));
	const canvas = document.createElement("canvas");
	const context = canvas.getContext("2d");
	const ratio = options.pixelRatio || getPixelRatio();
	const canvasWidth = options.canvasWidth || width;
	const canvasHeight = options.canvasHeight || height;
	canvas.width = canvasWidth * ratio;
	canvas.height = canvasHeight * ratio;
	if (!options.skipAutoScale) checkCanvasDimensions(canvas);
	canvas.style.width = `${canvasWidth}`;
	canvas.style.height = `${canvasHeight}`;
	if (options.backgroundColor) {
		context.fillStyle = options.backgroundColor;
		context.fillRect(0, 0, canvas.width, canvas.height);
	}
	context.drawImage(img, 0, 0, canvas.width, canvas.height);
	return canvas;
}
async function toPixelData(node, options = {}) {
	const { width, height } = getImageSize(node, options);
	return (await toCanvas(node, options)).getContext("2d").getImageData(0, 0, width, height).data;
}
async function toPng(node, options = {}) {
	return (await toCanvas(node, options)).toDataURL();
}
async function toJpeg(node, options = {}) {
	return (await toCanvas(node, options)).toDataURL("image/jpeg", options.quality || 1);
}
async function toBlob(node, options = {}) {
	return await canvasToBlob(await toCanvas(node, options));
}
async function getFontEmbedCSS(node, options = {}) {
	return getWebFontCSS(node, options);
}
// node_modules/@capacitor/core/dist/index.js
/*! Capacitor: https://capacitorjs.com/ - MIT License */
var ExceptionCode;
(function(ExceptionCode) {
	/**
	* API is not implemented.
	*
	* This usually means the API can't be used because it is not implemented for
	* the current platform.
	*/
	ExceptionCode["Unimplemented"] = "UNIMPLEMENTED";
	/**
	* API is not available.
	*
	* This means the API can't be used right now because:
	*   - it is currently missing a prerequisite, such as network connectivity
	*   - it requires a particular platform or browser version
	*/
	ExceptionCode["Unavailable"] = "UNAVAILABLE";
})(ExceptionCode || (ExceptionCode = {}));
var CapacitorException = class extends Error {
	constructor(message, code, data) {
		super(message);
		this.message = message;
		this.code = code;
		this.data = data;
	}
};
var getPlatformId = (win) => {
	var _a, _b;
	if (win === null || win === void 0 ? void 0 : win.androidBridge) return "android";
	else if ((_b = (_a = win === null || win === void 0 ? void 0 : win.webkit) === null || _a === void 0 ? void 0 : _a.messageHandlers) === null || _b === void 0 ? void 0 : _b.bridge) return "ios";
	else return "web";
};
var createCapacitor = (win) => {
	const capCustomPlatform = win.CapacitorCustomPlatform || null;
	const cap = win.Capacitor || {};
	const Plugins = cap.Plugins = cap.Plugins || {};
	const getPlatform = () => {
		return capCustomPlatform !== null ? capCustomPlatform.name : getPlatformId(win);
	};
	const isNativePlatform = () => getPlatform() !== "web";
	const isPluginAvailable = (pluginName) => {
		const plugin = registeredPlugins.get(pluginName);
		if (plugin === null || plugin === void 0 ? void 0 : plugin.platforms.has(getPlatform())) return true;
		if (getPluginHeader(pluginName)) return true;
		return false;
	};
	const getPluginHeader = (pluginName) => {
		var _a;
		return (_a = cap.PluginHeaders) === null || _a === void 0 ? void 0 : _a.find((h) => h.name === pluginName);
	};
	const handleError = (err) => win.console.error(err);
	const registeredPlugins = /* @__PURE__ */ new Map();
	const registerPlugin = (pluginName, jsImplementations = {}) => {
		const registeredPlugin = registeredPlugins.get(pluginName);
		if (registeredPlugin) {
			console.warn(`Capacitor plugin "${pluginName}" already registered. Cannot register plugins twice.`);
			return registeredPlugin.proxy;
		}
		const platform = getPlatform();
		const pluginHeader = getPluginHeader(pluginName);
		let jsImplementation;
		const loadPluginImplementation = async () => {
			if (!jsImplementation && platform in jsImplementations) jsImplementation = typeof jsImplementations[platform] === "function" ? jsImplementation = await jsImplementations[platform]() : jsImplementation = jsImplementations[platform];
			else if (capCustomPlatform !== null && !jsImplementation && "web" in jsImplementations) jsImplementation = typeof jsImplementations["web"] === "function" ? jsImplementation = await jsImplementations["web"]() : jsImplementation = jsImplementations["web"];
			return jsImplementation;
		};
		const createPluginMethod = (impl, prop) => {
			var _a, _b;
			if (pluginHeader) {
				const methodHeader = pluginHeader === null || pluginHeader === void 0 ? void 0 : pluginHeader.methods.find((m) => prop === m.name);
				if (methodHeader) {
					if (methodHeader.rtype === "promise") return (options) => cap.nativePromise(pluginName, prop.toString(), options);
					else return (options, callback) => cap.nativeCallback(pluginName, prop.toString(), options, callback);
				} else if (impl) return (_a = impl[prop]) === null || _a === void 0 ? void 0 : _a.bind(impl);
			} else if (impl) return (_b = impl[prop]) === null || _b === void 0 ? void 0 : _b.bind(impl);
			else throw new CapacitorException(`"${pluginName}" plugin is not implemented on ${platform}`, ExceptionCode.Unimplemented);
		};
		const createPluginMethodWrapper = (prop) => {
			let remove;
			const wrapper = (...args) => {
				const p = loadPluginImplementation().then((impl) => {
					const fn = createPluginMethod(impl, prop);
					if (fn) {
						const p = fn(...args);
						remove = p === null || p === void 0 ? void 0 : p.remove;
						return p;
					} else throw new CapacitorException(`"${pluginName}.${prop}()" is not implemented on ${platform}`, ExceptionCode.Unimplemented);
				});
				if (prop === "addListener") p.remove = async () => remove();
				return p;
			};
			wrapper.toString = () => `${prop.toString()}() { [capacitor code] }`;
			Object.defineProperty(wrapper, "name", {
				value: prop,
				writable: false,
				configurable: false
			});
			return wrapper;
		};
		const addListener = createPluginMethodWrapper("addListener");
		const removeListener = createPluginMethodWrapper("removeListener");
		const addListenerNative = (eventName, callback) => {
			const call = addListener({ eventName }, callback).then((callbackId) => callbackId);
			const remove = async () => {
				const callbackId = await call;
				await removeListener({
					eventName,
					callbackId
				});
			};
			const p = new Promise((resolve) => call.then(() => resolve({ remove })));
			p.remove = async () => {
				console.warn(`Using addListener() without 'await' is deprecated.`);
				await remove();
			};
			return p;
		};
		const proxy = new Proxy({}, { get(_, prop) {
			switch (prop) {
				case "$$typeof": return;
				case "toJSON": return () => ({});
				case "addListener": return pluginHeader ? addListenerNative : addListener;
				case "removeListener": return removeListener;
				default: return createPluginMethodWrapper(prop);
			}
		} });
		Plugins[pluginName] = proxy;
		registeredPlugins.set(pluginName, {
			name: pluginName,
			proxy,
			platforms: /* @__PURE__ */ new Set([...Object.keys(jsImplementations), ...pluginHeader ? [platform] : []])
		});
		return proxy;
	};
	if (!cap.convertFileSrc) cap.convertFileSrc = (filePath) => filePath;
	cap.getPlatform = getPlatform;
	cap.handleError = handleError;
	cap.isNativePlatform = isNativePlatform;
	cap.isPluginAvailable = isPluginAvailable;
	cap.registerPlugin = registerPlugin;
	cap.Exception = CapacitorException;
	cap.DEBUG = !!cap.DEBUG;
	cap.isLoggingEnabled = !!cap.isLoggingEnabled;
	return cap;
};
var initCapacitorGlobal = (win) => win.Capacitor = createCapacitor(win);
var Capacitor = /*#__PURE__*/ initCapacitorGlobal(typeof globalThis !== "undefined" ? globalThis : typeof self !== "undefined" ? self : typeof window !== "undefined" ? window : typeof global !== "undefined" ? global : {});
var registerPlugin = Capacitor.registerPlugin;
/**
* Base class web plugins should extend.
*/
var WebPlugin = class {
	constructor() {
		this.listeners = {};
		this.retainedEventArguments = {};
		this.windowListeners = {};
	}
	addListener(eventName, listenerFunc) {
		let firstListener = false;
		if (!this.listeners[eventName]) {
			this.listeners[eventName] = [];
			firstListener = true;
		}
		this.listeners[eventName].push(listenerFunc);
		const windowListener = this.windowListeners[eventName];
		if (windowListener && !windowListener.registered) this.addWindowListener(windowListener);
		if (firstListener) this.sendRetainedArgumentsForEvent(eventName);
		const remove = async () => this.removeListener(eventName, listenerFunc);
		return Promise.resolve({ remove });
	}
	async removeAllListeners() {
		this.listeners = {};
		for (const listener in this.windowListeners) this.removeWindowListener(this.windowListeners[listener]);
		this.windowListeners = {};
	}
	notifyListeners(eventName, data, retainUntilConsumed) {
		const listeners = this.listeners[eventName];
		if (!listeners) {
			if (retainUntilConsumed) {
				let args = this.retainedEventArguments[eventName];
				if (!args) args = [];
				args.push(data);
				this.retainedEventArguments[eventName] = args;
			}
			return;
		}
		listeners.forEach((listener) => listener(data));
	}
	hasListeners(eventName) {
		var _a;
		return !!((_a = this.listeners[eventName]) === null || _a === void 0 ? void 0 : _a.length);
	}
	registerWindowListener(windowEventName, pluginEventName) {
		this.windowListeners[pluginEventName] = {
			registered: false,
			windowEventName,
			pluginEventName,
			handler: (event) => {
				this.notifyListeners(pluginEventName, event);
			}
		};
	}
	unimplemented(msg = "not implemented") {
		return new Capacitor.Exception(msg, ExceptionCode.Unimplemented);
	}
	unavailable(msg = "not available") {
		return new Capacitor.Exception(msg, ExceptionCode.Unavailable);
	}
	async removeListener(eventName, listenerFunc) {
		const listeners = this.listeners[eventName];
		if (!listeners) return;
		const index = listeners.indexOf(listenerFunc);
		if (index !== -1) this.listeners[eventName].splice(index, 1);
		if (!this.listeners[eventName].length) this.removeWindowListener(this.windowListeners[eventName]);
	}
	addWindowListener(handle) {
		window.addEventListener(handle.windowEventName, handle.handler);
		handle.registered = true;
	}
	removeWindowListener(handle) {
		if (!handle) return;
		window.removeEventListener(handle.windowEventName, handle.handler);
		handle.registered = false;
	}
	sendRetainedArgumentsForEvent(eventName) {
		const args = this.retainedEventArguments[eventName];
		if (!args) return;
		delete this.retainedEventArguments[eventName];
		args.forEach((arg) => {
			this.notifyListeners(eventName, arg);
		});
	}
};
/******** END WEB VIEW PLUGIN ********/
/******** COOKIES PLUGIN ********/
/**
* Safely web encode a string value (inspired by js-cookie)
* @param str The string value to encode
*/
var encode = (str) => encodeURIComponent(str).replace(/%(2[346B]|5E|60|7C)/g, decodeURIComponent).replace(/[()]/g, escape);
/**
* Safely web decode a string value (inspired by js-cookie)
* @param str The string value to decode
*/
var decode = (str) => str.replace(/(%[\dA-F]{2})+/gi, decodeURIComponent);
var CapacitorCookiesPluginWeb = class extends WebPlugin {
	async getCookies() {
		const cookies = document.cookie;
		const cookieMap = {};
		cookies.split(";").forEach((cookie) => {
			if (cookie.length <= 0) return;
			let [key, value] = cookie.replace(/=/, "CAP_COOKIE").split("CAP_COOKIE");
			key = decode(key).trim();
			value = decode(value).trim();
			cookieMap[key] = value;
		});
		return cookieMap;
	}
	async setCookie(options) {
		try {
			const encodedKey = encode(options.key);
			const encodedValue = encode(options.value);
			const expires = options.expires ? `; expires=${options.expires.replace("expires=", "")}` : "";
			const path = (options.path || "/").replace("path=", "");
			const domain = options.url != null && options.url.length > 0 ? `domain=${options.url}` : "";
			document.cookie = `${encodedKey}=${encodedValue || ""}${expires}; path=${path}; ${domain};`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async deleteCookie(options) {
		try {
			document.cookie = `${options.key}=; Max-Age=0`;
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearCookies() {
		try {
			const cookies = document.cookie.split(";") || [];
			for (const cookie of cookies) document.cookie = cookie.replace(/^ +/, "").replace(/=.*/, `=;expires=${(/* @__PURE__ */ new Date()).toUTCString()};path=/`);
		} catch (error) {
			return Promise.reject(error);
		}
	}
	async clearAllCookies() {
		try {
			await this.clearCookies();
		} catch (error) {
			return Promise.reject(error);
		}
	}
};
registerPlugin("CapacitorCookies", { web: () => new CapacitorCookiesPluginWeb() });
/**
* Read in a Blob value and return it as a base64 string
* @param blob The blob value to convert to a base64 string
*/
var readBlobAsBase64 = async (blob) => new Promise((resolve, reject) => {
	const reader = new FileReader();
	reader.onload = () => {
		const base64String = reader.result;
		resolve(base64String.indexOf(",") >= 0 ? base64String.split(",")[1] : base64String);
	};
	reader.onerror = (error) => reject(error);
	reader.readAsDataURL(blob);
});
/**
* Normalize an HttpHeaders map by lowercasing all of the values
* @param headers The HttpHeaders object to normalize
*/
var normalizeHttpHeaders = (headers = {}) => {
	const originalKeys = Object.keys(headers);
	return Object.keys(headers).map((k) => k.toLocaleLowerCase()).reduce((acc, key, index) => {
		acc[key] = headers[originalKeys[index]];
		return acc;
	}, {});
};
/**
* Builds a string of url parameters that
* @param params A map of url parameters
* @param shouldEncode true if you should encodeURIComponent() the values (true by default)
*/
var buildUrlParams = (params, shouldEncode = true) => {
	if (!params) return null;
	return Object.entries(params).reduce((accumulator, entry) => {
		const [key, value] = entry;
		let encodedValue;
		let item;
		if (Array.isArray(value)) {
			item = "";
			value.forEach((str) => {
				encodedValue = shouldEncode ? encodeURIComponent(str) : str;
				item += `${key}=${encodedValue}&`;
			});
			item.slice(0, -1);
		} else {
			encodedValue = shouldEncode ? encodeURIComponent(value) : value;
			item = `${key}=${encodedValue}`;
		}
		return `${accumulator}&${item}`;
	}, "").substr(1);
};
/**
* Build the RequestInit object based on the options passed into the initial request
* @param options The Http plugin options
* @param extra Any extra RequestInit values
*/
var buildRequestInit = (options, extra = {}) => {
	const output = Object.assign({
		method: options.method || "GET",
		headers: options.headers
	}, extra);
	const type = normalizeHttpHeaders(options.headers)["content-type"] || "";
	if (typeof options.data === "string") output.body = options.data;
	else if (type.includes("application/x-www-form-urlencoded")) {
		const params = new URLSearchParams();
		for (const [key, value] of Object.entries(options.data || {})) params.set(key, value);
		output.body = params.toString();
	} else if (type.includes("multipart/form-data") || options.data instanceof FormData) {
		const form = new FormData();
		if (options.data instanceof FormData) options.data.forEach((value, key) => {
			form.append(key, value);
		});
		else for (const key of Object.keys(options.data)) form.append(key, options.data[key]);
		output.body = form;
		const headers = new Headers(output.headers);
		headers.delete("content-type");
		output.headers = headers;
	} else if (type.includes("application/json") || typeof options.data === "object") output.body = JSON.stringify(options.data);
	return output;
};
var CapacitorHttpPluginWeb = class extends WebPlugin {
	/**
	* Perform an Http request given a set of options
	* @param options Options to build the HTTP request
	*/
	async request(options) {
		const requestInit = buildRequestInit(options, options.webFetchExtra);
		const urlParams = buildUrlParams(options.params, options.shouldEncodeUrlParams);
		const url = urlParams ? `${options.url}?${urlParams}` : options.url;
		const response = await fetch(url, requestInit);
		const contentType = response.headers.get("content-type") || "";
		let { responseType = "text" } = response.ok ? options : {};
		if (contentType.includes("application/json")) responseType = "json";
		let data;
		let blob;
		switch (responseType) {
			case "arraybuffer":
			case "blob":
				blob = await response.blob();
				data = await readBlobAsBase64(blob);
				break;
			case "json":
				data = await response.json();
				break;
			default: data = await response.text();
		}
		const headers = {};
		response.headers.forEach((value, key) => {
			headers[key] = value;
		});
		return {
			data,
			headers,
			status: response.status,
			url: response.url
		};
	}
	/**
	* Perform an Http GET request given a set of options
	* @param options Options to build the HTTP request
	*/
	async get(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "GET" }));
	}
	/**
	* Perform an Http POST request given a set of options
	* @param options Options to build the HTTP request
	*/
	async post(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "POST" }));
	}
	/**
	* Perform an Http PUT request given a set of options
	* @param options Options to build the HTTP request
	*/
	async put(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PUT" }));
	}
	/**
	* Perform an Http PATCH request given a set of options
	* @param options Options to build the HTTP request
	*/
	async patch(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "PATCH" }));
	}
	/**
	* Perform an Http DELETE request given a set of options
	* @param options Options to build the HTTP request
	*/
	async delete(options) {
		return this.request(Object.assign(Object.assign({}, options), { method: "DELETE" }));
	}
};
registerPlugin("CapacitorHttp", { web: () => new CapacitorHttpPluginWeb() });
/******** END HTTP PLUGIN ********/
/******** SYSTEM BARS PLUGIN ********/
/**
* Available status bar styles.
*/
var SystemBarsStyle;
(function(SystemBarsStyle) {
	/**
	* Light system bar content on a dark background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Dark"] = "DARK";
	/**
	* For dark system bar content on a light background.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Light"] = "LIGHT";
	/**
	* The style is based on the device appearance or the underlying content.
	* If the device is using Dark mode, the system bars content will be light.
	* If the device is using Light mode, the system bars content will be dark.
	*
	* @since 8.0.0
	*/
	SystemBarsStyle["Default"] = "DEFAULT";
})(SystemBarsStyle || (SystemBarsStyle = {}));
/**
* Available system bar types.
*/
var SystemBarType;
(function(SystemBarType) {
	/**
	* The top status bar on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["StatusBar"] = "StatusBar";
	/**
	* The navigation bar (or gesture bar on iOS) on both Android and iOS.
	*
	* @since 8.0.0
	*/
	SystemBarType["NavigationBar"] = "NavigationBar";
})(SystemBarType || (SystemBarType = {}));
var SystemBarsPluginWeb = class extends WebPlugin {
	async setStyle() {
		this.unavailable("not available for web");
	}
	async setAnimation() {
		this.unavailable("not available for web");
	}
	async show() {
		this.unavailable("not available for web");
	}
	async hide() {
		this.unavailable("not available for web");
	}
};
registerPlugin("SystemBars", { web: () => new SystemBarsPluginWeb() });
// node_modules/@capacitor/synapse/dist/synapse.mjs
function s(t) {
	t.CapacitorUtils.Synapse = new Proxy({}, { get(e, n) {
		return new Proxy({}, { get(w, o) {
			return (c, p, r) => {
				const i = t.Capacitor.Plugins[n];
				if (i === void 0) {
					r(/* @__PURE__ */ new Error(`Capacitor plugin ${n} not found`));
					return;
				}
				if (typeof i[o] != "function") {
					r(/* @__PURE__ */ new Error(`Method ${o} not found in Capacitor plugin ${n}`));
					return;
				}
				(async () => {
					try {
						p(await i[o](c));
					} catch (a) {
						r(a);
					}
				})();
			};
		} });
	} });
}
function u(t) {
	t.CapacitorUtils.Synapse = new Proxy({}, { get(e, n) {
		return t.cordova.plugins[n];
	} });
}
function f(t = !1) {
	typeof window > "u" || (window.CapacitorUtils = window.CapacitorUtils || {}, window.Capacitor !== void 0 && !t ? s(window) : window.cordova !== void 0 && u(window));
}
// node_modules/@capacitor/filesystem/dist/esm/definitions.js
var Directory;
(function(Directory) {
	/**
	* The Documents directory.
	* On iOS it's the app's documents directory.
	* Use this directory to store user-generated content.
	* On Android it's the Public Documents folder, so it's accessible from other apps.
	* It's not accessible on Android 10 unless the app enables legacy External Storage
	* by adding `android:requestLegacyExternalStorage="true"` in the `application` tag
	* in the `AndroidManifest.xml`.
	* On Android 11 or newer the app can only access the files/folders the app created.
	*
	* @since 1.0.0
	*/
	Directory["Documents"] = "DOCUMENTS";
	/**
	* The Data directory.
	* On iOS it will use the Documents directory.
	* On Android it's the directory holding application files.
	* Files will be deleted when the application is uninstalled.
	*
	* @since 1.0.0
	*/
	Directory["Data"] = "DATA";
	/**
	* The Library directory.
	* On iOS it will use the Library directory.
	* On Android it's the directory holding application files.
	* Files will be deleted when the application is uninstalled.
	*
	* @since 1.1.0
	*/
	Directory["Library"] = "LIBRARY";
	/**
	* The Cache directory.
	* Can be deleted in cases of low memory, so use this directory to write app-specific files.
	* that your app can re-create easily.
	*
	* @since 1.0.0
	*/
	Directory["Cache"] = "CACHE";
	/**
	* The external directory.
	* On iOS it will use the Documents directory.
	* On Android it's the directory on the primary shared/external
	* storage device where the application can place persistent files it owns.
	* These files are internal to the applications, and not typically visible
	* to the user as media.
	* Files will be deleted when the application is uninstalled.
	*
	* @since 1.0.0
	*/
	Directory["External"] = "EXTERNAL";
	/**
	* The external storage directory.
	* On iOS it will use the Documents directory.
	* On Android it's the primary shared/external storage directory.
	* It's not accessible on Android 10 unless the app enables legacy External Storage
	* by adding `android:requestLegacyExternalStorage="true"` in the `application` tag
	* in the `AndroidManifest.xml`.
	* It's not accessible on Android 11 or newer.
	*
	* @since 1.0.0
	*/
	Directory["ExternalStorage"] = "EXTERNAL_STORAGE";
	/**
	* The external cache directory.
	* On iOS it will use the Documents directory.
	* On Android it's the primary shared/external cache.
	*
	* @since 7.1.0
	*/
	Directory["ExternalCache"] = "EXTERNAL_CACHE";
	/**
	* The Library directory without cloud backup. Used in iOS.
	* On Android it's the directory holding application files.
	*
	* @since 7.1.0
	*/
	Directory["LibraryNoCloud"] = "LIBRARY_NO_CLOUD";
	/**
	* A temporary directory for iOS.
	* On Android it's the directory holding the application cache.
	*
	* @since 7.1.0
	*/
	Directory["Temporary"] = "TEMPORARY";
})(Directory || (Directory = {}));
var Encoding;
(function(Encoding) {
	/**
	* Eight-bit UCS Transformation Format
	*
	* @since 1.0.0
	*/
	Encoding["UTF8"] = "utf8";
	/**
	* Seven-bit ASCII, a.k.a. ISO646-US, a.k.a. the Basic Latin block of the
	* Unicode character set
	* This encoding is only supported on Android.
	*
	* @since 1.0.0
	*/
	Encoding["ASCII"] = "ascii";
	/**
	* Sixteen-bit UCS Transformation Format, byte order identified by an
	* optional byte-order mark
	* This encoding is only supported on Android.
	*
	* @since 1.0.0
	*/
	Encoding["UTF16"] = "utf16";
})(Encoding || (Encoding = {}));
// node_modules/@capacitor/filesystem/dist/esm/index.js
var Filesystem = registerPlugin("Filesystem", { web: () => __vitePreload(() => import("./web-ORd_6oyZ.js").then((m) => new m.FilesystemWeb()), []) });
f();
// node_modules/@capacitor/share/dist/esm/index.js
var Share = registerPlugin("Share", { web: () => __vitePreload(() => import("./web-5FFa6biI.js").then((m) => new m.ShareWeb()), []) });
// app.js
var NativeExport = registerPlugin("NativeExport");
var DEFAULT_CODE = "";
var COLOR_PRESETS = [
	{
		name: "GitHub Dark",
		hex: "#0D1117"
	},
	{
		name: "Title Dark",
		hex: "#1B1F25"
	},
	{
		name: "Dark Dimmed",
		hex: "#22272E"
	},
	{
		name: "Title Slate",
		hex: "#2D333B"
	},
	{
		name: "VS Code",
		hex: "#1E1E1E"
	},
	{
		name: "Tokyo Night",
		hex: "#1A1B26"
	},
	{
		name: "One Dark",
		hex: "#282C34"
	},
	{
		name: "Obsidian",
		hex: "#111113"
	},
	{
		name: "Pure Black",
		hex: "#000000"
	},
	{
		name: "Light Paper",
		hex: "#F6F8FA"
	},
	{
		name: "Pure White",
		hex: "#FFFFFF"
	}
];
var LANGUAGE_META = {
	css: {
		label: "CSS",
		hljs: "css",
		devicon: "devicon-css3-plain colored",
		color: "#1572B6"
	},
	javascript: {
		label: "JavaScript",
		hljs: "javascript",
		devicon: "devicon-javascript-plain colored",
		color: "#F0DB4F"
	},
	typescript: {
		label: "TypeScript",
		hljs: "typescript",
		devicon: "devicon-typescript-plain colored",
		color: "#3178C6"
	},
	html: {
		label: "HTML",
		hljs: "xml",
		devicon: "devicon-html5-plain colored",
		color: "#E34F26"
	},
	python: {
		label: "Python",
		hljs: "python",
		devicon: "devicon-python-plain colored",
		color: "#3776AB"
	},
	java: {
		label: "Java",
		hljs: "java",
		devicon: "devicon-java-plain colored",
		color: "#EA2D2E"
	},
	json: {
		label: "JSON",
		hljs: "json",
		devicon: "devicon-json-plain",
		color: "#E5C07B"
	},
	bash: {
		label: "Bash",
		hljs: "bash",
		devicon: "devicon-bash-plain",
		color: "#57AB5A"
	},
	sql: {
		label: "SQL",
		hljs: "sql",
		devicon: "",
		color: "#6CB6FF"
	},
	go: {
		label: "Go",
		hljs: "go",
		devicon: "devicon-go-plain colored",
		color: "#00ACD7"
	},
	rust: {
		label: "Rust",
		hljs: "rust",
		devicon: "devicon-rust-original",
		color: "#F47067"
	},
	c: {
		label: "C",
		hljs: "c",
		devicon: "devicon-c-plain colored",
		color: "#659AD2"
	},
	cpp: {
		label: "C++",
		hljs: "cpp",
		devicon: "devicon-cplusplus-plain colored",
		color: "#659AD2"
	},
	csharp: {
		label: "C#",
		hljs: "csharp",
		devicon: "devicon-csharp-plain colored",
		color: "#B072D0"
	},
	php: {
		label: "PHP",
		hljs: "php",
		devicon: "devicon-php-plain colored",
		color: "#8892BF"
	},
	ruby: {
		label: "Ruby",
		hljs: "ruby",
		devicon: "devicon-ruby-plain colored",
		color: "#CC342D"
	},
	swift: {
		label: "Swift",
		hljs: "swift",
		devicon: "devicon-swift-plain colored",
		color: "#F05138"
	},
	kotlin: {
		label: "Kotlin",
		hljs: "kotlin",
		devicon: "devicon-kotlin-plain colored",
		color: "#7F52FF"
	},
	dart: {
		label: "Dart",
		hljs: "dart",
		devicon: "devicon-dart-plain colored",
		color: "#00B4AB"
	},
	yaml: {
		label: "YAML",
		hljs: "yaml",
		devicon: "devicon-yaml-plain",
		color: "#C69026"
	},
	markdown: {
		label: "Markdown",
		hljs: "markdown",
		devicon: "devicon-markdown-original",
		color: "#9CB3C9"
	},
	plaintext: {
		label: "Plain Text",
		hljs: "plaintext",
		devicon: "",
		color: "#8B949E"
	}
};
var LANGUAGE_DEFAULT_FILES = {
	html: "index.html",
	css: "style.css",
	javascript: "script.js",
	typescript: "app.ts",
	python: "main.py",
	java: "Main.java",
	json: "package.json",
	bash: "script.sh",
	sql: "query.sql",
	go: "main.go",
	rust: "main.rs",
	c: "main.c",
	cpp: "main.cpp",
	csharp: "Program.cs",
	php: "index.php",
	ruby: "main.rb",
	swift: "main.swift",
	kotlin: "Main.kt",
	dart: "main.dart",
	yaml: "config.yaml",
	markdown: "README.md",
	plaintext: "notes.txt"
};
var EXTENSION_MAP = {
	css: "css",
	js: "javascript",
	mjs: "javascript",
	cjs: "javascript",
	jsx: "javascript",
	ts: "typescript",
	mts: "typescript",
	cts: "typescript",
	tsx: "typescript",
	html: "html",
	htm: "html",
	xhtml: "html",
	svg: "html",
	xml: "html",
	py: "python",
	pyw: "python",
	java: "java",
	json: "json",
	jsonc: "json",
	sh: "bash",
	bash: "bash",
	zsh: "bash",
	sql: "sql",
	go: "go",
	rs: "rust",
	c: "c",
	h: "c",
	cpp: "cpp",
	cc: "cpp",
	cxx: "cpp",
	hpp: "cpp",
	hxx: "cpp",
	cs: "csharp",
	php: "php",
	rb: "ruby",
	swift: "swift",
	kt: "kotlin",
	kts: "kotlin",
	dart: "dart",
	yaml: "yaml",
	yml: "yaml",
	md: "markdown",
	markdown: "markdown",
	txt: "plaintext"
};
var els = {
	libraryNotice: document.getElementById("libraryNotice"),
	filenameInput: document.getElementById("filenameInput"),
	languageSelect: document.getElementById("languageSelect"),
	fontSizeSelect: document.getElementById("fontSizeSelect"),
	codeInput: document.getElementById("codeInput"),
	windowBgPicker: document.getElementById("windowBgPicker"),
	windowBgTrigger: document.getElementById("windowBgTrigger"),
	windowBgInput: document.getElementById("windowBgInput"),
	windowBgSwatch: document.getElementById("windowBgSwatch"),
	windowBgHex: document.getElementById("windowBgHex"),
	titleBarBgPicker: document.getElementById("titleBarBgPicker"),
	titleBarBgTrigger: document.getElementById("titleBarBgTrigger"),
	titleBarBgInput: document.getElementById("titleBarBgInput"),
	titleBarBgSwatch: document.getElementById("titleBarBgSwatch"),
	titleBarBgHex: document.getElementById("titleBarBgHex"),
	showControlsInput: document.getElementById("showControlsInput"),
	showFilenameInput: document.getElementById("showFilenameInput"),
	wrapLinesInput: document.getElementById("wrapLinesInput"),
	exportFormatSelect: document.getElementById("exportFormatSelect"),
	transparentToggleRow: document.getElementById("transparentToggleRow"),
	transparentBgInput: document.getElementById("transparentBgInput"),
	downloadBtn: document.getElementById("downloadBtn"),
	shareBtn: document.getElementById("shareBtn"),
	exportStatus: document.getElementById("exportStatus"),
	exportError: document.getElementById("exportError"),
	snapshotExportFrame: document.getElementById("snapshotExportFrame"),
	snapshotNode: document.getElementById("snapshotNode"),
	snapshotTitleBar: document.getElementById("snapshotTitleBar"),
	windowControls: document.getElementById("windowControls"),
	filenameTab: document.getElementById("filenameTab"),
	languageIconSlot: document.getElementById("languageIconSlot"),
	snapshotFilename: document.getElementById("snapshotFilename"),
	snapshotCodeWrap: document.getElementById("snapshotCodeWrap"),
	snapshotCode: document.getElementById("snapshotCode"),
	themeColorMeta: document.getElementById("themeColorMeta"),
	themeToggleBtn: document.getElementById("themeToggleBtn"),
	themeToggleIcon: document.getElementById("themeToggleIcon"),
	themeToggleLabel: document.getElementById("themeToggleLabel"),
	installAppBtn: document.getElementById("installAppBtn"),
	installAppLabel: document.getElementById("installAppLabel"),
	iosInstallModal: document.getElementById("iosInstallModal"),
	iosInstallCloseBtn: document.getElementById("iosInstallCloseBtn"),
	offlineToast: document.getElementById("offlineToast"),
	studioLayout: document.getElementById("studioLayout"),
	mobileTabButtons: Array.from(document.querySelectorAll(".mobile-tab-btn")),
	presetKeys: Array.from(document.querySelectorAll(".preset-key")),
	resetFontSizeBtn: document.getElementById("resetFontSizeBtn"),
	resetWindowBgBtn: document.getElementById("resetWindowBgBtn"),
	resetTitleBarBgBtn: document.getElementById("resetTitleBarBgBtn"),
	folderSelectWrap: document.querySelector(".folder-select-wrap"),
	folderPathInput: document.getElementById("folderPathInput"),
	selectFolderBtn: document.getElementById("selectFolderBtn"),
	resetFolderBtn: document.getElementById("resetFolderBtn"),
	folderPresetMenu: document.getElementById("folderPresetMenu"),
	folderPresetButtons: Array.from(document.querySelectorAll("[data-folder-preset]")),
	resetCodeBtn: document.getElementById("resetCodeBtn"),
	snapWidthInput: document.getElementById("snapWidthInput"),
	resetSnapSizeBtn: document.getElementById("resetSnapSizeBtn")
};
var THEME_STORAGE_KEY = "code-snapshot-studio-theme";
var FOLDER_PATH_STORAGE_KEY = "codesnap-save-folder-path";
var FOLDER_URI_STORAGE_KEY = "codesnap-save-folder-uri";
var FOLDER_DB_NAME = "codesnap-storage";
var FOLDER_DB_STORE = "handles";
var FOLDER_HANDLE_KEY = "export-directory";
var customSelectSyncMap = /* @__PURE__ */ new WeakMap();
var closeHandlers = [];
var isExporting = false;
var exportStatusTimer = null;
var selectedNativeFolderUri = "";
function createChevronSvg(className) {
	const svgNS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(svgNS, "svg");
	svg.setAttribute("viewBox", "0 0 16 16");
	svg.setAttribute("fill", "none");
	svg.setAttribute("stroke", "currentColor");
	svg.setAttribute("stroke-width", "1.8");
	svg.setAttribute("stroke-linecap", "round");
	svg.setAttribute("stroke-linejoin", "round");
	svg.setAttribute("aria-hidden", "true");
	if (className) svg.setAttribute("class", className);
	const path = document.createElementNS(svgNS, "path");
	path.setAttribute("d", "M4 6l4 4 4-4");
	svg.appendChild(path);
	return svg;
}
function closeAllMenus(exceptCloseFn = null) {
	for (const closeFn of closeHandlers) if (closeFn !== exceptCloseFn) closeFn();
}
function enhanceCustomSelect(selectEl, isCompact = false) {
	if (!selectEl) return;
	const wrapper = document.createElement("div");
	wrapper.className = "custom-select";
	selectEl.parentNode.insertBefore(wrapper, selectEl);
	wrapper.appendChild(selectEl);
	selectEl.classList.add("native-select-hidden");
	selectEl.tabIndex = -1;
	selectEl.setAttribute("aria-hidden", "true");
	const trigger = document.createElement("button");
	trigger.type = "button";
	trigger.className = isCompact ? "custom-select-trigger custom-select-trigger--compact" : "custom-select-trigger";
	trigger.setAttribute("aria-haspopup", "listbox");
	trigger.setAttribute("aria-expanded", "false");
	const labelId = selectEl.getAttribute("aria-labelledby");
	if (labelId) trigger.setAttribute("aria-labelledby", labelId);
	const valueSpan = document.createElement("span");
	valueSpan.className = "custom-select-value";
	const chevron = createChevronSvg("custom-select-chevron");
	trigger.append(valueSpan, chevron);
	const menu = document.createElement("div");
	menu.className = "custom-select-menu";
	menu.setAttribute("role", "listbox");
	menu.hidden = true;
	const optionButtons = Array.from(selectEl.options).map((opt) => {
		const btn = document.createElement("button");
		btn.type = "button";
		btn.className = "custom-select-option";
		btn.setAttribute("role", "option");
		btn.dataset.value = opt.value;
		btn.textContent = opt.textContent;
		btn.addEventListener("click", () => {
			if (selectEl.value !== opt.value) {
				selectEl.value = opt.value;
				selectEl.dispatchEvent(new Event("change", { bubbles: true }));
			}
			sync();
			close();
			trigger.focus();
		});
		menu.appendChild(btn);
		return btn;
	});
	wrapper.append(trigger, menu);
	function sync() {
		const selectedOpt = selectEl.options[selectEl.selectedIndex];
		valueSpan.textContent = selectedOpt ? selectedOpt.textContent : "";
		for (const btn of optionButtons) {
			const isSelected = btn.dataset.value === selectEl.value;
			btn.classList.toggle("is-selected", isSelected);
			btn.setAttribute("aria-selected", String(isSelected));
		}
	}
	function close() {
		if (menu.hidden) return;
		menu.hidden = true;
		menu.classList.remove("is-up");
		wrapper.classList.remove("is-open");
		trigger.setAttribute("aria-expanded", "false");
	}
	function open() {
		closeAllMenus(close);
		const rect = trigger.getBoundingClientRect();
		const spaceBelow = window.innerHeight - rect.bottom;
		menu.classList.toggle("is-up", spaceBelow < 220 && rect.top > spaceBelow);
		menu.hidden = false;
		wrapper.classList.add("is-open");
		trigger.setAttribute("aria-expanded", "true");
		const selectedBtn = optionButtons.find((btn) => btn.dataset.value === selectEl.value);
		if (selectedBtn) selectedBtn.scrollIntoView({ block: "nearest" });
	}
	trigger.addEventListener("click", () => {
		if (menu.hidden) open();
		else close();
	});
	trigger.addEventListener("keydown", (event) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			event.preventDefault();
			if (menu.hidden) open();
			const target = optionButtons.find((b) => b.dataset.value === selectEl.value) || optionButtons[0];
			if (target) target.focus();
		} else if (event.key === "Escape") close();
	});
	menu.addEventListener("keydown", (event) => {
		const currentIndex = optionButtons.indexOf(document.activeElement);
		if (event.key === "ArrowDown") {
			event.preventDefault();
			const next = optionButtons[Math.min(optionButtons.length - 1, currentIndex + 1)] || optionButtons[0];
			if (next) next.focus();
		} else if (event.key === "ArrowUp") {
			event.preventDefault();
			const prev = optionButtons[Math.max(0, currentIndex - 1)] || optionButtons[0];
			if (prev) prev.focus();
		} else if (event.key === "Escape") {
			event.preventDefault();
			close();
			trigger.focus();
		}
	});
	selectEl.addEventListener("change", sync);
	closeHandlers.push(close);
	customSelectSyncMap.set(selectEl, sync);
	sync();
}
function syncCustomSelect(selectEl) {
	const syncFn = customSelectSyncMap.get(selectEl);
	if (syncFn) syncFn();
}
function normalizeHex(raw) {
	if (!raw) return null;
	let hex = raw.trim().replace(/^#/, "");
	if (/^[0-9A-Fa-f]{3}$/.test(hex)) hex = hex.split("").map((c) => c + c).join("");
	if (!/^[0-9A-Fa-f]{6}$/.test(hex)) return null;
	return `#${hex.toUpperCase()}`;
}
function hexToRgb(hex) {
	const clean = hex.slice(1);
	return {
		r: parseInt(clean.slice(0, 2), 16),
		g: parseInt(clean.slice(2, 4), 16),
		b: parseInt(clean.slice(4, 6), 16)
	};
}
function rgbToHsv(r, g, b) {
	const rn = r / 255;
	const gn = g / 255;
	const bn = b / 255;
	const max = Math.max(rn, gn, bn);
	const d = max - Math.min(rn, gn, bn);
	let h = 0;
	if (d !== 0) {
		if (max === rn) h = (gn - bn) / d % 6;
		else if (max === gn) h = (bn - rn) / d + 2;
		else h = (rn - gn) / d + 4;
		h = Math.round(h * 60);
		if (h < 0) h += 360;
	}
	const s = max === 0 ? 0 : d / max;
	return {
		h,
		s,
		v: max
	};
}
function hsvToHex(h, s, v) {
	const c = v * s;
	const x = c * (1 - Math.abs(h / 60 % 2 - 1));
	const m = v - c;
	let rn = 0;
	let gn = 0;
	let bn = 0;
	if (h >= 0 && h < 60) {
		rn = c;
		gn = x;
		bn = 0;
	} else if (h >= 60 && h < 120) {
		rn = x;
		gn = c;
		bn = 0;
	} else if (h >= 120 && h < 180) {
		rn = 0;
		gn = c;
		bn = x;
	} else if (h >= 180 && h < 240) {
		rn = 0;
		gn = x;
		bn = c;
	} else if (h >= 240 && h < 300) {
		rn = x;
		gn = 0;
		bn = c;
	} else {
		rn = c;
		gn = 0;
		bn = x;
	}
	const toHex = (n) => Math.round((n + m) * 255).toString(16).padStart(2, "0");
	return `#${toHex(rn)}${toHex(gn)}${toHex(bn)}`.toUpperCase();
}
function enhanceColorPicker({ controlEl, triggerEl, inputEl, hexLabelEl, swatchEl, defaultHex, onChange }) {
	if (!controlEl || !triggerEl || !inputEl) return;
	const fallbackDefault = normalizeHex(defaultHex || inputEl.value) || "#0D1117";
	let currentHex = normalizeHex(inputEl.value) || fallbackDefault;
	let hsv = (() => {
		const { r, g, b } = hexToRgb(currentHex);
		return rgbToHsv(r, g, b);
	})();
	const popover = document.createElement("div");
	popover.className = "color-popover";
	popover.setAttribute("role", "dialog");
	popover.setAttribute("aria-label", "Color picker");
	popover.hidden = true;
	const svArea = document.createElement("div");
	svArea.className = "cp-sv-area";
	const svThumb = document.createElement("div");
	svThumb.className = "cp-sv-thumb";
	svArea.appendChild(svThumb);
	const hueBar = document.createElement("div");
	hueBar.className = "cp-hue-bar";
	const hueThumb = document.createElement("div");
	hueThumb.className = "cp-hue-thumb";
	hueBar.appendChild(hueThumb);
	const hexRow = document.createElement("div");
	hexRow.className = "cp-hex-row";
	const previewSwatch = document.createElement("span");
	previewSwatch.className = "cp-preview-swatch";
	const hexInput = document.createElement("input");
	hexInput.type = "text";
	hexInput.className = "cp-hex-input";
	hexInput.maxLength = 7;
	hexInput.setAttribute("aria-label", "Hex color code");
	hexInput.autocomplete = "off";
	hexInput.spellcheck = false;
	hexRow.append(previewSwatch, hexInput);
	const dropSelect = document.createElement("div");
	dropSelect.className = "cp-drop-select";
	const dropTrigger = document.createElement("button");
	dropTrigger.type = "button";
	dropTrigger.className = "cp-drop-trigger";
	dropTrigger.setAttribute("aria-haspopup", "listbox");
	dropTrigger.setAttribute("aria-expanded", "false");
	const dropLabelWrap = document.createElement("span");
	dropLabelWrap.className = "cp-drop-label-wrap";
	const dropSwatch = document.createElement("span");
	dropSwatch.className = "cp-drop-swatch";
	const dropName = document.createElement("span");
	dropName.className = "cp-drop-name";
	dropLabelWrap.append(dropSwatch, dropName);
	const dropChevron = createChevronSvg("custom-select-chevron");
	dropTrigger.append(dropLabelWrap, dropChevron);
	const dropMenu = document.createElement("div");
	dropMenu.className = "cp-drop-menu";
	dropMenu.setAttribute("role", "listbox");
	dropMenu.hidden = true;
	const resetBtn = document.createElement("button");
	resetBtn.type = "button";
	resetBtn.className = "cp-drop-option cp-drop-option--reset";
	resetBtn.setAttribute("role", "option");
	const resetLeft = document.createElement("span");
	resetLeft.className = "cp-drop-label-wrap";
	const resetSwatch = document.createElement("span");
	resetSwatch.className = "cp-drop-swatch";
	resetSwatch.style.backgroundColor = fallbackDefault;
	const resetName = document.createElement("span");
	resetName.className = "cp-drop-name";
	resetName.textContent = "Reset to default";
	resetLeft.append(resetSwatch, resetName);
	const resetHex = document.createElement("span");
	resetHex.className = "cp-drop-hex";
	resetHex.textContent = fallbackDefault;
	resetBtn.append(resetLeft, resetHex);
	resetBtn.addEventListener("click", () => {
		setHex(fallbackDefault, true);
		dropMenu.hidden = true;
		dropTrigger.setAttribute("aria-expanded", "false");
	});
	dropMenu.appendChild(resetBtn);
	const presetButtons = COLOR_PRESETS.map((preset) => {
		const opt = document.createElement("button");
		opt.type = "button";
		opt.className = "cp-drop-option";
		opt.setAttribute("role", "option");
		const left = document.createElement("span");
		left.className = "cp-drop-label-wrap";
		const sw = document.createElement("span");
		sw.className = "cp-drop-swatch";
		sw.style.backgroundColor = preset.hex;
		const nm = document.createElement("span");
		nm.className = "cp-drop-name";
		nm.textContent = preset.name;
		left.append(sw, nm);
		const hx = document.createElement("span");
		hx.className = "cp-drop-hex";
		hx.textContent = preset.hex;
		opt.append(left, hx);
		opt.addEventListener("click", () => {
			setHex(preset.hex, true);
			dropMenu.hidden = true;
			dropTrigger.setAttribute("aria-expanded", "false");
		});
		dropMenu.appendChild(opt);
		return {
			preset,
			opt
		};
	});
	dropSelect.append(dropTrigger, dropMenu);
	popover.append(svArea, hueBar, hexRow, dropSelect);
	controlEl.appendChild(popover);
	function renderUI(updateHexInputValue = true) {
		inputEl.value = currentHex;
		hexLabelEl.textContent = currentHex;
		if (swatchEl) swatchEl.style.backgroundColor = currentHex;
		previewSwatch.style.backgroundColor = currentHex;
		dropSwatch.style.backgroundColor = currentHex;
		if (updateHexInputValue) hexInput.value = currentHex;
		svArea.style.backgroundColor = `hsl(${hsv.h}, 100%, 50%)`;
		svThumb.style.left = `${hsv.s * 100}%`;
		svThumb.style.top = `${(1 - hsv.v) * 100}%`;
		hueThumb.style.left = `${hsv.h / 360 * 100}%`;
		const matched = COLOR_PRESETS.find((p) => p.hex === currentHex);
		dropName.textContent = matched ? matched.name : `Custom (${currentHex})`;
		for (const item of presetButtons) {
			const isSelected = item.preset.hex === currentHex;
			item.opt.classList.toggle("is-selected", isSelected);
			item.opt.setAttribute("aria-selected", String(isSelected));
		}
	}
	function setHex(rawHex, syncHsv = true) {
		const normalized = normalizeHex(rawHex);
		if (!normalized) return;
		currentHex = normalized;
		if (syncHsv) {
			const { r, g, b } = hexToRgb(currentHex);
			const nextHsv = rgbToHsv(r, g, b);
			if (nextHsv.s === 0) nextHsv.h = hsv.h;
			hsv = nextHsv;
		}
		renderUI(true);
		onChange();
	}
	function updateFromSvPointer(clientX, clientY) {
		const rect = svArea.getBoundingClientRect();
		const s = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
		const v = Math.max(0, Math.min(1, 1 - (clientY - rect.top) / rect.height));
		hsv = {
			...hsv,
			s,
			v
		};
		currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
		renderUI(true);
		onChange();
	}
	function updateFromHuePointer(clientX) {
		const rect = hueBar.getBoundingClientRect();
		const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
		hsv = {
			...hsv,
			h: Math.round(ratio * 360)
		};
		currentHex = hsvToHex(hsv.h, hsv.s, hsv.v);
		renderUI(true);
		onChange();
	}
	svArea.addEventListener("pointerdown", (event) => {
		event.preventDefault();
		svArea.setPointerCapture(event.pointerId);
		updateFromSvPointer(event.clientX, event.clientY);
	});
	svArea.addEventListener("pointermove", (event) => {
		if (event.buttons === 0 && event.pointerType === "mouse") return;
		if (svArea.hasPointerCapture(event.pointerId)) updateFromSvPointer(event.clientX, event.clientY);
	});
	hueBar.addEventListener("pointerdown", (event) => {
		event.preventDefault();
		hueBar.setPointerCapture(event.pointerId);
		updateFromHuePointer(event.clientX);
	});
	hueBar.addEventListener("pointermove", (event) => {
		if (event.buttons === 0 && event.pointerType === "mouse") return;
		if (hueBar.hasPointerCapture(event.pointerId)) updateFromHuePointer(event.clientX);
	});
	hexInput.addEventListener("input", () => {
		const normalized = normalizeHex(hexInput.value);
		if (normalized) {
			currentHex = normalized;
			const { r, g, b } = hexToRgb(currentHex);
			hsv = rgbToHsv(r, g, b);
			renderUI(false);
			onChange();
		}
	});
	hexInput.addEventListener("blur", () => {
		renderUI(true);
	});
	dropTrigger.addEventListener("click", (event) => {
		event.stopPropagation();
		const nextHidden = !dropMenu.hidden;
		dropMenu.hidden = nextHidden;
		dropTrigger.setAttribute("aria-expanded", String(!nextHidden));
	});
	function close() {
		if (popover.hidden) return;
		popover.hidden = true;
		popover.classList.remove("is-up");
		dropMenu.hidden = true;
		dropTrigger.setAttribute("aria-expanded", "false");
		controlEl.classList.remove("is-open");
		triggerEl.setAttribute("aria-expanded", "false");
	}
	function open() {
		closeAllMenus(close);
		const rect = triggerEl.getBoundingClientRect();
		const spaceBelow = window.innerHeight - rect.bottom;
		popover.classList.toggle("is-up", spaceBelow < 275 && rect.top > spaceBelow);
		popover.hidden = false;
		controlEl.classList.add("is-open");
		triggerEl.setAttribute("aria-expanded", "true");
	}
	triggerEl.addEventListener("click", () => {
		if (popover.hidden) open();
		else close();
	});
	popover.addEventListener("keydown", (event) => {
		if (event.key === "Escape") {
			event.preventDefault();
			close();
			triggerEl.focus();
		}
	});
	closeHandlers.push(close);
	renderUI(true);
	return { setHex };
}
function detectLanguageFromFilename(rawFilename) {
	const trimmed = (rawFilename || "").trim();
	if (!trimmed) return {
		lang: "plaintext",
		reason: "none"
	};
	const baseName = trimmed.split("/").pop().split("\\").pop();
	const dotIndex = baseName.lastIndexOf(".");
	if (dotIndex <= 0 || dotIndex === baseName.length - 1) return {
		lang: "plaintext",
		reason: "no-ext"
	};
	const ext = baseName.slice(dotIndex + 1).toLowerCase();
	if (EXTENSION_MAP[ext]) return {
		lang: EXTENSION_MAP[ext],
		reason: "ext",
		ext
	};
	return {
		lang: "plaintext",
		reason: "unknown-ext",
		ext
	};
}
function getResolvedLanguage() {
	const selected = els.languageSelect.value;
	if (selected !== "auto") return {
		lang: selected,
		isAuto: false,
		reason: "manual"
	};
	return {
		...detectLanguageFromFilename(els.filenameInput.value),
		isAuto: true
	};
}
function createFallbackSvgIcon(langKey) {
	const meta = LANGUAGE_META[langKey] || LANGUAGE_META.plaintext;
	const svgNS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(svgNS, "svg");
	svg.setAttribute("viewBox", "0 0 16 16");
	svg.setAttribute("width", "12");
	svg.setAttribute("height", "12");
	svg.setAttribute("aria-hidden", "true");
	if (langKey === "sql") {
		const top = document.createElementNS(svgNS, "ellipse");
		top.setAttribute("cx", "8");
		top.setAttribute("cy", "4");
		top.setAttribute("rx", "5.2");
		top.setAttribute("ry", "2");
		top.setAttribute("fill", "none");
		top.setAttribute("stroke", meta.color);
		top.setAttribute("stroke-width", "1.4");
		const body = document.createElementNS(svgNS, "path");
		body.setAttribute("d", "M2.8 4v8c0 1.1 2.33 2 5.2 2s5.2-.9 5.2-2V4M2.8 8c0 1.1 2.33 2 5.2 2s5.2-.9 5.2-2");
		body.setAttribute("fill", "none");
		body.setAttribute("stroke", meta.color);
		body.setAttribute("stroke-width", "1.4");
		svg.append(top, body);
		return svg;
	}
	const doc = document.createElementNS(svgNS, "path");
	doc.setAttribute("d", "M3.5 1.75h6l3 3v9.5a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-11.5a1 1 0 0 1 1-1z");
	doc.setAttribute("fill", "none");
	doc.setAttribute("stroke", meta.color);
	doc.setAttribute("stroke-width", "1.35");
	doc.setAttribute("stroke-linejoin", "round");
	const lines = document.createElementNS(svgNS, "path");
	lines.setAttribute("d", "M5 7.5h6M5 10.2h4.2");
	lines.setAttribute("fill", "none");
	lines.setAttribute("stroke", meta.color);
	lines.setAttribute("stroke-width", "1.35");
	lines.setAttribute("stroke-linecap", "round");
	svg.append(doc, lines);
	return svg;
}
function hasDeviconGlyph(iconEl) {
	try {
		const content = window.getComputedStyle(iconEl, "::before").getPropertyValue("content");
		return Boolean(content && content !== "none" && content !== "normal" && content !== "\"\"" && content !== "''");
	} catch {
		return false;
	}
}
function renderLanguageIcon(langKey, forceSvgFallback = false) {
	const meta = LANGUAGE_META[langKey] || LANGUAGE_META.plaintext;
	const slot = els.languageIconSlot;
	slot.replaceChildren();
	if (!forceSvgFallback && meta.devicon) {
		const icon = document.createElement("i");
		icon.className = meta.devicon;
		if (!meta.devicon.includes("colored")) icon.style.color = meta.color;
		slot.appendChild(icon);
		if (!hasDeviconGlyph(icon)) slot.replaceChildren(createFallbackSvgIcon(langKey));
		return;
	}
	slot.appendChild(createFallbackSvgIcon(langKey));
}
function enhanceCssTokens(container) {
	let depth = 0;
	let inValue = false;
	const children = Array.from(container.childNodes);
	for (const node of children) {
		if (node.nodeType === Node.ELEMENT_NODE) {
			const el = node;
			if (el.classList.contains("hljs-attribute") || el.classList.contains("hljs-attr")) {
				if (el.textContent && el.textContent.trim().startsWith("--")) el.classList.add("hljs-css-var");
			} else if (el.classList.contains("hljs-number")) {
				if (el.textContent && el.textContent.trim().startsWith("#")) {
					el.classList.remove("hljs-number");
					el.classList.add("hljs-css-value");
				}
			} else if (el.classList.contains("hljs-selector-attr")) el.querySelectorAll(".hljs-string").forEach((strEl) => {
				strEl.style.color = "#CE9178";
			});
			continue;
		}
		if (node.nodeType !== Node.TEXT_NODE) continue;
		const text = node.textContent || "";
		if (!text) continue;
		const fragment = document.createDocumentFragment();
		const tokenPattern = /(--[A-Za-z0-9_-]+)|([{}():;,.>+~*[\]/=])|(#[0-9A-Fa-f]{3,8}\b)|([A-Za-z_!-][A-Za-z0-9_-]*)/g;
		let lastIndex = 0;
		let match;
		while ((match = tokenPattern.exec(text)) !== null) {
			if (match.index > lastIndex) fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
			const [full, cssVar, punct, hexColor, word] = match;
			const span = document.createElement("span");
			span.textContent = full;
			if (cssVar) span.className = "hljs-css-var";
			else if (punct) {
				span.className = "hljs-punctuation";
				if (punct === ":") inValue = true;
				else if (punct === ";" || punct === ")") inValue = false;
				else if (punct === "{") {
					depth += 1;
					inValue = false;
				} else if (punct === "}") {
					depth = Math.max(0, depth - 1);
					inValue = false;
				}
			} else if (hexColor) span.className = "hljs-css-value";
			else if (word) span.className = inValue || depth > 0 ? "hljs-css-value" : "hljs-selector-fallback";
			fragment.appendChild(span);
			lastIndex = tokenPattern.lastIndex;
		}
		if (lastIndex < text.length) fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
		node.replaceWith(fragment);
	}
}
function enhanceJsTokens(container) {
	const BUILTIN_OBJECTS = /* @__PURE__ */ new Set([
		"Math",
		"JSON",
		"Promise",
		"Object",
		"Array",
		"String",
		"Number",
		"Boolean",
		"Date",
		"RegExp",
		"Map",
		"Set",
		"WeakMap",
		"WeakSet",
		"Error",
		"TypeError",
		"RangeError",
		"SyntaxError",
		"Symbol",
		"BigInt",
		"Intl",
		"Reflect",
		"Proxy",
		"console",
		"window",
		"document",
		"globalThis",
		"URL",
		"URLSearchParams",
		"FormData",
		"Headers",
		"Request",
		"Response",
		"Blob",
		"File",
		"Event",
		"CustomEvent",
		"AbortController",
		"TextEncoder",
		"TextDecoder",
		"Uint8Array"
	]);
	const LITERALS = /* @__PURE__ */ new Set([
		"true",
		"false",
		"null",
		"undefined"
	]);
	const children = Array.from(container.childNodes);
	for (const node of children) {
		if (node.nodeType === Node.ELEMENT_NODE) {
			const el = node;
			if (el.classList.contains("hljs-built_in")) {
				const text = (el.textContent || "").trim();
				if (LITERALS.has(text)) {
					el.classList.remove("hljs-built_in");
					el.classList.add("hljs-literal");
				}
			} else if (el.classList.contains("hljs-variable")) {
				const text = (el.textContent || "").trim();
				if (LITERALS.has(text)) el.classList.add("hljs-literal");
				else if (BUILTIN_OBJECTS.has(text)) el.classList.add("hljs-built_in");
			} else if (el.classList.contains("hljs-params") || el.classList.contains("hljs-subst")) enhanceJsTokens(el);
			continue;
		}
		if (node.nodeType !== Node.TEXT_NODE) continue;
		const text = node.textContent || "";
		if (!text) continue;
		const fragment = document.createDocumentFragment();
		const tokenPattern = /([A-Za-z_$][A-Za-z0-9_$]*)|([{}()[\];,.:?]|===|!==|==|!=|<=|>=|=>|\?\?|\?\.|\.\.\.|\+\+|--|\*\*|[+\-*/%=<>!&|^~]+)/g;
		let lastIndex = 0;
		let match;
		while ((match = tokenPattern.exec(text)) !== null) {
			if (match.index > lastIndex) fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
			const [full, ident, symbol] = match;
			const span = document.createElement("span");
			span.textContent = full;
			if (ident) {
				const after = text.slice(tokenPattern.lastIndex);
				if (LITERALS.has(ident)) span.className = "hljs-literal";
				else if (BUILTIN_OBJECTS.has(ident)) span.className = "hljs-built_in";
				else if (/^\s*\(/.test(after)) span.className = "hljs-title function_";
				else span.className = "hljs-variable";
			} else if (symbol) span.className = "hljs-punctuation";
			fragment.appendChild(span);
			lastIndex = tokenPattern.lastIndex;
		}
		if (lastIndex < text.length) fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
		node.replaceWith(fragment);
	}
}
function renderCodePreview(code, langKey) {
	const codeEl = els.snapshotCode;
	const meta = LANGUAGE_META[langKey] || LANGUAGE_META.plaintext;
	const displayCode = code.endsWith("\n") ? `${code} ` : code;
	codeEl.removeAttribute("data-highlighted");
	codeEl.textContent = displayCode;
	if (langKey === "plaintext" || !code) {
		codeEl.className = "hljs language-plaintext";
		return;
	}
	const hljsLang = meta.hljs || "plaintext";
	codeEl.className = `hljs language-${hljsLang}`;
	if (window.hljs && typeof window.hljs.highlightElement === "function") {
		if (typeof window.hljs.getLanguage === "function" ? Boolean(window.hljs.getLanguage(hljsLang)) : true) try {
			window.hljs.highlightElement(codeEl);
			if (hljsLang === "css") enhanceCssTokens(codeEl);
			else if (hljsLang === "javascript") enhanceJsTokens(codeEl);
			else if (hljsLang === "xml") {
				codeEl.querySelectorAll(".language-css").forEach((styleBlock) => {
					enhanceCssTokens(styleBlock);
				});
				codeEl.querySelectorAll(".language-javascript").forEach((scriptBlock) => {
					enhanceJsTokens(scriptBlock);
				});
			}
		} catch {
			codeEl.textContent = displayCode;
		}
	}
}
function applyAppearance() {
	const windowBg = els.windowBgInput.value.toUpperCase();
	const titleBarBg = els.titleBarBgInput.value.toUpperCase();
	document.documentElement.style.setProperty("--snap-bg", windowBg);
	document.documentElement.style.setProperty("--snap-title-bg", titleBarBg);
	els.windowBgHex.textContent = windowBg;
	els.titleBarBgHex.textContent = titleBarBg;
	const fontSize = Number(els.fontSizeSelect.value) || 12;
	const lineHeight = Math.round(fontSize * 1.57);
	document.documentElement.style.setProperty("--code-font-size", `${fontSize}px`);
	document.documentElement.style.setProperty("--code-line-height", `${lineHeight}px`);
	const showControls = els.showControlsInput.checked;
	const showFilename = els.showFilenameInput.checked;
	const wrapLines = els.wrapLinesInput.checked;
	els.windowControls.hidden = !showControls;
	els.filenameTab.hidden = !showFilename;
	els.snapshotTitleBar.classList.toggle("snapshot-title-bar--no-tab", !showFilename);
	els.snapshotTitleBar.classList.toggle("snapshot-title-bar--empty", !showControls && !showFilename);
	els.snapshotNode.classList.toggle("is-wrapped", wrapLines);
	if (els.snapshotExportFrame) els.snapshotExportFrame.classList.toggle("is-wrapped", wrapLines);
	const snapWidthVal = els.snapWidthInput ? els.snapWidthInput.value.trim().toLowerCase() : "";
	if (snapWidthVal === "auto") {
		els.snapshotNode.style.width = "max-content";
		els.snapshotNode.style.minWidth = "100%";
		els.snapshotNode.style.maxWidth = "none";
	} else if (snapWidthVal === "") {
		els.snapshotNode.style.width = "200px";
		els.snapshotNode.style.minWidth = "200px";
		els.snapshotNode.style.maxWidth = "200px";
	} else {
		let formattedWidth = snapWidthVal;
		if (/^\d+$/.test(snapWidthVal)) formattedWidth = `${Math.max(200, Number(snapWidthVal))}px`;
		else if (/^\d+px$/i.test(snapWidthVal)) formattedWidth = `${Math.max(200, parseInt(snapWidthVal, 10))}px`;
		els.snapshotNode.style.width = formattedWidth;
		els.snapshotNode.style.minWidth = formattedWidth;
		els.snapshotNode.style.maxWidth = formattedWidth;
	}
}
function syncPresetKeysState() {
	const currentName = els.filenameInput.value.trim();
	for (const btn of els.presetKeys) {
		const isMatch = btn.dataset.preset === currentName;
		btn.classList.toggle("is-active", isMatch);
		btn.setAttribute("aria-pressed", String(isMatch));
	}
}
function applyPreset(presetKey) {
	if (!presetKey) return;
	els.filenameInput.value = presetKey;
	els.languageSelect.value = "auto";
	syncCustomSelect(els.languageSelect);
	updateSnapshotContent();
}
function updateSnapshotContent() {
	const rawFilename = els.filenameInput.value.trim();
	els.snapshotFilename.textContent = rawFilename || "untitled";
	syncPresetKeysState();
	const resolved = getResolvedLanguage();
	renderLanguageIcon(resolved.lang);
	renderCodePreview(els.codeInput.value, resolved.lang);
}
function updateExportControls() {
	const isPng = els.exportFormatSelect.value === "png";
	els.transparentBgInput.disabled = !isPng;
	els.transparentToggleRow.classList.toggle("is-disabled", !isPng);
}
function getExportFilename(extension) {
	const baseName = ((els.filenameInput.value || "").trim() || "untitled").split("/").pop().split("\\").pop();
	const dotIndex = baseName.lastIndexOf(".");
	return `${(dotIndex > 0 ? baseName.slice(0, dotIndex) : baseName).replace(/[<>:"/\\|?*\x00-\x1F]/g, "_").trim() || "untitled"}.${extension}`;
}
function triggerDownload(urlOrBlob, filename) {
	const isBlob = urlOrBlob instanceof Blob;
	const href = isBlob ? URL.createObjectURL(urlOrBlob) : urlOrBlob;
	const link = document.createElement("a");
	link.href = href;
	link.download = filename;
	link.rel = "noopener";
	document.body.appendChild(link);
	link.click();
	link.remove();
	if (isBlob) setTimeout(() => URL.revokeObjectURL(href), 15e3);
}
function dataUriToSvgString(dataUri) {
	if (dataUri.startsWith("data:image/svg+xml;base64,")) {
		const base64 = dataUri.slice(26);
		const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
		return new TextDecoder("utf-8").decode(bytes);
	}
	const commaIndex = dataUri.indexOf(",");
	if (commaIndex === -1) throw new Error("Unexpected SVG output format.");
	return decodeURIComponent(dataUri.slice(commaIndex + 1));
}
function getHtmlToImage() {
	if (es_exports && typeof toSvg === "function") return es_exports;
	if (window.htmlToImage && typeof window.htmlToImage.toSvg === "function") return window.htmlToImage;
	return null;
}
function dataUrlToBlob(dataUrl) {
	if (dataUrl instanceof Blob) return dataUrl;
	const commaIdx = String(dataUrl || "").indexOf(",");
	if (commaIdx === -1) throw new Error("Invalid image data format.");
	const header = dataUrl.slice(0, commaIdx);
	const body = dataUrl.slice(commaIdx + 1);
	const mimeMatch = header.match(/data:([^;]+)/i);
	const mimeType = mimeMatch ? mimeMatch[1] : "application/octet-stream";
	if (/;base64/i.test(header)) {
		const binary = atob(body);
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
		return new Blob([bytes], { type: mimeType });
	}
	return new Blob([decodeURIComponent(body)], { type: mimeType });
}
function getMimeTypeForFilename(filename) {
	const lower = String(filename || "").toLowerCase();
	if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
	if (lower.endsWith(".svg")) return "image/svg+xml";
	return "image/png";
}
function getMaxPixelRatio(targetEl) {
	const rect = targetEl.getBoundingClientRect();
	const maxDim = Math.max(1, rect.width, rect.height);
	const isCompact = isNativeApp() || window.innerWidth < 900;
	const maxCanvasDim = isCompact ? 4096 : 12e3;
	const desired = isCompact ? Math.min(3, Math.max(2, Math.ceil(window.devicePixelRatio || 2))) : Math.max(4, Math.ceil(window.devicePixelRatio || 4));
	const safeMax = Math.max(1, Math.floor(maxCanvasDim / maxDim));
	return Math.max(1, Math.min(desired, safeMax));
}
async function captureSnapshot(targetEl, methodName, options = {}, onExportLayoutReady = null) {
	const lib = getHtmlToImage();
	if (!lib || typeof lib[methodName] !== "function") throw new Error("The image export library did not load. Please reload the app.");
	const resolved = getResolvedLanguage();
	const forceInlineIcon = Boolean(options.skipFonts);
	els.snapshotNode.classList.add("is-exporting");
	const prevScrollLeft = els.snapshotCodeWrap.scrollLeft;
	els.snapshotCodeWrap.scrollLeft = 0;
	if (forceInlineIcon) renderLanguageIcon(resolved.lang, true);
	if (typeof onExportLayoutReady === "function") onExportLayoutReady();
	try {
		return await lib[methodName](targetEl, options);
	} catch {
		renderLanguageIcon(resolved.lang, true);
		return await lib[methodName](targetEl, {
			...options,
			skipFonts: true
		});
	} finally {
		renderLanguageIcon(resolved.lang, false);
		els.snapshotCodeWrap.scrollLeft = prevScrollLeft;
		els.snapshotNode.classList.remove("is-exporting");
	}
}
function canvasToPngBlob(canvas) {
	return new Promise((resolve, reject) => {
		if (typeof canvas.toBlob === "function") {
			canvas.toBlob((blob) => {
				if (blob) resolve(blob);
				else reject(/* @__PURE__ */ new Error("Could not encode transparent PNG image."));
			}, "image/png");
			return;
		}
		const parts = canvas.toDataURL("image/png").split(",");
		const binary = atob(parts[1] || "");
		const bytes = new Uint8Array(binary.length);
		for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
		resolve(new Blob([bytes], { type: "image/png" }));
	});
}
function normalizeColorSchemeOnElement(el) {
	if (!el) return;
	if (el.style && typeof el.style.setProperty === "function") el.style.setProperty("color-scheme", "normal");
	else if (typeof el.hasAttribute === "function" && el.hasAttribute("style")) {
		const updatedStyle = (el.getAttribute("style") || "").replace(/color-scheme\s*:[^;]+;?/gi, "color-scheme: normal;");
		el.setAttribute("style", updatedStyle);
	}
}
function sanitizeSvgForTransparentExport(svgXml) {
	const doc = new DOMParser().parseFromString(svgXml, "image/svg+xml");
	const svgEl = doc.documentElement;
	if (!svgEl || svgEl.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return svgXml;
	svgEl.style.setProperty("background", "transparent");
	svgEl.style.setProperty("background-color", "transparent");
	svgEl.style.setProperty("background-image", "none");
	normalizeColorSchemeOnElement(svgEl);
	for (const styleEl of Array.from(svgEl.querySelectorAll("style"))) if (styleEl.textContent && /color-scheme\s*:/i.test(styleEl.textContent)) styleEl.textContent = styleEl.textContent.replace(/color-scheme\s*:[^;{}]+;?/gi, "color-scheme: normal;");
	for (const child of Array.from(svgEl.children)) {
		const tagName = child.nodeName.toLowerCase();
		if (tagName === "rect") child.remove();
		else if (tagName === "foreignobject") {
			child.style.setProperty("background", "transparent");
			child.style.setProperty("background-color", "transparent");
			child.style.setProperty("background-image", "none");
			normalizeColorSchemeOnElement(child);
			const frameEl = child.firstElementChild;
			if (frameEl && frameEl.id === "snapshotExportFrame") {
				frameEl.style.setProperty("background", "transparent");
				frameEl.style.setProperty("background-color", "transparent");
				frameEl.style.setProperty("background-image", "none");
				normalizeColorSchemeOnElement(frameEl);
			}
			for (const descendant of Array.from(child.querySelectorAll("*"))) normalizeColorSchemeOnElement(descendant);
		}
	}
	return new XMLSerializer().serializeToString(svgEl);
}
function loadSvgAsImage(svgXml, useObjectUrl = false) {
	return new Promise((resolve, reject) => {
		const svgBlob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
		const loadSrc = (src, revokeAfterLoad = false) => {
			const img = new Image();
			img.decoding = "async";
			img.onload = () => {
				img.onload = null;
				img.onerror = null;
				if (revokeAfterLoad) URL.revokeObjectURL(src);
				resolve(img);
			};
			img.onerror = () => {
				img.onload = null;
				img.onerror = null;
				if (revokeAfterLoad) URL.revokeObjectURL(src);
				reject(/* @__PURE__ */ new Error("Could not rasterize snapshot SVG."));
			};
			img.src = src;
		};
		if (useObjectUrl && typeof URL.createObjectURL === "function") {
			loadSrc(URL.createObjectURL(svgBlob), true);
			return;
		}
		const reader = new FileReader();
		reader.onerror = () => {
			reject(/* @__PURE__ */ new Error("Could not read snapshot SVG for rasterization."));
		};
		reader.onload = () => {
			const dataUrl = typeof reader.result === "string" ? reader.result : "";
			if (!dataUrl) {
				reject(/* @__PURE__ */ new Error("Could not rasterize snapshot SVG."));
				return;
			}
			loadSrc(dataUrl, false);
		};
		reader.readAsDataURL(svgBlob);
	});
}
function verifyCanvasTransparency(ctx, targetRect, windowRect, canvasWidth, canvasHeight) {
	const clampX = (x) => Math.max(0, Math.min(canvasWidth - 1, Math.round(x)));
	const clampY = (y) => Math.max(0, Math.min(canvasHeight - 1, Math.round(y)));
	const readPixel = (x, y) => ctx.getImageData(clampX(x), clampY(y), 1, 1).data;
	const outerCorners = [
		[0, 0],
		[canvasWidth - 1, 0],
		[0, canvasHeight - 1],
		[canvasWidth - 1, canvasHeight - 1]
	];
	for (const [x, y] of outerCorners) if (readPixel(x, y)[3] !== 0) throw new Error("Transparent PNG verification failed: outer background is not transparent.");
	const scaleX = canvasWidth / Math.max(1, targetRect.width);
	const scaleY = canvasHeight / Math.max(1, targetRect.height);
	const winLeft = (windowRect.left - targetRect.left) * scaleX;
	const winTop = (windowRect.top - targetRect.top) * scaleY;
	const winRight = (windowRect.right - targetRect.left) * scaleX - 1;
	const winBottom = (windowRect.bottom - targetRect.top) * scaleY - 1;
	const roundedCornerTips = [
		[winLeft, winTop],
		[winRight, winTop],
		[winLeft, winBottom],
		[winRight, winBottom]
	];
	for (const [x, y] of roundedCornerTips) {
		const px = readPixel(x, y);
		const isOpaqueWhite = px[0] >= 250 && px[1] >= 250 && px[2] >= 250 && px[3] === 255;
		if (px[3] === 255 || isOpaqueWhite) throw new Error("Transparent PNG verification failed: rounded corners lost transparency.");
	}
	if (readPixel((winLeft + winRight) / 2, (winTop + winBottom) / 2)[3] !== 255) throw new Error("Transparent PNG verification failed: code window interior is not opaque.");
}
async function verifyPngBlobHeader(blob) {
	const headerBuf = await blob.slice(0, 33).arrayBuffer();
	const bytes = new Uint8Array(headerBuf);
	const pngSig = [
		137,
		80,
		78,
		71,
		13,
		10,
		26,
		10
	];
	for (let i = 0; i < pngSig.length; i += 1) if (bytes[i] !== pngSig[i]) throw new Error("Exported file failed PNG signature verification.");
	if (bytes[25] !== 6) throw new Error("Exported PNG does not contain an RGBA alpha channel.");
}
function isNativeApp() {
	try {
		return Boolean(Capacitor && typeof Capacitor.isNativePlatform === "function" && Capacitor.isNativePlatform());
	} catch {
		return false;
	}
}
function hasNativeExportPlugin() {
	try {
		return isNativeApp() && typeof Capacitor.isPluginAvailable === "function" && Capacitor.isPluginAvailable("NativeExport");
	} catch {
		return false;
	}
}
function getDefaultFolderPath() {
	return "Downloads";
}
function saveFolderUriToStorage(uriValue) {
	try {
		if (uriValue) localStorage.setItem(FOLDER_URI_STORAGE_KEY, uriValue);
		else localStorage.removeItem(FOLDER_URI_STORAGE_KEY);
	} catch {}
}
function loadFolderUriFromStorage() {
	try {
		return localStorage.getItem(FOLDER_URI_STORAGE_KEY) || "";
	} catch {
		return "";
	}
}
function normalizeFolderPath(rawPath) {
	const cleaned = String(rawPath || "").replace(/\\/g, "/").replace(/^Folder:\s*/i, "").trim();
	if (!cleaned) return "";
	return cleaned.split("/").map((seg) => seg.trim()).filter((seg) => seg && seg !== "." && seg !== "..").map((seg) => seg.replace(/[<>:"|?*\x00-\x1F]/g, "_")).join("/");
}
function clearExportMessages() {
	if (exportStatusTimer) {
		clearTimeout(exportStatusTimer);
		exportStatusTimer = null;
	}
	if (els.exportError) {
		els.exportError.hidden = true;
		els.exportError.textContent = "";
	}
	if (els.exportStatus) {
		els.exportStatus.hidden = true;
		els.exportStatus.textContent = "";
	}
}
function showExportStatus(message, durationMs = 5e3) {
	if (exportStatusTimer) {
		clearTimeout(exportStatusTimer);
		exportStatusTimer = null;
	}
	if (els.exportError) {
		els.exportError.hidden = true;
		els.exportError.textContent = "";
	}
	if (!els.exportStatus) return;
	els.exportStatus.textContent = message;
	els.exportStatus.hidden = false;
	if (durationMs > 0) exportStatusTimer = setTimeout(() => {
		if (els.exportStatus) {
			els.exportStatus.hidden = true;
			els.exportStatus.textContent = "";
		}
		exportStatusTimer = null;
	}, durationMs);
}
function showExportError(message) {
	if (exportStatusTimer) {
		clearTimeout(exportStatusTimer);
		exportStatusTimer = null;
	}
	if (els.exportStatus) {
		els.exportStatus.hidden = true;
		els.exportStatus.textContent = "";
	}
	if (!els.exportError) return;
	els.exportError.textContent = message;
	els.exportError.hidden = false;
}
function saveFolderPathToStorage(pathValue) {
	try {
		if (pathValue) localStorage.setItem(FOLDER_PATH_STORAGE_KEY, pathValue);
		else localStorage.removeItem(FOLDER_PATH_STORAGE_KEY);
	} catch {}
}
function loadFolderPathFromStorage() {
	try {
		return localStorage.getItem(FOLDER_PATH_STORAGE_KEY) || "";
	} catch {
		return "";
	}
}
function openFolderDb() {
	return new Promise((resolve, reject) => {
		if (typeof indexedDB === "undefined") {
			reject(/* @__PURE__ */ new Error("IndexedDB unavailable"));
			return;
		}
		const request = indexedDB.open(FOLDER_DB_NAME, 1);
		request.onupgradeneeded = () => {
			const db = request.result;
			if (!db.objectStoreNames.contains(FOLDER_DB_STORE)) db.createObjectStore(FOLDER_DB_STORE);
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error || /* @__PURE__ */ new Error("Failed to open IndexedDB"));
	});
}
async function saveDirectoryHandleToDb(handle) {
	try {
		const db = await openFolderDb();
		await new Promise((resolve, reject) => {
			const tx = db.transaction(FOLDER_DB_STORE, "readwrite");
			tx.objectStore(FOLDER_DB_STORE).put(handle, FOLDER_HANDLE_KEY);
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		});
		db.close();
	} catch {}
}
async function loadDirectoryHandleFromDb() {
	try {
		const db = await openFolderDb();
		const handle = await new Promise((resolve, reject) => {
			const req = db.transaction(FOLDER_DB_STORE, "readonly").objectStore(FOLDER_DB_STORE).get(FOLDER_HANDLE_KEY);
			req.onsuccess = () => resolve(req.result || null);
			req.onerror = () => reject(req.error);
		});
		db.close();
		return handle;
	} catch {
		return null;
	}
}
async function clearDirectoryHandleFromDb() {
	try {
		const db = await openFolderDb();
		await new Promise((resolve, reject) => {
			const tx = db.transaction(FOLDER_DB_STORE, "readwrite");
			tx.objectStore(FOLDER_DB_STORE).delete(FOLDER_HANDLE_KEY);
			tx.oncomplete = () => resolve();
			tx.onerror = () => reject(tx.error);
		});
		db.close();
	} catch {}
}
function blobToBase64(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Could not encode file for saving."));
		reader.onload = () => {
			const result = typeof reader.result === "string" ? reader.result : "";
			const commaIdx = result.indexOf(",");
			resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
		};
		reader.readAsDataURL(blob);
	});
}
function convertImageBlobToPng(blob) {
	return new Promise((resolve, reject) => {
		const objectUrl = URL.createObjectURL(blob);
		const img = new Image();
		img.onload = async () => {
			URL.revokeObjectURL(objectUrl);
			try {
				const canvas = document.createElement("canvas");
				canvas.width = Math.max(1, img.naturalWidth || img.width);
				canvas.height = Math.max(1, img.naturalHeight || img.height);
				const ctx = canvas.getContext("2d");
				if (!ctx) {
					reject(/* @__PURE__ */ new Error("Could not initialize canvas for clipboard conversion."));
					return;
				}
				ctx.drawImage(img, 0, 0);
				resolve(await canvasToPngBlob(canvas));
			} catch (err) {
				reject(err);
			}
		};
		img.onerror = () => {
			URL.revokeObjectURL(objectUrl);
			reject(/* @__PURE__ */ new Error("Could not convert image for clipboard."));
		};
		img.src = objectUrl;
	});
}
function rasterizeSvgToCanvas(img, rect, pixelRatio, transparentBg) {
	const baseWidth = Math.max(1, img.naturalWidth || Math.ceil(rect.width));
	const baseHeight = Math.max(1, img.naturalHeight || Math.ceil(rect.height));
	const maxCanvasDim = isNativeApp() || window.innerWidth < 900 ? 4096 : 16384;
	let canvasWidth = Math.round(baseWidth * pixelRatio);
	let canvasHeight = Math.round(baseHeight * pixelRatio);
	if (canvasWidth > maxCanvasDim || canvasHeight > maxCanvasDim) {
		const scaleDown = Math.min(maxCanvasDim / canvasWidth, maxCanvasDim / canvasHeight);
		canvasWidth = Math.max(1, Math.floor(canvasWidth * scaleDown));
		canvasHeight = Math.max(1, Math.floor(canvasHeight * scaleDown));
	}
	const outputCanvas = document.createElement("canvas");
	outputCanvas.width = canvasWidth;
	outputCanvas.height = canvasHeight;
	const ctx = outputCanvas.getContext("2d", { alpha: true });
	if (!ctx) throw new Error("Could not initialize 2D canvas context for PNG export.");
	ctx.clearRect(0, 0, canvasWidth, canvasHeight);
	if (!transparentBg) {
		ctx.fillStyle = "#FFFFFF";
		ctx.fillRect(0, 0, canvasWidth, canvasHeight);
	}
	ctx.drawImage(img, 0, 0, canvasWidth, canvasHeight);
	return {
		outputCanvas,
		ctx,
		canvasWidth,
		canvasHeight
	};
}
async function buildPngBlobFallback(target, pixelRatio, transparentBg) {
	const options = {
		pixelRatio,
		cacheBust: true,
		skipFonts: true,
		backgroundColor: transparentBg ? void 0 : "#FFFFFF",
		style: transparentBg ? {
			background: "transparent",
			backgroundColor: "transparent",
			backgroundImage: "none",
			colorScheme: "normal"
		} : void 0
	};
	try {
		const blob = await captureSnapshot(target, "toBlob", options);
		if (blob instanceof Blob && blob.size > 0) return blob;
	} catch {}
	return dataUrlToBlob(await captureSnapshot(target, "toPng", options));
}
async function buildPngBlob() {
	const transparentBg = els.transparentBgInput.checked;
	const target = els.snapshotExportFrame || els.snapshotNode;
	let rect = target.getBoundingClientRect();
	let windowRect = els.snapshotNode.getBoundingClientRect();
	let pixelRatio = getMaxPixelRatio(target);
	try {
		const rawSvgXml = dataUriToSvgString(await captureSnapshot(target, "toSvg", {
			cacheBust: true,
			skipFonts: true,
			backgroundColor: void 0,
			style: transparentBg ? {
				background: "transparent",
				backgroundColor: "transparent",
				backgroundImage: "none",
				colorScheme: "normal"
			} : void 0
		}, () => {
			rect = target.getBoundingClientRect();
			windowRect = els.snapshotNode.getBoundingClientRect();
			pixelRatio = getMaxPixelRatio(target);
		}));
		const { outputCanvas, ctx, canvasWidth, canvasHeight } = rasterizeSvgToCanvas(await loadSvgAsImage(transparentBg ? sanitizeSvgForTransparentExport(rawSvgXml) : rawSvgXml, false), rect, pixelRatio, transparentBg);
		if (transparentBg) verifyCanvasTransparency(ctx, rect, windowRect, canvasWidth, canvasHeight);
		const pngBlob = await canvasToPngBlob(outputCanvas);
		if (transparentBg) await verifyPngBlobHeader(pngBlob);
		return pngBlob;
	} catch (primaryErr) {
		console.warn("Primary SVG-to-PNG pipeline failed, using direct PNG fallback:", primaryErr);
		return await buildPngBlobFallback(target, pixelRatio, transparentBg);
	}
}
var selectedDirectoryHandle = null;
async function ensureDirectoryPermission(dirHandle) {
	if (!dirHandle) return false;
	try {
		if (typeof dirHandle.queryPermission === "function") {
			if (await dirHandle.queryPermission({ mode: "readwrite" }) === "granted") return true;
		}
		if (typeof dirHandle.requestPermission === "function") return await dirHandle.requestPermission({ mode: "readwrite" }) === "granted";
		return true;
	} catch {
		return false;
	}
}
async function saveFileNative(blob, filename) {
	const base64Data = await blobToBase64(blob);
	const normalized = normalizeFolderPath(els.folderPathInput ? els.folderPathInput.value : "") || getDefaultFolderPath();
	const mimeType = blob.type || getMimeTypeForFilename(filename);
	if (hasNativeExportPlugin()) try {
		const res = await NativeExport.saveFile({
			base64: base64Data,
			filename,
			mimeType,
			folderUri: selectedNativeFolderUri || "",
			folderPath: normalized
		});
		if (res && res.saved) return res.location || `${normalized}/${filename}`;
	} catch (nativeErr) {
		console.warn("NativeExport.saveFile failed, falling back to Capacitor Filesystem:", nativeErr);
	}
	const segments = normalized.split("/");
	const firstLower = (segments[0] || "").toLowerCase();
	const restPath = segments.slice(1).join("/");
	const tryWrite = async (directory, relPath, displayPrefix) => {
		await Filesystem.writeFile({
			path: relPath,
			data: base64Data,
			directory,
			recursive: true
		});
		return displayPrefix ? `${displayPrefix}/${relPath}` : relPath;
	};
	if (firstLower === "download" || firstLower === "downloads") {
		const extPath = restPath ? `Download/${restPath}/${filename}` : `Download/${filename}`;
		try {
			return await tryWrite(Directory.ExternalStorage, extPath, "");
		} catch {
			const fallbackPath = restPath ? `CodeSnap/${restPath}/${filename}` : `CodeSnap/${filename}`;
			return await tryWrite(Directory.Documents, fallbackPath, "Documents");
		}
	}
	if (firstLower === "pictures" || firstLower === "dcim") {
		const rootFolder = firstLower === "dcim" ? "DCIM" : "Pictures";
		const extPath = restPath ? `${rootFolder}/${restPath}/${filename}` : `${rootFolder}/${filename}`;
		try {
			return await tryWrite(Directory.ExternalStorage, extPath, "");
		} catch {
			const fallbackPath = restPath ? `CodeSnap/${restPath}/${filename}` : `CodeSnap/${filename}`;
			return await tryWrite(Directory.Documents, fallbackPath, "Documents");
		}
	}
	if (firstLower === "documents") {
		const docPath = restPath ? `${restPath}/${filename}` : filename;
		return await tryWrite(Directory.Documents, docPath, "Documents");
	}
	const customDocPath = `${normalized}/${filename}`;
	return await tryWrite(Directory.Documents, customDocPath, "Documents");
}
async function saveSnapshotFile(blobOrDataUrl, filename) {
	const blob = blobOrDataUrl instanceof Blob ? blobOrDataUrl : dataUrlToBlob(blobOrDataUrl);
	if (isNativeApp()) return {
		mode: "native",
		location: await saveFileNative(blob, filename)
	};
	if (selectedDirectoryHandle) try {
		if (await ensureDirectoryPermission(selectedDirectoryHandle)) {
			let targetDir = selectedDirectoryHandle;
			const normalizedInput = normalizeFolderPath(els.folderPathInput ? els.folderPathInput.value : "");
			const inputSegments = normalizedInput ? normalizedInput.split("/") : [];
			let displayPath = selectedDirectoryHandle.name;
			if (inputSegments.length > 1 && inputSegments[0] === selectedDirectoryHandle.name) {
				for (const sub of inputSegments.slice(1)) targetDir = await targetDir.getDirectoryHandle(sub, { create: true });
				displayPath = inputSegments.join("/");
			}
			const writable = await (await targetDir.getFileHandle(filename, { create: true })).createWritable();
			await writable.write(blob);
			await writable.close();
			return {
				mode: "directory",
				location: `${displayPath}/${filename}`
			};
		}
	} catch (err) {
		if (err && err.name === "AbortError") return {
			mode: "aborted",
			location: ""
		};
		console.warn("Directory write failed, falling back to browser download", err);
	}
	triggerDownload(blob, filename);
	return {
		mode: "download",
		location: filename
	};
}
async function exportPng() {
	return await saveSnapshotFile(await buildPngBlob(), getExportFilename("png"));
}
async function exportJpg() {
	const target = els.snapshotExportFrame || els.snapshotNode;
	return await saveSnapshotFile(dataUrlToBlob(await captureSnapshot(target, "toJpeg", {
		pixelRatio: getMaxPixelRatio(target),
		quality: 1,
		cacheBust: true,
		skipFonts: true,
		backgroundColor: "#FFFFFF"
	})), getExportFilename("jpg"));
}
async function exportSvg() {
	const svgXml = dataUriToSvgString(await captureSnapshot(els.snapshotNode, "toSvg", {
		cacheBust: true,
		skipFonts: true,
		style: { boxShadow: "none" }
	}));
	return await saveSnapshotFile(new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" }), getExportFilename("svg"));
}
async function buildSnapshotFileForShare(format) {
	if (format === "png") {
		const blob = await buildPngBlob();
		return new File([blob], getExportFilename("png"), { type: "image/png" });
	}
	if (format === "jpg") {
		const target = els.snapshotExportFrame || els.snapshotNode;
		const blob = dataUrlToBlob(await captureSnapshot(target, "toJpeg", {
			pixelRatio: getMaxPixelRatio(target),
			quality: 1,
			cacheBust: true,
			skipFonts: true,
			backgroundColor: "#FFFFFF"
		}));
		return new File([blob], getExportFilename("jpg"), { type: "image/jpeg" });
	}
	if (format === "svg") {
		const svgXml = dataUriToSvgString(await captureSnapshot(els.snapshotNode, "toSvg", {
			cacheBust: true,
			skipFonts: true,
			style: { boxShadow: "none" }
		}));
		const blob = new Blob([svgXml], { type: "image/svg+xml;charset=utf-8" });
		return new File([blob], getExportFilename("svg"), { type: "image/svg+xml" });
	}
	throw new Error(`Unsupported export format: ${format}`);
}
async function handleDownload() {
	if (isExporting) return;
	const format = els.exportFormatSelect.value;
	isExporting = true;
	els.downloadBtn.disabled = true;
	if (els.shareBtn) els.shareBtn.disabled = true;
	els.downloadBtn.textContent = "Preparing...";
	clearExportMessages();
	try {
		let result;
		if (format === "png") result = await exportPng();
		else if (format === "jpg") result = await exportJpg();
		else if (format === "svg") result = await exportSvg();
		else throw new Error(`Unsupported export format: ${format}`);
		if (result && result.mode === "native") showExportStatus(`Saved to ${result.location}`);
		else if (result && result.mode === "directory") showExportStatus(`Saved to ${result.location}`);
		else if (result && result.mode === "download") showExportStatus(`Downloaded ${result.location}`);
	} catch (err) {
		showExportError(err instanceof Error && err.message ? err.message : "Could not generate snapshot. Please try again.");
	} finally {
		isExporting = false;
		els.downloadBtn.disabled = false;
		if (els.shareBtn) els.shareBtn.disabled = false;
		els.downloadBtn.textContent = "Download snapshot";
	}
}
async function handleShare() {
	if (isExporting) return;
	const format = els.exportFormatSelect.value;
	isExporting = true;
	els.downloadBtn.disabled = true;
	if (els.shareBtn) {
		els.shareBtn.disabled = true;
		els.shareBtn.classList.add("is-loading");
	}
	clearExportMessages();
	let file = null;
	try {
		file = await buildSnapshotFileForShare(format);
		if (isNativeApp()) {
			const base64Data = await blobToBase64(file);
			const mimeType = file.type || getMimeTypeForFilename(file.name);
			if (hasNativeExportPlugin()) {
				await NativeExport.shareFile({
					base64: base64Data,
					filename: file.name,
					mimeType,
					title: "Share snapshot"
				});
				showExportStatus(`Sharing ${file.name}`);
				return;
			}
			await Filesystem.writeFile({
				path: file.name,
				data: base64Data,
				directory: Directory.Cache
			});
			const uriResult = await Filesystem.getUri({
				path: file.name,
				directory: Directory.Cache
			});
			await Share.share({
				title: file.name,
				files: [uriResult.uri],
				dialogTitle: "Share snapshot"
			});
			showExportStatus(`Shared ${file.name}`);
			return;
		}
		if (typeof navigator.share === "function" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] })) {
			await navigator.share({
				files: [file],
				title: file.name
			});
			showExportStatus(`Shared ${file.name}`);
			return;
		}
		if (format === "svg" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") try {
			const svgText = await file.text();
			await navigator.clipboard.writeText(svgText);
			showExportStatus("SVG code copied to clipboard");
			return;
		} catch {}
		if ((format === "png" || format === "jpg") && navigator.clipboard && typeof navigator.clipboard.write === "function" && typeof window.ClipboardItem === "function") try {
			const clipboardBlob = file.type === "image/png" ? file : await convertImageBlobToPng(file);
			await navigator.clipboard.write([new window.ClipboardItem({ "image/png": clipboardBlob })]);
			showExportStatus("Snapshot image copied to clipboard");
			return;
		} catch {}
		const saved = await saveSnapshotFile(file, file.name);
		if (saved && saved.mode === "directory") showExportStatus(`Share unavailable here — saved to ${saved.location}`);
		else showExportStatus(`Share unavailable here — downloaded ${file.name}`);
	} catch (err) {
		const errMessage = err instanceof Error ? err.message : "";
		if (err && err.name === "AbortError" || /cancel/i.test(errMessage)) return;
		if (file && !isNativeApp()) {
			triggerDownload(file, file.name);
			showExportStatus(`Share unavailable — downloaded ${file.name}`);
		} else showExportError(errMessage || "Could not share snapshot. Please try again.");
	} finally {
		isExporting = false;
		els.downloadBtn.disabled = false;
		if (els.shareBtn) {
			els.shareBtn.disabled = false;
			els.shareBtn.classList.remove("is-loading");
		}
	}
}
function checkExternalLibraries() {
	const missing = [];
	if (!window.hljs) missing.push("Highlight.js (syntax colors disabled)");
	if (!getHtmlToImage()) missing.push("html-to-image (PNG/JPG/SVG export unavailable)");
	if (missing.length > 0) {
		els.libraryNotice.textContent = `Some external libraries failed to load: ${missing.join("; ")}. Check your internet connection or reload the page.`;
		els.libraryNotice.hidden = false;
	} else els.libraryNotice.hidden = true;
}
function createThemeIcon(isDark) {
	const svgNS = "http://www.w3.org/2000/svg";
	const svg = document.createElementNS(svgNS, "svg");
	svg.setAttribute("viewBox", "0 0 24 24");
	svg.setAttribute("fill", "none");
	svg.setAttribute("stroke", "currentColor");
	svg.setAttribute("stroke-width", "2");
	svg.setAttribute("stroke-linecap", "round");
	svg.setAttribute("stroke-linejoin", "round");
	svg.setAttribute("aria-hidden", "true");
	if (isDark) {
		const circle = document.createElementNS(svgNS, "circle");
		circle.setAttribute("cx", "12");
		circle.setAttribute("cy", "12");
		circle.setAttribute("r", "4");
		const rays = document.createElementNS(svgNS, "path");
		rays.setAttribute("d", "M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41");
		svg.append(circle, rays);
	} else {
		const moon = document.createElementNS(svgNS, "path");
		moon.setAttribute("d", "M21 12.79A9 9 0 1 1 11.21 3a7 7 0 0 0 9.79 9.79z");
		svg.appendChild(moon);
	}
	return svg;
}
function applySiteTheme(theme) {
	const isDark = theme === "dark";
	if (isDark) document.documentElement.setAttribute("data-theme", "dark");
	else document.documentElement.removeAttribute("data-theme");
	if (els.themeColorMeta) els.themeColorMeta.setAttribute("content", isDark ? "#08080A" : "#F2F2F4");
	if (els.themeToggleBtn) {
		els.themeToggleBtn.setAttribute("aria-pressed", String(isDark));
		els.themeToggleBtn.setAttribute("aria-label", isDark ? "Switch to light mode" : "Switch to dark mode");
	}
	if (els.themeToggleIcon) els.themeToggleIcon.replaceChildren(createThemeIcon(isDark));
	if (els.themeToggleLabel) els.themeToggleLabel.textContent = isDark ? "Light" : "Dark";
}
function getSavedSiteTheme() {
	try {
		const saved = localStorage.getItem(THEME_STORAGE_KEY);
		if (saved) return saved === "dark" ? "dark" : "light";
		return "dark";
	} catch {
		return "dark";
	}
}
function toggleSiteTheme() {
	const nextTheme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
	applySiteTheme(nextTheme);
	try {
		localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
	} catch {}
}
var INDENT_UNIT = "    ";
var HTML_VOID_TAGS = /* @__PURE__ */ new Set([
	"area",
	"base",
	"br",
	"col",
	"embed",
	"hr",
	"img",
	"input",
	"link",
	"meta",
	"param",
	"source",
	"track",
	"wbr",
	"command",
	"keygen",
	"menuitem"
]);
var BRACE_LANGUAGES = /* @__PURE__ */ new Set([
	"css",
	"javascript",
	"typescript",
	"json",
	"java",
	"c",
	"cpp",
	"csharp",
	"go",
	"rust",
	"php",
	"swift",
	"kotlin",
	"dart"
]);
var COLON_LANGUAGES = /* @__PURE__ */ new Set(["python", "yaml"]);
function getLineLeadingIndent(line) {
	const match = line.match(/^[ \t]*/);
	return match ? match[0] : "";
}
function getCurrentLineBounds(text, cursorPos) {
	const lineStart = cursorPos <= 0 ? 0 : text.lastIndexOf("\n", cursorPos - 1) + 1;
	const nextNewline = text.indexOf("\n", cursorPos);
	return {
		lineStart,
		lineEnd: nextNewline === -1 ? text.length : nextNewline
	};
}
function getNearestNonEmptyLineIndent(text) {
	const lines = text.split("\n");
	for (let i = lines.length - 1; i >= 0; i -= 1) if (lines[i].trim() !== "") return getLineLeadingIndent(lines[i]);
	return "";
}
function getBraceScannerOptions(lang) {
	if (lang === "css") return {
		allowLineComments: false,
		allowRegex: false,
		allowBackticks: false
	};
	if (lang === "javascript" || lang === "typescript") return {
		allowLineComments: true,
		allowRegex: true,
		allowBackticks: true
	};
	if (lang === "json") return {
		allowLineComments: false,
		allowRegex: false,
		allowBackticks: false
	};
	return {
		allowLineComments: true,
		allowRegex: false,
		allowBackticks: false
	};
}
function scanHtmlContext(text) {
	const stack = [];
	let i = 0;
	const len = text.length;
	let lineStart = 0;
	let lineHasOpeningTag = false;
	let inComment = false;
	function getLineIndentAt(pos) {
		const ls = pos <= 0 ? 0 : text.lastIndexOf("\n", pos - 1) + 1;
		let end = ls;
		while (end < len && (text[end] === " " || text[end] === "	")) end += 1;
		return text.slice(ls, end);
	}
	while (i < len) {
		const ch = text[i];
		if (ch === "\n") {
			lineStart = i + 1;
			lineHasOpeningTag = false;
			i += 1;
			continue;
		}
		if (ch !== "<") {
			i += 1;
			continue;
		}
		if (text.startsWith("<!--", i)) {
			const closeComment = text.indexOf("-->", i + 4);
			if (closeComment === -1) {
				inComment = true;
				break;
			}
			i = closeComment + 3;
			continue;
		}
		if (text[i + 1] === "!" || text[i + 1] === "?") {
			const closeDecl = text.indexOf(">", i + 2);
			if (closeDecl === -1) break;
			i = closeDecl + 1;
			continue;
		}
		const topTag = stack.length > 0 ? stack[stack.length - 1].tag : "";
		if (topTag === "script" || topTag === "style") {
			const closeRawMatch = text.slice(i).match(new RegExp(`^<\\/${topTag}\\s*>`, "i"));
			if (!closeRawMatch) {
				i += 1;
				continue;
			}
			stack.pop();
			i += closeRawMatch[0].length;
			continue;
		}
		const tagHeaderMatch = text.slice(i).match(/^<(\/?)([A-Za-z][A-Za-z0-9:-]*)(?=[\s/>]|$)/);
		if (!tagHeaderMatch) {
			i += 1;
			continue;
		}
		const isClosing = tagHeaderMatch[1] === "/";
		const tagName = tagHeaderMatch[2].toLowerCase();
		let j = i + tagHeaderMatch[0].length;
		let quote = "";
		let foundGt = false;
		while (j < len) {
			const c = text[j];
			if (quote) {
				if (c === "\\" && j + 1 < len) {
					j += 2;
					continue;
				}
				if (c === quote) quote = "";
			} else if (c === "\"" || c === "'") quote = c;
			else if (c === ">") {
				foundGt = true;
				break;
			}
			j += 1;
		}
		if (!foundGt) break;
		const isSelfClosing = !isClosing && j > i && text[j - 1] === "/";
		if (isClosing) {
			for (let k = stack.length - 1; k >= 0; k -= 1) if (stack[k].tag === tagName) {
				stack.length = k;
				break;
			}
		} else if (!isSelfClosing && !HTML_VOID_TAGS.has(tagName)) {
			const rawLineIndent = getLineIndentAt(i);
			const baseIndent = !lineHasOpeningTag ? rawLineIndent : stack.length > 0 ? stack[stack.length - 1].indent + INDENT_UNIT : rawLineIndent;
			stack.push({
				tag: tagName,
				level: stack.length,
				indent: baseIndent,
				isSelfClosing: false,
				contentStart: j + 1,
				lineStart
			});
			lineHasOpeningTag = true;
		}
		i = j + 1;
	}
	return {
		stack,
		inComment
	};
}
function scanBraceContext(text, baseIndent = "", options = {}) {
	const { allowLineComments = true, allowRegex = false, allowBackticks = false } = options;
	const stack = [];
	let i = 0;
	const len = text.length;
	let quote = "";
	let inLineComment = false;
	let inBlockComment = false;
	let inRegex = false;
	let inRegexClass = false;
	let currentLineIndent = baseIndent;
	let atLineStart = true;
	let lastNonWsToken = "";
	const templateBraceDepths = [];
	function canStartRegexAfter(prevToken) {
		if (!prevToken) return true;
		return /^(?:[({\[:,;=!?&|^~+\-*%<>]|return|case|throw|typeof|void|delete|in|instanceof|new|await|yield|else)$/.test(prevToken);
	}
	while (i < len) {
		const ch = text[i];
		if (ch === "\n") {
			inLineComment = false;
			if (inRegex) {
				inRegex = false;
				inRegexClass = false;
			}
			atLineStart = true;
			currentLineIndent = "";
			i += 1;
			continue;
		}
		if (atLineStart) {
			if (ch === " " || ch === "	") {
				currentLineIndent += ch;
				i += 1;
				continue;
			}
			atLineStart = false;
		}
		if (inLineComment) {
			i += 1;
			continue;
		}
		if (inBlockComment) {
			if (ch === "*" && text[i + 1] === "/") {
				inBlockComment = false;
				i += 2;
				continue;
			}
			i += 1;
			continue;
		}
		if (inRegex) {
			if (ch === "\\" && i + 1 < len) {
				i += 2;
				continue;
			}
			if (ch === "[") inRegexClass = true;
			else if (ch === "]") inRegexClass = false;
			else if (ch === "/" && !inRegexClass) {
				inRegex = false;
				lastNonWsToken = "/";
			}
			i += 1;
			continue;
		}
		if (quote) {
			if (ch === "\\" && i + 1 < len) {
				i += 2;
				continue;
			}
			if (quote === "`" && ch === "$" && text[i + 1] === "{") {
				quote = "";
				templateBraceDepths.push(stack.length);
				stack.push({
					ch: "{",
					indent: currentLineIndent,
					isTemplateExpr: true
				});
				lastNonWsToken = "{";
				i += 2;
				continue;
			}
			if (ch === quote) {
				quote = "";
				lastNonWsToken = "\"";
			}
			i += 1;
			continue;
		}
		if (allowLineComments && ch === "/" && text[i + 1] === "/") {
			inLineComment = true;
			i += 2;
			continue;
		}
		if (ch === "/" && text[i + 1] === "*") {
			inBlockComment = true;
			i += 2;
			continue;
		}
		if (allowRegex && ch === "/" && canStartRegexAfter(lastNonWsToken)) {
			inRegex = true;
			inRegexClass = false;
			i += 1;
			continue;
		}
		if (ch === "\"" || ch === "'" || allowBackticks && ch === "`") {
			quote = ch;
			i += 1;
			continue;
		}
		if (ch === "{" || ch === "[" || ch === "(") {
			stack.push({
				ch,
				indent: currentLineIndent
			});
			lastNonWsToken = ch;
			i += 1;
			continue;
		}
		if (ch === "}" || ch === "]" || ch === ")") {
			const target = ch === "}" ? "{" : ch === "]" ? "[" : "(";
			for (let k = stack.length - 1; k >= 0; k -= 1) if (stack[k].ch === target) {
				const popped = stack[k];
				stack.length = k;
				if (ch === "}" && popped.isTemplateExpr && templateBraceDepths.length > 0) {
					templateBraceDepths.pop();
					quote = "`";
				}
				break;
			}
			lastNonWsToken = ch;
			i += 1;
			continue;
		}
		if (/[A-Za-z0-9_$]/.test(ch)) {
			let j = i + 1;
			while (j < len && /[A-Za-z0-9_$]/.test(text[j])) j += 1;
			lastNonWsToken = text.slice(i, j);
			i = j;
			continue;
		}
		if (!/\s/.test(ch)) lastNonWsToken = ch;
		i += 1;
	}
	return {
		stack,
		inBlockComment,
		inLineComment,
		inString: Boolean(quote)
	};
}
function getCurrentHtmlBlockIndent(textBefore) {
	const { stack, inComment } = scanHtmlContext(textBefore);
	if (inComment) return {
		indent: getNearestNonEmptyLineIndent(textBefore),
		inRawTag: false,
		inComment: true,
		stack
	};
	if (stack.length === 0) return {
		indent: "",
		inRawTag: false,
		inComment: false,
		stack
	};
	const top = stack[stack.length - 1];
	if (top.tag === "script" || top.tag === "style") {
		const innerText = textBefore.slice(top.contentStart);
		const braceBase = top.indent + INDENT_UNIT;
		const braceCtx = scanBraceContext(innerText, braceBase, getBraceScannerOptions(top.tag === "style" ? "css" : "javascript"));
		if (braceCtx.stack.length > 0) return {
			indent: braceCtx.stack[braceCtx.stack.length - 1].indent + INDENT_UNIT,
			inRawTag: true,
			inComment: false,
			braceBase,
			braceCtx,
			stack
		};
		return {
			indent: braceBase,
			inRawTag: true,
			inComment: false,
			braceBase,
			braceCtx,
			stack
		};
	}
	return {
		indent: top.indent + INDENT_UNIT,
		inRawTag: false,
		inComment: false,
		stack
	};
}
function getStructuralIndentAtPosition(beforeLineText, lang) {
	if (!beforeLineText) return "";
	if (lang === "html") return getCurrentHtmlBlockIndent(beforeLineText).indent;
	if (BRACE_LANGUAGES.has(lang)) {
		const braceCtx = scanBraceContext(beforeLineText, "", getBraceScannerOptions(lang));
		if (braceCtx.stack.length > 0) return braceCtx.stack[braceCtx.stack.length - 1].indent + INDENT_UNIT;
		const htmlCtx = scanHtmlContext(beforeLineText);
		if (htmlCtx.stack.length > 0) return htmlCtx.stack[htmlCtx.stack.length - 1].indent + INDENT_UNIT;
		return "";
	}
	if (COLON_LANGUAGES.has(lang)) {
		const lines = beforeLineText.split("\n");
		for (let i = lines.length - 1; i >= 0; i -= 1) {
			const line = lines[i];
			if (line.trim() === "") continue;
			const base = getLineLeadingIndent(line);
			return line.replace(/\s+#.*$/, "").trimEnd().endsWith(":") ? base + INDENT_UNIT : base;
		}
		return "";
	}
	const fallbackHtml = scanHtmlContext(beforeLineText);
	if (fallbackHtml.stack.length > 0) return fallbackHtml.stack[fallbackHtml.stack.length - 1].indent + INDENT_UNIT;
	const fallbackBrace = scanBraceContext(beforeLineText, "", getBraceScannerOptions(lang));
	if (fallbackBrace.stack.length > 0) return fallbackBrace.stack[fallbackBrace.stack.length - 1].indent + INDENT_UNIT;
	return "";
}
function countTagOccurrences(text, targetTag) {
	let opens = 0;
	let closes = 0;
	let i = 0;
	const len = text.length;
	let inRawTag = "";
	while (i < len) {
		if (text[i] !== "<") {
			i += 1;
			continue;
		}
		if (text.startsWith("<!--", i)) {
			const endCmt = text.indexOf("-->", i + 4);
			if (endCmt === -1) break;
			i = endCmt + 3;
			continue;
		}
		if (text[i + 1] === "!" || text[i + 1] === "?") {
			const endDecl = text.indexOf(">", i + 2);
			if (endDecl === -1) break;
			i = endDecl + 1;
			continue;
		}
		if (inRawTag) {
			const closeRaw = text.slice(i).match(new RegExp(`^<\\/${inRawTag}\\s*>`, "i"));
			if (!closeRaw) {
				i += 1;
				continue;
			}
			inRawTag = "";
			i += closeRaw[0].length;
			continue;
		}
		const tagMatch = text.slice(i).match(/^<(\/?)([A-Za-z][A-Za-z0-9:-]*)(?=[\s/>]|$)/);
		if (!tagMatch) {
			i += 1;
			continue;
		}
		const isClosing = tagMatch[1] === "/";
		const name = tagMatch[2].toLowerCase();
		let j = i + tagMatch[0].length;
		let quote = "";
		let foundGt = false;
		while (j < len) {
			const c = text[j];
			if (quote) {
				if (c === "\\" && j + 1 < len) {
					j += 2;
					continue;
				}
				if (c === quote) quote = "";
			} else if (c === "\"" || c === "'") quote = c;
			else if (c === ">") {
				foundGt = true;
				break;
			}
			j += 1;
		}
		if (!foundGt) break;
		const isSelfClosing = !isClosing && text[j - 1] === "/";
		if (!isClosing && !isSelfClosing && (name === "script" || name === "style")) inRawTag = name;
		if (name === targetTag) {
			if (isClosing) closes += 1;
			else if (!isSelfClosing && !HTML_VOID_TAGS.has(name)) opens += 1;
		}
		i = j + 1;
	}
	return {
		opens,
		closes
	};
}
function shouldAutoCloseHtmlTagOnEnter(beforeCursor, afterCursor, openTagRawName, stackTopIndent) {
	const tagName = openTagRawName.toLowerCase();
	if (HTML_VOID_TAGS.has(tagName) || tagName === "script" || tagName === "style") return null;
	let i = 0;
	const len = afterCursor.length;
	while (i < len) {
		const ch = afterCursor[i];
		if (/\s/.test(ch)) {
			i += 1;
			continue;
		}
		if (!afterCursor.startsWith("</", i)) return null;
		const closeMatch = afterCursor.slice(i).match(/^<\/([A-Za-z][A-Za-z0-9:-]*)\s*>/);
		if (!closeMatch) return null;
		i += closeMatch[0].length;
	}
	const counts = countTagOccurrences(beforeCursor + afterCursor, tagName);
	if (counts.opens <= counts.closes) return null;
	return {
		innerIndent: stackTopIndent + INDENT_UNIT,
		closingIndent: stackTopIndent,
		closeTagName: openTagRawName
	};
}
function computeNextLineIndent(beforeCursor, afterCursor, lang) {
	const lastNewline = beforeCursor.lastIndexOf("\n");
	const currentLine = beforeCursor.slice(lastNewline + 1);
	const currentIndent = getLineLeadingIndent(currentLine);
	const isCurrentLineBlank = currentLine.trim() === "";
	const afterLineEnd = afterCursor.indexOf("\n");
	const afterOnSameLine = afterLineEnd === -1 ? afterCursor : afterCursor.slice(0, afterLineEnd);
	if (!isCurrentLineBlank) {
		const openMatch = currentLine.match(/<([A-Za-z][A-Za-z0-9:-]*)(?:\s+(?:"[^"]*"|'[^']*'|[^>"'/])*)?>\s*$/);
		const closeMatch = afterOnSameLine.match(/^\s*<\/([A-Za-z][A-Za-z0-9:-]*)\s*>/);
		if (openMatch && closeMatch && !openMatch[0].trimEnd().endsWith("/>")) {
			const openName = openMatch[1].toLowerCase();
			if (openName === closeMatch[1].toLowerCase() && !HTML_VOID_TAGS.has(openName)) {
				const htmlCtx = scanHtmlContext(beforeCursor);
				const topIndent = htmlCtx.stack.length > 0 ? htmlCtx.stack[htmlCtx.stack.length - 1].indent : currentIndent;
				return {
					innerIndent: topIndent + INDENT_UNIT,
					closingIndent: topIndent,
					splitPair: true
				};
			}
		}
		const lastChar = currentLine.trimEnd().slice(-1);
		const nextChar = afterOnSameLine.trimStart()[0];
		if (lastChar === "{" && nextChar === "}" || lastChar === "[" && nextChar === "]" || lastChar === "(" && nextChar === ")") {
			const braceCtx = scanBraceContext(beforeCursor, "", getBraceScannerOptions(lang));
			if (!braceCtx.inBlockComment && !braceCtx.inLineComment && !braceCtx.inString) {
				const topIndent = braceCtx.stack.length > 0 ? braceCtx.stack[braceCtx.stack.length - 1].indent : currentIndent;
				return {
					innerIndent: topIndent + INDENT_UNIT,
					closingIndent: topIndent,
					splitPair: true
				};
			}
		}
	}
	if (lang === "html") {
		const htmlInfo = getCurrentHtmlBlockIndent(beforeCursor);
		if (!isCurrentLineBlank && !htmlInfo.inComment && !htmlInfo.inRawTag && afterOnSameLine.trim() === "") {
			const justOpenedMatch = currentLine.match(/<([A-Za-z][A-Za-z0-9:-]*)(?:\s+(?:"[^"]*"|'[^']*'|[^>"'/])*)?>\s*$/);
			if (justOpenedMatch && !justOpenedMatch[0].trimEnd().endsWith("/>")) {
				const top = htmlInfo.stack[htmlInfo.stack.length - 1];
				if (top && top.tag === justOpenedMatch[1].toLowerCase()) {
					const autoClosePlan = shouldAutoCloseHtmlTagOnEnter(beforeCursor, afterCursor, justOpenedMatch[1], top.indent);
					if (autoClosePlan) return autoClosePlan;
				}
			}
		}
		return {
			innerIndent: htmlInfo.indent || (isCurrentLineBlank ? "" : currentIndent),
			splitPair: false
		};
	}
	if (COLON_LANGUAGES.has(lang)) {
		if (isCurrentLineBlank) return {
			innerIndent: getStructuralIndentAtPosition(beforeCursor, lang),
			splitPair: false
		};
		if (currentLine.replace(/\s+#.*$/, "").trimEnd().endsWith(":")) return {
			innerIndent: currentIndent + INDENT_UNIT,
			splitPair: false
		};
		return {
			innerIndent: currentIndent,
			splitPair: false
		};
	}
	if (BRACE_LANGUAGES.has(lang)) {
		const braceCtx = scanBraceContext(beforeCursor, "", getBraceScannerOptions(lang));
		if (braceCtx.stack.length > 0) return {
			innerIndent: braceCtx.stack[braceCtx.stack.length - 1].indent + INDENT_UNIT,
			splitPair: false
		};
		const htmlCtx = scanHtmlContext(beforeCursor);
		if (htmlCtx.stack.length > 0) return {
			innerIndent: htmlCtx.stack[htmlCtx.stack.length - 1].indent + INDENT_UNIT,
			splitPair: false
		};
		if (!isCurrentLineBlank && currentLine.trimEnd().endsWith("=>")) return {
			innerIndent: currentIndent + INDENT_UNIT,
			splitPair: false
		};
		return {
			innerIndent: isCurrentLineBlank ? "" : currentIndent,
			splitPair: false
		};
	}
	const fallbackIndent = getStructuralIndentAtPosition(beforeCursor, lang);
	if (fallbackIndent) return {
		innerIndent: fallbackIndent,
		splitPair: false
	};
	return {
		innerIndent: isCurrentLineBlank ? getNearestNonEmptyLineIndent(beforeCursor) : currentIndent,
		splitPair: false
	};
}
function getAlignedHtmlCloseIndent(beforeLineText, closingTagName) {
	const { stack } = scanHtmlContext(beforeLineText);
	if (stack.length === 0) return null;
	if (closingTagName) {
		const lower = closingTagName.toLowerCase();
		for (let k = stack.length - 1; k >= 0; k -= 1) if (stack[k].tag === lower) return stack[k].indent;
		return null;
	}
	return stack[stack.length - 1].indent;
}
function getAlignedBraceCloseIndent(beforeLineText, closeChar, lang) {
	const targetOpen = closeChar === "}" ? "{" : closeChar === "]" ? "[" : "(";
	if (lang === "html") {
		const { stack } = scanHtmlContext(beforeLineText);
		if (stack.length > 0) {
			const top = stack[stack.length - 1];
			if (top.tag === "script" || top.tag === "style") {
				const innerText = beforeLineText.slice(top.contentStart);
				const rawLang = top.tag === "style" ? "css" : "javascript";
				const braceCtx = scanBraceContext(innerText, top.indent + INDENT_UNIT, getBraceScannerOptions(rawLang));
				for (let k = braceCtx.stack.length - 1; k >= 0; k -= 1) if (braceCtx.stack[k].ch === targetOpen) return braceCtx.stack[k].indent;
			}
		}
		return null;
	}
	const braceCtx = scanBraceContext(beforeLineText, "", getBraceScannerOptions(lang));
	for (let k = braceCtx.stack.length - 1; k >= 0; k -= 1) if (braceCtx.stack[k].ch === targetOpen) return braceCtx.stack[k].indent;
	return null;
}
function reindentHtmlLines(lines, baseIndent) {
	const stack = [];
	let inComment = false;
	let inRawTag = "";
	const result = [];
	function popMatching(tagName) {
		for (let k = stack.length - 1; k >= 0; k -= 1) if (stack[k].tag === tagName) {
			const matched = stack[k];
			stack.length = k;
			return matched;
		}
		return null;
	}
	for (const rawLine of lines) {
		const trimmed = rawLine.trim();
		if (!trimmed) {
			result.push("");
			continue;
		}
		if (inComment) {
			const commentIndent = baseIndent + INDENT_UNIT.repeat(stack.length);
			result.push(`${commentIndent}${trimmed}`);
			if (trimmed.includes("-->")) inComment = false;
			continue;
		}
		if (inRawTag) {
			if (new RegExp(`^<\\/${inRawTag}\\s*>`, "i").test(trimmed)) {
				const matched = popMatching(inRawTag);
				inRawTag = "";
				const closeIndent = matched ? matched.indent : `${baseIndent}${INDENT_UNIT.repeat(stack.length)}`;
				result.push(`${closeIndent}${trimmed}`);
				continue;
			}
			result.push(`${baseIndent}${INDENT_UNIT.repeat(stack.length)}${trimmed}`);
			continue;
		}
		let leadingCloseConsumed = false;
		let matchedCloseEntry = null;
		const leadingCloseMatch = trimmed.match(/^<\/([A-Za-z][A-Za-z0-9:-]*)\s*>/);
		if (leadingCloseMatch) {
			matchedCloseEntry = popMatching(leadingCloseMatch[1].toLowerCase());
			leadingCloseConsumed = true;
		}
		const lineIndent = matchedCloseEntry ? matchedCloseEntry.indent : `${baseIndent}${INDENT_UNIT.repeat(stack.length)}`;
		result.push(`${lineIndent}${trimmed}`);
		let i = leadingCloseConsumed ? leadingCloseMatch[0].length : 0;
		const len = trimmed.length;
		let lineHasOpening = false;
		while (i < len) {
			if (trimmed[i] !== "<") {
				i += 1;
				continue;
			}
			if (trimmed.startsWith("<!--", i)) {
				const endCmt = trimmed.indexOf("-->", i + 4);
				if (endCmt === -1) {
					inComment = true;
					break;
				}
				i = endCmt + 3;
				continue;
			}
			if (trimmed[i + 1] === "!" || trimmed[i + 1] === "?") {
				const endDecl = trimmed.indexOf(">", i + 2);
				if (endDecl === -1) break;
				i = endDecl + 1;
				continue;
			}
			const tagMatch = trimmed.slice(i).match(/^<(\/?)([A-Za-z][A-Za-z0-9:-]*)(?=[\s/>]|$)/);
			if (!tagMatch) {
				i += 1;
				continue;
			}
			const isClosing = tagMatch[1] === "/";
			const tagName = tagMatch[2].toLowerCase();
			let j = i + tagMatch[0].length;
			let quote = "";
			let foundGt = false;
			while (j < len) {
				const c = trimmed[j];
				if (quote) {
					if (c === "\\" && j + 1 < len) {
						j += 2;
						continue;
					}
					if (c === quote) quote = "";
				} else if (c === "\"" || c === "'") quote = c;
				else if (c === ">") {
					foundGt = true;
					break;
				}
				j += 1;
			}
			if (!foundGt) break;
			const isSelfClosing = !isClosing && trimmed[j - 1] === "/";
			if (isClosing) {
				popMatching(tagName);
				if (inRawTag === tagName) inRawTag = "";
			} else if (!isSelfClosing && !HTML_VOID_TAGS.has(tagName)) {
				const openIndent = !lineHasOpening ? lineIndent : stack.length > 0 ? stack[stack.length - 1].indent + INDENT_UNIT : lineIndent;
				stack.push({
					tag: tagName,
					level: stack.length,
					indent: openIndent,
					isSelfClosing: false
				});
				lineHasOpening = true;
				if (tagName === "script" || tagName === "style") inRawTag = tagName;
			}
			i = j + 1;
		}
	}
	return result;
}
function reindentBraceLines(lines, baseIndent, lang) {
	const options = getBraceScannerOptions(lang);
	let depth = 0;
	let inBlockComment = false;
	const result = [];
	for (const rawLine of lines) {
		const trimmed = rawLine.trim();
		if (!trimmed) {
			result.push("");
			continue;
		}
		let leadingClosers = 0;
		if (!inBlockComment) while (leadingClosers < trimmed.length && /[}\])]/.test(trimmed[leadingClosers])) leadingClosers += 1;
		const effectiveDepth = Math.max(0, depth - leadingClosers);
		const lineIndent = `${baseIndent}${INDENT_UNIT.repeat(effectiveDepth)}`;
		result.push(`${lineIndent}${trimmed}`);
		inBlockComment = scanBraceContext(`${inBlockComment ? "/* " : ""}${trimmed}`, "", options).inBlockComment;
		let openCount = 0;
		let closeCount = 0;
		let i = 0;
		let quote = "";
		let blockCmt = false;
		while (i < trimmed.length) {
			const ch = trimmed[i];
			if (blockCmt) {
				if (ch === "*" && trimmed[i + 1] === "/") {
					blockCmt = false;
					i += 2;
					continue;
				}
				i += 1;
				continue;
			}
			if (quote) {
				if (ch === "\\" && i + 1 < trimmed.length) {
					i += 2;
					continue;
				}
				if (ch === quote) quote = "";
				i += 1;
				continue;
			}
			if (options.allowLineComments && ch === "/" && trimmed[i + 1] === "/") break;
			if (ch === "/" && trimmed[i + 1] === "*") {
				blockCmt = true;
				i += 2;
				continue;
			}
			if (ch === "\"" || ch === "'" || options.allowBackticks && ch === "`") {
				quote = ch;
				i += 1;
				continue;
			}
			if (ch === "{" || ch === "[" || ch === "(") openCount += 1;
			else if (ch === "}" || ch === "]" || ch === ")") closeCount += 1;
			i += 1;
		}
		depth = Math.max(0, depth + openCount - closeCount);
	}
	return result;
}
function formatPastedCode(rawPaste, value, start, end, lang) {
	const normalized = rawPaste.replace(/\r\n?/g, "\n");
	const lines = normalized.split("\n").map((line) => {
		if (line.trim() === "") return "";
		return line.replace(/^[ \t]+/, (ws) => ws.replace(/\t/g, INDENT_UNIT));
	});
	const { lineStart } = getCurrentLineBounds(value, start);
	const lineBeforeCursor = value.slice(lineStart, start);
	const isLineBeforeBlank = /^[ \t]*$/.test(lineBeforeCursor);
	const beforeLineText = lineStart > 0 ? value.slice(0, lineStart - 1) : "";
	let baseIndent;
	let replaceStart;
	if (isLineBeforeBlank) {
		baseIndent = lineBeforeCursor.length > 0 ? lineBeforeCursor : getStructuralIndentAtPosition(beforeLineText, lang);
		replaceStart = lineStart;
	} else {
		baseIndent = getLineLeadingIndent(lineBeforeCursor);
		replaceStart = start;
	}
	const startCheckIdx = isLineBeforeBlank ? 0 : 1;
	let minIndentLen = Infinity;
	for (let i = startCheckIdx; i < lines.length; i += 1) {
		if (lines[i] === "") continue;
		const indentLen = getLineLeadingIndent(lines[i]).length;
		if (indentLen < minIndentLen) minIndentLen = indentLen;
	}
	if (!Number.isFinite(minIndentLen)) minIndentLen = 0;
	const strippedLines = lines.map((line, idx) => {
		if (line === "") return "";
		if (idx < startCheckIdx) return line;
		return line.slice(minIndentLen);
	});
	const nonEmptyCheckLines = strippedLines.slice(startCheckIdx).filter((l) => l !== "");
	const allFlatAtColZero = nonEmptyCheckLines.length >= 2 && nonEmptyCheckLines.every((l) => getLineLeadingIndent(l).length === 0);
	let formattedLines;
	if (allFlatAtColZero && lang === "html" && /<[A-Za-z][A-Za-z0-9:-]*[\s/>]/.test(normalized)) formattedLines = reindentHtmlLines(strippedLines, baseIndent);
	else if (allFlatAtColZero && BRACE_LANGUAGES.has(lang) && /\{[\s\S]*\}/.test(normalized)) formattedLines = reindentBraceLines(strippedLines, baseIndent, lang);
	else formattedLines = strippedLines.map((line, idx) => {
		if (line === "") return "";
		if (idx < startCheckIdx) return line;
		return `${baseIndent}${line}`;
	});
	return {
		text: formattedLines.join("\n"),
		replaceStart,
		replaceEnd: end
	};
}
function setupSmartEditor(textarea) {
	if (!textarea) return;
	let prevValue = textarea.value;
	let handledByKeydown = false;
	function syncSnapshotState() {
		prevValue = textarea.value;
	}
	function insertSmartEnter(start, end) {
		const value = textarea.value;
		const { lineStart, lineEnd } = getCurrentLineBounds(value, start);
		const currentLineText = value.slice(lineStart, lineEnd);
		if (start === end && /^[ \t]*$/.test(currentLineText)) {
			const beforeBlankLine = lineStart > 0 ? value.slice(0, lineStart - 1) : "";
			const afterBlankLine = value.slice(lineEnd);
			const lang = getResolvedLanguage().lang;
			const structuralIndent = getStructuralIndentAtPosition(beforeBlankLine, lang);
			const prevLineBefore = lineStart > 0 ? `${beforeBlankLine}\n` : "";
			const nextIndent = (beforeBlankLine ? computeNextLineIndent(prevLineBefore, afterBlankLine, lang) : {
				innerIndent: "",
				splitPair: false
			}).innerIndent || structuralIndent;
			textarea.setRangeText(`\n${nextIndent}`, lineStart, lineEnd, "end");
			syncSnapshotState();
			updateSnapshotContent();
			return;
		}
		const before = value.slice(0, start);
		const after = value.slice(end);
		const lang = getResolvedLanguage().lang;
		const plan = computeNextLineIndent(before, after, lang);
		if (plan.splitPair) {
			const insertText = `\n${plan.innerIndent}\n${plan.closingIndent}`;
			textarea.setRangeText(insertText, start, end, "end");
			const caretPos = start + 1 + plan.innerIndent.length;
			textarea.setSelectionRange(caretPos, caretPos);
		} else if (plan.closeTagName) {
			const insertText = `\n${plan.innerIndent}\n${plan.closingIndent}</${plan.closeTagName}>`;
			textarea.setRangeText(insertText, start, end, "end");
			const caretPos = start + 1 + plan.innerIndent.length;
			textarea.setSelectionRange(caretPos, caretPos);
		} else {
			const insertText = `\n${plan.innerIndent}`;
			textarea.setRangeText(insertText, start, end, "end");
		}
		syncSnapshotState();
		updateSnapshotContent();
	}
	function handleSmartBackspace() {
		const value = textarea.value;
		const start = textarea.selectionStart;
		if (start !== textarea.selectionEnd || start === 0) return false;
		const { lineStart, lineEnd } = getCurrentLineBounds(value, start);
		const lineBeforeCursor = value.slice(lineStart, start);
		const lineAfterCursor = value.slice(start, lineEnd);
		if (/^[ \t]+$/.test(lineBeforeCursor) && lineAfterCursor === "") {
			let removeCount;
			if (lineBeforeCursor.endsWith("	")) removeCount = 1;
			else {
				removeCount = lineBeforeCursor.match(/ +$/)[0].length % 4 || 4;
				removeCount = Math.min(removeCount, lineBeforeCursor.length);
			}
			textarea.setRangeText("", start - removeCount, start, "end");
			syncSnapshotState();
			updateSnapshotContent();
			return true;
		}
		return false;
	}
	function handleIndentLines(isOutdent) {
		const value = textarea.value;
		const start = textarea.selectionStart;
		const end = textarea.selectionEnd;
		if (!isOutdent && start === end) {
			textarea.setRangeText(INDENT_UNIT, start, end, "end");
			syncSnapshotState();
			updateSnapshotContent();
			return;
		}
		const blockStart = start <= 0 ? 0 : value.lastIndexOf("\n", start - 1) + 1;
		const endNewlineSearchPos = end > start && value[end - 1] === "\n" ? end - 1 : end;
		const nextNewline = value.indexOf("\n", endNewlineSearchPos);
		const blockEnd = nextNewline === -1 ? value.length : nextNewline;
		const lines = value.slice(blockStart, blockEnd).split("\n");
		let firstDelta = 0;
		let totalDelta = 0;
		const nextLines = lines.map((line, idx) => {
			if (!isOutdent) {
				if (idx === 0) firstDelta = 4;
				totalDelta += 4;
				return `${INDENT_UNIT}${line}`;
			}
			let removeCount = 0;
			if (line.startsWith("	")) removeCount = 1;
			else while (removeCount < 4 && line[removeCount] === " ") removeCount += 1;
			if (idx === 0) firstDelta = -removeCount;
			totalDelta -= removeCount;
			return line.slice(removeCount);
		});
		textarea.setRangeText(nextLines.join("\n"), blockStart, blockEnd, "preserve");
		const newStart = Math.max(blockStart, start + firstDelta);
		const newEnd = Math.max(newStart, end + totalDelta);
		textarea.setSelectionRange(newStart, newEnd);
		syncSnapshotState();
		updateSnapshotContent();
	}
	function alignCurrentLineIndent(targetIndent) {
		if (targetIndent === null || targetIndent === void 0) return false;
		const value = textarea.value;
		const cursor = textarea.selectionStart;
		const { lineStart } = getCurrentLineBounds(value, cursor);
		const currentIndent = getLineLeadingIndent(value.slice(lineStart, cursor));
		if (currentIndent === targetIndent) return false;
		const delta = targetIndent.length - currentIndent.length;
		textarea.setRangeText(targetIndent, lineStart, lineStart + currentIndent.length, "preserve");
		const nextCursor = Math.max(lineStart, cursor + delta);
		textarea.setSelectionRange(nextCursor, nextCursor);
		syncSnapshotState();
		return true;
	}
	function alignClosingOrBlankLineAfterInput(allowBlankLineIndent = true) {
		const value = textarea.value;
		const cursor = textarea.selectionStart;
		if (cursor !== textarea.selectionEnd || cursor === 0) return;
		const typedChar = value[cursor - 1];
		const { lineStart, lineEnd } = getCurrentLineBounds(value, cursor);
		const lineBeforeCursor = value.slice(lineStart, cursor);
		if (value.slice(cursor, lineEnd).trim() !== "") return;
		const beforeLineText = lineStart > 0 ? value.slice(0, lineStart - 1) : "";
		const lang = getResolvedLanguage().lang;
		if (/^[ \t]*<\/$/.test(lineBeforeCursor)) {
			alignCurrentLineIndent(getAlignedHtmlCloseIndent(beforeLineText, ""));
			return;
		}
		const partialOrFullCloseMatch = lineBeforeCursor.match(/^[ \t]*<\/([A-Za-z][A-Za-z0-9:-]*)\s*>?$/);
		if (partialOrFullCloseMatch) {
			alignCurrentLineIndent(getAlignedHtmlCloseIndent(beforeLineText, partialOrFullCloseMatch[1]));
			return;
		}
		if (typedChar === "}" || typedChar === "]" || typedChar === ")") {
			if (new RegExp(`^[ \\t]*\\${typedChar}$`).test(lineBeforeCursor)) {
				alignCurrentLineIndent(getAlignedBraceCloseIndent(beforeLineText, typedChar, lang));
				return;
			}
		}
		if (allowBlankLineIndent && lineBeforeCursor.length === 1 && !/[ \t\n]/.test(typedChar) && lineStart > 0 && prevValue.length + 1 === value.length) {
			const structuralIndent = getStructuralIndentAtPosition(beforeLineText, lang);
			if (structuralIndent) alignCurrentLineIndent(structuralIndent);
		}
	}
	function clearKeydownGuardSoon() {
		Promise.resolve().then(() => {
			handledByKeydown = false;
		});
		setTimeout(() => {
			handledByKeydown = false;
		}, 0);
	}
	textarea.addEventListener("focus", syncSnapshotState);
	textarea.addEventListener("beforeinput", () => {
		prevValue = textarea.value;
	});
	textarea.addEventListener("paste", (event) => {
		const pastedText = event.clipboardData ? event.clipboardData.getData("text/plain") : "";
		if (!pastedText || !/\r|\n/.test(pastedText)) return;
		event.preventDefault();
		const lang = getResolvedLanguage().lang;
		const plan = formatPastedCode(pastedText, textarea.value, textarea.selectionStart, textarea.selectionEnd, lang);
		textarea.setRangeText(plan.text, plan.replaceStart, plan.replaceEnd, "end");
		syncSnapshotState();
		updateSnapshotContent();
	});
	textarea.addEventListener("keydown", (event) => {
		handledByKeydown = false;
		if (event.isComposing || event.keyCode === 229) return;
		if (event.key === "Tab") {
			event.preventDefault();
			handledByKeydown = true;
			clearKeydownGuardSoon();
			handleIndentLines(event.shiftKey);
			return;
		}
		if (event.key === "Backspace" && !event.ctrlKey && !event.metaKey && !event.altKey) {
			if (handleSmartBackspace()) {
				event.preventDefault();
				handledByKeydown = true;
				clearKeydownGuardSoon();
			}
			return;
		}
		if (event.key === "Enter" && !event.ctrlKey && !event.metaKey && !event.altKey) {
			event.preventDefault();
			handledByKeydown = true;
			clearKeydownGuardSoon();
			insertSmartEnter(textarea.selectionStart, textarea.selectionEnd);
		}
	});
	textarea.addEventListener("compositionend", () => {
		alignClosingOrBlankLineAfterInput(false);
		syncSnapshotState();
		updateSnapshotContent();
	});
	textarea.addEventListener("input", (event) => {
		if (handledByKeydown) {
			handledByKeydown = false;
			syncSnapshotState();
			return;
		}
		if (event.isComposing) {
			updateSnapshotContent();
			return;
		}
		const value = textarea.value;
		const cursor = textarea.selectionStart;
		const inputType = event.inputType || "";
		if (!(inputType === "historyUndo" || inputType === "historyRedo") && cursor === textarea.selectionEnd && cursor > 0) {
			const addedOneChar = value.length === prevValue.length + 1;
			if ((inputType === "insertLineBreak" || addedOneChar) && value[cursor - 1] === "\n") {
				const rawNewlineStart = cursor - 1;
				textarea.setRangeText("", rawNewlineStart, cursor, "end");
				insertSmartEnter(rawNewlineStart, rawNewlineStart);
				return;
			}
			if (addedOneChar || inputType === "insertText" || inputType === "insertCompositionText" || inputType === "insertFromPaste" || inputType === "deleteContentBackward") alignClosingOrBlankLineAfterInput(inputType !== "insertFromPaste" && inputType !== "deleteContentBackward");
		}
		syncSnapshotState();
		updateSnapshotContent();
	});
}
function init() {
	applySiteTheme(getSavedSiteTheme());
	els.codeInput.value = DEFAULT_CODE;
	enhanceCustomSelect(els.languageSelect, true);
	enhanceCustomSelect(els.fontSizeSelect, true);
	enhanceCustomSelect(els.exportFormatSelect, false);
	const windowBgColorPicker = enhanceColorPicker({
		controlEl: els.windowBgPicker,
		triggerEl: els.windowBgTrigger,
		inputEl: els.windowBgInput,
		hexLabelEl: els.windowBgHex,
		swatchEl: els.windowBgSwatch,
		defaultHex: "#0D1117",
		onChange: applyAppearance
	});
	const titleBarBgColorPicker = enhanceColorPicker({
		controlEl: els.titleBarBgPicker,
		triggerEl: els.titleBarBgTrigger,
		inputEl: els.titleBarBgInput,
		hexLabelEl: els.titleBarBgHex,
		swatchEl: els.titleBarBgSwatch,
		defaultHex: "#1B1F25",
		onChange: applyAppearance
	});
	document.addEventListener("pointerdown", (event) => {
		const target = event.target;
		if (target instanceof Node) {
			if (!target.closest(".custom-select") && !target.closest(".color-control") && !target.closest(".folder-select-wrap")) closeAllMenus();
		}
	});
	applyAppearance();
	updateSnapshotContent();
	updateExportControls();
	if (els.themeToggleBtn) els.themeToggleBtn.addEventListener("click", toggleSiteTheme);
	for (const btn of els.presetKeys) btn.addEventListener("click", () => {
		applyPreset(btn.dataset.preset);
	});
	els.filenameInput.addEventListener("input", updateSnapshotContent);
	els.filenameInput.addEventListener("keydown", (event) => {
		if (event.key === "Enter") {
			event.preventDefault();
			els.filenameInput.blur();
		}
	});
	if (els.filenameTab) els.filenameTab.addEventListener("click", (event) => {
		if (event.target !== els.filenameInput) els.filenameInput.focus();
	});
	els.languageSelect.addEventListener("change", () => {
		const lang = els.languageSelect.value;
		if (lang !== "auto" && LANGUAGE_DEFAULT_FILES[lang]) els.filenameInput.value = LANGUAGE_DEFAULT_FILES[lang];
		updateSnapshotContent();
	});
	setupSmartEditor(els.codeInput);
	if (els.snapshotCodeWrap) els.snapshotCodeWrap.addEventListener("click", (event) => {
		if (event.target !== els.codeInput) els.codeInput.focus();
	});
	els.fontSizeSelect.addEventListener("change", applyAppearance);
	if (els.resetFontSizeBtn) els.resetFontSizeBtn.addEventListener("click", () => {
		if (els.fontSizeSelect) els.fontSizeSelect.value = "12";
		syncCustomSelect(els.fontSizeSelect);
		applyAppearance();
	});
	if (els.resetCodeBtn) els.resetCodeBtn.addEventListener("click", () => {
		els.codeInput.value = "";
		updateSnapshotContent();
	});
	if (els.snapWidthInput) els.snapWidthInput.addEventListener("input", applyAppearance);
	if (els.resetSnapSizeBtn) els.resetSnapSizeBtn.addEventListener("click", () => {
		if (els.snapWidthInput) els.snapWidthInput.value = "auto";
		applyAppearance();
	});
	if (els.resetWindowBgBtn && windowBgColorPicker) els.resetWindowBgBtn.addEventListener("click", () => {
		windowBgColorPicker.setHex("#0D1117", true);
	});
	if (els.resetTitleBarBgBtn && titleBarBgColorPicker) els.resetTitleBarBgBtn.addEventListener("click", () => {
		titleBarBgColorPicker.setHex("#1B1F25", true);
	});
	setupFolderControls();
	els.showControlsInput.addEventListener("change", applyAppearance);
	els.showFilenameInput.addEventListener("change", applyAppearance);
	els.wrapLinesInput.addEventListener("change", applyAppearance);
	els.exportFormatSelect.addEventListener("change", updateExportControls);
	els.downloadBtn.addEventListener("click", handleDownload);
	setupMobileTabs();
	setupShareButton();
	setupPWAInstall();
	setupOnlineStatus();
	registerServiceWorker();
	window.addEventListener("load", () => {
		checkExternalLibraries();
		renderLanguageIcon(getResolvedLanguage().lang);
	});
	checkExternalLibraries();
}
function setupMobileTabs() {
	if (!els.studioLayout || !els.mobileTabButtons.length) return;
	const setActiveTab = (tabName) => {
		els.studioLayout.setAttribute("data-mobile-tab", tabName);
		closeAllMenus();
		for (const btn of els.mobileTabButtons) {
			const active = btn.dataset.tabTarget === tabName;
			btn.classList.toggle("is-active", active);
			btn.setAttribute("aria-selected", String(active));
		}
	};
	for (const btn of els.mobileTabButtons) btn.addEventListener("click", () => {
		const targetTab = btn.dataset.tabTarget || "code";
		setActiveTab(targetTab);
	});
}
function setupFolderControls() {
	const pathInput = els.folderPathInput;
	const browseBtn = els.selectFolderBtn;
	const resetBtn = els.resetFolderBtn;
	const menu = els.folderPresetMenu;
	const wrap = els.folderSelectWrap;
	const presetBtns = els.folderPresetButtons || [];
	const canUseWebDirectoryPicker = () => !isNativeApp() && window.self === window.top && typeof window.showDirectoryPicker === "function";
	const canUseNativeFolderPicker = () => hasNativeExportPlugin();
	const closePresetMenu = () => {
		if (!menu) return;
		menu.hidden = true;
		menu.classList.remove("is-up");
		if (wrap) wrap.classList.remove("is-open");
		if (browseBtn) browseBtn.setAttribute("aria-expanded", "false");
	};
	const syncPresetHighlight = () => {
		const current = normalizeFolderPath(pathInput ? pathInput.value : "");
		for (const btn of presetBtns) {
			const preset = normalizeFolderPath(btn.dataset.folderPreset || "");
			const isSelected = Boolean(preset && preset.toLowerCase() === current.toLowerCase());
			btn.classList.toggle("is-selected", isSelected);
			btn.setAttribute("aria-selected", String(isSelected));
		}
	};
	const openPresetMenu = () => {
		if (!menu) return;
		closeAllMenus(closePresetMenu);
		syncPresetHighlight();
		menu.hidden = false;
		menu.classList.remove("is-up");
		if (wrap) {
			wrap.classList.add("is-open");
			const rect = wrap.getBoundingClientRect();
			const spaceBelow = window.innerHeight - rect.bottom;
			const spaceAbove = rect.top;
			if (spaceBelow < 220 && spaceAbove > spaceBelow) menu.classList.add("is-up");
		}
		if (browseBtn) browseBtn.setAttribute("aria-expanded", "true");
	};
	closeHandlers.push(closePresetMenu);
	const savedPath = normalizeFolderPath(loadFolderPathFromStorage());
	selectedNativeFolderUri = loadFolderUriFromStorage();
	if (pathInput) pathInput.value = savedPath || getDefaultFolderPath();
	if (browseBtn) {
		const usesSystemDialog = canUseNativeFolderPicker() || canUseWebDirectoryPicker();
		browseBtn.setAttribute("aria-haspopup", usesSystemDialog ? "dialog" : "listbox");
		browseBtn.setAttribute("aria-expanded", "false");
		browseBtn.title = usesSystemDialog ? "Choose folder on device" : "Choose folder path";
	}
	if (canUseWebDirectoryPicker()) loadDirectoryHandleFromDb().then((savedHandle) => {
		if (savedHandle) {
			selectedDirectoryHandle = savedHandle;
			if (pathInput) {
				const currentVal = normalizeFolderPath(pathInput.value);
				if (!currentVal || currentVal === "Downloads") {
					pathInput.value = savedHandle.name;
					saveFolderPathToStorage(savedHandle.name);
				}
			}
		}
	});
	if (pathInput) {
		pathInput.addEventListener("input", () => {
			const normalized = normalizeFolderPath(pathInput.value);
			saveFolderPathToStorage(normalized);
			if (selectedNativeFolderUri) {
				selectedNativeFolderUri = "";
				saveFolderUriToStorage("");
			}
			if (selectedDirectoryHandle) {
				if ((normalized.split("/")[0] || "") !== selectedDirectoryHandle.name) {
					selectedDirectoryHandle = null;
					clearDirectoryHandleFromDb();
				}
			}
		});
		pathInput.addEventListener("blur", () => {
			const normalized = normalizeFolderPath(pathInput.value);
			if (!normalized) {
				const fallback = getDefaultFolderPath();
				pathInput.value = fallback;
				saveFolderPathToStorage(fallback);
			} else {
				pathInput.value = normalized;
				saveFolderPathToStorage(normalized);
			}
		});
		pathInput.addEventListener("keydown", (event) => {
			if (event.key === "Enter") {
				event.preventDefault();
				pathInput.blur();
				showExportStatus(`Save path set to "${pathInput.value}"`);
			} else if (event.key === "Escape") closePresetMenu();
		});
	}
	if (browseBtn) browseBtn.addEventListener("click", async () => {
		if (canUseNativeFolderPicker()) {
			closeAllMenus();
			try {
				const picked = await NativeExport.pickFolder();
				if (picked && !picked.cancelled && picked.uri) {
					selectedNativeFolderUri = picked.uri;
					saveFolderUriToStorage(picked.uri);
					const displayPath = normalizeFolderPath(picked.displayPath) || "Selected Folder";
					if (pathInput) pathInput.value = displayPath;
					saveFolderPathToStorage(displayPath);
					showExportStatus(`Save folder set to "${displayPath}"`);
				}
				return;
			} catch (err) {
				console.warn("Native folder picker failed, opening folder presets:", err);
			}
		}
		if (canUseWebDirectoryPicker()) {
			closeAllMenus();
			try {
				const handle = await window.showDirectoryPicker({
					id: "codesnap-export",
					mode: "readwrite"
				});
				selectedDirectoryHandle = handle;
				await saveDirectoryHandleToDb(handle);
				if (pathInput) pathInput.value = handle.name;
				saveFolderPathToStorage(handle.name);
				showExportStatus(`Save folder set to "${handle.name}"`);
				return;
			} catch (err) {
				if (err && err.name === "AbortError") return;
			}
		}
		if (menu && menu.hidden) openPresetMenu();
		else closePresetMenu();
	});
	for (const btn of presetBtns) btn.addEventListener("click", () => {
		const preset = normalizeFolderPath(btn.dataset.folderPreset || "");
		if (!preset) return;
		selectedDirectoryHandle = null;
		clearDirectoryHandleFromDb();
		selectedNativeFolderUri = "";
		saveFolderUriToStorage("");
		if (pathInput) pathInput.value = preset;
		saveFolderPathToStorage(preset);
		closePresetMenu();
		showExportStatus(`Save path set to "${preset}"`);
	});
	if (resetBtn) resetBtn.addEventListener("click", () => {
		selectedDirectoryHandle = null;
		clearDirectoryHandleFromDb();
		selectedNativeFolderUri = "";
		saveFolderUriToStorage("");
		const defaultPath = getDefaultFolderPath();
		if (pathInput) pathInput.value = defaultPath;
		saveFolderPathToStorage("");
		closePresetMenu();
		showExportStatus(`Save path reset to "${defaultPath}"`);
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && menu && !menu.hidden) closePresetMenu();
	});
}
function setupShareButton() {
	if (!els.shareBtn) return;
	els.shareBtn.hidden = false;
	els.shareBtn.addEventListener("click", handleShare);
}
function setupPWAInstall() {
	const btn = els.installAppBtn;
	const labelEl = els.installAppLabel;
	const modal = els.iosInstallModal;
	const closeBtn = els.iosInstallCloseBtn;
	if (!btn) return;
	if (window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true || Boolean(window.Capacitor && typeof window.Capacitor.isNativePlatform === "function" && window.Capacitor.isNativePlatform())) {
		btn.hidden = true;
		return;
	}
	let deferredPrompt = null;
	const ua = window.navigator.userAgent.toLowerCase();
	const isIOS = /iphone|ipad|ipod/.test(ua);
	const openIOSModal = () => {
		if (!modal) return;
		modal.hidden = false;
		if (closeBtn) closeBtn.focus();
	};
	const closeIOSModal = () => {
		if (!modal) return;
		modal.hidden = true;
	};
	if (isIOS) {
		if (labelEl) labelEl.textContent = "Install";
		btn.hidden = false;
	}
	window.addEventListener("beforeinstallprompt", (event) => {
		event.preventDefault();
		deferredPrompt = event;
		if (labelEl) labelEl.textContent = "Install App";
		btn.hidden = false;
	});
	window.addEventListener("appinstalled", () => {
		deferredPrompt = null;
		btn.hidden = true;
		closeIOSModal();
	});
	btn.addEventListener("click", async () => {
		if (deferredPrompt) {
			await deferredPrompt.prompt();
			const { outcome } = await deferredPrompt.userChoice;
			if (outcome === "accepted") {
				deferredPrompt = null;
				btn.hidden = true;
			}
			return;
		}
		if (isIOS) openIOSModal();
	});
	if (closeBtn) closeBtn.addEventListener("click", closeIOSModal);
	if (modal) modal.addEventListener("click", (event) => {
		if (event.target === modal) closeIOSModal();
	});
	document.addEventListener("keydown", (event) => {
		if (event.key === "Escape" && modal && !modal.hidden) closeIOSModal();
	});
}
function setupOnlineStatus() {
	const toast = els.offlineToast;
	if (!toast) return;
	const syncOnline = () => {
		toast.hidden = navigator.onLine !== false;
	};
	syncOnline();
	window.addEventListener("online", syncOnline);
	window.addEventListener("offline", syncOnline);
}
function registerServiceWorker() {
	try {
		if (typeof registerSW === "function") registerSW({ immediate: true });
	} catch {}
}
init();
export { WebPlugin as n, buildRequestInit as r, Encoding as t };
