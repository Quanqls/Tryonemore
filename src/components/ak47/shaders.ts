// Vật liệu của khẩu AK-47 (WebGL thuần, ánh sáng GGX): gỗ có vân và thép tôi màu kiểu Case Hardened

export const VERTEX_SHADER = `
      attribute vec3 aPos;
      attribute vec3 aNorm;
      attribute vec4 aInfo;
      uniform mat4 uMVP;
      uniform mat4 uModel;
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vNorm;
      varying vec4 vInfo;
      void main() {
        vObjPos = aPos;
        vec4 wp = uModel * vec4(aPos, 1.0);
        vWorldPos = wp.xyz;
        vNorm = (uModel * vec4(aNorm, 0.0)).xyz;
        vInfo = aInfo;
        gl_Position = uMVP * vec4(aPos, 1.0);
      }
    `

/** Số vật liệu phải khớp với scripts/build-ak47.mjs */
export const FRAGMENT_SHADER = `
      #ifdef GL_FRAGMENT_PRECISION_HIGH
        precision highp float;
      #else
        precision mediump float;
      #endif
      varying vec3 vObjPos;
      varying vec3 vWorldPos;
      varying vec3 vNorm;
      varying vec4 vInfo;

      uniform vec3 uCamPos;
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
        vec3 c = mix(vec3(0.070, 0.016, 0.007), vec3(0.33, 0.092, 0.034), ring * 0.62 + cloud * 0.42);
        c *= 0.80 + fibre * 0.40;
        c = mix(c, vec3(0.030, 0.010, 0.004), pore * 0.62);
        return vec4(c, 0.52 + pore * 0.28 + (1.0 - fibre) * 0.10);
      }

      // Thép tôi màu: nền vàng rơm, mảng xanh dương viền tím nâu. Mỗi bộ phận nghiêng về xanh hay vàng theo bias.
      vec3 hardened(vec3 p, float bias, float scale) {
        vec2 q = vec2(p.x + p.z * 0.6, p.y + abs(p.z) * 0.5) * scale;
        vec2 warp = vec2(fbm(q * 3.1 + 2.7), fbm(q * 3.1 + 9.4)) - 0.5;
        float grain = fbm(q * 34.0 + warp * 6.0);
        float n = fbm(q * vec2(6.4, 8.6) + warp * 2.8 + 4.1) + (grain - 0.5) * 0.2 + bias;

        vec3 c = mix(vec3(0.82, 0.62, 0.32), vec3(0.74, 0.40, 0.09), smoothstep(0.18, 0.42, n));
        c = mix(c, vec3(0.50, 0.25, 0.06), smoothstep(0.42, 0.47, n));
        c = mix(c, vec3(0.24, 0.065, 0.035), smoothstep(0.47, 0.505, n));
        c = mix(c, vec3(0.16, 0.035, 0.25), smoothstep(0.505, 0.54, n));
        c = mix(c, vec3(0.012, 0.075, 0.43), smoothstep(0.54, 0.60, n));
        c = mix(c, vec3(0.03, 0.27, 0.78), smoothstep(0.66, 0.82, n));
        return c * (0.84 + grain * 0.32);
      }

      // Phòng chụp: trời lạnh, sàn tối, hai đèn hộp dài cho vệt sáng sắc trên thép
      vec3 studio(vec3 R, float rough) {
        float blur = 0.03 + rough * rough * 0.9;
        vec3 env = mix(vec3(0.16, 0.14, 0.13), vec3(0.20, 0.24, 0.36), smoothstep(-0.5, 0.5, R.y));
        env += vec3(0.42, 0.34, 0.24) * smoothstep(-0.25, -0.85, R.y);
        float top = smoothstep(0.44 - blur, 0.50 + blur, R.y) * (1.0 - smoothstep(0.72 - blur, 0.80 + blur, R.y));
        env += vec3(2.1, 2.0, 1.85) * top * (0.6 + 0.4 * sin(R.x * 2.2 + uTime * 0.25)) * (1.0 - rough * 0.6);
        float strip = 1.0 - smoothstep(0.0, 0.07 + blur, abs(R.y - 0.08));
        env += vec3(0.85, 0.95, 1.15) * strip * (0.55 + 0.45 * sin(R.x * 3.4 - uTime * 0.3)) * (1.0 - rough * 0.7);
        env += vec3(1.6, 1.25, 0.8) * pow(max(dot(R, normalize(vec3(0.75, 0.45, -0.5))), 0.0), mix(40.0, 6.0, rough));
        return env;
      }

      void main() {
        vec3 N = normalize(vNorm);
        vec3 V = normalize(uCamPos - vWorldPos);
        if (dot(N, V) < 0.0) N = normalize(N - 2.0 * dot(N, V) * V);
        vec3 p = vObjPos;
        float mat = floor(vInfo.x + 0.5);
        float ao = vInfo.y;
        float edge = vInfo.z;

        float speck = fbm(p.xy * 26.0 + p.z * 31.0);
        float brush = vnoise(vec2(p.x * 18.0, p.y * 520.0 + p.z * 390.0));
        // Vết xước mảnh và lỗ rỗ
        float scratch = smoothstep(0.80, 0.93, vnoise(vec2(p.x * 40.0 + p.y * 190.0, p.y * 7.0 - p.x * 3.0 + p.z * 60.0))) * smoothstep(0.45, 0.7, speck);

        vec3 albedo;
        float rough;
        float metal = 0.72;
        if (mat > 5.5 && mat < 7.5) {
          // Gỗ: thớ chạy dọc báng và ốp; tay cầm thì chạy dọc tay cầm
          vec3 g = mat > 6.5 ? vec3(p.y * 0.9 - p.x * 0.42, p.x * 0.9 + p.y * 0.42, p.z) : p;
          vec4 w = wood(g);
          albedo = w.rgb * 0.92 * (0.88 + speck * 0.24);
          albedo = mix(albedo, albedo * 1.7 + vec3(0.04, 0.015, 0.0), edge * smoothstep(0.35, 0.65, speck));
          rough = w.a * 0.72;
          metal = 0.0;
        } else {
          if (mat < 0.5) {
            // Thân: vàng là chính, đốm xanh tím rải rác
            albedo = hardened(p, -0.095, 1.7);
          } else if (mat < 1.5) {
            // Nắp trên xanh gần kín, ngả vàng ở đuôi
            albedo = hardened(p, 0.14 - smoothstep(0.20, 0.62, p.x) * 0.22, 1.0);
          } else if (mat < 2.5) {
            // Băng đạn vàng, xanh dọc gờ trước và ở chóp
            float lead = 1.0 - smoothstep(0.04, 0.34, vInfo.w);
            float tip = 1.0 - smoothstep(-0.44, -0.24, p.y);
            albedo = hardened(p, -0.09 + lead * 0.26 + tip * 0.24, 1.15);
          } else if (mat < 3.5) {
            albedo = hardened(p, 0.07, 1.5);
          } else if (mat < 4.5) {
            albedo = mix(vec3(0.34, 0.34, 0.35), hardened(p, 0.0, 1.4), 0.3);
          } else if (mat < 5.5) {
            albedo = mix(vec3(0.34, 0.12, 0.04), vec3(0.72, 0.36, 0.10), smoothstep(0.35, 0.65, speck));
          } else if (mat < 8.5) {
            albedo = vec3(0.36, 0.37, 0.39) * (0.75 + brush * 0.45);
          } else {
            albedo = vec3(0.045, 0.047, 0.055) * (0.8 + speck * 0.4);
          }
          albedo *= 0.94 + brush * 0.12;
          rough = clamp(0.27 + (speck - 0.5) * 0.34 + brush * 0.05, 0.18, 0.5);
          // Mép và cạnh hay cọ vào tay nên mòn lộ thép sáng
          float wear = clamp(edge * smoothstep(0.42, 0.72, speck) + scratch * 0.35, 0.0, 1.0);
          albedo = mix(albedo, vec3(0.66, 0.65, 0.62), wear * 0.7);
          rough = mix(rough, 0.28, wear);
        }

        float NdotV = max(dot(N, V), 0.001);
        vec3 R = reflect(-V, N);
        vec3 F0 = mix(vec3(0.04), albedo, metal);
        vec3 F = F_Schlick(NdotV, F0);
        vec3 kD = (1.0 - F) * (1.0 - metal * 0.82);

        vec3 lDirs[3];
        lDirs[0] = normalize(vec3(-0.35, 0.72, 0.60));
        lDirs[1] = normalize(vec3(0.80, 0.25, -0.55));
        lDirs[2] = normalize(vec3(0.20, -0.55, 0.80));
        vec3 lCols[3];
        lCols[0] = vec3(2.30, 2.15, 1.92);
        lCols[1] = vec3(1.60, 1.20, 0.75);
        lCols[2] = vec3(0.30, 0.36, 0.52);

        vec3 Lo = vec3(0.0);
        for (int i = 0; i < 3; i++) {
          vec3 L = lDirs[i];
          vec3 H = normalize(V + L);
          float NdotL = max(dot(N, L), 0.0);
          float D = D_GGX(max(dot(N, H), 0.0), rough);
          float G = G_Schlick(NdotV, rough) * G_Schlick(max(NdotL, 0.001), rough);
          vec3 Fs = F_Schlick(max(dot(H, V), 0.0), F0);
          vec3 spec = (D * G * Fs) / (4.0 * NdotV * max(NdotL, 0.001) + 1e-4);
          Lo += (kD * albedo / PI + spec) * lCols[i] * NdotL;
        }

        vec3 irr = mix(vec3(0.20, 0.18, 0.18), vec3(0.62, 0.68, 0.86), 0.5 + 0.5 * N.y);
        vec3 ambient = kD * albedo * irr + studio(R, rough) * F * mix(0.5, 1.0, metal);
        // Khe kẽ tối đi, để từng chi tiết nổi rõ
        vec3 col = ambient * ao + Lo * mix(0.45, 1.0, ao);
        // Viền sáng lạnh: tách súng khỏi nền đêm, sáng hơn khi bộ phận đang rời ra
        col += vec3(0.30, 0.46, 0.95) * pow(1.0 - NdotV, 3.0) * (0.28 * ao + uGlow * 1.2);
        col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
        col = pow(clamp(col, 0.0, 1.0), vec3(1.0 / 2.2));
        gl_FragColor = vec4(col, 1.0);
      }
    `
