// Vật liệu của khẩu AK-47 (WebGL thuần, ánh sáng GGX): gỗ óc chó có vân và thép nhuộm đen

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
      uniform float uKind;
      uniform float uGlow;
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
      // Nhiễu nhiều tầng cho vân gỗ và vết xước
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

      // Gỗ óc chó: vân vòng năm uốn theo thớ, thớ sợi mảnh và lỗ gỗ sẫm chạy dọc.
      // p.x là hướng thớ. Trả về màu (rgb) và độ nhám (a).
      vec4 wood(vec3 p) {
        float bend = fbm(vec2(p.x * 1.7, p.y * 5.0 + p.z * 4.0)) * 1.5;
        float across = p.y * 15.0 + p.z * 11.0 + bend * 4.2 + p.x * 0.9;
        float ring = fract(across);
        ring = smoothstep(0.0, 0.72, ring) * (1.0 - smoothstep(0.86, 1.0, ring));
        float fibre = vnoise(vec2(p.x * 9.0, p.y * 330.0 + p.z * 290.0 + bend * 14.0));
        float pore = smoothstep(0.70, 0.90, vnoise(vec2(p.x * 26.0, p.y * 210.0 + p.z * 190.0 + bend * 9.0)));
        float cloud = fbm(vec2(p.x * 3.1 + 7.0, p.y * 3.4 + p.z * 2.0));
        vec3 c = mix(vec3(0.085, 0.026, 0.009), vec3(0.40, 0.165, 0.050), ring * 0.62 + cloud * 0.42);
        c *= 0.80 + fibre * 0.40;
        c = mix(c, vec3(0.030, 0.010, 0.004), pore * 0.62);
        return vec4(c, 0.52 + pore * 0.28 + (1.0 - fibre) * 0.10);
      }

      // High-contrast HDR-like studio reflection map — key secret to liquid-chrome metal!
      vec3 sampleEnv(vec3 R, float rough) {
        float y = R.y;
        float blur = rough * 0.35;
        vec3 skyTop = vec3(0.86, 0.94, 1.12);
        vec3 horCol = vec3(1.05, 0.96, 0.82);
        vec3 darkBand = vec3(0.18, 0.15, 0.12);
        vec3 gndCol = vec3(0.42, 0.36, 0.28);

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

        float lum = dot(origBase, vec3(0.299, 0.587, 0.114));
        float steel = (uKind > 0.5 && uKind < 2.5) ? smoothstep(0.35, 0.65, metalMask) : 1.0;

        // Thép nhuộm đen: bề mặt phay mịn, mép và đinh tán mòn lộ thép sáng
        float brush = vnoise(vec2(vObjPos.x * 14.0, vObjPos.y * 420.0 + vObjPos.z * 260.0));
        float speck = fbm(vObjPos.xy * 26.0 + vObjPos.z * 31.0);
        float wear = smoothstep(0.30, 0.62, lum + (speck - 0.5) * 0.14);
        vec3 metalCol = vec3(0.070, 0.078, 0.096) * (0.55 + lum * 2.3) * (0.84 + brush * 0.32);
        metalCol = mix(metalCol, vec3(0.50, 0.51, 0.53), wear * 0.55);
        float metalRough = clamp(0.40 + roughMap * 0.18 + (speck - 0.5) * 0.20 + brush * 0.05, 0.34, 0.7);
        if (uKind > 2.5) {
          metalCol = vec3(0.235, 0.245, 0.265) * (0.74 + brush * 0.42);
          metalRough = 0.40 + brush * 0.10;
        }

        vec3 albedo = metalCol;
        float rough = metalRough;
        if (steel < 1.0) {
          // Tay cầm thì thớ gỗ chạy dọc theo tay cầm
          vec3 g = uKind > 1.5 ? vec3(vObjPos.y + vObjPos.x * 0.28, vObjPos.x - vObjPos.y * 0.28, vObjPos.z) : vObjPos;
          vec4 w = wood(g);
          // Ảnh gốc chỉ còn giữ phần tối ở khe và mép
          albedo = mix(w.rgb * clamp(0.45 + lum * 2.5, 0.45, 1.25), metalCol, steel);
          rough = mix(w.a, metalRough, steel);
        }
        float metal = steel * 0.94;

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
          // Lớp dầu bóng trên gỗ và thép
          float cc = D_GGX(NdotH, max(0.34, rough * 0.7)) * 0.012;
          Lo += (kD * albedo / PI + spec + vec3(cc)) * lCols[i] * NdotL;
        }

        // Image-based HDR reflection
        vec3 envCol = sampleEnv(R, rough);
        vec3 envIrr = mix(vec3(0.34, 0.36, 0.42), vec3(0.74, 0.80, 0.92), 0.5 + 0.5 * N.y);
        vec3 ambient = kD * albedo * envIrr * 0.95 + envCol * F * mix(0.22, 0.82, metal);

        // Viền sáng lạnh khi bộ phận đang rời ra
        // ACES-like filmic tone mapping for dazzling metallic sheen without washed-out white clipping
        vec3 col = ambient + Lo + vec3(0.45, 0.72, 1.25) * pow(1.0 - NdotV, 1.6) * uGlow;
        col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
        col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
        gl_FragColor = vec4(col, 1.0);
      }
    `;
