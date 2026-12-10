# glsl-tone-map

[![npm version](https://img.shields.io/npm/v/glsl-tone-map)](https://www.npmjs.com/package/glsl-tone-map)
[![stability-stable](https://img.shields.io/badge/stability-frozen-brightgreen.svg)](https://www.npmjs.com/package/glsl-tone-map)
[![npm minzipped size](https://img.shields.io/bundlephobia/minzip/glsl-tone-map)](https://bundlephobia.com/package/glsl-tone-map)
[![dependencies](https://img.shields.io/librariesio/release/npm/glsl-tone-map)](https://github.com/dmnsgn/shaders-tone-map/blob/main/packages/glsl-tone-map/package.json)
[![types](https://img.shields.io/npm/types/glsl-tone-map)](https://github.com/microsoft/TypeScript)
[![Conventional Commits](https://img.shields.io/badge/Conventional%20Commits-1.0.0-fa6673.svg)](https://conventionalcommits.org)
[![styled with prettier](https://img.shields.io/badge/styled_with-Prettier-f8bc45.svg?logo=prettier)](https://github.com/prettier/prettier)
[![linted with eslint](https://img.shields.io/badge/linted_with-ES_Lint-4B32C3.svg?logo=eslint)](https://github.com/eslint/eslint)
[![license](https://img.shields.io/github/license/dmnsgn/shaders-tone-map)](https://github.com/dmnsgn/shaders-tone-map/blob/main/LICENSE.md)

A collection of tone mapping functions available both as ES modules strings and as GLSL files for use with glslify. Mostly taken from [here](https://bruop.github.io/tonemapping/) and [here](https://www.shadertoy.com/view/WdjSW3).

Looking for WebGPU? See [wgsl-tone-map](https://github.com/dmnsgn/shaders-tone-map/tree/main/packages/wgsl-tone-map), which ships the same operators in WGSL.

![Response curves for the fourteen tone mapping operators, linear input against linear output, and for the HDR versions on a 1000 nits display](https://raw.githubusercontent.com/dmnsgn/shaders-tone-map/main/screenshot.svg)

[![paypal](https://img.shields.io/badge/donate-paypal-informational?logo=paypal)](https://paypal.me/dmnsgn)
[![coinbase](https://img.shields.io/badge/donate-coinbase-informational?logo=coinbase)](https://commerce.coinbase.com/checkout/56cbdf28-e323-48d8-9c98-7019e72c97f3)
[![twitter](https://img.shields.io/twitter/follow/dmnsgn?style=social)](https://twitter.com/dmnsgn)

## Installation

```bash
npm install glsl-tone-map
```

## Usage

### ESM

```js
import * as glslToneMap from "glsl-tone-map";

const shader = /* glsl */ `
${glslToneMap.AGX}
${glslToneMap.NEUTRAL}
${glslToneMap.ACES}
${glslToneMap.ACES_HILL}
${glslToneMap.FILMIC}
${glslToneMap.GT7}
${glslToneMap.HEJL}
${glslToneMap.LOTTES}
${glslToneMap.REINHARD}
${glslToneMap.REINHARD2}
${glslToneMap.REINHARD_JODIE}
${glslToneMap.UCHIMURA}
${glslToneMap.UNCHARTED2}
${glslToneMap.UNREAL}

void main() {
  // ...
  color.rgb = agx(color.rgb);
  color.rgb = agxHdr(color.rgb, peak);
  color.rgb = neutral(color.rgb);
  color.rgb = aces(color.rgb);
  color.rgb = acesHill(color.rgb);
  color.rgb = filmic(color.rgb);
  color.rgb = gt7(color.rgb);
  color.rgb = gt7Hdr(color.rgb, peak);
  color.rgb = hejl(color.rgb);
  color.rgb = lottes(color.rgb);
  color.rgb = reinhard(color.rgb);
  color.rgb = reinhard2(color.rgb);
  color.rgb = reinhardJodie(color.rgb);
  color.rgb = uchimura(color.rgb);
  color.rgb = uncharted2(color.rgb);
  color.rgb = unreal(color.rgb);
}`;
```

Each operator also ships as a plain `.glsl` file (eg. `glsl-tone-map/aces.glsl`) for bundlers that load shaders as raw text.

### glslify

```glsl
#pragma glslify: agx = require(glsl-tone-map/agx)
#pragma glslify: agxHdr = require(glsl-tone-map/agxHdr)
#pragma glslify: neutral = require(glsl-tone-map/neutral)
#pragma glslify: aces = require(glsl-tone-map/aces)
#pragma glslify: acesHill = require(glsl-tone-map/acesHill)
#pragma glslify: filmic = require(glsl-tone-map/filmic)
#pragma glslify: gt7 = require(glsl-tone-map/gt7)
#pragma glslify: gt7Hdr = require(glsl-tone-map/gt7Hdr)
#pragma glslify: hejl = require(glsl-tone-map/hejl)
#pragma glslify: lottes = require(glsl-tone-map/lottes)
#pragma glslify: reinhard = require(glsl-tone-map/reinhard)
#pragma glslify: reinhard2 = require(glsl-tone-map/reinhard2)
#pragma glslify: reinhardJodie = require(glsl-tone-map/reinhardJodie)
#pragma glslify: uchimura = require(glsl-tone-map/uchimura)
#pragma glslify: uncharted2 = require(glsl-tone-map/uncharted2)
#pragma glslify: unreal = require(glsl-tone-map/unreal)

void main() {
  // ...
  color.rgb = agx(color.rgb);
  color.rgb = agxHdr(color.rgb, peak);
  color.rgb = neutral(color.rgb);
  color.rgb = aces(color.rgb);
  color.rgb = acesHill(color.rgb);
  color.rgb = filmic(color.rgb);
  color.rgb = gt7(color.rgb);
  color.rgb = gt7Hdr(color.rgb, peak);
  color.rgb = hejl(color.rgb);
  color.rgb = lottes(color.rgb);
  color.rgb = reinhard(color.rgb);
  color.rgb = reinhard2(color.rgb);
  color.rgb = reinhardJodie(color.rgb);
  color.rgb = uchimura(color.rgb);
  color.rgb = uncharted2(color.rgb);
  color.rgb = unreal(color.rgb);
}
```

## License

MIT. See [license file](https://github.com/dmnsgn/shaders-tone-map/blob/main/LICENSE.md).
