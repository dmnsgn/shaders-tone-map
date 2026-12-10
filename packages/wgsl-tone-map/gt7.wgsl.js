export default /* wgsl */ `// Gran Turismo 7, from "Driving Toward Reality: Physically Based Tone Mapping and Perceptual Fidelity in Gran Turismo 7"
// Source: https://blog.selfshadow.com/publications/s2025-shading-course/pdi/supplemental/gt7_tone_mapping.cpp
// MIT License, Copyright (c) 2025 Polyphony Digital Inc.

// In this file's internal values, 1 is 100 nits and reference white is 250 nits.

// "GT Tone Mapping" curve with convergent shoulder
fn gt7Curve(x: vec3f, peakIntensity: f32) -> vec3f {
  const alpha: f32 = 0.25;
  const midPoint: f32 = 0.538;
  const linearSection: f32 = 0.444;
  const toeStrength: f32 = 1.28;

  let k = (linearSection - 1.0) / (alpha - 1.0);
  let kA = peakIntensity * linearSection + peakIntensity * k;
  let kB = -peakIntensity * k * exp(linearSection / k);
  let kC = -1.0 / (k * peakIntensity);

  let weightLinear = smoothstep(vec3f(0.0), vec3f(midPoint), x);
  let toeMapped = midPoint * pow(x / midPoint, vec3f(toeStrength));
  let shoulder = kA + kB * exp(x * kC);

  return mix(
    mix(toeMapped, x, weightLinear),
    shoulder,
    step(vec3f(linearSection * peakIntensity), x)
  );
}

// SMPTE ST 2084 (PQ)
fn gt7EotfSt2084(n: vec3f) -> vec3f {
  let np = pow(clamp(n, vec3f(0.0), vec3f(1.0)), vec3f(1.0 / 78.84375));
  let l = max(np - 0.8359375, vec3f(0.0)) / (18.8515625 - 18.6875 * np);
  return pow(l, vec3f(1.0 / 0.1593017578125)) * 100.0;
}

fn gt7InverseEotfSt2084(v: vec3f) -> vec3f {
  let ym = pow(v / 100.0, vec3f(0.1593017578125));
  return exp2(78.84375 * (log2(0.8359375 + 18.8515625 * ym) - log2(1.0 + 18.6875 * ym)));
}

// ICtCp, from and to linear Rec. 2020: https://www.itu.int/rec/T-REC-T.302/en
fn gt7RgbToICtCp(rgb: vec3f) -> vec3f {
  const rgbToLms = mat3x3f(
    0.412109375, 0.166748046875, 0.024169921875,
    0.52392578125, 0.720458984375, 0.075439453125,
    0.06396484375, 0.11279296875, 0.900390625
  );
  const lmsToICtCp = mat3x3f(
    0.5, 1.61376953125, 4.378173828125,
    0.5, -3.323486328125, -4.24560546875,
    0.0, 1.709716796875, -0.132568359375
  );
  return lmsToICtCp * gt7InverseEotfSt2084(rgbToLms * rgb);
}

fn gt7ICtCpToRgb(ictCp: vec3f) -> vec3f {
  const iCtCpToLms = mat3x3f(
    1.0, 1.0, 1.0,
    0.00860904, -0.00860904, 0.560031,
    0.11103, -0.11103, -0.320627
  );
  const lmsToRgb = mat3x3f(
    3.43661, -0.79133, -0.0259499,
    -2.50645, 1.9836, -0.0989137,
    0.0698454, -0.192271, 1.12486
  );
  return max(lmsToRgb * gt7EotfSt2084(iCtCpToLms * ictCp), vec3f(0.0));
}

// Input and output are linear Rec. 2020
fn gt7ToneMapping(rgb: vec3f, luminanceTarget: f32) -> vec3f {
  const blendRatio: f32 = 0.6;
  const fadeStart: f32 = 0.98;
  const fadeEnd: f32 = 1.16;

  let ucs = gt7RgbToICtCp(rgb);
  let luminanceTargetUcs = gt7RgbToICtCp(vec3f(luminanceTarget)).x;

  // Per-channel tone mapping ("skewed" color)
  let skewedRgb = gt7Curve(rgb, luminanceTarget);
  let skewedUcs = gt7RgbToICtCp(skewedRgb);

  // Luminance from the skewed color, chroma from the input
  let chromaScale = 1.0 - smoothstep(fadeStart, fadeEnd, ucs.x / luminanceTargetUcs);
  let scaledRgb = gt7ICtCpToRgb(vec3f(skewedUcs.x, ucs.yz * chromaScale));

  return min(mix(skewedRgb, scaledRgb, blendRatio), vec3f(luminanceTarget));
}

// peak is the brightest value of the display, 1 being reference white.
// From 1 to 40: the 250 to 10000 nits the curve and PQ are defined for.
fn gt7Hdr(color: vec3f, peak: f32) -> vec3f {
  const paperWhite: f32 = 2.5;
  const rec709ToRec2020 = mat3x3f(
    0.6274038959, 0.0690972894, 0.0163914389,
    0.3292830384, 0.9195403951, 0.0880133079,
    0.0433130657, 0.0113623156, 0.8955952532
  );
  const rec2020ToRec709 = mat3x3f(
    1.6604910021, -0.1245504745, -0.0181507634,
    -0.5876411388, 1.1328998971, -0.1005788980,
    -0.0728498633, -0.0083494226, 1.1187296614
  );

  // Capped to the half float maximum: PQ would turn infinity into NaN
  let rgb = clamp(rec709ToRec2020 * color, vec3f(0.0), vec3f(65504.0)) * paperWhite;
  let mapped = gt7ToneMapping(rgb, peak * paperWhite) / paperWhite;

  return clamp(rec2020ToRec709 * mapped, vec3f(0.0), vec3f(peak));
}

fn gt7(color: vec3f) -> vec3f {
  return gt7Hdr(color, 1.0);
}
`;
