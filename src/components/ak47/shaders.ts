// Shader lấy nguyên từ bản dựng AK-47 Case Hardened (WebGL thuần, vật liệu kim loại GGX)

export const VERTEX_SHADER = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec2 aUV;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vNorm;
      varying vec2 vUV;
      void main() {
        vObjPos = aPos;
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        vNorm = (uModel * vec4(aNorm, 0.0)).xyz;
        vUV = aUV;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `

export const fragmentShader = (hasDeriv: boolean) => (hasDeriv ? `#extension GL_OES_standard_derivatives : enable\n` : '') + `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
      #else
        precision mediump float;
      #endif
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vNorm;
      varying vec2 vUV;

      uniform sampler2D uBase;
      uniform sampler2D uMetal;
      uniform sampler2D uNormal;
      uniform sampler2D uRough;
      uniform vec3 uCamPos;
      uniform float uWear;
      uniform float uMetalBoost;
      uniform float uSharp;
      uniform float uPattern;
      uniform float uIsDust2;
      uniform float uTime;

      const float PI = 3.14159265359;

      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float vnoise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      // 7-octave high-definition turbulence for razor-crisp heat-treated titanium marbling
      float fbm(vec2 p) {
        float s = 0.0; float a = 0.5;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 7; i++) {
          s += a * vnoise(p);
          p = rot * p * 2.16;
          a *= 0.48;
        }
        return s;
      }

      // Ridged noise for crisp crystalline titanium vein edges
      float ridged(vec2 p) {
        float s = 0.0; float a = 0.5;
        mat2 rot = mat2(0.76, -0.65, 0.65, 0.76);
        for (int i = 0; i < 5; i++) {
          float n = 1.0 - abs(vnoise(p) * 2.0 - 1.0);
          s += a * n * n;
          p = rot * p * 2.24;
          a *= 0.46;
        }
        return s;
      }

      // Cook-Torrance GGX PBR helpers
      float D_GGX(float NdotH, float r) {
        float a = r * r;
        float a2 = a * a;
        float d = NdotH * NdotH * (a2 - 1.0) + 1.0;
        return a2 / (PI * d * d + 1e-5);
      }
      float G_Schlick(float NdotV, float r) {
        float k = ((r + 1.0) * (r + 1.0)) / 8.0;
        return NdotV / (NdotV * (1.0 - k) + k + 1e-5);
      }
      vec3 F_Schlick(float cosT, vec3 F0) {
        return F0 + (1.0 - F0) * pow(clamp(1.0 - cosT, 0.0, 1.0), 5.0);
      }

      vec3 caseHardenedColor(vec3 op, float pat) {
        float seed = pat < 0.5 ? 1.4 : (pat < 1.5 ? 5.2 : (pat < 2.5 ? 11.7 : 21.3));
        vec2 p = vec2(op.x * 1.48 + op.z * 0.78, op.y * 1.78 + abs(op.z) * 0.82) + vec2(seed, seed * 0.5);

        // Natural organic oil-slick warp (previous version) blended gently with crisp 7-octave micro-detail
        vec2 w1 = vec2(fbm(p * 1.75), fbm(p * 1.75 + vec2(4.3, 1.9)));
        float baseN = fbm(p * 2.30 + w1 * 1.48);
        float vein = ridged(p * 3.9 + w1 * 1.15);
        float micro = (vnoise(p * 38.0) - 0.5) * (0.022 + uSharp * 0.022);
        float n = mix(baseN, vein, 0.05 + uSharp * 0.14) + micro;

        if (pat < 0.5) {
          float topCrown = smoothstep(0.18, 0.34, op.y) * (1.0 - smoothstep(0.46, 0.74, abs(op.x - 0.18)));
          float muzzleBlue = (1.0 - smoothstep(-0.98, -0.52, op.x)) * smoothstep(0.14, 0.30, op.y);
          float magTipBlue = smoothstep(-0.26, -0.43, op.y) * (1.0 - smoothstep(0.22, 0.45, abs(op.x + 0.16)));
          float goldBelly = smoothstep(0.16, -0.14, op.y) * smoothstep(-0.36, -0.18, op.y);
          n += topCrown * 0.34 + muzzleBlue * 0.28 + magTipBlue * 0.34 - goldBelly * 0.22;
        } else if (pat < 1.5) {
          float topCrown = smoothstep(0.18, 0.34, op.y) * (1.0 - smoothstep(0.48, 0.76, abs(op.x - 0.14)));
          float scar = exp(-pow((op.x - 0.14) * 17.0, 2.0)) * smoothstep(0.22, 0.34, op.y);
          n += topCrown * 0.34 - scar * 0.38;
        } else if (pat < 2.5) {
          n += smoothstep(0.12, 0.38, op.y) * 0.10 - 0.04;
        } else {
          n = n * 0.54 - 0.16;
        }

        // Balanced blend: smooth authentic CS2 Case Hardened ramp + subtle crisp titanium contrast
        vec3 chrome = vec3(0.76, 0.74, 0.70);
        vec3 gold   = vec3(0.98, 0.76, 0.24);
        vec3 purple = vec3(0.68, 0.30, 0.74);
        vec3 cobalt = vec3(0.09, 0.43, 0.96);
        vec3 bluegm = vec3(0.05, 0.72, 1.00);

        vec3 smoothCol;
        if (n < 0.40)      smoothCol = mix(chrome, gold, clamp(n / 0.40, 0.0, 1.0));
        else if (n < 0.53) smoothCol = mix(gold, vec3(1.0, 0.84, 0.34), (n - 0.40) / 0.13);
        else if (n < 0.61) smoothCol = mix(vec3(0.94, 0.68, 0.32), purple, (n - 0.53) / 0.08);
        else if (n < 0.71) smoothCol = mix(purple, cobalt, (n - 0.61) / 0.10);
        else               smoothCol = mix(cobalt, bluegm, clamp((n - 0.71) / 0.24, 0.0, 1.0));

        float edge = mix(0.095, 0.028, uSharp);
        vec3 crispCol = chrome;
        crispCol = mix(crispCol, gold,    smoothstep(0.37 - edge, 0.37 + edge, n));
        crispCol = mix(crispCol, vec3(0.96, 0.54, 0.18), smoothstep(0.51 - edge, 0.51 + edge, n));
        crispCol = mix(crispCol, vec3(0.74, 0.22, 0.88), smoothstep(0.555 - edge, 0.555 + edge, n));
        crispCol = mix(crispCol, cobalt,  smoothstep(0.605 - edge, 0.605 + edge, n));
        crispCol = mix(crispCol, bluegm,  smoothstep(0.71 - edge, 0.71 + edge, n));

        vec3 col = mix(smoothCol, crispCol, 0.28 + uSharp * 0.52);

        // Very gentle natural heat-temper halo around purple transition
        float halo = exp(-pow((n - 0.555) / 0.028, 2.0));
        col *= 1.0 - halo * (0.06 + uSharp * 0.10);

        float l = dot(col, vec3(0.299, 0.587, 0.114));
        col = mix(vec3(l), col, 1.04 + uSharp * 0.18);
        col = clamp(col, 0.0, 1.0);

        // Fine patina wear tarnishing (FN -> BS)
        float patNoise = fbm(p * 8.5 + vec2(9.1, 2.7));
        float darkAmt = uWear * (0.45 + 0.55 * patNoise);
        col = mix(col, vec3(0.18, 0.15, 0.12), darkAmt * 0.60);
        return col;
      }

      // High-contrast HDR-like studio reflection map — key secret to liquid-chrome metal!
      vec3 sampleEnv(vec3 R, float rough) {
        float y = R.y;
        float blur = rough * 0.35;
        vec3 skyTop = uIsDust2 > 0.5 ? vec3(0.86, 0.94, 1.12) : vec3(0.58, 0.74, 1.10);
        vec3 horCol = uIsDust2 > 0.5 ? vec3(1.05, 0.96, 0.82) : vec3(0.32, 0.37, 0.46);
        vec3 darkBand = uIsDust2 > 0.5 ? vec3(0.18, 0.15, 0.12) : vec3(0.05, 0.06, 0.08);
        vec3 gndCol = uIsDust2 > 0.5 ? vec3(0.42, 0.36, 0.28) : vec3(0.10, 0.12, 0.15);

        vec3 env = y > 0.0 ? mix(horCol, skyTop, pow(y, 0.45)) : mix(darkBand, gndCol, smoothstep(0.0, -0.75, y));

        // Crisp overhead softbox strip reflecting brightly on dust cover, barrel & banana mag!
        float softbox1 = smoothstep(0.38 - blur, 0.52 + blur, y) * (1.0 - smoothstep(0.76 - blur, 0.90 + blur, y))
                       * (0.45 + 0.55 * smoothstep(-0.3, 0.9, cos(R.x * 2.4 + uTime * 0.6)));
        float softbox2 = exp(-pow((y - 0.12) * 14.0, 2.0)) * (0.5 + 0.5 * sin(R.x * 6.0 - uTime * 0.9 + R.z * 3.0));
        env += vec3(1.55, 1.50, 1.40) * softbox1 * (1.0 - rough * 0.72);
        env += vec3(1.15, 1.24, 1.38) * softbox2 * (1.0 - rough * 0.65);

        // Dark architectural contrast stripes so metallic curves read unmistakably glossy
        float stripe = exp(-pow((y + 0.08) * 16.0, 2.0));
        env = mix(env, darkBand, stripe * 0.62 * (1.0 - rough * 0.6));

        // Moving warm sun specular glint
        vec3 sunDir = normalize(vec3(sin(uTime * 0.55) * 0.75, 0.72, cos(uTime * 0.55) * 0.65 + 0.25));
        float sun = pow(max(dot(R, sunDir), 0.0), mix(96.0, 10.0, rough));
        env += vec3(2.2, 2.0, 1.7) * sun;
        return env;
      }

      ${hasDeriv ? `
      vec3 perturbNormal(vec3 N, vec3 wp, vec2 uv) {
        vec3 mapN = texture2D(uNormal, uv).xyz * 2.0 - 1.0;
        mapN.xy *= 1.24;
        vec3 dp1 = dFdx(wp); vec3 dp2 = dFdy(wp);
        vec2 duv1 = dFdx(uv); vec2 duv2 = dFdy(uv);
        vec3 dp2perp = cross(dp2, N);
        vec3 dp1perp = cross(N, dp1);
        vec3 T = dp2perp * duv1.x + dp1perp * duv2.x;
        vec3 B = dp2perp * duv1.y + dp1perp * duv2.y;
        float invmax = inversesqrt(max(dot(T, T), dot(B, B)) + 1e-6);
        return normalize(mat3(T * invmax, B * invmax, N) * mapN);
      }
      ` : ''}

      void main() {
        vec3 geoN = normalize(vNorm);
        if (!gl_FrontFacing) geoN = -geoN;
        vec3 N = ${hasDeriv ? 'perturbNormal(geoN, vWorldPos, vUV)' : 'geoN'};
        vec3 V = normalize(uCamPos - vWorldPos);
        vec3 R = reflect(-V, N);
        float NdotV = max(dot(N, V), 0.001);

        vec3 origBase = texture2D(uBase, vUV).rgb;
        float metalMask = texture2D(uMetal, vUV).r;
        float roughMap = texture2D(uRough, vUV).r;

        // Warm reddish walnut enhancement for wood parts
        vec3 richWood = origBase * vec3(1.30, 0.94, 0.74);
        richWood = pow(max(richWood, vec3(0.0)), vec3(0.92));

        vec3 albedo = mix(richWood, origBase * 1.18, metalMask);
        float metal = metalMask * uMetalBoost;
        float rough = mix(clamp(roughMap, 0.36, 0.74), clamp(mix(0.11, 0.42, roughMap) + uWear * 0.38, 0.08, 0.65), metalMask);

        bool isBrass = origBase.r > 0.68 && origBase.g > 0.48 && origBase.b < 0.34 && metalMask > 0.35;
        if (uPattern < 3.5 && metalMask > 0.38 && !isBrass) {
          vec3 ch = caseHardenedColor(vObjPos, uPattern);
          float lum = dot(origBase, vec3(0.299, 0.587, 0.114));
          float ao = clamp(lum * 2.0 + 0.54, 0.52, 1.16);
          float edgeWear = smoothstep(0.44, 0.74, lum);
          // Gleaming raw chrome along stamped edges & rivets!
          vec3 chFinal = mix(ch * ao, vec3(0.94, 0.95, 0.98), edgeWear * (0.30 + uWear * 0.22));
          float mBlend = smoothstep(0.38, 0.66, metalMask);
          albedo = mix(richWood, chFinal, mBlend);
          metal = mix(0.04, mix(0.98, 0.68, uWear) * uMetalBoost, mBlend);
          rough = mix(0.50, clamp(mix(0.06, 0.28, roughMap) + uWear * 0.36 + (1.0 - uMetalBoost) * 0.22, 0.06, 0.60), mBlend);
        }

        // Colored metallic Fresnel F0
        vec3 F0 = mix(vec3(0.04), albedo, metal);
        vec3 F = F_Schlick(NdotV, F0);
        vec3 kD = (1.0 - F) * (1.0 - metal * 0.86);

        // Moving sweeping key light + crisp rim light
        float ang = uTime * 0.65;
        vec3 L1 = normalize(vec3(sin(ang) * 0.62 + 0.25, 0.76, cos(ang) * 0.55 + 0.45));
        vec3 L2 = normalize(vec3(-0.78, 0.34, -0.56));
        vec3 L3 = normalize(vec3(0.15, -0.45, 0.85)); // subtle lower bounce catching magazine underside!

        vec3 Lo = vec3(0.0);
        vec3 lDirs[3]; lDirs[0]=L1; lDirs[1]=L2; lDirs[2]=L3;
        vec3 lCols[3];
        lCols[0] = vec3(2.35, 2.22, 2.02);
        lCols[1] = vec3(0.88, 1.05, 1.38);
        lCols[2] = vec3(0.52, 0.50, 0.45);

        for (int i = 0; i < 3; i++) {
          vec3 L = lDirs[i];
          vec3 H = normalize(V + L);
          float NdotL = max(dot(N, L), 0.0);
          float NdotH = max(dot(N, H), 0.0);
          float D = D_GGX(NdotH, rough);
          float G = G_Schlick(NdotV, rough) * G_Schlick(max(NdotL, 0.001), rough);
          vec3 Fs = F_Schlick(max(dot(H, V), 0.0), F0);
          vec3 spec = (D * G * Fs) / (4.0 * NdotV * max(NdotL, 0.001) + 1e-4);
          // Clearcoat extra tight highlight on shiny Case Hardened metal
          float cc = D_GGX(NdotH, max(0.07, rough * 0.52)) * 0.14 * metal;
          Lo += (kD * albedo / PI + spec + vec3(cc)) * lCols[i] * NdotL;
        }

        // Image-based HDR reflection
        vec3 envCol = sampleEnv(R, rough);
        vec3 envIrr = uIsDust2 > 0.5 ? mix(vec3(0.32, 0.27, 0.21), vec3(0.62, 0.68, 0.78), 0.5 + 0.5 * N.y)
                                     : mix(vec3(0.10, 0.12, 0.16), vec3(0.38, 0.46, 0.62), 0.5 + 0.5 * N.y);
        vec3 ambient = kD * albedo * envIrr * 0.95 + envCol * F * mix(0.28, 1.25, metal);

        // ACES-like filmic tone mapping for dazzling metallic sheen without washed-out white clipping
        vec3 col = ambient + Lo;
        col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
        col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
        gl_FragColor = vec4(col, 1.0);
      }
    `;
