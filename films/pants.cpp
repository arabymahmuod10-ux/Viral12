// Pants — 60.56 s. Egyptian Arabic narration (burned captions added later with ffmpeg;
// no in-engine captions: engine fonts may not carry Arabic glyphs, so f.captions is
// deliberately left empty). Every shot has its own clock, starting at 0.
#include "kit.h"
using namespace rk;

namespace {

// ------------------------------------------------------------------ helpers
double flashAt(double t, double f) {
  static const double left[] = {1, 0.62, 0.34, 0.15, 0.05};
  int n = (int)std::floor((t - f) * 30 + 1e-6);
  return t < f || n > 4 ? 0 : left[n];
}
double track(const std::vector<std::pair<double, double>>& k, double t) {
  if (t <= k.front().first) return k.front().second;
  for (size_t i = 1; i < k.size(); i++)
    if (t < k[i].first) return lerp(k[i - 1].second, k[i].second, smoothstep(k[i - 1].first, k[i].first, t));
  return k.back().second;
}
// Trouser prop: waistband + two legs, Double-sided cloth, facing +z.
N pantsProp(Mat m, double s = 1) {
  N g = group();
  g->add(box({0.56 * s, 0.09 * s, 0.05 * s}, {0, 0.82 * s, 0}, m));
  for (int side = -1; side <= 1; side += 2) {
    N leg = mesh(boxGeo(0.20 * s, 0.80 * s, 0.05 * s), m, {side * 0.15 * s, 0.38 * s, 0});
    leg->rot = euler(0, 0, side * 0.10); g->add(leg);
    g->add(mesh(boxGeo(0.20 * s, 0.07 * s, 0.06 * s), m, {side * 0.19 * s, -0.04 * s, 0}));
  }
  return g;
}
Mat pantsCloth(const std::string& col) { return surf(col, {.pattern = Pat::Speckle, .w = 0.08, .h = 0.08, .side = Side::Double, .local = true}); }
// Yellow poison flower: stem, 5 petals, dark centre, thorn.
N flowerProp(double s = 1) {
  Mat stem = surf("#3f7a2e"), pet = surf("#f5c81c"), dark = surf("#4a2c0c");
  N g = group();
  g->add(mesh(cylinderGeo(0.025 * s, 0.03 * s, 0.55 * s, 8), stem, {0, 0.275 * s, 0}));
  for (int i = 0; i < 5; i++) {
    double a = i * 2 * PI / 5 - PI / 2;
    N p = mesh(sphereGeo(0.11 * s, 10, 8), pet, {0.11 * s * std::cos(a), 0.55 * s + 0.10 * s * std::sin(a), 0});
    p->scl = {1.6, 0.55, 0.25}; p->rot = euler(0, 0, a); g->add(p);
  }
  g->add(mesh(sphereGeo(0.07 * s, 12, 8), dark, {0, 0.55 * s, 0}));
  N th = mesh(coneGeo(0.02 * s, 0.10 * s, 8), dark, {0.12 * s, 0.20 * s, 0}); th->rot = euler(0, 0, -1.1); g->add(th);
  return g;
}
N sprayCanProp() {
  N g = group();
  g->add(mesh(cylinderGeo(0.09, 0.09, 0.30, 20), surf("#d8dde6", {.rough = 0.35, .metal = 0.6, .local = true, .env = 0.4}), {0, 0.15, 0}));
  g->add(box({0.16, 0.03, 0.10}, {0, 0.315, 0}, surf("#2c6cb8")));
  g->add(mesh(cylinderGeo(0.02, 0.03, 0.05, 10), surf("#222222"), {0.09, 0.32, 0}));
  return g;
}
N flameCone(double r, double h, const std::string& col) {
  return mesh(coneGeo(r, h, 16, true), surf(col, {.emit = 1.0, .side = Side::Double, .local = true}));
}
std::shared_ptr<Actor> actor(World& w, const char* who, vec3 at, double base) {
  auto a = w.keep(std::make_shared<Actor>(who, ActorOpt{.at = at, .base = base}));
  w.add(a->node); return a;
}
// Sunny shopping street with parked cars and background walkers.
std::shared_ptr<World> cityBase() {
  auto w = std::make_shared<World>("cityDay");
  w->sun({0.45, 0.85, -0.75});
  breathe(*w, {.place = "city", .time = "morning"});
  w->add(cityStreet());
  w->add(parked({{-16, 0, 4.35, 0, "#1f4fa8", "sedan"}, {-9, 0, 4.35, 0, "#d8d4cc", "van"}, {4, 0, 4.35, 0, "#8a1a26", "estate"}, {11, 0, 4.35, 0, "#2c8a86", "sedan"}, {24, 0, 4.35, 0, "#6d727c", "van"}}));
  walker(*w, "gus", {-12, WALK_Y, 7.2}, {-2, WALK_Y, 7.2}, 1.0);
  walker(*w, "leo", {-14, WALK_Y, -7.6}, {-4, WALK_Y, -7.6}, 1.1);
  walker(*w, "ivy", {10, WALK_Y, 7.4}, {18, WALK_Y, 7.4}, 1.2);
  return w;
}
// Room: floor, back wall with window, table + mug, lamp, heater, drying rack, cupboard.
std::shared_ptr<World> roomBase() {
  auto w = std::make_shared<World>("roomNight");
  w->sun({0.4, 0.6, -0.5}); breathe(*w, {.place = "room"});
  Mat paint = surf("#7d8fb0"), floor = surf("#8a5a3c", {.pattern = Pat::Planks, .w = 1.8, .h = 0.16}),
      wood = surf("#9a6a42", {.pattern = Pat::Planks, .w = 1.6, .h = 0.2}), dark = surf("#3a2a28"),
      white = surf("#f2ead8"), red = surf("#d8432e"), grey = surf("#8b8f94", {.pattern = Pat::Metal, .w = 0.4, .h = 0.4});
  N set = group();
  set->add(box({9, 0.2, 9}, {0, -0.1, 0}, floor));
  set->add(box({9, 0.14, 0.05}, {0, 0.07, -2.17}, white));
  set->add(wall(-4.5, 4.5, 0, 4.4, -2.2, {{0.75, 1.0, 2.1, 2.5}}, 0.2, paint));
  for (double x : {0.75, 1.425, 2.1}) set->add(box({0.07, 1.57, 0.08}, {x, 1.75, -2.18}, white));
  for (double y : {1.0, 1.75, 2.5}) set->add(box({1.42, 0.07, 0.08}, {1.425, y, -2.18}, white));
  Tex poster = tex(256, 360, [](Canvas& c) {
    c.fillStyle("#f0c33c"); c.fillRect(0, 0, 256, 360);
    c.fillStyle("#b8342f"); c.beginPath(); c.arc(128, 135, 78, 0, 2 * PI); c.fill();
    c.font("Anton-Regular", 74); c.textAlign("center"); c.fillStyle("#23202c"); c.fillText("SOUP", 128, 310);
  });
  set->add(box({0.72, 1.0, 0.03}, {-1.35, 1.95, -2.18}, dark)); set->add(decal(poster, 0.64, 0.92, {-1.35, 1.95, -2.16}));
  set->add(box({1.9, 0.07, 0.85}, {0, 0.76, 0.35}, wood, {.r = 0.02}));
  for (double x : {-0.85, 0.85}) for (double z : {0.02, 0.68}) set->add(box({0.07, 0.74, 0.07}, {x, 0.37, z}, dark));
  set->add(mesh(cylinderGeo(0.055, 0.05, 0.12, 20), red, {0.27, 0.855, 0.42}));  // mug
  set->add(mesh(cylinderGeo(0.09, 0.10, 0.03, 20), dark, {-0.62, 0.81, 0.3}));  // lamp
  set->add(bar({-0.62, 0.8, 0.3}, {-0.62, 1.12, 0.3}, 0.025, dark, true));
  set->add(mesh(coneGeo(0.17, 0.2, 24, true), surf("#ffd68a", {.emit = 0.7, .side = Side::Double}), {-0.62, 1.2, 0.3}));
  set->add(box({0.6, 0.5, 0.14}, {1.7, 0.28, -1.2}, grey, {.r = 0.02}));  // heater
  for (double x : {1.45, 1.95}) set->add(bar({x, 0.05, -1.2}, {x, 0.55, -1.2}, 0.02, dark));
  for (double x : {-1.7, -1.15}) set->add(bar({x, 0, -1.4}, {x, 1.6, -1.4}, 0.03, wood));  // drying rack
  set->add(bar({-1.7, 1.6, -1.4}, {-1.15, 1.6, -1.4}, 0.03, wood));
  N hang = pantsProp(pantsCloth("#2c6cb8"), 0.85); hang->pos = {-1.42, 0.68, -1.4}; hang->rot = euler(0, 0.15, 0); set->add(hang);
  set->add(box({1.2, 2.0, 0.35}, {2.2, 1.0, -2.0}, wood));  // cupboard
  for (double x : {1.78, 2.62}) set->add(box({0.08, 1.9, 0.1}, {x, 0.95, -1.8}, dark));
  for (int i = 0; i < 4; i++) set->add(mesh(cylinderGeo(0.06, 0.06, 0.16, 12), surf(i % 2 ? "#b8342f" : "#2c6cb8"), {1.85 + i * 0.24, 1.62, -1.78}));
  w->add(bake(set));
  w->lamps = {{{-0.6, 1.3, 0.55}, hex("#ffb45e"), 0.75, 5}, {{1.7, 0.5, -1.2}, hex("#ff9a3c"), 0.5, 3}};
  w->nearShadow = {{0, 0.5, 0}, 10};
  return w;
}
// Field: grass, dirt path, fence to horizon, stones, barn, trees.
std::shared_ptr<World> fieldBase(const std::string& lookName = "country", const char* time = "") {
  auto w = std::make_shared<World>(lookName);
  w->sun({0.5, 0.75, 0.55});
  if (time && time[0]) breathe(*w, {.place = "field", .time = time});
  else breathe(*w, {.place = "field"});
  Mat grass = surf("#6f8a35", {.pattern = Pat::Grass}), earth = surf("#a9794a", {.pattern = Pat::Dirt}),
      wood = surf("#6b4d36", {.pattern = Pat::Planks}), rock = surf("#8b8f94", {.pattern = Pat::Rock}),
      wallM = surf("#a9794a", {.pattern = Pat::Brick, .w = 0.6, .h = 0.2}), red = surf("#b8342f"), dark = surf("#3a2a28");
  N set = group(); rng r(4);
  set->add(box({700, 0.4, 700}, {0, -0.2, 0}, grass));
  set->add(box({2.4, 0.4, 300}, {-0.4, -0.185, -140}, earth));
  for (int i = 0; i < 26; i++) {
    double z = 1 - i * 2.6; set->add(box({0.14, 1.15, 0.14}, {2.1, 0.57, z}, wood));
    if (i) for (double y : {0.45, 0.9}) set->add(box({0.06, 0.12, 2.6}, {2.1, y, z + 1.3}, wood));
  }
  for (int i = 0; i < 30; i++) {
    double s = 0.12 + 0.3 * r();
    auto m = mesh(sphereGeo(1, 9, 6), rock, {(r() < 0.5 ? -1 : 1) * (2.6 + 9 * r()), s * 0.2, 1 - 40 * r()});
    m->scl = {s * 1.4, s * 0.8, s}; m->rot = euler(0, r() * 6, 0); set->add(m);
  }
  set->add(box({4.2, 2.6, 3.2}, {-6, 1.3, -10}, wallM));
  N roof = mesh(boxGeo(4.6, 0.12, 3.9), red, {-6, 2.75, -10}); roof->rot = euler(0.25, 0, 0); set->add(roof);
  set->add(box({1.2, 1.8, 0.06}, {-6, 0.9, -8.38}, dark));
  w->add(bake(set));
  for (int i = 0; i < 9; i++)
    w->add(tree({(i % 2 ? 1 : -1) * (4.5 + 5 * r()), 0, -6.0 - 8 * i}, {.h = 5 + 2 * r(), .seed = i + 2., .detail = i < 2 ? 0.8 : 0.4}));
  w->nearShadow = {{0, 0, -1}, 14}; w->farShadow = {{0, 0, -40}, 130, 420};
  return w;
}
void addFlowerPatch(World& w, unsigned seed, int count, double x0, double x1, double z0, double z1, double s = 1.0) {
  rng r(seed);
  for (int i = 0; i < count; i++) {
    N f = flowerProp(s * (0.8 + 0.4 * r())); f->pos = {x0 + (x1 - x0) * r(), 0, z0 + (z1 - z0) * r()}; f->rot = euler(0, r() * 6, 0);
    w.add(f);
  }
}

// ------------------------------------------------------------------ 1. explode (1.5s)
std::shared_ptr<World> explodeShot() {
  auto w = roomBase();
  auto gus = actor(*w, "gus", {0, 0, 0.3}, PI);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed", .gripR = vec3{-1.42, 0.68, -1.35}});
  gus->key({.t = 0.55, .dur = 0.06, .face = "shock", .pop = 1});
  gus->key({.t = 0.62, .dur = 0.16, .ease = "back", .pose = "armsUp", .lean = -5});
  gus->blink({0.52}); gus->live(*w);
  auto wave = w->keep(std::make_shared<Shockwave>(ShockOpt{.at = {-1.42, 0, -1.4}, .start = 0.55, .speed = 26, .size = 8, .height = 1.4}));
  w->add(wave->node);
  auto bits = w->keep(std::make_shared<Debris>(DebrisOpt{.at = {0, 0, 0}, .half = {3, 2.5}, .papers = 22, .leaves = 10, .cups = 3, .power = 1.2}, *wave));
  w->add(bits->node);
  auto star = std::make_shared<Star>(8, true); w->add(star->node);
  const Kick kick{.at = 0.62, .power = 0.1};
  w->lateTick([=](double t, World& q) {
    wave->show(t, q); bits->show(t, q);
    double k = flashAt(t, 0.55); q.flash = 0.35 * k;
    star->show(k, {-1.42, 1.1, -1.4}, 2.2, q, 0.1);
  });
  w->camera = [=](double t, Camera& c) { c.pos = vec3{0.4, 1.5, 2.9} + kick(t); c.lookAt({-0.4, 1.25, -0.6}, kick.roll(t)); c.fov = 66; };
  return w;
}
// ------------------------------------------------------------------ 2. throwWindow (2.2s)
std::shared_ptr<World> throwWindowShot() {
  auto w = roomBase();
  auto gus = actor(*w, "gus", {-0.6, 0, -0.4}, 0.5);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.55, .dur = 0.16, .ease = "back", .pose = "point", .yaw = 0.55, .tilt = -4});
  gus->key({.t = 1.0, .dur = 0.14, .ease = "back", .pose = "armsUp", .lean = -6});
  gus->key({.t = 1.6, .dur = 0.2, .face = "deadpan", .pose = "slump", .yaw = 0, .lean = 0});
  gus->blink({0.5, 1.58}); gus->live(*w);
  N thrown = pantsProp(pantsCloth("#2c6cb8"), 1.0); w->add(thrown);
  vec3 p0{-0.6, 1.4, -0.6}, v{0.9, 1.6, -1.1};
  w->tick([=](double t, World& q) {
    if (t < 1.05) { thrown->visible = false; return; }
    double u = t - 1.05;
    if (u < 1.1) { thrown->visible = true; thrown->pos = p0 + v * u + vec3{0, -4.9 * u * u, 0}; thrown->rot = euler(u * 4, u * 3, 0); }
    else { thrown->visible = true; thrown->pos = {-0.2, 0.4, -2.0}; thrown->rot = euler(0.4, 0.8, 0.3); }
  });
  w->camera = cameraPath({{.t = 0, .p = {0.35, 1.5, 2.6}, .look = vec3{-0.4, 1.3, -0.5}, .fov = 66, .creep = 0.1},
                           {.t = 1.8, .p = {-0.6, 1.55, 1.2}, .look = vec3{1.4, 1.4, -1.4}, .fov = 66, .move = 0.9, .ease = "soft"}});
  return w;
}
// ------------------------------------------------------------------ 3. notAlone (1.8s)
std::shared_ptr<World> notAloneShot() {
  auto w = cityBase();
  auto gus = actor(*w, "gus", {-1.2, WALK_Y, 7.6}, PI / 2);
  gus->key({.t = 0, .dur = 0, .face = "nervous", .pose = "pockets", .shake = 1});
  gus->key({.t = 0.001, .dur = 1.4, .ease = "linear", .at = vec3{-0.3, WALK_Y, 7.6}, .walk = 1});
  gus->key({.t = 1.5, .dur = 0.1, .face = "shock", .pop = 1});
  auto leo = actor(*w, "leo", {-3.2, WALK_Y, 7.3}, PI / 2);
  leo->key({.t = 0, .dur = 0, .face = "surprised", .pose = "relaxed"});
  leo->key({.t = 0.001, .dur = 1.3, .ease = "linear", .at = vec3{-1.6, WALK_Y, 7.3}, .walk = 1});
  leo->key({.t = 1.4, .dur = 0.08, .face = "panic", .pop = 1});
  auto ivy = actor(*w, "ivy", {0.8, WALK_Y, 7.8}, PI);
  ivy->key({.t = 0, .dur = 0, .face = "suspicious", .pose = "handOnHip"});
  ivy->key({.t = 1.2, .dur = 0.08, .face = "spot", .gaze = vec2{-0.8, 0}});
  gus->blink({0.9}); leo->blink({0.7}); ivy->blink({1.1});
  gus->live(*w); leo->live(*w); ivy->live(*w);
  w->nearShadow = {{-1, 0.5, 7}, 12};
  w->camera = cameraPath({{.t = 0, .p = {1.6, 1.45, 4.6}, .look = vec3{-1.2, 1.3, 7.5}, .fov = 68, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 4. fireClothes (2.6s)
std::shared_ptr<World> fireClothesShot() {
  auto w = cityBase();
  auto gus = actor(*w, "gus", {-1.4, WALK_Y, 7.6}, PI);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.45, .dur = 0.06, .face = "shock", .pop = 1});
  gus->key({.t = 0.52, .dur = 0.16, .ease = "back", .pose = "armsUp", .lean = -5});
  gus->key({.t = 1.6, .dur = 0.1, .face = "nervous", .pose = "slump", .shake = 1});
  auto leo = actor(*w, "leo", {0.6, WALK_Y, 7.5}, PI);
  leo->key({.t = 0, .dur = 0, .face = "happy", .pose = "relaxed", .talk = "happy"});
  leo->key({.t = 0.6, .dur = 0.06, .face = "shock", .pop = 1});
  leo->key({.t = 0.68, .dur = 0.16, .ease = "back", .pose = "armsUp", .lean = -6});
  leo->key({.t = 1.7, .dur = 0.1, .face = "panic", .talk = "off"});
  gus->blink({0.42}); leo->blink({0.58});
  gus->live(*w); leo->live(*w);
  w->nearShadow = {{-0.4, 0.5, 7}, 12};
  // Flames at both trousers (at hip height, flickering in a tick).
  N fg = group(); fg->add(flameCone(0.16, 0.55, "#ff7a1e")); fg->add(flameCone(0.09, 0.34, "#ffd23c")); fg->pos = {-1.4, 0.85, 7.55};
  N fl = group(); fl->add(flameCone(0.16, 0.55, "#ff7a1e")); fl->add(flameCone(0.09, 0.34, "#ffd23c")); fl->pos = {0.6, 0.85, 7.45};
  w->add(fg); w->add(fl);
  w->tick([=](double t, World& q) {
    double k = 1 + 0.18 * std::sin(t * 31) + 0.08 * std::sin(t * 47);
    fg->scl = {k, 1 + 0.15 * std::sin(t * 29), k}; fl->scl = {1 + 0.15 * std::sin(t * 33 + 1), k, 1 + 0.15 * std::sin(t * 33 + 1)};
    q.lamps = {{{-1.4, 1.0, 7.5}, hex("#ff8a2a"), 1.6 * k, 4}, {{0.6, 1.0, 7.4}, hex("#ff8a2a"), 1.6 * k, 4}};
  });
  w->camera = cameraPath({{.t = 0, .p = {0.8, 1.45, 4.7}, .look = vec3{-0.4, 1.3, 7.5}, .fov = 68, .creep = 0.14}});
  return w;
}
// ------------------------------------------------------------------ 5. wearingBurning (2.0s)
std::shared_ptr<World> wearingBurningShot() {
  auto w = cityBase();
  auto gus = actor(*w, "gus", {-1, WALK_Y, 7.6}, PI);
  gus->key({.t = 0, .dur = 0, .face = "panic", .pose = "armsUp", .lean = -4, .shake = 1});
  gus->key({.t = 0.001, .dur = 1.2, .ease = "linear", .at = vec3{-0.6, WALK_Y, 7.6}, .walk = 1});
  gus->key({.t = 1.3, .dur = 0.12, .face = "nervous", .pose = "slump", .lean = 0});
  gus->blink({0.6, 1.28}); gus->live(*w);
  w->nearShadow = {{-0.8, 0.5, 7}, 12};
  N f = group(); f->add(flameCone(0.15, 0.5, "#ff7a1e")); f->add(flameCone(0.08, 0.3, "#ffd23c")); f->pos = {-0.8, 0.8, 7.55};
  w->add(f);
  w->tick([=](double t, World& q) {
    double k = 1 + 0.2 * std::sin(t * 35);
    f->scl = {k, 1 + 0.12 * std::sin(t * 31), k}; f->pos.x = -0.9 + 0.1 * std::min(1.0, t / 1.2);
    q.lamps = {{{-0.8, 1.0, 7.5}, hex("#ff8a2a"), 1.8 * k, 4}};
  });
  w->camera = cameraPath({{.t = 0, .p = {-0.2, 1.5, 5.6}, .look = vec3{-0.8, 1.35, 7.6}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 6. clotheslineSmoke (2.6s)
std::shared_ptr<World> clotheslineShot() {
  auto w = cityBase();
  // Clothesline across the square-side pavement, trousers + shirts hanging.
  Mat rope = surf("#c9bfa8"), wood = surf("#6b4d36");
  N set = group();
  set->add(bar({-2.6, 2.6, -7.4}, {-2.6, 0, -7.4}, 0.04, wood)); set->add(bar({1.6, 2.6, -7.4}, {1.6, 0, -7.4}, 0.04, wood));
  set->add(bar({-2.6, 2.6, -7.4}, {1.6, 2.6, -7.4}, 0.015, rope));
  N p1 = pantsProp(pantsCloth("#b8342f"), 1.0); p1->pos = {-1.6, 1.75, -7.4}; set->add(p1);
  N p2 = pantsProp(pantsCloth("#2c6cb8"), 1.0); p2->pos = {-0.5, 1.75, -7.4}; set->add(p2);
  set->add(box({0.6, 0.55, 0.05}, {0.6, 1.85, -7.4}, pantsCloth("#f2ead8")));  // shirt
  set->add(box({0.6, 0.55, 0.05}, {1.15, 1.85, -7.4}, pantsCloth("#d9a441")));
  w->add(set);
  auto ivy = actor(*w, "ivy", {-0.6, WALK_Y, -6.6}, PI / 2);
  ivy->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  ivy->key({.t = 0.7, .dur = 0.08, .face = "spot", .gaze = vec2{0, -0.8}});
  ivy->key({.t = 0.78, .dur = 0.16, .ease = "back", .yaw = -0.3, .pitch = -0.25});
  ivy->key({.t = 1.5, .dur = 0.08, .face = "surprised", .pop = 0.6});
  ivy->key({.t = 1.7, .dur = 0.12, .face = "nervous", .pose = "handOnHip", .shake = 0.6});
  ivy->blink({0.66, 1.48}); ivy->live(*w);
  w->nearShadow = {{-0.6, 0.5, -6.6}, 12};
  // Smoke rising from the left trousers, growing.
  N sm = group();
  sm->add(mesh(sphereGeo(0.16, 10, 8), surf("#c9ced6", {.emit = 0.25, .side = Side::Double, .local = true}), {0, 0.1, 0}));
  sm->add(mesh(sphereGeo(0.12, 10, 8), surf("#d6dade", {.emit = 0.25, .side = Side::Double, .local = true}), {0.12, 0.3, 0}));
  sm->pos = {-1.6, 2.4, -7.4}; w->add(sm);
  auto star = std::make_shared<Star>(5, false, "#ffe9a8"); w->add(star->node);
  w->tick([=](double t, World& q) {
    double k = smoothstep(0.4, 1.4, t);
    sm->pos.y = 2.4 + 0.5 * k; sm->scl = {1 + 1.1 * k, 1 + 1.1 * k, 1 + 1.1 * k};
  });
  w->lateTick([=](double t, World& q) { star->show(0.7 * smoothstep(0.5, 0.7, t) * (1 - smoothstep(1.3, 1.6, t)), {-1.6, 2.55, -7.4}, 0.5, q, 0.2); });
  w->camera = cameraPath({{.t = 0, .p = {0.9, 1.45, -4.8}, .look = vec3{-0.5, 1.35, -7.4}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 7. whatCauses (2.0s)
std::shared_ptr<World> whatCausesShot() {
  auto w = cityBase();
  auto ivy = actor(*w, "ivy", {-1.2, WALK_Y, 7.6}, PI);
  ivy->key({.t = 0, .dur = 0, .face = "talk", .pose = "relaxed", .talk = "calm"});
  ivy->key({.t = 0.6, .dur = 0.14, .pose = "point", .yaw = 0.3, .tilt = -2});
  ivy->key({.t = 1.4, .dur = 0.14, .pose = "handOnHip", .yaw = -0.1});
  ivy->key({.t = 1.85, .dur = 0.08, .face = "suspicious", .talk = "off"});
  auto gus = actor(*w, "gus", {-0.1, WALK_Y, 7.4}, PI + 0.7);
  gus->key({.t = 0, .dur = 0, .face = "deadpan", .pose = "pockets", .yaw = 0.6});
  gus->key({.t = 0.9, .dur = 0.14, .face = "suspicious", .tilt = 5});
  gus->key({.t = 1.6, .dur = 0.14, .face = "wince", .shake = 0.5});
  ivy->blink({0.5, 1.3}); gus->blink({0.8, 1.5});
  ivy->live(*w); gus->live(*w);
  w->nearShadow = {{-0.6, 0.5, 7}, 12};
  w->camera = cameraPath({{.t = 0, .p = {-0.1, 1.45, 4.9}, .look = vec3{-0.65, 1.3, 7.5}, .fov = 66, .creep = 0.14}});
  return w;
}
// ------------------------------------------------------------------ 8. sunCurse (1.8s)
std::shared_ptr<World> sunCurseShot() {
  auto w = cityBase();
  auto gus = actor(*w, "gus", {-1, WALK_Y, 7.6}, PI);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.4, .dur = 0.16, .ease = "back", .pitch = -0.35, .tilt = -3});
  gus->key({.t = 1.0, .dur = 0.14, .face = "smug", .pose = "shrug"});
  gus->key({.t = 1.5, .dur = 0.08, .face = "deadpan", .pose = "relaxed"});
  gus->blink({0.38, 0.98}); gus->live(*w);
  w->nearShadow = {{-1, 0.5, 7}, 12};
  auto star = std::make_shared<Star>(8, false, "#fff2b0"); w->add(star->node);
  w->lateTick([=](double t, World& q) {
    double k = smoothstep(0.35, 0.55, t) * (1 - smoothstep(1.15, 1.4, t));
    star->show(k, {-1, 2.6, 7.4}, 1.2, q, 0.1);
  });
  w->camera = cameraPath({{.t = 0, .p = {-0.2, 1.5, 5.6}, .look = vec3{-1, 1.45, 7.6}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 9. yellowFlower (3.4s)
std::shared_ptr<World> yellowFlowerShot() {
  auto w = fieldBase("country", "day");
  addFlowerPatch(*w, 7, 12, -3.5, 3.5, -4, -1.5, 1.0);
  auto gus = actor(*w, "gus", {-0.4, 0, -2.2}, PI / 2);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.001, .dur = 1.6, .ease = "linear", .at = vec3{-0.4, 0, -1.2}, .walk = 1});
  gus->key({.t = 1.8, .dur = 0.08, .face = "spot", .gaze = vec2{0, -0.9}});
  gus->key({.t = 1.88, .dur = 0.16, .ease = "back", .pitch = -0.3, .tilt = -3});
  gus->key({.t = 2.6, .dur = 0.12, .face = "surprised", .pop = 0.6});
  gus->key({.t = 3.1, .dur = 0.16, .pose = "point", .yaw = 0.2, .tilt = -4});
  gus->blink({1.7, 2.55}); gus->live(*w);
  w->camera = cameraPath({{.t = 0, .p = {0.6, 1.35, 3.4}, .look = vec3{-0.3, 1.3, -2}, .fov = 68, .creep = -0.08},
                          {.t = 2.4, .p = {-0.1, 1.4, 1.4}, .look = vec3{-0.4, 1.25, -1.2}, .fov = 66, .move = 1.1, .creep = 0.1, .ease = "soft"}});
  return w;
}
// ------------------------------------------------------------------ 10. cowPoison (2.2s)
std::shared_ptr<World> cowPoisonShot() {
  auto w = fieldBase("country", "day");
  // Hay bale: the cattle food the flower poisons (no cow asset in the kit).
  N hay = mesh(cylinderGeo(0.6, 0.6, 1.0, 18), surf("#c9a44a", {.pattern = Pat::Speckle, .w = 0.15, .h = 0.15}), {-1.8, 0.6, -3.4});
  hay->rot = euler(0, 0, PI / 2); w->add(hay);
  addFlowerPatch(*w, 9, 10, -3, 2, -4.5, -2.5, 0.9);
  auto leo = actor(*w, "leo", {0.6, 0, -2.6}, PI / 2 + 0.4);
  leo->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  leo->key({.t = 0.7, .dur = 0.08, .face = "spot", .gaze = vec2{-0.6, -0.4}});
  leo->key({.t = 0.78, .dur = 0.16, .ease = "back", .yaw = -0.5, .tilt = -3});
  leo->key({.t = 1.4, .dur = 0.08, .face = "wince", .pop = 0.6});
  leo->key({.t = 1.7, .dur = 0.14, .face = "nervous", .pose = "handOnHip", .shake = 0.8});
  auto gus = actor(*w, "gus", {-1.2, 0, -2.4}, PI / 2);
  gus->key({.t = 0, .dur = 0, .face = "deadpan", .pose = "pockets"});
  gus->key({.t = 1.3, .dur = 0.1, .face = "sad", .gaze = vec2{0, 0.6}});
  leo->blink({0.66, 1.38}); gus->blink({0.8});
  leo->live(*w); gus->live(*w);
  w->camera = cameraPath({{.t = 0, .p = {1.8, 1.4, -0.6}, .look = vec3{-0.3, 1.1, -3.2}, .fov = 68, .creep = 0.1}});
  return w;
}
// ------------------------------------------------------------------ 11. meadowsFull (1.8s)
std::shared_ptr<World> meadowsFullShot() {
  auto w = fieldBase("golden", "golden");
  addFlowerPatch(*w, 11, 22, -6, 6, -8, -2, 1.1);
  w->camera = cameraPath({{.t = 0, .p = {1.2, 2.2, 4.5}, .look = vec3{0, 0.6, -4}, .fov = 70, .creep = -0.12}});
  return w;
}
// ------------------------------------------------------------------ 12. farmersMad (1.8s)
std::shared_ptr<World> farmersMadShot() {
  auto w = fieldBase("country", "day");
  addFlowerPatch(*w, 13, 8, -2.5, 2.5, -4.5, -2, 0.9);
  auto gus = actor(*w, "gus", {-1, 0, -2.2}, PI / 2 - 0.5);
  gus->key({.t = 0, .dur = 0, .face = "angry", .pose = "point", .yaw = -0.4, .talk = "angry"});
  gus->key({.t = 0.9, .dur = 0.14, .pose = "hipsHands", .yaw = 0});
  gus->key({.t = 1.5, .dur = 0.08, .face = "stern", .talk = "off"});
  auto max = actor(*w, "max", {0.4, 0, -2.2}, PI / 2 + 0.5);
  max->key({.t = 0, .dur = 0, .face = "angry", .pose = "armsUp", .talk = "angry"});
  max->key({.t = 1.0, .dur = 0.14, .face = "suspicious", .pose = "relaxed", .talk = "off"});
  gus->blink({0.5}); max->blink({0.7, 1.4});
  gus->live(*w); max->live(*w);
  w->camera = cameraPath({{.t = 0, .p = {-0.2, 1.4, 0.6}, .look = vec3{-0.3, 1.25, -2.2}, .fov = 68, .creep = 0.1}});
  return w;
}
// ------------------------------------------------------------------ 13. milkLivelihood (2.4s)
std::shared_ptr<World> milkShot() {
  auto w = fieldBase("country", "day");
  Mat tin = surf("#8b8f94", {.pattern = Pat::Metal, .w = 0.3, .h = 0.3, .rough = 0.4, .metal = 0.6});
  N churn = group();
  churn->add(mesh(cylinderGeo(0.28, 0.24, 0.55, 18), tin, {0, 0.28, 0}));
  churn->add(bar({-0.28, 0.35, 0}, {0.28, 0.35, 0}, 0.02, surf("#3a2a28")));
  churn->add(mesh(cylinderGeo(0.04, 0.04, 0.5, 10), tin, {0, 0.8, 0}));
  churn->pos = {-0.7, 0, -2.6}; w->add(churn);
  addFlowerPatch(*w, 15, 6, 1.5, 4, -5, -3, 0.9);
  auto ivy = actor(*w, "ivy", {0.2, 0, -2.0}, PI);
  ivy->key({.t = 0, .dur = 0, .face = "sad", .pose = "relaxed", .gripR = vec3{-0.7, 0.55, -2.6}});
  ivy->key({.t = 0.8, .dur = 0.14, .face = "talk", .talk = "worried"});
  ivy->key({.t = 1.6, .dur = 0.1, .face = "sad", .pose = "slump", .talk = "off"});
  auto gus = actor(*w, "gus", {-1.6, 0, -1.9}, PI / 2);
  gus->key({.t = 0, .dur = 0, .face = "deadpan", .pose = "pockets"});
  gus->key({.t = 1.4, .dur = 0.14, .face = "sad", .gaze = vec2{0, 0.6}});
  ivy->blink({0.7, 1.55}); gus->blink({1.0});
  ivy->live(*w); gus->live(*w);
  w->camera = cameraPath({{.t = 0, .p = {0.9, 1.45, 0.8}, .look = vec3{-0.3, 1.25, -2.3}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 14. govtSolution (2.8s)
std::shared_ptr<World> govtShot() {
  auto w = fieldBase("country", "day");
  auto max = actor(*w, "max", {-0.6, 0, -2.4}, PI);
  max->key({.t = 0, .dur = 0, .face = "happy", .pose = "relaxed", .talk = "happy"});
  max->key({.t = 0.8, .dur = 0.14, .pose = "point", .yaw = -0.3});
  max->key({.t = 1.7, .dur = 0.14, .face = "smug", .pose = "handOnHip", .talk = "off"});
  max->key({.t = 2.4, .dur = 0.1, .face = "grin"});
  auto ivy = actor(*w, "ivy", {0.7, 0, -2.2}, PI + 0.6);
  ivy->key({.t = 0, .dur = 0, .face = "nervous", .pose = "armsUp", .shake = 0.6});
  ivy->key({.t = 0.9, .dur = 0.12, .face = "relieved", .pose = "relaxed", .shake = 0});
  ivy->key({.t = 1.9, .dur = 0.1, .face = "happy", .pose = "wave"});
  max->blink({0.6, 1.6}); ivy->blink({0.8, 1.8});
  max->live(*w); ivy->live(*w);
  N can = sprayCanProp(); can->pos = {0.35, 0.85, -2.1}; w->add(can);
  w->camera = cameraPath({{.t = 0, .p = {0.6, 1.4, 0.4}, .look = vec3{0, 1.3, -2.3}, .fov = 68, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 15. sprayCan (2.0s)
std::shared_ptr<World> sprayCanShot() {
  auto w = fieldBase("country", "day");
  auto gus = actor(*w, "gus", {-1, 0, -2.2}, PI);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed", .gripR = vec3{0.3, 0.9, -2.2}});
  gus->key({.t = 0.7, .dur = 0.08, .face = "spot", .gaze = vec2{0.7, -0.2}});
  gus->key({.t = 0.78, .dur = 0.14, .ease = "back", .yaw = 0.35, .tilt = -2});
  gus->key({.t = 1.5, .dur = 0.1, .face = "relieved", .pose = "relaxed"});
  gus->blink({0.66, 1.48}); gus->live(*w);
  N can = sprayCanProp(); can->pos = {0.3, 0.9, -2.2}; w->add(can);
  N mist = flameCone(0.12, 0.28, "#e8f2ff"); mist->pos = {0.45, 0.95, -2.1}; w->add(mist);
  w->tick([=](double t, World& q) {
    double k = smoothstep(0.7, 0.9, t) * (1 - smoothstep(1.6, 1.8, t));
    mist->visible = k > 0.02; mist->scl = {1 + k, 1 + 2 * k, 1 + k};
    q.lamps = {{{0.35, 1.0, -2.2}, hex("#cfe4ff"), 0.8 * k, 3}};
  });
  w->camera = cameraPath({{.t = 0, .p = {-0.2, 1.5, -0.2}, .look = vec3{0.2, 1.35, -2.2}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 16. flowerVanishes (2.0s)
std::shared_ptr<World> flowerVanishesShot() {
  auto w = fieldBase("country", "day");
  N fl = flowerProp(1.6); fl->pos = {0, 0, -3.2}; w->add(fl);
  addFlowerPatch(*w, 17, 8, -3, 3, -5, -4, 0.9);
  auto ivy = actor(*w, "ivy", {1.4, 0, -2.4}, PI / 2);
  ivy->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  ivy->key({.t = 0.9, .dur = 0.08, .face = "spot", .gaze = vec2{-0.7, 0}});
  ivy->key({.t = 0.98, .dur = 0.16, .ease = "back", .yaw = -0.5, .tilt = -3});
  ivy->key({.t = 1.6, .dur = 0.1, .face = "relieved", .pop = 0.5});
  ivy->blink({0.88, 1.58}); ivy->live(*w);
  w->tick([=](double t, World& q) {
    double k = smoothstep(0.3, 1.5, t);
    fl->scl = {1 - 0.55 * k, 1 - 0.45 * k, 1 - 0.55 * k}; fl->rot = euler(0.35 * k, 0, 0.25 * k);
  });
  w->camera = cameraPath({{.t = 0, .p = {2.0, 1.4, -0.4}, .look = vec3{0.4, 1.2, -3.0}, .fov = 68, .creep = 0.1}});
  return w;
}
// ------------------------------------------------------------------ 17. sprayMorning (3.4s) — first pass
std::shared_ptr<World> sprayMorningShot() {
  auto w = fieldBase("country", "morning");
  addFlowerPatch(*w, 19, 14, -4, 4, -6, -2, 1.0);
  auto leo = actor(*w, "leo", {-2.2, 0, -2.2}, PI / 2);
  leo->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  leo->key({.t = 0.001, .dur = 2.6, .ease = "linear", .at = vec3{1.6, 0, -2.2}, .walk = 1});
  leo->key({.t = 2.8, .dur = 0.12, .face = "happy", .pose = "point"});
  leo->key({.t = 3.2, .dur = 0.1, .face = "content", .pose = "relaxed"});
  leo->blink({1.2, 2.7}); leo->live(*w);
  N rig = group();  // backpack sprayer: tank + wand + nozzle
  rig->add(mesh(cylinderGeo(0.18, 0.18, 0.5, 14), surf("#2c6cb8"), {0, 0.85, 0.18}));
  rig->add(bar({0, 1.1, 0.18}, {0.55, 1.15, 0.05}, 0.02, surf("#222222")));
  N noz = flameCone(0.07, 0.22, "#e8f2ff"); noz->pos = {0.62, 1.15, 0.05}; rig->add(noz);
  w->add(rig);
  w->tick([=](double t, World& q) {
    vec3 p = leo->placeAt(t);
    rig->pos = {p.x + 0.25, p.y, p.z + 0.15};
    double k = smoothstep(0.2, 0.4, t) * (1 - smoothstep(3.0, 3.3, t));
    q.lamps = {{{p.x + 0.6, 1.15, p.z}, hex("#cfe4ff"), 1.0 * k, 4}};
  });
  w->camera = cameraPath({{.t = 0, .p = {0.4, 1.4, 1.6}, .look = vec3{-0.3, 1.3, -2.2}, .fov = 68, .creep = -0.1}});
  return w;
}
// ------------------------------------------------------------------ 18. sprayNight (3.4s) — second pass, golden low sun
std::shared_ptr<World> sprayNightShot() {
  auto w = fieldBase("golden", "golden");
  addFlowerPatch(*w, 21, 14, -4, 4, -6, -2, 1.0);
  auto gus = actor(*w, "gus", {2.2, 0, -2.2}, -PI / 2);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.001, .dur = 2.6, .ease = "linear", .at = vec3{-1.6, 0, -2.2}, .walk = 1});
  gus->key({.t = 2.8, .dur = 0.12, .face = "happy", .pose = "wave"});
  gus->key({.t = 3.2, .dur = 0.1, .face = "content", .pose = "relaxed"});
  gus->blink({1.2, 2.7}); gus->live(*w);
  N rig = group();
  rig->add(mesh(cylinderGeo(0.18, 0.18, 0.5, 14), surf("#2c6cb8"), {0, 0.85, 0.18}));
  rig->add(bar({0, 1.1, 0.18}, {-0.55, 1.15, 0.05}, 0.02, surf("#222222")));
  N noz = flameCone(0.07, 0.22, "#e8f2ff"); noz->pos = {-0.62, 1.15, 0.05}; rig->add(noz);
  w->add(rig);
  w->tick([=](double t, World& q) {
    vec3 p = gus->placeAt(t);
    rig->pos = {p.x - 0.25, p.y, p.z + 0.15};
    double k = smoothstep(0.2, 0.4, t) * (1 - smoothstep(3.0, 3.3, t));
    q.lamps = {{{p.x - 0.6, 1.15, p.z}, hex("#ffe0a8"), 1.0 * k, 4}};
  });
  w->camera = cameraPath({{.t = 0, .p = {0.2, 1.35, 1.4}, .look = vec3{0.3, 1.3, -2.2}, .fov = 68, .creep = 0.1}});
  return w;
}
// ------------------------------------------------------------------ 19. waterEvaporates (2.6s)
std::shared_ptr<World> waterEvaporatesShot() {
  auto w = fieldBase("country", "day");
  N p = pantsProp(pantsCloth("#b8342f"), 1.3); p->pos = {0, 0.9, -2.4}; w->add(p);
  addFlowerPatch(*w, 23, 6, -3, 3, -4.5, -3.5, 0.9);
  auto ivy = actor(*w, "ivy", {1.2, 0, -1.8}, PI);
  ivy->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed", .gripR = vec3{0, 0.9, -2.4}});
  ivy->key({.t = 0.7, .dur = 0.08, .face = "spot", .gaze = vec2{-0.6, -0.3}});
  ivy->key({.t = 0.78, .dur = 0.14, .ease = "back", .yaw = -0.4, .tilt = -2});
  ivy->key({.t = 1.6, .dur = 0.12, .face = "surprised", .pop = 0.6});
  ivy->blink({0.66, 1.58}); ivy->live(*w);
  // Evaporating mist above the trousers, thinning away.
  N mist = group();
  mist->add(mesh(sphereGeo(0.22, 10, 8), surf("#dcecf5", {.emit = 0.3, .side = Side::Double, .local = true}), {0, 0.15, 0}));
  mist->add(mesh(sphereGeo(0.15, 10, 8), surf("#eaf4fa", {.emit = 0.3, .side = Side::Double, .local = true}), {0.2, 0.35, 0}));
  mist->pos = {0, 1.7, -2.4}; w->add(mist);
  w->tick([=](double t, World& q) {
    double k = smoothstep(0.2, 1.8, t);
    mist->pos.y = 1.7 + 0.6 * k; mist->scl = {1 + 0.8 * k, 1 + 0.8 * k, 1 + 0.8 * k};
    q.lamps = {{{0, 1.8, -2.4}, hex("#cfe4ff"), 1.2 * (1 - k), 3}};
  });
  w->camera = cameraPath({{.t = 0, .p = {0.8, 1.45, 0.6}, .look = vec3{-0.1, 1.25, -2.3}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 20. fabricCrystals (2.8s)
std::shared_ptr<World> fabricCrystalsShot() {
  auto w = roomBase();
  auto leo = actor(*w, "leo", {0.9, 0, 0.2}, PI);
  leo->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed", .gripR = vec3{-0.4, 0.85, -0.6}});
  leo->key({.t = 0.7, .dur = 0.08, .face = "spot", .gaze = vec2{-0.7, -0.2}});
  leo->key({.t = 0.78, .dur = 0.14, .ease = "back", .yaw = -0.4, .tilt = -2});
  leo->key({.t = 1.6, .dur = 0.12, .face = "surprised", .pop = 0.6});
  leo->key({.t = 2.2, .dur = 0.12, .face = "nervous", .pose = "handOnHip", .shake = 0.6});
  leo->blink({0.66, 1.58}); leo->live(*w);
  // Close trouser with crystals glittering on the cloth.
  N p = pantsProp(pantsCloth("#2c6cb8"), 1.2); p->pos = {-0.4, 0.85, -0.6}; p->rot = euler(0, 0.2, 0); w->add(p);
  Mat crys = surf("#ffe98a", {.rough = 0.3, .emit = 0.9, .local = true});
  std::vector<Put> puts;
  rng r(5);
  for (int i = 0; i < 16; i++) puts.push_back({{-0.55 + 0.3 * r(), 0.4 + 0.75 * r(), -0.55}, 0.03 + 0.02 * r(), r() * 6});
  w->add(many(sphereGeo(0.05, 8, 6), crys, puts));
  auto star = std::make_shared<Star>(5, false, "#fff2b0"); w->add(star->node);
  w->lateTick([=](double t, World& q) {
    double k = 0.5 + 0.5 * std::sin(t * 9);
    star->show(0.5 * k, {-0.4, 0.9, -0.55}, 0.35, q, 0.15);
  });
  w->camera = cameraPath({{.t = 0, .p = {-0.1, 1.4, 1.6}, .look = vec3{-0.4, 1.0, -0.6}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 21. givesOxygen (1.8s)
std::shared_ptr<World> givesOxygenShot() {
  auto w = roomBase();
  auto gus = actor(*w, "gus", {0.7, 0, -0.2}, PI);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed", .gripR = vec3{-0.4, 0.85, -0.6}});
  gus->key({.t = 0.5, .dur = 0.08, .face = "spot", .gaze = vec2{-0.7, -0.2}});
  gus->key({.t = 0.58, .dur = 0.14, .ease = "back", .yaw = -0.4, .tilt = -2});
  gus->key({.t = 1.2, .dur = 0.1, .face = "shock", .pop = 0.8});
  gus->blink({0.48, 1.18}); gus->live(*w);
  N p = pantsProp(pantsCloth("#b8342f"), 1.0); p->pos = {-0.4, 0.85, -0.6}; w->add(p);
  N f = group(); f->add(flameCone(0.13, 0.42, "#ff7a1e")); f->add(flameCone(0.07, 0.26, "#ffd23c")); f->pos = {-0.4, 0.95, -0.6}; w->add(f);
  w->tick([=](double t, World& q) {
    double k = smoothstep(0.45, 0.65, t);
    f->visible = k > 0.02; f->scl = {0.4 + 0.6 * k, 0.4 + 0.6 * k, 0.4 + 0.6 * k};
    q.lamps = {{{-0.4, 1.0, -0.6}, hex("#ff8a2a"), 1.5 * k, 3}};
  });
  w->camera = cameraPath({{.t = 0, .p = {-0.2, 1.45, 1.4}, .look = vec3{-0.35, 1.1, -0.6}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 22. matchWaiting (2.6s)
std::shared_ptr<World> matchWaitingShot() {
  auto w = roomBase();
  auto gus = actor(*w, "gus", {0.6, 0, 0.1}, PI);
  gus->key({.t = 0, .dur = 0, .face = "nervous", .pose = "relaxed", .shake = 0.6});
  gus->key({.t = 0.7, .dur = 0.14, .pose = "handOnHip", .tilt = 4});
  gus->key({.t = 1.4, .dur = 0.12, .face = "suspicious", .gaze = vec2{-0.6, -0.2}});
  gus->key({.t = 2.0, .dur = 0.1, .face = "deadpan", .pose = "slump"});
  gus->blink({0.6, 1.35}); gus->live(*w);
  N p = pantsProp(pantsCloth("#2c6cb8"), 1.1); p->pos = {-0.5, 0.8, -0.7}; w->add(p);
  N matchbox = group();  // matchbox on the table
  matchbox->add(box({0.14, 0.04, 0.09}, {0, 0.02, 0}, surf("#d8432e")));
  matchbox->add(box({0.12, 0.03, 0.07}, {0, 0.055, 0}, surf("#f2ead8")));
  matchbox->pos = {0.3, 0.81, 0.35}; w->add(matchbox);
  auto star = std::make_shared<Star>(5, false, "#fff2b0"); w->add(star->node);
  w->lateTick([=](double t, World& q) {
    double k = smoothstep(0.6, 0.8, t) * (1 - smoothstep(1.8, 2.1, t));
    star->show(0.8 * k, {0.3, 0.88, 0.35}, 0.3, q, 0.1);
  });
  w->camera = cameraPath({{.t = 0, .p = {0.3, 1.45, 2.2}, .look = vec3{0, 1.1, -0.3}, .fov = 66, .creep = 0.12}});
  return w;
}
// ------------------------------------------------------------------ 23. heaterBump (2.8s)
std::shared_ptr<World> heaterBumpShot() {
  auto w = roomBase();
  auto gus = actor(*w, "gus", {0.9, 0, -0.6}, PI);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.001, .dur = 1.2, .ease = "linear", .at = vec3{1.15, 0, -0.9}, .walk = 1});
  gus->key({.t = 1.3, .dur = 0.08, .face = "spot", .gaze = vec2{0.7, -0.3}});
  gus->key({.t = 1.38, .dur = 0.16, .ease = "back", .yaw = 0.5, .tilt = -3});
  gus->key({.t = 1.7, .dur = 0.06, .face = "shock", .pop = 1});
  gus->key({.t = 1.78, .dur = 0.16, .ease = "back", .pose = "armsUp", .lean = -5});
  gus->key({.t = 2.3, .dur = 0.12, .face = "nervous", .pose = "slump", .shake = 1});
  gus->blink({1.28, 1.68}); gus->live(*w);
  N p = pantsProp(pantsCloth("#b8342f"), 1.0); p->pos = {1.7, 0.35, -1.2}; p->rot = euler(0.3, 0.4, 0); w->add(p);
  N f = group(); f->add(flameCone(0.14, 0.45, "#ff7a1e")); f->add(flameCone(0.07, 0.26, "#ffd23c")); f->pos = {1.7, 0.55, -1.2}; w->add(f);
  auto star = std::make_shared<Star>(6, true); w->add(star->node);
  w->tick([=](double t, World& q) {
    double k = smoothstep(1.55, 1.75, t);
    f->visible = k > 0.02; f->scl = {0.5 + 0.5 * k, 0.5 + 0.5 * k, 0.5 + 0.5 * k};
    q.flash = 0.3 * flashAt(t, 1.65);
    q.lamps = {{{1.7, 0.7, -1.2}, hex("#ff8a2a"), 1.6 * k, 4}};
  });
  w->lateTick([=](double t, World& q) { star->show(flashAt(t, 1.65), {1.7, 0.6, -1.2}, 1.6, q, 0.1); });
  w->camera = cameraPath({{.t = 0, .p = {0.4, 1.45, 1.6}, .look = vec3{1.1, 1.15, -1.0}, .fov = 66, .creep = 0.1}});
  return w;
}
// ------------------------------------------------------------------ 24. flowerStill (2.8s)
std::shared_ptr<World> flowerStillShot() {
  auto w = fieldBase("country", "day");
  addFlowerPatch(*w, 25, 18, -5, 5, -7, -2.5, 1.05);
  auto ivy = actor(*w, "ivy", {-0.4, 0, -1.8}, PI / 2);
  ivy->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  ivy->key({.t = 0.001, .dur = 1.4, .ease = "linear", .at = vec3{0.6, 0, -1.8}, .walk = 1});
  ivy->key({.t = 1.6, .dur = 0.08, .face = "spot", .gaze = vec2{0, -0.9}});
  ivy->key({.t = 1.68, .dur = 0.16, .ease = "back", .pitch = -0.3, .tilt = -3});
  ivy->key({.t = 2.2, .dur = 0.12, .face = "wince", .pop = 0.5});
  ivy->key({.t = 2.5, .dur = 0.14, .face = "nervous", .pose = "handOnHip", .shake = 0.6});
  ivy->blink({1.58, 2.18}); ivy->live(*w);
  w->camera = cameraPath({{.t = 0, .p = {1.0, 1.4, 1.2}, .look = vec3{0.1, 1.15, -2.2}, .fov = 68, .creep = 0.1}});
  return w;
}
// ------------------------------------------------------------------ 25. finalFlower (3.46s) — loop close
std::shared_ptr<World> finalFlowerShot() {
  auto w = fieldBase("golden", "golden");
  N fl = flowerProp(2.0); fl->pos = {0, 0, -3.0}; w->add(fl);
  addFlowerPatch(*w, 27, 10, -3.5, 3.5, -5, -4, 0.9);
  auto gus = actor(*w, "gus", {-1.2, 0, -1.6}, PI / 2 + 0.3);
  gus->key({.t = 0, .dur = 0, .face = "content", .pose = "relaxed"});
  gus->key({.t = 0.6, .dur = 0.14, .ease = "back", .pitch = -0.3, .tilt = -3});
  gus->key({.t = 1.6, .dur = 0.1, .face = "smug", .pose = "shrug"});
  gus->key({.t = 2.6, .dur = 0.16, .face = "content", .pose = "relaxed"});
  gus->blink({0.55, 1.55, 2.55}); gus->live(*w);
  auto star = std::make_shared<Star>(8, false, "#fff2b0"); w->add(star->node);
  w->lateTick([=](double t, World& q) {
    double k = smoothstep(0.4, 0.7, t) * (1 - smoothstep(2.6, 3.0, t));
    star->show(k, {0, 1.1, -3.0}, 1.4, q, 0.1);
  });
  w->camera = cameraPath({{.t = 0, .p = {0.5, 1.35, 1.0}, .look = vec3{-0.2, 1.2, -2.4}, .fov = 68, .creep = 0.1},
                           {.t = 2.6, .p = {0.2, 1.4, -0.6}, .look = vec3{0, 1.0, -3.0}, .fov = 66, .move = 1.2, .creep = 0.1, .ease = "soft"}});
  return w;
}
}  // namespace

RK_SCENE(pants) {
  Film f = joinShots({
      {"explode", 1.5, explodeShot},
      {"throwWindow", 2.2, throwWindowShot},
      {"notAlone", 1.8, notAloneShot},
      {"fireClothes", 2.6, fireClothesShot},
      {"wearingBurning", 2.0, wearingBurningShot},
      {"clothesline", 2.6, clotheslineShot},
      {"whatCauses", 2.0, whatCausesShot},
      {"sunCurse", 1.8, sunCurseShot},
      {"yellowFlower", 3.4, yellowFlowerShot},
      {"cowPoison", 2.2, cowPoisonShot},
      {"meadowsFull", 1.8, meadowsFullShot},
      {"farmersMad", 1.8, farmersMadShot},
      {"milk", 2.4, milkShot},
      {"govt", 2.8, govtShot},
      {"sprayCan", 2.0, sprayCanShot},
      {"flowerVanishes", 2.0, flowerVanishesShot},
      {"sprayMorning", 3.4, sprayMorningShot},
      {"sprayNight", 3.4, sprayNightShot},
      {"waterEvaporates", 2.6, waterEvaporatesShot},
      {"fabricCrystals", 2.8, fabricCrystalsShot},
      {"givesOxygen", 1.8, givesOxygenShot},
      {"matchWaiting", 2.6, matchWaitingShot},
      {"heaterBump", 2.8, heaterBumpShot},
      {"flowerStill", 2.8, flowerStillShot},
      {"finalFlower", 3.46, finalFlowerShot},
  });
  return f;
}
