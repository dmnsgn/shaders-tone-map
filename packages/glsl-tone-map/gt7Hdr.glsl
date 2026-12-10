// Gran Turismo 7, from "Driving Toward Reality: Physically Based Tone Mapping and Perceptual Fidelity in Gran Turismo 7"
// Source: https://blog.selfshadow.com/publications/s2025-shading-course/pdi/supplemental/gt7_tone_mapping.cpp
// MIT License, Copyright (c) 2025 Polyphony Digital Inc.

// In this file's internal values, 1 is 100 nits and reference white is 250 nits.
// highp throughout: PQ's exponents turn 16-bit rounding into banding.

// "GT Tone Mapping" curve with convergent shoulder
highp vec3 gt7Curve(highp vec3 x, highp float peakIntensity) {
  precision highp float;

  const float alpha = 0.25;
  const float midPoint = 0.538;
  const float linearSection = 0.444;
  const float toeStrength = 1.28;

  float k = (linearSection - 1.0) / (alpha - 1.0);
  float kA = peakIntensity * linearSection + peakIntensity * k;
  float kB = -peakIntensity * k * exp(linearSection / k);
  float kC = -1.0 / (k * peakIntensity);

  vec3 weightLinear = smoothstep(vec3(0.0), vec3(midPoint), x);
  vec3 toeMapped = midPoint * pow(x / midPoint, vec3(toeStrength));
  vec3 shoulder = kA + kB * exp(x * kC);

  return mix(
    mix(toeMapped, x, weightLinear),
    shoulder,
    step(vec3(linearSection * peakIntensity), x)
  );
}

// SMPTE ST 2084 (PQ)
highp vec3 gt7EotfSt2084(highp vec3 n) {
  precision highp float;

  vec3 np = pow(clamp(n, vec3(0.0), vec3(1.0)), vec3(1.0 / 78.84375));
  vec3 l = max(np - 0.8359375, vec3(0.0)) / (18.8515625 - 18.6875 * np);
  return pow(l, vec3(1.0 / 0.1593017578125)) * 100.0;
}

highp vec3 gt7InverseEotfSt2084(highp vec3 v) {
  precision highp float;

  vec3 ym = pow(v / 100.0, vec3(0.1593017578125));
  return exp2(78.84375 * (log2(0.8359375 + 18.8515625 * ym) - log2(1.0 + 18.6875 * ym)));
}

// ICtCp, from and to linear Rec. 2020: https://www.itu.int/rec/T-REC-T.302/en
highp vec3 gt7RgbToICtCp(highp vec3 rgb) {
  precision highp float;

  const mat3 rgbToLms = mat3(
    0.412109375, 0.166748046875, 0.024169921875,
    0.52392578125, 0.720458984375, 0.075439453125,
    0.06396484375, 0.11279296875, 0.900390625
  );
  const mat3 lmsToICtCp = mat3(
    0.5, 1.61376953125, 4.378173828125,
    0.5, -3.323486328125, -4.24560546875,
    0.0, 1.709716796875, -0.132568359375
  );
  return lmsToICtCp * gt7InverseEotfSt2084(rgbToLms * rgb);
}

highp vec3 gt7ICtCpToRgb(highp vec3 ictCp) {
  precision highp float;

  const mat3 iCtCpToLms = mat3(
    1.0, 1.0, 1.0,
    0.00860904, -0.00860904, 0.560031,
    0.11103, -0.11103, -0.320627
  );
  const mat3 lmsToRgb = mat3(
    3.43661, -0.79133, -0.0259499,
    -2.50645, 1.9836, -0.0989137,
    0.0698454, -0.192271, 1.12486
  );
  return max(lmsToRgb * gt7EotfSt2084(iCtCpToLms * ictCp), vec3(0.0));
}

// Input and output are linear Rec. 2020
highp vec3 gt7ToneMapping(highp vec3 rgb, highp float luminanceTarget) {
  precision highp float;

  const float blendRatio = 0.6;
  const float fadeStart = 0.98;
  const float fadeEnd = 1.16;

  vec3 ucs = gt7RgbToICtCp(rgb);
  float luminanceTargetUcs = gt7RgbToICtCp(vec3(luminanceTarget)).x;

  // Per-channel tone mapping ("skewed" color)
  vec3 skewedRgb = gt7Curve(rgb, luminanceTarget);
  vec3 skewedUcs = gt7RgbToICtCp(skewedRgb);

  // Luminance from the skewed color, chroma from the input
  float chromaScale = 1.0 - smoothstep(fadeStart, fadeEnd, ucs.x / luminanceTargetUcs);
  vec3 scaledRgb = gt7ICtCpToRgb(vec3(skewedUcs.x, ucs.yz * chromaScale));

  return min(mix(skewedRgb, scaledRgb, blendRatio), vec3(luminanceTarget));
}

// peak is the brightest value of the display, 1 being reference white.
// From 1 to 40: the 250 to 10000 nits the curve and PQ are defined for.
highp vec3 gt7Hdr(highp vec3 color, highp float peak) {
  precision highp float;

  const float paperWhite = 2.5;
  const mat3 rec709ToRec2020 = mat3(
    0.6274038959, 0.0690972894, 0.0163914389,
    0.3292830384, 0.9195403951, 0.0880133079,
    0.0433130657, 0.0113623156, 0.8955952532
  );
  const mat3 rec2020ToRec709 = mat3(
    1.6604910021, -0.1245504745, -0.0181507634,
    -0.5876411388, 1.1328998971, -0.1005788980,
    -0.0728498633, -0.0083494226, 1.1187296614
  );

  // Capped to the half float maximum: PQ would turn infinity into NaN
  vec3 rgb = clamp(rec709ToRec2020 * color, vec3(0.0), vec3(65504.0)) * paperWhite;
  vec3 mapped = gt7ToneMapping(rgb, peak * paperWhite) / paperWhite;

  return clamp(rec2020ToRec709 * mapped, vec3(0.0), vec3(peak));
}

highp vec3 gt7(highp vec3 color) {
  return gt7Hdr(color, 1.0);
}

#pragma glslify: export(gt7Hdr)
