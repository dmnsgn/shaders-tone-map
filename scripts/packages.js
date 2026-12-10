// Shared layout knowledge for the build script and the test suite.
import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

// Language -> workspace package holding its shaders.
export const packages = { glsl: "glsl-tone-map", wgsl: "wgsl-tone-map" };

export const packageUrl = (language) =>
  new URL(`../packages/${packages[language]}/`, import.meta.url);

export const operators = (language) =>
  readdirSync(fileURLToPath(packageUrl(language)))
    .filter((file) => file.endsWith(`.${language}.js`))
    .map((file) => file.replace(`.${language}.js`, ""));

// HDR versions live in their operator's module and are named after it.
export const hasHdr = (name, source) => source.includes(` ${name}Hdr(`);

// glslify exports a single function per file, so an HDR version gets its own.
// WGSL has no exports: one file gives access to everything.
export const entryPoints = (language, name, source) =>
  language === "glsl" && hasHdr(name, source) ? [name, `${name}Hdr`] : [name];
