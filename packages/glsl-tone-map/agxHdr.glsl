// AgX by Troy Sobotka, as configured by EaryChow for Blender: https://github.com/EaryChow/AgX_LUT_Gen
// Godot's approximation: https://github.com/godotengine/godot/blob/master/servers/rendering/renderer_rd/shaders/effects/tonemap.glsl
// MIT License, Copyright (c) 2014-present Godot Engine contributors

// Combined Rec. 709 to Rec. 2020 and Blender AgX inset matrices
const mat3 AgXInsetMatrix = mat3(
  0.544814746488245, 0.140416948464053, 0.0888104196149096,
  0.373787398372697, 0.754137554567394, 0.178871756420858,
  0.0813978551390581, 0.105445496968552, 0.732317823964232
);

// Combined inverse AgX outset and Rec. 2020 to Rec. 709 matrices
const mat3 AgXOutsetMatrix = mat3(
  1.96488741169489, -0.299313364904742, -0.164352742528393,
  -0.855988495690215, 1.32639796461980, -0.238183969428088,
  -0.108898916004672, -0.0270845997150571, 1.40253671195648
);

// allenwp tonemapping curve: https://allenwp.com/blog/2025/05/29/allenwp-tonemapping-curve/
// MIT License, Copyright (c) 2025 Allen Pestaluky
vec3 agxCurve(vec3 color, float peak) {
  const float contrast = 1.25; // Approximately Blender's
  const float crossoverPoint = 0.18; // Middle gray: nothing below depends on peak
  float highClip = 16.29 * peak; // Input mapped to peak
  vec3 x = min(color, vec3(highClip)); // Infinity would turn into NaN

  float toeA = (1.0 / crossoverPoint - 1.0) * pow(crossoverPoint, contrast);
  float slopeDenom = pow(crossoverPoint, contrast) + toeA;
  float slope = (contrast * pow(crossoverPoint, contrast - 1.0) * toeA) / (slopeDenom * slopeDenom);
  float shoulderMax = peak - crossoverPoint;
  float w = (highClip - crossoverPoint) * (highClip - crossoverPoint) / shoulderMax * slope;

  // Reinhard-like shoulder
  vec3 s = x - crossoverPoint;
  vec3 slopeS = slope * s;
  vec3 shoulder = slopeS * (1.0 + s / w) / (1.0 + slopeS / shoulderMax) + crossoverPoint;

  // Sigmoid power function toe
  vec3 t = pow(x, vec3(contrast));
  vec3 toe = t / (t + toeA);

  return min(mix(toe, shoulder, step(vec3(crossoverPoint), x)), vec3(peak));
}

// peak is the brightest value of the display, 1 being reference white
vec3 agxHdr(vec3 color, float peak) {
  vec3 mapped = agxCurve(AgXInsetMatrix * max(color, vec3(0.0)), peak);

  // Gamut mapping. Simple clamp for now.
  return clamp(AgXOutsetMatrix * mapped, vec3(0.0), vec3(peak));
}

vec3 agx(vec3 color) {
  return agxHdr(color, 1.0);
}

// Looks: https://iolite-engine.com/blog_posts/minimal_agx_implementation
vec3 agxCdl(vec3 color, vec3 slope, vec3 offset, vec3 power, float saturation) {
  vec3 mapped = agxCurve(AgXInsetMatrix * max(color, vec3(0.0)), 1.0);

  // Applied to the display encoding, AgX's being a 2.4 exponent
  mapped = pow(mapped, vec3(1.0 / 2.4));
  mapped = pow(max(mapped * slope + offset, vec3(0.0)), power);
  float luma = dot(mapped, vec3(0.2126, 0.7152, 0.0722));
  mapped = luma + saturation * (mapped - luma);
  mapped = pow(max(mapped, vec3(0.0)), vec3(2.4));

  return clamp(AgXOutsetMatrix * mapped, vec3(0.0), vec3(1.0));
}

vec3 agxGolden(vec3 color) {
  return agxCdl(color, vec3(1.0, 0.9, 0.5), vec3(0.0), vec3(0.8), 1.3);
}

vec3 agxPunchy(vec3 color) {
  return agxCdl(color, vec3(1.0), vec3(0.0), vec3(1.35), 1.4);
}

vec3 agxNeedle(vec3 color) {
  return agxCdl(color, vec3(1.05), vec3(0.0), vec3(1.1), 1.15);
}

#pragma glslify: export(agxHdr)
