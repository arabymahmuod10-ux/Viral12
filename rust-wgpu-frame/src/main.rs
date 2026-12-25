// PUBG-style compound at dusk, rendered with wgpu (Vulkan / Lavapipe on CI).
// Real 3D: merged geometry, shadow-mapped moonlight, warm point lamps,
// procedural shader materials, fog, bloom, ACES tonemapping, 2x supersampling.
use glam::{Mat4, Vec3};
use std::f32::consts::PI;
use wgpu::util::DeviceExt;

// ---------- vertex ----------
#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct Vertex {
    pos: [f32; 3],
    normal: [f32; 3],
    color: [f32; 3],
    // material id, roughness, emissive strength, detail scale
    params: [f32; 4],
    uv: [f32; 2],
}

#[derive(Clone, Copy)]
struct Mat {
    color: Vec3,
    id: f32,
    rough: f32,
    emissive: f32,
    scale: f32,
}
fn mat(color: [f32; 3], id: f32, rough: f32) -> Mat {
    Mat { color: Vec3::from(color), id, rough, emissive: 0.0, scale: 1.0 }
}
fn mat_e(color: [f32; 3], id: f32, rough: f32, e: f32) -> Mat {
    Mat { color: Vec3::from(color), id, rough, emissive: e, scale: 1.0 }
}

// material ids: 0 generic,1 plaster/brick,2 asphalt,3 grass,4 concrete,
// 5 wood planks,6 metal,7 foliage,8 roof,9 fabric/sandbag,10 dirt
struct Mesh {
    v: Vec<Vertex>,
    i: Vec<u32>,
}
impl Mesh {
    fn new() -> Self { Mesh { v: Vec::new(), i: Vec::new() } }
    fn quad(&mut self, a: Vec3, b: Vec3, c: Vec3, d: Vec3, m: Mat) {
        // a-b-c-d counter-clockwise seen from outside
        let n = (b - a).cross(d - a).normalize_or_zero();
        let base = self.v.len() as u32;
        let uvs = [[0.0, 0.0], [1.0, 0.0], [1.0, 1.0], [0.0, 1.0]];
        for (k, p) in [a, b, c, d].into_iter().enumerate() {
            // fake AO near ground
            let ao = (0.55 + 0.45 * (p.y / 1.2).clamp(0.0, 1.0)).min(1.0);
            let col = m.color * ao;
            self.v.push(Vertex {
                pos: p.into(), normal: n.into(), color: col.into(),
                params: [m.id, m.rough, m.emissive, m.scale], uv: uvs[k],
            });
        }
        self.i.extend_from_slice(&[base, base + 1, base + 2, base, base + 2, base + 3]);
    }
    fn tri(&mut self, a: Vec3, b: Vec3, c: Vec3, m: Mat, shade: f32) {
        let n = (b - a).cross(c - a).normalize_or_zero();
        let base = self.v.len() as u32;
        for p in [a, b, c] {
            let col = m.color * shade;
            self.v.push(Vertex {
                pos: p.into(), normal: n.into(), color: col.into(),
                params: [m.id, m.rough, m.emissive, m.scale], uv: [0.0, 0.0],
            });
        }
        self.i.extend_from_slice(&[base, base + 1, base + 2]);
    }
    /// axis-aligned box from min to max, optionally rotated around Y at center
    fn boxx(&mut self, center: Vec3, size: Vec3, rot_y: f32, m: Mat) {
        let (s, c) = rot_y.sin_cos();
        let rot = |p: Vec3| -> Vec3 {
            let q = p - center;
            center + Vec3::new(q.x * c + q.z * s, q.y, -q.x * s + q.z * c)
        };
        let h = size / 2.0;
        let (x0, x1, y0, y1, z0, z1) = (
            center.x - h.x, center.x + h.x, center.y - h.y,
            center.y + h.y, center.z - h.z, center.z + h.z,
        );
        let v = |x: f32, y: f32, z: f32| rot(Vec3::new(x, y, z));
        self.quad(v(x0, y0, z1), v(x1, y0, z1), v(x1, y1, z1), v(x0, y1, z1), m); // front +z
        self.quad(v(x1, y0, z0), v(x0, y0, z0), v(x0, y1, z0), v(x1, y1, z0), m); // back
        self.quad(v(x1, y0, z1), v(x1, y0, z0), v(x1, y1, z0), v(x1, y1, z1), m); // right
        self.quad(v(x0, y0, z0), v(x0, y0, z1), v(x0, y1, z1), v(x0, y1, z0), m); // left
        self.quad(v(x0, y1, z1), v(x1, y1, z1), v(x1, y1, z0), v(x0, y1, z0), m); // top
        self.quad(v(x0, y0, z0), v(x1, y0, z0), v(x1, y0, z1), v(x0, y0, z1), m); // bottom
    }
    fn plane(&mut self, center: Vec3, w: f32, d: f32, rot_y: f32, m: Mat) {
        let (s, c) = rot_y.sin_cos();
        let rot = |x: f32, z: f32| center + Vec3::new(x * c + z * s, 0.0, -x * s + z * c);
        self.quad(rot(-w/2.0, d/2.0), rot(w/2.0, d/2.0), rot(w/2.0, -d/2.0), rot(-w/2.0, -d/2.0), m);
    }
    fn cylinder(&mut self, base: Vec3, r: f32, h: f32, seg: usize, m: Mat) {
        for k in 0..seg {
            let a0 = k as f32 / seg as f32 * 2.0 * PI;
            let a1 = (k + 1) as f32 / seg as f32 * 2.0 * PI;
            let p = |a: f32, y: f32| base + Vec3::new(a.cos() * r, y, a.sin() * r);
            self.quad(p(a0, 0.0), p(a1, 0.0), p(a1, h), p(a0, h), m);
            // caps
            let top_c = base + Vec3::new(0.0, h, 0.0);
            let bot_c = base;
            self.tri(top_c, p(a0, h), p(a1, h), m, 1.0);
            self.tri(bot_c, p(a1, 0.0), p(a0, 0.0), m, 0.7);
        }
    }
    fn cone(&mut self, base: Vec3, r: f32, h: f32, seg: usize, m: Mat) {
        let apex = base + Vec3::new(0.0, h, 0.0);
        for k in 0..seg {
            let a0 = k as f32 / seg as f32 * 2.0 * PI;
            let a1 = (k + 1) as f32 / seg as f32 * 2.0 * PI;
            let p = |a: f32| base + Vec3::new(a.cos() * r, 0.0, a.sin() * r);
            self.tri(p(a0), p(a1), apex, m, 1.0);
        }
    }
    /// displaced sphere (foliage / rocks), smooth-ish via flat tris + noise shade
    fn blob(&mut self, center: Vec3, r: Vec3, seed: f32, m: Mat) {
        let (lat, lon) = (10usize, 14usize);
        let pt = |la: usize, lo: usize| -> Vec3 {
            let th = la as f32 / lat as f32 * PI;
            let ph = lo as f32 / lon as f32 * 2.0 * PI;
            let n = 1.0 + 0.22 * (seed + ph * 3.0 + th * 5.0).sin()
                + 0.13 * (seed * 2.0 + ph * 7.0 - th * 3.0).cos();
            center + Vec3::new(
                th.sin() * ph.cos() * r.x * n,
                th.cos() * r.y * n,
                th.sin() * ph.sin() * r.z * n,
            )
        };
        for la in 0..lat {
            for lo in 0..lon {
                let (a, b, c, d) = (pt(la, lo), pt(la, lo + 1), pt(la + 1, lo + 1), pt(la + 1, lo));
                let sh = 0.82 + 0.18 * ((la * 7 + lo * 13) as f32 * 1.7 + seed).sin().abs();
                self.tri(a, d, c, m, sh);
                self.tri(a, c, b, m, sh * 0.96);
            }
        }
    }
    /// thin cylinder between two points (wires, rails, antenna)
    fn beam(&mut self, a: Vec3, b: Vec3, r: f32, m: Mat) {
        let dir = (b - a).normalize_or_zero();
        let up = if dir.y.abs() > 0.9 { Vec3::X } else { Vec3::Y };
        let side = dir.cross(up).normalize_or_zero() * r;
        let side2 = dir.cross(side).normalize_or_zero() * r;
        for (s1, s2) in [(side, side2), (side2, -side), (-side, -side2), (-side2, side)] {
            self.quad(a + s1, a + s2, b + s2, b + s1, m);
        }
    }
}

// deterministic rng
struct Rng(u64);
impl Rng {
    fn f(&mut self) -> f32 {
        self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17;
        (self.0 % 100000) as f32 / 100000.0
    }
    fn range(&mut self, a: f32, b: f32) -> f32 { a + self.f() * (b - a) }
}

// ---------- scene ----------
fn build_scene() -> Mesh {
    let mut m = Mesh::new();
    let mut rng = Rng(0x12345678abcdef);
    // palette (linear-ish values, tonemapped later)
    let grass = mat([0.10, 0.16, 0.05], 3.0, 0.95);
    let dirt = mat([0.16, 0.11, 0.06], 10.0, 0.98);
    let asphalt = mat([0.055, 0.055, 0.06], 2.0, 0.9);
    let concrete = mat([0.32, 0.32, 0.30], 4.0, 0.9);
    let plaster = mat([0.55, 0.42, 0.26], 1.0, 0.92);
    let plaster2 = mat([0.48, 0.38, 0.30], 1.0, 0.92);
    let roof_m = mat([0.16, 0.10, 0.08], 8.0, 0.95);
    let wood = mat([0.30, 0.19, 0.09], 5.0, 0.85);
    let wood_dark = mat([0.18, 0.11, 0.05], 5.0, 0.9);
    let metal = mat([0.22, 0.24, 0.26], 6.0, 0.45);
    let rust = mat([0.32, 0.16, 0.08], 6.0, 0.8);
    let foliage = mat([0.05, 0.11, 0.035], 7.0, 0.95);
    let foliage2 = mat([0.08, 0.14, 0.04], 7.0, 0.95);
    let trunk = mat([0.14, 0.09, 0.05], 5.0, 0.95);
    let sandbag = mat([0.30, 0.27, 0.18], 9.0, 0.98);
    let glass_dark = mat([0.03, 0.05, 0.08], 6.0, 0.15);
    let glass_lit = mat_e([1.0, 0.62, 0.25], 0.0, 0.4, 2.6);
    let glass_lit2 = mat_e([1.0, 0.75, 0.42], 0.0, 0.4, 1.7);
    let white_paint = mat([0.55, 0.55, 0.52], 4.0, 0.8);
    let red_paint = mat([0.38, 0.08, 0.05], 6.0, 0.6);
    let lamp_glow = mat_e([1.0, 0.70, 0.35], 0.0, 0.5, 6.0);

    // ground + dirt patch + road (road runs away on the right)
    m.plane(Vec3::new(0.0, 0.0, -10.0), 160.0, 160.0, 0.0, grass);
    m.plane(Vec3::new(-3.0, 0.02, 2.0), 26.0, 20.0, 0.15, dirt);
    m.plane(Vec3::new(7.5, 0.04, -6.0), 6.4, 90.0, 0.0, asphalt);
    // road edge lines + center dashes
    m.boxx(Vec3::new(4.55, 0.06, -6.0), Vec3::new(0.14, 0.03, 90.0), 0.0, white_paint);
    m.boxx(Vec3::new(10.45, 0.06, -6.0), Vec3::new(0.14, 0.03, 90.0), 0.0, white_paint);
    for k in 0..16 {
        m.boxx(Vec3::new(7.5, 0.06, 14.0 - k as f32 * 4.2), Vec3::new(0.18, 0.03, 1.8), 0.0, white_paint);
    }
    // sidewalk in front of building
    m.boxx(Vec3::new(-3.5, 0.09, -1.2), Vec3::new(15.0, 0.18, 2.4), 0.0, concrete);

    // ---- main 2-story building (front faces +z, camera side) ----
    let bx = -3.5f32; let bz = -8.0f32;
    m.boxx(Vec3::new(bx, 3.5, bz), Vec3::new(13.0, 7.0, 9.0), 0.0, plaster);
    // floor band + plinth
    m.boxx(Vec3::new(bx, 3.55, bz + 4.55), Vec3::new(13.2, 0.28, 0.18), 0.0, concrete);
    m.boxx(Vec3::new(bx, 0.45, bz + 4.55), Vec3::new(13.2, 0.9, 0.18), 0.0, concrete);
    // parapet + roof
    m.boxx(Vec3::new(bx, 7.25, bz + 4.4), Vec3::new(13.3, 0.55, 0.3), 0.0, plaster2);
    m.boxx(Vec3::new(bx, 7.25, bz - 4.4), Vec3::new(13.3, 0.55, 0.3), 0.0, plaster2);
    m.boxx(Vec3::new(bx - 6.5, 7.25, bz), Vec3::new(0.3, 0.55, 9.0), 0.0, plaster2);
    m.boxx(Vec3::new(bx + 6.5, 7.25, bz), Vec3::new(0.3, 0.55, 9.0), 0.0, plaster2);
    m.boxx(Vec3::new(bx, 7.05, bz), Vec3::new(13.0, 0.15, 9.0), 0.0, roof_m);
    // roof shed, water tank, antenna, AC boxes
    m.boxx(Vec3::new(bx - 3.6, 7.95, bz - 1.5), Vec3::new(3.4, 1.7, 3.0), 0.0, plaster2);
    m.boxx(Vec3::new(bx - 3.6, 8.9, bz - 1.5), Vec3::new(3.7, 0.18, 3.3), 0.0, roof_m);
    m.cylinder(Vec3::new(bx + 3.4, 7.1, bz - 2.0), 1.05, 1.9, 18, rust);
    m.cone(Vec3::new(bx + 3.4, 9.0, bz - 2.0), 1.2, 0.55, 18, metal);
    m.beam(Vec3::new(bx + 5.6, 7.1, bz + 3.2), Vec3::new(bx + 5.6, 12.4, bz + 3.2), 0.035, metal);
    for k in 0..4 {
        let y = 10.2 + k as f32 * 0.6;
        let w = 1.5 - k as f32 * 0.28;
        m.beam(Vec3::new(bx + 5.6 - w / 2.0, y, bz + 3.2), Vec3::new(bx + 5.6 + w / 2.0, y, bz + 3.2), 0.025, metal);
    }
    m.boxx(Vec3::new(bx + 1.2, 7.55, bz + 2.6), Vec3::new(1.3, 0.85, 0.9), 0.0, metal);
    m.boxx(Vec3::new(bx - 0.6, 7.45, bz - 3.2), Vec3::new(1.1, 0.65, 0.8), 0.4, metal);
    // satellite dish on roof edge
    m.cone(Vec3::new(bx - 5.8, 7.6, bz + 3.6), 0.75, 0.4, 16, white_paint);

    // windows: two floors, some lit
    let win = |m: &mut Mesh, x: f32, y: f32, z: f32, lit: i32, side: bool| {
        let (w, h) = (1.15, 1.55);
        let glass = match lit { 1 => glass_lit, 2 => glass_lit2, _ => glass_dark };
        if !side {
            m.boxx(Vec3::new(x, y, z), Vec3::new(w + 0.18, h + 0.18, 0.1), 0.0, concrete);
            m.boxx(Vec3::new(x, y, z + 0.04), Vec3::new(w, h, 0.1), 0.0, glass);
            m.boxx(Vec3::new(x, y, z + 0.1), Vec3::new(0.06, h, 0.05), 0.0, wood_dark);
            m.boxx(Vec3::new(x, y, z + 0.1), Vec3::new(w, 0.06, 0.05), 0.0, wood_dark);
            m.boxx(Vec3::new(x, y - h / 2.0 - 0.12, z + 0.1), Vec3::new(w + 0.3, 0.1, 0.28), 0.0, concrete);
        } else {
            m.boxx(Vec3::new(x, y, z), Vec3::new(0.1, h + 0.18, w + 0.18), 0.0, concrete);
            m.boxx(Vec3::new(x + 0.04, y, z), Vec3::new(0.1, h, w), 0.0, glass);
            m.boxx(Vec3::new(x + 0.1, y, z), Vec3::new(0.05, h, 0.06), 0.0, wood_dark);
        }
    };
    let front_z = bz + 4.52;
    for (k, lit) in [1, 0, 2, 0].iter().enumerate() {
        win(&mut m, bx - 4.6 + k as f32 * 3.05, 5.35, front_z, *lit, false);
    }
    for (k, lit) in [0, 2, 0].iter().enumerate() {
        if k == 1 { continue; } // door slot
        win(&mut m, bx - 4.6 + k as f32 * 3.05, 2.15, front_z, *lit, false);
    }
    win(&mut m, bx + 4.55, 2.15, front_z, 1, false);
    for (k, lit) in [2, 0].iter().enumerate() {
        win(&mut m, bx + 6.52, 5.35 - k as f32 * 3.2, bz - 1.6 + k as f32 * 0.0, *lit, true);
    }
    // door + awning + steps + porch lamp
    m.boxx(Vec3::new(bx - 1.55, 1.35, front_z), Vec3::new(1.3, 2.7, 0.14), 0.0, wood_dark);
    m.boxx(Vec3::new(bx - 1.55, 2.15, front_z + 0.08), Vec3::new(0.85, 0.9, 0.06), 0.0, glass_lit2);
    m.boxx(Vec3::new(bx - 1.55, 2.95, front_z + 0.55), Vec3::new(2.2, 0.1, 1.25), 0.0, rust);
    m.boxx(Vec3::new(bx - 1.55, 0.14, front_z + 0.75), Vec3::new(2.0, 0.28, 1.5), 0.0, concrete);
    m.boxx(Vec3::new(bx - 0.55, 2.6, front_z + 0.18), Vec3::new(0.22, 0.3, 0.22), 0.0, lamp_glow);
    // balcony upper right with railing
    m.boxx(Vec3::new(bx + 3.6, 3.62, front_z + 0.75), Vec3::new(3.6, 0.16, 1.6), 0.0, concrete);
    for k in 0..9 {
        m.boxx(Vec3::new(bx + 1.95 + k as f32 * 0.42, 4.15, front_z + 1.5), Vec3::new(0.05, 0.95, 0.05), 0.0, metal);
    }
    m.boxx(Vec3::new(bx + 3.6, 4.65, front_z + 1.5), Vec3::new(3.6, 0.07, 0.07), 0.0, metal);
    // drain pipe
    m.cylinder(Vec3::new(bx + 6.35, 0.0, front_z + 0.15), 0.07, 7.2, 8, rust);

    // ---- second smaller house, right background ----
    let hx = 13.5f32; let hz = -24.0f32;
    m.boxx(Vec3::new(hx, 2.1, hz), Vec3::new(8.0, 4.2, 6.5), 0.0, plaster2);
    // pitched roof: two slabs
    let roof_slab = |m: &mut Mesh, cx: f32, cz: f32, flip: f32| {
        let a = Vec3::new(cx - 4.4, 4.2, cz);
        let b = Vec3::new(cx + 4.4, 4.2, cz);
        let ridge_z = hz;
        let c = Vec3::new(cx + 4.4, 6.1, ridge_z);
        let d = Vec3::new(cx - 4.4, 6.1, ridge_z);
        if flip > 0.0 { m.quad(a, b, c, d, roof_m); } else { m.quad(b, a, d, c, roof_m); }
    };
    roof_slab(&mut m, hx, hz + 3.6, 1.0);
    roof_slab(&mut m, hx, hz - 3.6, -1.0);
    win(&mut m, hx - 2.2, 2.3, hz + 3.27, 1, false);
    win(&mut m, hx + 2.2, 2.3, hz + 3.27, 0, false);
    m.boxx(Vec3::new(hx, 1.25, hz + 3.3), Vec3::new(1.1, 2.5, 0.12), 0.0, wood_dark);

    // ---- watchtower, left background ----
    let tx = -15.5f32; let tz = -20.0f32;
    for (dx, dz) in [(-1.3, -1.3), (1.3, -1.3), (1.3, 1.3), (-1.3, 1.3)] {
        m.beam(Vec3::new(tx + dx * 1.5, 0.0, tz + dz * 1.5), Vec3::new(tx + dx, 7.6, tz + dz), 0.14, wood_dark);
    }
    for lvl in 0..3 {
        let y = 1.8 + lvl as f32 * 2.2;
        let s = 1.95 - lvl as f32 * 0.22;
        m.beam(Vec3::new(tx - s, y, tz + s), Vec3::new(tx + s, y + 1.6, tz + s), 0.06, wood);
        m.beam(Vec3::new(tx + s, y, tz + s), Vec3::new(tx - s, y + 1.6, tz + s), 0.06, wood);
    }
    m.boxx(Vec3::new(tx, 7.75, tz), Vec3::new(3.6, 0.22, 3.6), 0.0, wood);
    m.boxx(Vec3::new(tx, 8.55, tz), Vec3::new(3.3, 1.5, 3.3), 0.0, wood_dark);
    m.boxx(Vec3::new(tx, 8.75, tz + 1.68), Vec3::new(2.6, 0.85, 0.08), 0.0, glass_lit2);
    m.cone(Vec3::new(tx, 9.3, tz), 2.9, 1.5, 4, roof_m);

    // ---- foreground props: crates, barrels, sandbags, barrier ----
    let crate_ = |m: &mut Mesh, c: Vec3, s: f32, rot: f32| {
        m.boxx(c, Vec3::new(s, s, s), rot, wood);
        m.boxx(c + Vec3::new(0.0, s * 0.32, 0.0), Vec3::new(s * 1.04, s * 0.14, s * 1.04), rot, wood_dark);
        m.boxx(c - Vec3::new(0.0, s * 0.32, 0.0), Vec3::new(s * 1.04, s * 0.14, s * 1.04), rot, wood_dark);
    };
    crate_(&mut m, Vec3::new(-6.8, 0.65, 5.2), 1.3, 0.3);
    crate_(&mut m, Vec3::new(-5.4, 0.55, 5.9), 1.1, -0.2);
    crate_(&mut m, Vec3::new(-6.5, 1.85, 5.4), 1.05, 0.75);
    crate_(&mut m, Vec3::new(2.6, 0.6, -0.6), 1.2, 0.12);
    let barrel = |m: &mut Mesh, p: Vec3, mm: Mat| {
        m.cylinder(p, 0.42, 1.15, 16, mm);
        m.cylinder(p + Vec3::new(0.0, 0.28, 0.0), 0.445, 0.09, 16, metal);
        m.cylinder(p + Vec3::new(0.0, 0.78, 0.0), 0.445, 0.09, 16, metal);
    };
    barrel(&mut m, Vec3::new(-4.2, 0.0, 6.4), rust);
    barrel(&mut m, Vec3::new(-3.35, 0.0, 6.9), red_paint);
    barrel(&mut m, Vec3::new(3.7, 0.0, 0.6), metal);
    barrel(&mut m, Vec3::new(-8.6, 0.0, -0.8), rust);
    // sandbag wall rows
    for row in 0..4 {
        for k in 0..7 {
            let x = -1.8 + k as f32 * 0.78 + (row % 2) as f32 * 0.36;
            let y = 0.24 + row as f32 * 0.4;
            m.blob(Vec3::new(x, y, 3.4 - row as f32 * 0.05), Vec3::new(0.46, 0.24, 0.34), (row * 7 + k) as f32, sandbag);
        }
    }
    // concrete barriers on road edge
    for k in 0..3 {
        let z = 2.0 - k as f32 * 5.5;
        m.boxx(Vec3::new(3.6, 0.5, z), Vec3::new(0.55, 1.0, 2.6), 0.0, concrete);
        m.boxx(Vec3::new(3.6, 0.95, z), Vec3::new(0.6, 0.22, 2.6), 0.0, red_paint);
    }
    // street lamp (warm) near road foreground + one far
    let lamp = |m: &mut Mesh, p: Vec3, flip: f32| {
        m.cylinder(p, 0.09, 5.6, 10, metal);
        m.beam(p + Vec3::new(0.0, 5.6, 0.0), p + Vec3::new(1.5 * flip, 5.95, 0.0), 0.06, metal);
        m.boxx(p + Vec3::new(1.65 * flip, 5.9, 0.0), Vec3::new(0.65, 0.16, 0.34), 0.0, metal);
        m.boxx(p + Vec3::new(1.65 * flip, 5.8, 0.0), Vec3::new(0.55, 0.1, 0.26), 0.0, lamp_glow);
    };
    lamp(&mut m, Vec3::new(3.9, 0.0, 7.5), 1.0);
    lamp(&mut m, Vec3::new(11.2, 0.0, -13.0), -1.0);
    // power poles + sagging wires along road
    let mut pole_tops: Vec<Vec3> = Vec::new();
    for k in 0..4 {
        let p = Vec3::new(11.6, 0.0, 8.0 - k as f32 * 13.0);
        m.cylinder(p, 0.13, 7.6, 8, wood_dark);
        m.boxx(p + Vec3::new(0.0, 7.15, 0.0), Vec3::new(1.9, 0.12, 0.12), 0.0, wood_dark);
        pole_tops.push(p + Vec3::new(0.0, 7.2, 0.0));
    }
    for w in pole_tops.windows(2) {
        for off in [-0.85f32, 0.85] {
            let a = w[0] + Vec3::new(off, 0.0, 0.0);
            let b = w[1] + Vec3::new(off, 0.0, 0.0);
            let mid = (a + b) / 2.0 - Vec3::new(0.0, 0.85, 0.0);
            m.beam(a, mid, 0.022, mat([0.02, 0.02, 0.02], 6.0, 0.6));
            m.beam(mid, b, 0.022, mat([0.02, 0.02, 0.02], 6.0, 0.6));
        }
    }
    // fence left
    for k in 0..9 {
        let x = -13.0 + k as f32 * 1.9;
        m.boxx(Vec3::new(x, 0.65, 0.5), Vec3::new(0.12, 1.3, 0.12), rng.range(-0.05, 0.05), wood_dark);
    }
    m.boxx(Vec3::new(-5.4, 1.08, 0.5), Vec3::new(15.5, 0.09, 0.05), 0.0, wood);
    m.boxx(Vec3::new(-5.4, 0.55, 0.5), Vec3::new(15.5, 0.09, 0.05), 0.0, wood);

    // ---- trees, bushes, rocks ----
    let tree = |m: &mut Mesh, rng: &mut Rng, p: Vec3, s: f32| {
        m.cylinder(p, 0.22 * s, 2.6 * s, 8, trunk);
        m.beam(p + Vec3::new(0.0, 2.0 * s, 0.0), p + Vec3::new(1.1 * s, 3.4 * s, 0.3 * s), 0.1 * s, trunk);
        m.beam(p + Vec3::new(0.0, 2.3 * s, 0.0), p + Vec3::new(-1.0 * s, 3.7 * s, -0.4 * s), 0.09 * s, trunk);
        let fm = if rng.f() > 0.5 { foliage } else { foliage2 };
        m.blob(p + Vec3::new(0.0, 4.3 * s, 0.0), Vec3::new(1.9, 1.7, 1.9) * s, rng.range(0.0, 20.0), fm);
        m.blob(p + Vec3::new(1.25 * s, 3.6 * s, 0.4 * s), Vec3::new(1.25, 1.1, 1.25) * s, rng.range(0.0, 20.0), fm);
        m.blob(p + Vec3::new(-1.2 * s, 3.9 * s, -0.5 * s), Vec3::new(1.15, 1.0, 1.15) * s, rng.range(0.0, 20.0), fm);
    };
    tree(&mut m, &mut rng, Vec3::new(-11.5, 0.0, 4.5), 1.15);
    tree(&mut m, &mut rng, Vec3::new(13.8, 0.0, 3.0), 1.0);
    tree(&mut m, &mut rng, Vec3::new(-12.5, 0.0, -7.0), 1.3);
    tree(&mut m, &mut rng, Vec3::new(4.5, 0.0, -19.0), 1.2);
    tree(&mut m, &mut rng, Vec3::new(-7.0, 0.0, -17.5), 1.0);
    tree(&mut m, &mut rng, Vec3::new(17.0, 0.0, -12.0), 1.35);
    tree(&mut m, &mut rng, Vec3::new(-19.0, 0.0, -13.0), 1.25);
    tree(&mut m, &mut rng, Vec3::new(8.0, 0.0, -33.0), 1.5);
    // pine trees far
    for (x, z, s) in [(-22.0, -28.0, 1.6), (20.0, -30.0, 1.8), (-16.0, -34.0, 1.9), (24.0, -20.0, 1.4)] {
        m.cylinder(Vec3::new(x, 0.0, z), 0.18 * s, 1.6 * s, 7, trunk);
        m.cone(Vec3::new(x, 1.2 * s, z), 1.7 * s, 3.4 * s, 10, foliage);
        m.cone(Vec3::new(x, 3.0 * s, z), 1.25 * s, 2.8 * s, 10, foliage);
        m.cone(Vec3::new(x, 4.7 * s, z), 0.8 * s, 2.2 * s, 10, foliage2);
    }
    for _ in 0..26 {
        let x = rng.range(-20.0, 20.0);
        let z = rng.range(-26.0, 10.0);
        if (4.0..11.0).contains(&x) || (-11.0..4.0).contains(&x) && (-13.0..-3.0).contains(&z) { continue; }
        let s = rng.range(0.35, 0.85);
        m.blob(Vec3::new(x, s * 0.55, z), Vec3::new(s, s * 0.7, s), rng.range(0.0, 30.0),
               if rng.f() > 0.5 { foliage } else { foliage2 });
    }
    for _ in 0..18 {
        let x = rng.range(-18.0, 18.0);
        let z = rng.range(-24.0, 11.0);
        if (4.0..11.0).contains(&x) { continue; }
        let s = rng.range(0.22, 0.6);
        m.blob(Vec3::new(x, s * 0.4, z), Vec3::new(s, s * 0.65, s * 0.85), rng.range(0.0, 30.0),
               mat([0.20, 0.20, 0.21], 4.0, 0.95));
    }
    // distant mountains
    let mtn = mat([0.045, 0.06, 0.10], 0.0, 1.0);
    m.cone(Vec3::new(-34.0, 0.0, -62.0), 30.0, 17.0, 7, mtn);
    m.cone(Vec3::new(6.0, 0.0, -70.0), 38.0, 21.0, 7, mtn);
    m.cone(Vec3::new(42.0, 0.0, -58.0), 27.0, 14.0, 7, mtn);
    m.cone(Vec3::new(-58.0, 0.0, -40.0), 26.0, 13.0, 7, mtn);

    // ---- grass blades (merged triangles, near field) ----
    let blade_m = mat([0.09, 0.17, 0.045], 7.0, 0.95);
    let blade_m2 = mat([0.13, 0.20, 0.05], 7.0, 0.95);
    for _ in 0..9000 {
        let x = rng.range(-17.0, 17.0);
        let z = rng.range(-22.0, 13.0);
        if (4.1..10.9).contains(&x) { continue; }
        if (-10.5..3.5).contains(&x) && (-12.8..-3.2).contains(&z) { continue; }
        let h = rng.range(0.22, 0.52);
        let w = 0.035;
        let lean = rng.range(-0.14, 0.14);
        let a = rng.range(0.0, PI);
        let (sa, ca) = a.sin_cos();
        let base = Vec3::new(x, 0.0, z);
        let side = Vec3::new(ca * w, 0.0, sa * w);
        let tip = base + Vec3::new(lean, h, lean * 0.6);
        let mm = if rng.f() > 0.5 { blade_m } else { blade_m2 };
        m.tri(base - side, base + side, tip, mm, rng.range(0.75, 1.15));
    }
    m
}

// ---------- shaders ----------
const MAIN_WGSL: &str = r#"
struct U {
    view_proj: mat4x4<f32>,
    light_view_proj: mat4x4<f32>,
    cam_pos: vec4<f32>,
    moon_dir: vec4<f32>,
    lamp1: vec4<f32>,
    lamp1_color: vec4<f32>,
    lamp2: vec4<f32>,
    lamp2_color: vec4<f32>,
    fog: vec4<f32>,
    ambient: vec4<f32>,
    cam_right: vec4<f32>,
    cam_up: vec4<f32>,
    cam_fwd: vec4<f32>,
};
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var shadow_map: texture_depth_2d;
@group(0) @binding(2) var shadow_samp: sampler_comparison;

struct VSOut {
    @builtin(position) clip: vec4<f32>,
    @location(0) world: vec3<f32>,
    @location(1) normal: vec3<f32>,
    @location(2) color: vec3<f32>,
    @location(3) params: vec4<f32>,
    @location(4) uv: vec2<f32>,
};
@vertex
fn vs_main(@location(0) pos: vec3<f32>, @location(1) normal: vec3<f32>,
           @location(2) color: vec3<f32>, @location(3) params: vec4<f32>,
           @location(4) uv: vec2<f32>) -> VSOut {
    var o: VSOut;
    o.clip = u.view_proj * vec4<f32>(pos, 1.0);
    o.world = pos; o.normal = normal; o.color = color; o.params = params; o.uv = uv;
    return o;
}
@vertex
fn vs_shadow(@location(0) pos: vec3<f32>) -> @builtin(position) vec4<f32> {
    return u.light_view_proj * vec4<f32>(pos, 1.0);
}

fn hash3(p: vec3<f32>) -> f32 {
    var q = fract(p * 0.3183099 + vec3<f32>(0.1, 0.17, 0.13));
    q = q * 17.0;
    return fract(q.x * q.y * q.z * (q.x + q.y + q.z));
}
fn vnoise(p: vec3<f32>) -> f32 {
    let i = floor(p); let f = fract(p);
    let s = f * f * (3.0 - 2.0 * f);
    return mix(
        mix(mix(hash3(i), hash3(i + vec3<f32>(1.,0.,0.)), s.x),
            mix(hash3(i + vec3<f32>(0.,1.,0.)), hash3(i + vec3<f32>(1.,1.,0.)), s.x), s.y),
        mix(mix(hash3(i + vec3<f32>(0.,0.,1.)), hash3(i + vec3<f32>(1.,0.,1.)), s.x),
            mix(hash3(i + vec3<f32>(0.,1.,1.)), hash3(i + vec3<f32>(1.,1.,1.)), s.x), s.y),
        s.z);
}
fn fbm(p: vec3<f32>) -> f32 {
    var v = 0.0; var a = 0.5; var q = p;
    for (var k = 0; k < 4; k++) { v += a * vnoise(q); q *= 2.03; a *= 0.5; }
    return v;
}

fn shadow_factor(world: vec3<f32>, n: vec3<f32>) -> f32 {
    let lp = u.light_view_proj * vec4<f32>(world + n * 0.05, 1.0);
    let ndc = lp.xyz / lp.w;
    if (ndc.x < -1.0 || ndc.x > 1.0 || ndc.y < -1.0 || ndc.y > 1.0 || ndc.z > 1.0) { return 1.0; }
    let uv = vec2<f32>(ndc.x * 0.5 + 0.5, 0.5 - ndc.y * 0.5);
    let texel = 1.0 / 2048.0;
    var sum = 0.0;
    for (var x = -1; x <= 1; x++) {
        for (var y = -1; y <= 1; y++) {
            sum += textureSampleCompare(shadow_map, shadow_samp,
                uv + vec2<f32>(f32(x), f32(y)) * texel * 1.6, ndc.z - 0.0006);
        }
    }
    return sum / 9.0;
}

@fragment
fn fs_main(in: VSOut) -> @location(0) vec4<f32> {
    let mat_id = i32(in.params.x + 0.5);
    let rough = in.params.y;
    var albedo = in.color;
    var n = normalize(in.normal);
    let p = in.world;
    // procedural material detail
    let grain = fbm(p * 6.0);
    let fine = vnoise(p * 38.0);
    if (mat_id == 1) { // plaster / brick
        var c: vec2<f32>;
        if (abs(n.z) > abs(n.x)) { c = vec2<f32>(p.x, p.y); } else { c = vec2<f32>(p.z, p.y); }
        let bh = 0.24; let bw = 0.66;
        let row = floor(c.y / bh);
        let off = select(0.0, bw * 0.5, i32(row) % 2 == 0);
        let bx = fract((c.x + off) / bw); let by = fract(c.y / bh);
        let mortar = smoothstep(0.0, 0.06, bx) * (1.0 - smoothstep(0.94, 1.0, bx))
                   * smoothstep(0.0, 0.10, by) * (1.0 - smoothstep(0.90, 1.0, by));
        let tint = 0.82 + 0.36 * hash3(vec3<f32>(floor((c.x + off) / bw), row, 3.0));
        albedo *= mix(0.55, tint, mortar);
        albedo *= 0.78 + 0.44 * fbm(p * 1.6); // stains
        albedo *= 0.92 + 0.16 * fine;
    } else if (mat_id == 2) { // asphalt
        albedo *= 0.65 + 0.9 * fine;
        albedo *= 0.8 + 0.4 * fbm(p * 0.8);
        let crack = smoothstep(0.48, 0.5, fbm(p * 2.2)) * (1.0 - smoothstep(0.5, 0.52, fbm(p * 2.2)));
        albedo *= 1.0 - crack * 0.5;
    } else if (mat_id == 3) { // grass ground
        let patch = fbm(p * 0.55);
        albedo = mix(albedo, vec3<f32>(0.16, 0.13, 0.05), smoothstep(0.55, 0.8, patch) * 0.7);
        albedo *= 0.6 + 0.85 * fbm(p * 7.0);
        albedo *= 0.85 + 0.3 * fine;
    } else if (mat_id == 4) { // concrete
        albedo *= 0.72 + 0.5 * fbm(p * 2.4);
        albedo *= 0.9 + 0.2 * fine;
    } else if (mat_id == 5) { // wood planks
        let plank = fract(in.uv.y * 5.0);
        let line = smoothstep(0.0, 0.05, plank) * (1.0 - smoothstep(0.95, 1.0, plank));
        albedo *= mix(0.45, 1.0, line);
        albedo *= 0.75 + 0.5 * vnoise(vec3<f32>(p.x * 2.0, p.y * 26.0, p.z * 2.0));
    } else if (mat_id == 6) { // metal + rust
        let rust = smoothstep(0.52, 0.75, fbm(p * 3.2));
        albedo = mix(albedo, vec3<f32>(0.30, 0.14, 0.06), rust * 0.75);
        albedo *= 0.85 + 0.3 * fine;
    } else if (mat_id == 7) { // foliage
        albedo *= 0.45 + 1.15 * fbm(p * 5.5);
        albedo *= 0.8 + 0.45 * fine;
    } else if (mat_id == 8) { // roof shingles
        let row = fract((p.y + p.z) * 1.9);
        albedo *= 0.6 + 0.55 * smoothstep(0.0, 0.25, row);
        albedo *= 0.8 + 0.4 * grain;
    } else if (mat_id == 9) { // sandbag fabric
        albedo *= 0.85 + 0.3 * sin(p.x * 90.0) * sin(p.y * 90.0);
        albedo *= 0.75 + 0.5 * grain;
    } else if (mat_id == 10) { // dirt
        albedo *= 0.55 + 0.95 * fbm(p * 4.5);
        albedo *= 0.8 + 0.45 * fine;
    } else {
        albedo *= 0.85 + 0.3 * grain;
    }
    // fake normal detail
    let bump = (mat_id == 7) || (mat_id == 3) || (mat_id == 10);
    if (bump) {
        let e = vec3<f32>(vnoise(p * 14.0) - 0.5, vnoise(p * 14.0 + 7.0) - 0.5, vnoise(p * 14.0 + 13.0) - 0.5);
        n = normalize(n + e * 0.55);
    }
    let view = normalize(u.cam_pos.xyz - p);
    let moon = normalize(u.moon_dir.xyz);
    let sh = shadow_factor(p, n);
    let ndl = max(dot(n, moon), 0.0);
    var col = albedo * u.ambient.rgb * u.ambient.w * (0.55 + 0.45 * n.y);
    let moon_col = vec3<f32>(0.62, 0.72, 0.95) * u.moon_dir.w;
    col += albedo * moon_col * ndl * sh;
    // specular (moon + lamps)
    let shin = mix(90.0, 7.0, rough);
    let spec_k = (1.0 - rough) * 0.55;
    let hv = normalize(moon + view);
    col += moon_col * pow(max(dot(n, hv), 0.0), shin) * spec_k * sh;
    // warm point lamps
    for (var li = 0; li < 2; li++) {
        var lp: vec4<f32>; var lc: vec4<f32>;
        if (li == 0) { lp = u.lamp1; lc = u.lamp1_color; } else { lp = u.lamp2; lc = u.lamp2_color; }
        let to_l = lp.xyz - p;
        let dist = length(to_l);
        let ldir = to_l / max(dist, 0.001);
        let atten = lc.w / (1.0 + pow(dist / lp.w, 2.0) * 2.2);
        let wrap = clamp((dot(n, ldir) + 0.35) / 1.35, 0.0, 1.0);
        col += albedo * lc.rgb * wrap * atten;
        let hv2 = normalize(ldir + view);
        col += lc.rgb * pow(max(dot(n, hv2), 0.0), shin) * spec_k * atten * 0.7;
    }
    col += in.color * in.params.z; // emissive
    // height fog
    let dist = length(u.cam_pos.xyz - p);
    let hf = exp(-max(p.y, 0.0) * 0.10);
    let f = 1.0 - exp(-pow(dist * u.fog.w, 2.0) * (0.55 + 0.65 * hf));
    col = mix(col, u.fog.rgb, clamp(f, 0.0, 1.0));
    return vec4<f32>(col, 1.0);
}

// sky: fullscreen triangle
struct SkyOut { @builtin(position) clip: vec4<f32>, @location(0) ndc: vec2<f32> };
@vertex
fn vs_sky(@builtin(vertex_index) vi: u32) -> SkyOut {
    var o: SkyOut;
    let x = f32(i32(vi & 1u)) * 4.0 - 1.0;
    let y = f32(i32(vi >> 1u)) * 4.0 - 1.0;
    o.clip = vec4<f32>(x, y, 1.0, 1.0);
    o.ndc = vec2<f32>(x, y);
    return o;
}
@fragment
fn fs_sky(in: SkyOut) -> @location(0) vec4<f32> {
    let dir = normalize(u.cam_fwd.xyz
        + u.cam_right.xyz * in.ndc.x * u.cam_right.w
        + u.cam_up.xyz * in.ndc.y * u.cam_up.w);
    let h = clamp(dir.y, -0.08, 1.0);
    var col = mix(vec3<f32>(0.10, 0.13, 0.22), vec3<f32>(0.012, 0.02, 0.055), pow(max(h, 0.0), 0.55));
    // dusk glow toward -x horizon
    let dusk = pow(max(dot(normalize(vec3<f32>(dir.x, 0.0, dir.z)), vec3<f32>(-0.8, 0.0, -0.6)), 0.0), 3.0)
        * exp(-max(dir.y, 0.0) * 5.5);
    col += vec3<f32>(0.45, 0.20, 0.08) * dusk;
    // stars
    if (dir.y > 0.02) {
        let cell = floor(dir * 220.0);
        let s = hash3(cell);
        let star = smoothstep(0.997, 1.0, s) * smoothstep(0.02, 0.25, dir.y);
        col += vec3<f32>(0.9, 0.93, 1.0) * star * 1.4;
        let cell2 = floor(dir * 90.0);
        col += vec3<f32>(0.8, 0.85, 1.0) * smoothstep(0.994, 1.0, hash3(cell2 + 4.0)) * 0.7 * smoothstep(0.02, 0.3, dir.y);
    }
    // moon disc + halo
    let md = dot(dir, normalize(u.moon_dir.xyz));
    let disc = smoothstep(0.99955, 0.99985, md);
    let halo = pow(max(md, 0.0), 220.0) * 0.55 + pow(max(md, 0.0), 24.0) * 0.10;
    col += vec3<f32>(0.92, 0.95, 1.05) * (disc * 3.2 + halo);
    // low cloud bands
    let cloud = fbm(vec3<f32>(dir.x * 4.0, dir.y * 14.0, dir.z * 4.0));
    col = mix(col, vec3<f32>(0.05, 0.06, 0.10), smoothstep(0.55, 0.8, cloud) * exp(-max(dir.y, 0.0) * 3.0) * 0.55);
    return vec4<f32>(col, 1.0);
}
"#;

const POST_WGSL: &str = r#"
@group(0) @binding(0) var tex: texture_2d<f32>;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var<uniform> par: vec4<f32>;
struct O { @builtin(position) clip: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex
fn vs_post(@builtin(vertex_index) vi: u32) -> O {
    var o: O;
    let x = f32(i32(vi & 1u)) * 4.0 - 1.0;
    let y = f32(i32(vi >> 1u)) * 4.0 - 1.0;
    o.clip = vec4<f32>(x, y, 0.0, 1.0);
    o.uv = vec2<f32>(x * 0.5 + 0.5, 0.5 - y * 0.5);
    return o;
}
@fragment
fn fs_bright(in: O) -> @location(0) vec4<f32> {
    let c = textureSample(tex, samp, in.uv).rgb;
    let l = max(max(c.r, c.g), c.b);
    let k = smoothstep(0.75, 1.6, l);
    return vec4<f32>(c * k, 1.0);
}
@fragment
fn fs_blur(in: O) -> @location(0) vec4<f32> {
    let dir = par.xy;
    var sum = textureSample(tex, samp, in.uv).rgb * 0.227;
    let offs = array<f32, 4>(1.3846, 3.2308, 5.0769, 6.9231);
    let wgts = array<f32, 4>(0.3162, 0.0703, 0.0093, 0.0007);
    for (var i = 0; i < 4; i++) {
        sum += textureSample(tex, samp, in.uv + dir * offs[i]).rgb * wgts[i];
        sum += textureSample(tex, samp, in.uv - dir * offs[i]).rgb * wgts[i];
    }
    return vec4<f32>(sum, 1.0);
}
"#;

const COMPOSITE_WGSL: &str = r#"
@group(0) @binding(0) var hdr: texture_2d<f32>;
@group(0) @binding(1) var bloom: texture_2d<f32>;
@group(0) @binding(2) var samp: sampler;
struct O { @builtin(position) clip: vec4<f32>, @location(0) uv: vec2<f32> };
@vertex
fn vs_post(@builtin(vertex_index) vi: u32) -> O {
    var o: O;
    let x = f32(i32(vi & 1u)) * 4.0 - 1.0;
    let y = f32(i32(vi >> 1u)) * 4.0 - 1.0;
    o.clip = vec4<f32>(x, y, 0.0, 1.0);
    o.uv = vec2<f32>(x * 0.5 + 0.5, 0.5 - y * 0.5);
    return o;
}
fn aces(x: vec3<f32>) -> vec3<f32> {
    return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), vec3<f32>(0.0), vec3<f32>(1.0));
}
fn hash2(p: vec2<f32>) -> f32 {
    return fract(sin(dot(p, vec2<f32>(127.1, 311.7))) * 43758.5453);
}
@fragment
fn fs_comp(in: O) -> @location(0) vec4<f32> {
    // 4-tap box downsample of the 2x HDR buffer (supersampling)
    let t = vec2<f32>(1.0 / 2160.0, 1.0 / 3840.0) * 0.5;
    var c = textureSample(hdr, samp, in.uv + vec2<f32>(-t.x, -t.y)).rgb
          + textureSample(hdr, samp, in.uv + vec2<f32>( t.x, -t.y)).rgb
          + textureSample(hdr, samp, in.uv + vec2<f32>(-t.x,  t.y)).rgb
          + textureSample(hdr, samp, in.uv + vec2<f32>( t.x,  t.y)).rgb;
    c *= 0.25;
    c += textureSample(bloom, samp, in.uv).rgb * 0.5;
    c *= 1.18; // exposure
    c = aces(c);
    c = pow(c, vec3<f32>(1.0 / 2.2));
    // vignette + grain
    let d = distance(in.uv, vec2<f32>(0.5, 0.46));
    c *= 1.0 - smoothstep(0.55, 1.05, d) * 0.38;
    c += (hash2(in.uv * vec2<f32>(1080.0, 1920.0)) - 0.5) * 0.012;
    return vec4<f32>(c, 1.0);
}
"#;

// ---------- wgpu plumbing ----------
#[repr(C)]
#[derive(Clone, Copy, bytemuck::Pod, bytemuck::Zeroable)]
struct Uniforms {
    view_proj: [f32; 16],
    light_view_proj: [f32; 16],
    cam_pos: [f32; 4],
    moon_dir: [f32; 4],
    lamp1: [f32; 4],
    lamp1_color: [f32; 4],
    lamp2: [f32; 4],
    lamp2_color: [f32; 4],
    fog: [f32; 4],
    ambient: [f32; 4],
    cam_right: [f32; 4],
    cam_up: [f32; 4],
    cam_fwd: [f32; 4],
}

fn make_tex(device: &wgpu::Device, w: u32, h: u32, fmt: wgpu::TextureFormat,
            usage: wgpu::TextureUsages, samples: u32) -> wgpu::Texture {
    device.create_texture(&wgpu::TextureDescriptor {
        label: None,
        size: wgpu::Extent3d { width: w, height: h, depth_or_array_layers: 1 },
        mip_level_count: 1,
        sample_count: samples,
        dimension: wgpu::TextureDimension::D2,
        format: fmt,
        usage,
        view_formats: &[],
    })
}

fn main() {
    let t0 = std::time::Instant::now();
    let out_path = std::env::args().nth(1).unwrap_or_else(|| "frame-3d.png".into());
    let mesh = build_scene();
    println!("scene: {} vertices, {} triangles", mesh.v.len(), mesh.i.len() / 3);

    let instance = wgpu::Instance::new(wgpu::InstanceDescriptor {
        backends: wgpu::Backends::VULKAN | wgpu::Backends::GL,
        ..Default::default()
    });
    let adapter = pollster::block_on(instance.request_adapter(&wgpu::RequestAdapterOptions {
        power_preference: wgpu::PowerPreference::HighPerformance,
        force_fallback_adapter: false,
        compatible_surface: None,
    })).expect("no wgpu adapter (need Vulkan driver / Lavapipe)");
    let info = adapter.get_info();
    println!("adapter: {} | {:?} | {:?}", info.name, info.backend, info.device_type);
    let (device, queue) = pollster::block_on(adapter.request_device(
        &wgpu::DeviceDescriptor {
            label: None,
            required_features: wgpu::Features::empty(),
            required_limits: wgpu::Limits::default(),
            memory_hints: wgpu::MemoryHints::default(),
        }, None)).expect("request_device failed");

    // camera
    let (w_out, h_out) = (1080u32, 1920u32);
    let (w, h) = (w_out * 2, h_out * 2); // supersampling 2x
    let aspect = w as f32 / h as f32;
    let cam_pos = Vec3::new(9.8, 3.1, 16.5);
    let target = Vec3::new(-2.8, 3.9, -8.0);
    let fov = 56.0f32.to_radians();
    let view = Mat4::look_at_rh(cam_pos, target, Vec3::Y);
    let proj = Mat4::perspective_rh(fov, aspect, 0.1, 260.0);
    let view_proj = proj * view;
    let fwd = (target - cam_pos).normalize();
    let right = fwd.cross(Vec3::Y).normalize();
    let up = right.cross(fwd);
    let tan_half = (fov / 2.0).tan();

    // moon light + shadow camera
    let moon_dir = Vec3::new(-0.52, 0.78, -0.34).normalize();
    let center = Vec3::new(-2.0, 0.0, -6.0);
    let light_eye = center + moon_dir * 70.0;
    let light_view = Mat4::look_at_rh(light_eye, center, Vec3::Y);
    let light_proj = Mat4::orthographic_rh(-30.0, 30.0, -30.0, 30.0, 20.0, 130.0);
    let light_vp = light_proj * light_view;

    let uniforms = Uniforms {
        view_proj: view_proj.to_cols_array(),
        light_view_proj: light_vp.to_cols_array(),
        cam_pos: [cam_pos.x, cam_pos.y, cam_pos.z, 1.0],
        moon_dir: [moon_dir.x, moon_dir.y, moon_dir.z, 1.05],
        lamp1: [5.55, 5.75, 7.5, 7.0],
        lamp1_color: [1.0, 0.66, 0.32, 2.6],
        lamp2: [-4.05, 2.6, -3.1, 6.0],
        lamp2_color: [1.0, 0.70, 0.38, 1.5],
        fog: [0.055, 0.075, 0.13, 0.011],
        ambient: [0.30, 0.38, 0.55, 0.42],
        cam_right: [right.x, right.y, right.z, tan_half * aspect],
        cam_up: [up.x, up.y, up.z, tan_half],
        cam_fwd: [fwd.x, fwd.y, fwd.z, 0.0],
    };
    let ubuf = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
        label: None, contents: bytemuck::bytes_of(&uniforms),
        usage: wgpu::BufferUsages::UNIFORM,
    });
    let vbuf = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
        label: None, contents: bytemuck::cast_slice(&mesh.v),
        usage: wgpu::BufferUsages::VERTEX,
    });
    let ibuf = device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
        label: None, contents: bytemuck::cast_slice(&mesh.i),
        usage: wgpu::BufferUsages::INDEX,
    });

    // textures
    let hdr_fmt = wgpu::TextureFormat::Rgba16Float;
    let msaa_ok = adapter.get_texture_format_features(hdr_fmt).flags
        .contains(wgpu::TextureFormatFeatureFlags::MULTISAMPLE_X4);
    let samples: u32 = if msaa_ok { 4 } else { 1 };
    println!("MSAA samples: {}", samples);
    let rt = wgpu::TextureUsages::RENDER_ATTACHMENT;
    let hdr = make_tex(&device, w, h, hdr_fmt, rt | wgpu::TextureUsages::TEXTURE_BINDING, 1);
    let hdr_view = hdr.create_view(&Default::default());
    let msaa_tex = if samples > 1 { Some(make_tex(&device, w, h, hdr_fmt, rt, samples)) } else { None };
    let msaa_view = msaa_tex.as_ref().map(|t| t.create_view(&Default::default()));
    let depth = make_tex(&device, w, h, wgpu::TextureFormat::Depth24Plus, rt, samples);
    let depth_view = depth.create_view(&Default::default());
    let shadow = make_tex(&device, 2048, 2048, wgpu::TextureFormat::Depth32Float,
        rt | wgpu::TextureUsages::TEXTURE_BINDING, 1);
    let shadow_view = shadow.create_view(&Default::default());
    let (bw, bh) = (w_out / 2, h_out / 2);
    let bloom_a = make_tex(&device, bw, bh, hdr_fmt, rt | wgpu::TextureUsages::TEXTURE_BINDING, 1);
    let bloom_b = make_tex(&device, bw, bh, hdr_fmt, rt | wgpu::TextureUsages::TEXTURE_BINDING, 1);
    let bloom_a_view = bloom_a.create_view(&Default::default());
    let bloom_b_view = bloom_b.create_view(&Default::default());
    let final_tex = make_tex(&device, w_out, h_out, wgpu::TextureFormat::Rgba8Unorm,
        rt | wgpu::TextureUsages::COPY_SRC, 1);
    let final_view = final_tex.create_view(&Default::default());

    let linear = device.create_sampler(&wgpu::SamplerDescriptor {
        mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear,
        address_mode_u: wgpu::AddressMode::ClampToEdge,
        address_mode_v: wgpu::AddressMode::ClampToEdge,
        ..Default::default()
    });
    let shadow_samp = device.create_sampler(&wgpu::SamplerDescriptor {
        mag_filter: wgpu::FilterMode::Linear, min_filter: wgpu::FilterMode::Linear,
        address_mode_u: wgpu::AddressMode::ClampToEdge,
        address_mode_v: wgpu::AddressMode::ClampToEdge,
        compare: Some(wgpu::CompareFunction::LessEqual),
        ..Default::default()
    });

    // main bind group
    let main_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: None,
        entries: &[
            wgpu::BindGroupLayoutEntry { binding: 0, visibility: wgpu::ShaderStages::VERTEX_FRAGMENT,
                ty: wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Uniform,
                    has_dynamic_offset: false, min_binding_size: None }, count: None },
            wgpu::BindGroupLayoutEntry { binding: 1, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Depth,
                    view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }, count: None },
            wgpu::BindGroupLayoutEntry { binding: 2, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Comparison), count: None },
        ],
    });
    let main_bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
        label: None, layout: &main_layout,
        entries: &[
            wgpu::BindGroupEntry { binding: 0, resource: ubuf.as_entire_binding() },
            wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::TextureView(&shadow_view) },
            wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::Sampler(&shadow_samp) },
        ],
    });
    let main_shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: None, source: wgpu::ShaderSource::Wgsl(MAIN_WGSL.into()),
    });
    let vlayout = wgpu::VertexBufferLayout {
        array_stride: std::mem::size_of::<Vertex>() as u64,
        step_mode: wgpu::VertexStepMode::Vertex,
        attributes: &[
            wgpu::VertexAttribute { format: wgpu::VertexFormat::Float32x3, offset: 0, shader_location: 0 },
            wgpu::VertexAttribute { format: wgpu::VertexFormat::Float32x3, offset: 12, shader_location: 1 },
            wgpu::VertexAttribute { format: wgpu::VertexFormat::Float32x3, offset: 24, shader_location: 2 },
            wgpu::VertexAttribute { format: wgpu::VertexFormat::Float32x4, offset: 36, shader_location: 3 },
            wgpu::VertexAttribute { format: wgpu::VertexFormat::Float32x2, offset: 52, shader_location: 4 },
        ],
    };
    let pipe_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: None, bind_group_layouts: &[&main_layout], push_constant_ranges: &[],
    });
    let shadow_pipe = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("shadow"), layout: Some(&pipe_layout),
        vertex: wgpu::VertexState { module: &main_shader, entry_point: "vs_shadow",
            compilation_options: Default::default(), buffers: &[vlayout.clone()] },
        fragment: None,
        primitive: wgpu::PrimitiveState { cull_mode: None, ..Default::default() },
        depth_stencil: Some(wgpu::DepthStencilState {
            format: wgpu::TextureFormat::Depth32Float, depth_write_enabled: true,
            depth_compare: wgpu::CompareFunction::Less, stencil: Default::default(),
            bias: wgpu::DepthBiasState { constant: 2, slope_scale: 2.0, clamp: 0.0 },
        }),
        multisample: wgpu::MultisampleState::default(), multiview: None, cache: None,
    });
    let main_pipe = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("main"), layout: Some(&pipe_layout),
        vertex: wgpu::VertexState { module: &main_shader, entry_point: "vs_main",
            compilation_options: Default::default(), buffers: &[vlayout] },
        fragment: Some(wgpu::FragmentState { module: &main_shader, entry_point: "fs_main",
            compilation_options: Default::default(),
            targets: &[Some(wgpu::ColorTargetState { format: hdr_fmt,
                blend: None, write_mask: wgpu::ColorWrites::ALL })] }),
        primitive: wgpu::PrimitiveState { cull_mode: None, ..Default::default() },
        depth_stencil: Some(wgpu::DepthStencilState {
            format: wgpu::TextureFormat::Depth24Plus, depth_write_enabled: true,
            depth_compare: wgpu::CompareFunction::Less, stencil: Default::default(),
            bias: Default::default(),
        }),
        multisample: wgpu::MultisampleState { count: samples, ..Default::default() },
        multiview: None, cache: None,
    });
    let sky_pipe = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("sky"), layout: Some(&pipe_layout),
        vertex: wgpu::VertexState { module: &main_shader, entry_point: "vs_sky",
            compilation_options: Default::default(), buffers: &[] },
        fragment: Some(wgpu::FragmentState { module: &main_shader, entry_point: "fs_sky",
            compilation_options: Default::default(),
            targets: &[Some(wgpu::ColorTargetState { format: hdr_fmt,
                blend: None, write_mask: wgpu::ColorWrites::ALL })] }),
        primitive: wgpu::PrimitiveState::default(),
        depth_stencil: Some(wgpu::DepthStencilState {
            format: wgpu::TextureFormat::Depth24Plus, depth_write_enabled: false,
            depth_compare: wgpu::CompareFunction::LessEqual, stencil: Default::default(),
            bias: Default::default(),
        }),
        multisample: wgpu::MultisampleState { count: samples, ..Default::default() },
        multiview: None, cache: None,
    });

    // post pipelines
    let post_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: None,
        entries: &[
            wgpu::BindGroupLayoutEntry { binding: 0, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }, count: None },
            wgpu::BindGroupLayoutEntry { binding: 1, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering), count: None },
            wgpu::BindGroupLayoutEntry { binding: 2, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Buffer { ty: wgpu::BufferBindingType::Uniform,
                    has_dynamic_offset: false, min_binding_size: None }, count: None },
        ],
    });
    let post_pipe_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: None, bind_group_layouts: &[&post_layout], push_constant_ranges: &[],
    });
    let post_shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: None, source: wgpu::ShaderSource::Wgsl(POST_WGSL.into()),
    });
    let mk_post = |entry: &'static str| device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some(entry), layout: Some(&post_pipe_layout),
        vertex: wgpu::VertexState { module: &post_shader, entry_point: "vs_post",
            compilation_options: Default::default(), buffers: &[] },
        fragment: Some(wgpu::FragmentState { module: &post_shader, entry_point: entry,
            compilation_options: Default::default(),
            targets: &[Some(wgpu::ColorTargetState { format: hdr_fmt,
                blend: None, write_mask: wgpu::ColorWrites::ALL })] }),
        primitive: wgpu::PrimitiveState::default(), depth_stencil: None,
        multisample: wgpu::MultisampleState::default(), multiview: None, cache: None,
    });
    let bright_pipe = mk_post("fs_bright");
    let blur_pipe = mk_post("fs_blur");
    let par_buf = |v: [f32; 4]| device.create_buffer_init(&wgpu::util::BufferInitDescriptor {
        label: None, contents: bytemuck::cast_slice(&v), usage: wgpu::BufferUsages::UNIFORM,
    });
    let par_zero = par_buf([0.0; 4]);
    let par_h = par_buf([1.0 / bw as f32, 0.0, 0.0, 0.0]);
    let par_v = par_buf([0.0, 1.0 / bh as f32, 0.0, 0.0]);
    let post_bg = |view: &wgpu::TextureView, par: &wgpu::Buffer| {
        device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None, layout: &post_layout,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::Sampler(&linear) },
                wgpu::BindGroupEntry { binding: 2, resource: par.as_entire_binding() },
            ],
        })
    };
    // composite
    let comp_layout = device.create_bind_group_layout(&wgpu::BindGroupLayoutDescriptor {
        label: None,
        entries: &[
            wgpu::BindGroupLayoutEntry { binding: 0, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }, count: None },
            wgpu::BindGroupLayoutEntry { binding: 1, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Texture { sample_type: wgpu::TextureSampleType::Float { filterable: true },
                    view_dimension: wgpu::TextureViewDimension::D2, multisampled: false }, count: None },
            wgpu::BindGroupLayoutEntry { binding: 2, visibility: wgpu::ShaderStages::FRAGMENT,
                ty: wgpu::BindingType::Sampler(wgpu::SamplerBindingType::Filtering), count: None },
        ],
    });
    let comp_shader = device.create_shader_module(wgpu::ShaderModuleDescriptor {
        label: None, source: wgpu::ShaderSource::Wgsl(COMPOSITE_WGSL.into()),
    });
    let comp_pipe_layout = device.create_pipeline_layout(&wgpu::PipelineLayoutDescriptor {
        label: None, bind_group_layouts: &[&comp_layout], push_constant_ranges: &[],
    });
    let comp_pipe = device.create_render_pipeline(&wgpu::RenderPipelineDescriptor {
        label: Some("composite"), layout: Some(&comp_pipe_layout),
        vertex: wgpu::VertexState { module: &comp_shader, entry_point: "vs_post",
            compilation_options: Default::default(), buffers: &[] },
        fragment: Some(wgpu::FragmentState { module: &comp_shader, entry_point: "fs_comp",
            compilation_options: Default::default(),
            targets: &[Some(wgpu::ColorTargetState { format: wgpu::TextureFormat::Rgba8Unorm,
                blend: None, write_mask: wgpu::ColorWrites::ALL })] }),
        primitive: wgpu::PrimitiveState::default(), depth_stencil: None,
        multisample: wgpu::MultisampleState::default(), multiview: None, cache: None,
    });

    let mut enc = device.create_command_encoder(&Default::default());
    // shadow pass
    {
        let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("shadow"), color_attachments: &[],
            depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                view: &shadow_view,
                depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }),
                stencil_ops: None,
            }),
            timestamp_writes: None, occlusion_query_set: None,
        });
        pass.set_pipeline(&shadow_pipe);
        pass.set_bind_group(0, &main_bg, &[]);
        pass.set_vertex_buffer(0, vbuf.slice(..));
        pass.set_index_buffer(ibuf.slice(..), wgpu::IndexFormat::Uint32);
        pass.draw_indexed(0..mesh.i.len() as u32, 0, 0..1);
    }
    // main pass (sky + scene)
    {
        let (color_view, resolve) = match &msaa_view {
            Some(mv) => (mv, Some(&hdr_view)),
            None => (&hdr_view, None),
        };
        let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("main"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: color_view, resolve_target: resolve,
                ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store },
            })],
            depth_stencil_attachment: Some(wgpu::RenderPassDepthStencilAttachment {
                view: &depth_view,
                depth_ops: Some(wgpu::Operations { load: wgpu::LoadOp::Clear(1.0), store: wgpu::StoreOp::Store }),
                stencil_ops: None,
            }),
            timestamp_writes: None, occlusion_query_set: None,
        });
        pass.set_bind_group(0, &main_bg, &[]);
        pass.set_pipeline(&sky_pipe);
        pass.draw(0..3, 0..1);
        pass.set_pipeline(&main_pipe);
        pass.set_vertex_buffer(0, vbuf.slice(..));
        pass.set_index_buffer(ibuf.slice(..), wgpu::IndexFormat::Uint32);
        pass.draw_indexed(0..mesh.i.len() as u32, 0, 0..1);
    }
    // bloom: bright -> blur H/V x2
    let run_post = |enc: &mut wgpu::CommandEncoder, pipe: &wgpu::RenderPipeline,
                    bg: &wgpu::BindGroup, target: &wgpu::TextureView| {
        let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: None,
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: target, resolve_target: None,
                ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store },
            })],
            depth_stencil_attachment: None, timestamp_writes: None, occlusion_query_set: None,
        });
        pass.set_pipeline(pipe);
        pass.set_bind_group(0, bg, &[]);
        pass.draw(0..3, 0..1);
    };
    run_post(&mut enc, &bright_pipe, &post_bg(&hdr_view, &par_zero), &bloom_a_view);
    for _ in 0..2 {
        run_post(&mut enc, &blur_pipe, &post_bg(&bloom_a_view, &par_h), &bloom_b_view);
        run_post(&mut enc, &blur_pipe, &post_bg(&bloom_b_view, &par_v), &bloom_a_view);
    }
    // composite
    {
        let comp_bg = device.create_bind_group(&wgpu::BindGroupDescriptor {
            label: None, layout: &comp_layout,
            entries: &[
                wgpu::BindGroupEntry { binding: 0, resource: wgpu::BindingResource::TextureView(&hdr_view) },
                wgpu::BindGroupEntry { binding: 1, resource: wgpu::BindingResource::TextureView(&bloom_a_view) },
                wgpu::BindGroupEntry { binding: 2, resource: wgpu::BindingResource::Sampler(&linear) },
            ],
        });
        let mut pass = enc.begin_render_pass(&wgpu::RenderPassDescriptor {
            label: Some("composite"),
            color_attachments: &[Some(wgpu::RenderPassColorAttachment {
                view: &final_view, resolve_target: None,
                ops: wgpu::Operations { load: wgpu::LoadOp::Clear(wgpu::Color::BLACK), store: wgpu::StoreOp::Store },
            })],
            depth_stencil_attachment: None, timestamp_writes: None, occlusion_query_set: None,
        });
        pass.set_pipeline(&comp_pipe);
        pass.set_bind_group(0, &comp_bg, &[]);
        pass.draw(0..3, 0..1);
    }
    // readback
    let padded_row = (w_out * 4 + 255) / 256 * 256;
    let read_buf = device.create_buffer(&wgpu::BufferDescriptor {
        label: None, size: (padded_row * h_out) as u64,
        usage: wgpu::BufferUsages::COPY_DST | wgpu::BufferUsages::MAP_READ,
        mapped_at_creation: false,
    });
    enc.copy_texture_to_buffer(
        wgpu::ImageCopyTexture { texture: &final_tex, mip_level: 0,
            origin: wgpu::Origin3d::ZERO, aspect: wgpu::TextureAspect::All },
        wgpu::ImageCopyBuffer { buffer: &read_buf, layout: wgpu::ImageDataLayout {
            offset: 0, bytes_per_row: Some(padded_row), rows_per_image: Some(h_out) } },
        wgpu::Extent3d { width: w_out, height: h_out, depth_or_array_layers: 1 },
    );
    queue.submit(Some(enc.finish()));
    let slice = read_buf.slice(..);
    let (tx, rx) = std::sync::mpsc::channel();
    slice.map_async(wgpu::MapMode::Read, move |r| { let _ = tx.send(r); });
    device.poll(wgpu::Maintain::Wait);
    rx.recv().expect("map channel").expect("map failed");
    let data = slice.get_mapped_range();
    let mut pixels = Vec::with_capacity((w_out * h_out * 4) as usize);
    for row in 0..h_out {
        let start = (row * padded_row) as usize;
        pixels.extend_from_slice(&data[start..start + (w_out * 4) as usize]);
    }
    drop(data);
    read_buf.unmap();
    let img = image::RgbaImage::from_raw(w_out, h_out, pixels).expect("image buffer");
    img.save(&out_path).expect("save png");
    println!("saved {} ({}x{}) in {:.2}s total", out_path, w_out, h_out, t0.elapsed().as_secs_f32());
}
