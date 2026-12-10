export default /* wgsl */ `// AgX by Troy Sobotka, as configured by EaryChow for Blender: https://github.com/EaryChow/AgX_LUT_Gen
// Godot's approximation: https://github.com/godotengine/godot/blob/master/servers/rendering/renderer_rd/shaders/effects/tonemap.glsl
// MIT License, Copyright (c) 2014-present Godot Engine contributors

// Combined Rec. 709 to Rec. 2020 and Blender AgX inset matrices
const AgXInsetMatrix = mat3x3f(
  0.544814746488245, 0.140416948464053, 0.0888104196149096,
  0.373787398372697, 0.754137554567394, 0.178871756420858,
  0.0813978551390581, 0.105445496968552, 0.732317823964232
);

// Combined inverse AgX outset and Rec. 2020 to Rec. 709 matrices
const AgXOutsetMatrix = mat3x3f(
  1.96488741169489, -0.299313364904742, -0.164352742528393,
  -0.855988495690215, 1.32639796461980, -0.238183969428088,
  -0.108898916004672, -0.0270845997150571, 1.40253671195648
);

// allenwp tonemapping curve: https://allenwp.com/blog/2025/05/29/allenwp-tonemapping-curve/
// MIT License, Copyright (c) 2025 Allen Pestaluky
fn agxCurve(color: vec3f, peak: f32) -> vec3f {
  const contrast: f32 = 1.25; // Approximately Blender's
  const crossoverPoint: f32 = 0.18; // Middle gray: nothing below depends on peak
  let highClip = 16.29 * peak; // Input mapped to peak
  let x = min(color, vec3f(highClip)); // Infinity would turn into NaN

  let toeA = (1.0 / crossoverPoint - 1.0) * pow(crossoverPoint, contrast);
  let slopeDenom = pow(crossoverPoint, contrast) + toeA;
  let slope = (contrast * pow(crossoverPoint, contrast - 1.0) * toeA) / (slopeDenom * slopeDenom);
  let shoulderMax = peak - crossoverPoint;
  let w = (highClip - crossoverPoint) * (highClip - crossoverPoint) / shoulderMax * slope;

  // Reinhard-like shoulder
  let s = x - crossoverPoint;
  let slopeS = slope * s;
  let shoulder = slopeS * (1.0 + s / w) / (1.0 + slopeS / shoulderMax) + crossoverPoint;

  // Sigmoid power function toe
  let t = pow(x, vec3f(contrast));
  let toe = t / (t + toeA);

  return min(mix(toe, shoulder, step(vec3f(crossoverPoint), x)), vec3f(peak));
}

// peak is the brightest value of the display, 1 being reference white
fn agxHdr(color: vec3f, peak: f32) -> vec3f {
  let mapped = agxCurve(AgXInsetMatrix * max(color, vec3f(0.0)), peak);

  // Gamut mapping. Simple clamp for now.
  return clamp(AgXOutsetMatrix * mapped, vec3f(0.0), vec3f(peak));
}

fn agx(color: vec3f) -> vec3f {
  return agxHdr(color, 1.0);
}

// Looks: https://iolite-engine.com/blog_posts/minimal_agx_implementation
fn agxCdl(color: vec3f, slope: vec3f, offset: vec3f, power: vec3f, saturation: f32) -> vec3f {
  var mapped = agxCurve(AgXInsetMatrix * max(color, vec3f(0.0)), 1.0);

  // Applied to the display encoding, AgX's being a 2.4 exponent
  mapped = pow(mapped, vec3f(1.0 / 2.4));
  mapped = pow(max(mapped * slope + offset, vec3f(0.0)), power);
  let luma = dot(mapped, vec3f(0.2126, 0.7152, 0.0722));
  mapped = luma + saturation * (mapped - luma);
  mapped = pow(max(mapped, vec3f(0.0)), vec3f(2.4));

  return clamp(AgXOutsetMatrix * mapped, vec3f(0.0), vec3f(1.0));
}

fn agxGolden(color: vec3f) -> vec3f {
  return agxCdl(color, vec3f(1.0, 0.9, 0.5), vec3f(0.0), vec3f(0.8), 1.3);
}

fn agxPunchy(color: vec3f) -> vec3f {
  return agxCdl(color, vec3f(1.0), vec3f(0.0), vec3f(1.35), 1.4);
}

fn agxNeedle(color: vec3f) -> vec3f {
  return agxCdl(color, vec3f(1.05), vec3f(0.0), vec3f(1.1), 1.15);
}
`;
